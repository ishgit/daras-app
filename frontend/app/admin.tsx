// Lightweight admin dashboard — accessible via /admin once an admin signs in.
// Token comes from the same auth provider; non-admin users see a hint.

import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/src/components/ScreenHeader";
import { useAuth } from "@/src/lib/auth";
import { useI18n } from "@/src/lib/i18n";
import { colors, radius, spacing, typography } from "@/src/lib/theme";
import { storage } from "@/src/utils/storage";

const BASE = (process.env.EXPO_PUBLIC_BACKEND_URL || "").replace(/\/$/, "") + "/api";

type Stats = {
  users: number;
  chats: number;
  calculator_runs: number;
  rag: { ready: boolean; chunks: number; files: number; languages: Record<string, number> };
  daily_chats: { date: string; count: number }[];
};
type ChatLog = {
  question: string;
  answer: string;
  language: string;
  rag_used: boolean;
  created_at: string;
  sources?: { topic: string; score: number }[];
};

async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  const token = await storage.secureGet<string>("daras.token", "");
  if (!token) return null;
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(init.headers as Record<string, string> | undefined) },
  });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

export default function AdminScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  useI18n();
  const [stats, setStats] = useState<Stats | null>(null);
  const [chats, setChats] = useState<ChatLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [reindexing, setReindexing] = useState(false);
  const isAdmin = user?.role === "admin";

  const load = useCallback(async () => {
    if (!isAdmin) { setLoading(false); return; }
    setLoading(true);
    const [s, c] = await Promise.all([
      adminFetch<Stats>("/admin/stats"),
      adminFetch<{ items: ChatLog[] }>("/admin/chat-logs?limit=30"),
    ]);
    if (s) setStats(s);
    if (c) setChats(c.items);
    setLoading(false);
  }, [isAdmin]);

  useEffect(() => { load(); }, [load]);

  const reindex = async () => {
    setReindexing(true);
    await adminFetch("/admin/reindex", { method: "POST" });
    await load();
    setReindexing(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingBottom: insets.bottom }}>
      <ScreenHeader title="Admin" showBack />
      {!isAdmin ? (
        <View style={styles.gate}>
          <Ionicons name="lock-closed-outline" size={42} color={colors.warning} />
          <Text style={typography.h3}>Admin sign-in required</Text>
          <Text style={[typography.body, { textAlign: "center", color: colors.textSecondary }]}>
            Sign out and sign back in with an admin account to view this dashboard.
          </Text>
        </View>
      ) : loading ? (
        <View style={styles.gate}><ActivityIndicator size="large" color={colors.accent} /></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }}>
          {/* Stat cards */}
          <View style={styles.statRow}>
            <Stat label="Users" value={stats?.users ?? 0} />
            <Stat label="Chats" value={stats?.chats ?? 0} />
            <Stat label="Calc runs" value={stats?.calculator_runs ?? 0} />
          </View>

          {/* RAG status */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Knowledge base</Text>
              <Pressable testID="admin-reindex" onPress={reindex} disabled={reindexing} style={({ pressed }) => [styles.miniBtn, (pressed || reindexing) && { opacity: 0.7 }]}>
                {reindexing ? <ActivityIndicator color="#fff" /> : <Ionicons name="refresh" color="#fff" size={16} />}
                <Text style={styles.miniBtnText}>Re-index</Text>
              </Pressable>
            </View>
            <Text style={styles.kv}>Files: {stats?.rag.files} · Chunks: {stats?.rag.chunks}</Text>
            <Text style={styles.kv}>Languages: {Object.entries(stats?.rag.languages ?? {}).map(([k, v]) => `${k}:${v}`).join("  ")}</Text>
          </View>

          {/* Daily chats */}
          {stats?.daily_chats?.length ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Chats per day (recent)</Text>
              {stats.daily_chats.map((d) => (
                <View key={d.date} style={styles.barRow}>
                  <Text style={styles.barDate}>{d.date}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${Math.min(100, d.count * 5)}%` }]} />
                  </View>
                  <Text style={styles.barCount}>{d.count}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* Chat logs */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent chats</Text>
            <FlatList
              scrollEnabled={false}
              data={chats}
              keyExtractor={(_, i) => String(i)}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              renderItem={({ item }) => (
                <View testID="admin-chat-row" style={styles.chatRow}>
                  <Text style={styles.chatLang}>[{item.language}] {item.rag_used ? "RAG ✓" : "no RAG"}</Text>
                  <Text style={styles.chatQ} numberOfLines={2}>Q: {item.question}</Text>
                  <Text style={styles.chatA} numberOfLines={3}>A: {item.answer}</Text>
                  <Text style={styles.chatMeta}>{new Date(item.created_at).toLocaleString()}</Text>
                </View>
              )}
              ListEmptyComponent={<Text style={typography.body}>No chats yet.</Text>}
            />
          </View>
        </ScrollView>
      )}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  gate: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.md },
  statRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  statCard: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, alignItems: "center" },
  statLabel: { color: colors.textSecondary, fontSize: 13, fontWeight: "700" },
  statValue: { ...typography.h2, marginTop: 4 },

  section: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm },
  sectionTitle: { ...typography.h3, fontSize: 17 },
  kv: { color: colors.textSecondary, marginBottom: 4 },

  miniBtn: { flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: colors.accent, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  miniBtnText: { color: "#fff", fontWeight: "700" },

  barRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  barDate: { width: 90, color: colors.textSecondary, fontSize: 12 },
  barTrack: { flex: 1, height: 10, backgroundColor: colors.divider, borderRadius: 5, overflow: "hidden" },
  barFill: { backgroundColor: colors.accent, height: "100%" },
  barCount: { width: 36, textAlign: "right", color: colors.primary, fontWeight: "700" },

  chatRow: { padding: 12, borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chatLang: { color: colors.accent, fontSize: 11, fontWeight: "800", marginBottom: 4 },
  chatQ: { color: colors.primary, fontWeight: "700", marginBottom: 4 },
  chatA: { color: colors.textSecondary, marginBottom: 4, lineHeight: 18 },
  chatMeta: { color: colors.textMuted, fontSize: 11 },
});
