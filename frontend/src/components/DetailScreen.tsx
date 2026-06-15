// Detail screen for Learn or Schemes — same layout, different endpoint.
// Renders the markdown body with simple line-based styling (no extra deps),
// plus a TTS button to read the article aloud and an offline cache.

import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/src/components/ScreenHeader";
import { TTSButton } from "@/src/components/TTSButton";
import { ContentDetail, api } from "@/src/lib/api";
import { useI18n } from "@/src/lib/i18n";
import { colors, radius, spacing, typography } from "@/src/lib/theme";
import { storage } from "@/src/utils/storage";

type Kind = "learn" | "schemes";

const CACHE_KEY = (kind: Kind, slug: string, lang: string) => `daras.cache.${kind}.detail.${slug}.${lang}`;

export function MarkdownView({ body }: { body: string }) {
  const blocks = useMemo(() => {
    const out: { type: "h1" | "h2" | "h3" | "li" | "p" | "blank"; text: string }[] = [];
    for (const line of body.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) { out.push({ type: "blank", text: "" }); continue; }
      if (trimmed.startsWith("# ")) out.push({ type: "h1", text: trimmed.slice(2) });
      else if (trimmed.startsWith("## ")) out.push({ type: "h2", text: trimmed.slice(3) });
      else if (trimmed.startsWith("### ")) out.push({ type: "h3", text: trimmed.slice(4) });
      else if (/^[-*•]\s+/.test(trimmed)) out.push({ type: "li", text: trimmed.replace(/^[-*•]\s+/, "") });
      else if (/^\d+\.\s+/.test(trimmed)) out.push({ type: "li", text: trimmed.replace(/^\d+\.\s+/, "") });
      else out.push({ type: "p", text: trimmed.replace(/\*\*(.+?)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1") });
    }
    return out;
  }, [body]);

  return (
    <View>
      {blocks.map((b, i) => {
        if (b.type === "h1") return <Text key={i} style={mdStyles.h1}>{b.text}</Text>;
        if (b.type === "h2") return <Text key={i} style={mdStyles.h2}>{b.text}</Text>;
        if (b.type === "h3") return <Text key={i} style={mdStyles.h3}>{b.text}</Text>;
        if (b.type === "li") return (
          <View key={i} style={mdStyles.liRow}>
            <Text style={mdStyles.bullet}>•</Text>
            <Text style={mdStyles.p}>{b.text}</Text>
          </View>
        );
        if (b.type === "blank") return <View key={i} style={{ height: 8 }} />;
        return <Text key={i} style={mdStyles.p}>{b.text}</Text>;
      })}
    </View>
  );
}

export function DetailScreen({ kind, slug }: { kind: Kind; slug: string }) {
  const { lang, t } = useI18n();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<ContentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const ck = CACHE_KEY(kind, slug, lang);
      const cached = await storage.getItem<string>(ck, "");
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as ContentDetail;
          if (!cancelled) { setData(parsed); setFromCache(true); }
        } catch {}
      }
      const r = kind === "learn" ? await api.learnDetail(slug, lang) : await api.schemeDetail(slug, lang);
      if (!cancelled) {
        if (r.ok) {
          setData(r.data);
          setFromCache(false);
          await storage.setItem(ck, JSON.stringify(r.data));
        }
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [kind, slug, lang]);

  const plainText = useMemo(() => {
    if (!data?.body) return "";
    return data.body
      .replace(/^#+\s.*$/gm, "")
      .replace(/[*_`>#-]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 1200);
  }, [data?.body]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingBottom: insets.bottom }}>
      <ScreenHeader title={data?.title} showBack />
      {loading && !data ? (
        <View style={styles.loading}><ActivityIndicator size="large" color={colors.accent} /></View>
      ) : data ? (
        <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }}>
          {fromCache ? (
            <View style={styles.cacheBanner}>
              <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
              <Text style={styles.cacheBannerText}>{t("offline_saved")}</Text>
            </View>
          ) : null}
          <View style={[styles.summaryCard, { borderColor: data.color }]}>
            <View style={[styles.iconBox, { backgroundColor: data.color + "22" }]}>
              <Ionicons name={(data.icon as React.ComponentProps<typeof Ionicons>["name"]) ?? "book-outline"} size={28} color={data.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryTitle}>{data.title}</Text>
              <Text style={styles.summaryText}>{data.summary}</Text>
            </View>
          </View>
          <View style={{ marginVertical: spacing.md }}>
            <TTSButton text={plainText} />
          </View>
          <MarkdownView body={data.body} />
          {data.language_resolved !== lang ? (
            <View style={styles.langNote}>
              <Ionicons name="information-circle-outline" size={16} color={colors.warning} />
              <Text style={styles.langNoteText}>
                Showing this article in {data.language_resolved.toUpperCase()} — translation not available yet.
              </Text>
            </View>
          ) : null}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  cacheBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFF7E6",
    borderColor: "#F5A62333",
    borderWidth: 1,
    padding: spacing.sm,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  cacheBannerText: { color: colors.warning, fontWeight: "700" },
  summaryCard: {
    flexDirection: "row",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
  },
  iconBox: { width: 54, height: 54, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  summaryTitle: { ...typography.h3, marginBottom: 4 },
  summaryText: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
  langNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFF7E6",
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  langNoteText: { color: colors.textSecondary, fontSize: 13, flex: 1 },
});

const mdStyles = StyleSheet.create({
  h1: { ...typography.h1, marginTop: spacing.md, marginBottom: spacing.sm },
  h2: { ...typography.h2, marginTop: spacing.md, marginBottom: spacing.sm, fontSize: 20 },
  h3: { ...typography.h3, marginTop: spacing.sm, marginBottom: 4, fontSize: 17 },
  p: { ...typography.body, marginBottom: 8 },
  liRow: { flexDirection: "row", gap: 8, marginBottom: 6, alignItems: "flex-start" },
  bullet: { color: colors.accent, fontSize: 18, lineHeight: 24 },
});
