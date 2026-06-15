// Learn tab — list of educational topics fetched from /api/learn.
// Caches the last response per language to AsyncStorage so the list is still
// readable when the device is offline.

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguagePill } from "@/src/components/LanguagePill";
import { ContentCard, api } from "@/src/lib/api";
import { useI18n } from "@/src/lib/i18n";
import { colors, radius, shadow, spacing, typography } from "@/src/lib/theme";
import { storage } from "@/src/utils/storage";

const CACHE_KEY = (lang: string) => `daras.cache.learn.${lang}`;

export default function LearnScreen() {
  const { lang, t } = useI18n();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ContentCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fromCache, setFromCache] = useState(false);

  const load = useCallback(async () => {
    const cacheKey = CACHE_KEY(lang);
    const cached = await storage.getItem<string>(cacheKey, "");
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as ContentCard[];
        setItems(parsed);
        setFromCache(true);
      } catch {
        // ignore parse errors
      }
    }
    const r = await api.learn(lang);
    if (r.ok) {
      setItems(r.data.items);
      setFromCache(false);
      await storage.setItem(cacheKey, JSON.stringify(r.data.items));
    }
    setLoading(false);
  }, [lang]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t("learn_title")}</Text>
        <LanguagePill />
      </View>
      {loading && items.length === 0 ? (
        <View style={styles.loading}><ActivityIndicator color={colors.accent} size="large" /></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.slug}
          contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: spacing.xxl, paddingTop: spacing.sm }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
          ListHeaderComponent={fromCache ? (
            <View style={styles.cacheBanner}>
              <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
              <Text style={styles.cacheBannerText}>{t("offline_saved")}</Text>
            </View>
          ) : null}
          renderItem={({ item }) => (
            <Pressable
              testID={`learn-card-${item.slug}`}
              onPress={() => router.push(`/learn/${item.slug}`)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
            >
              <View style={[styles.iconCircle, { backgroundColor: item.color + "22" }]}>
                <Ionicons name={(item.icon as React.ComponentProps<typeof Ionicons>["name"]) ?? "book-outline"} size={26} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.cardSubtitle} numberOfLines={2}>{item.summary}</Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />
            </Pressable>
          )}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: { ...typography.h1, fontSize: 26 },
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
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  iconCircle: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 17, fontWeight: "800", color: colors.primary, marginBottom: 4 },
  cardSubtitle: { fontSize: 14, color: colors.textSecondary, lineHeight: 20 },
});
