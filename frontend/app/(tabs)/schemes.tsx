// Schemes tab — chip-row category filter + scheme cards.
// Per the design rules, the chip row is one horizontal ScrollView with
// fixed 36pt chips that never wrap and never resize on selection (color-only change).

import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguagePill } from "@/src/components/LanguagePill";
import { ContentCard, api } from "@/src/lib/api";
import { useI18n } from "@/src/lib/i18n";
import { colors, radius, shadow, spacing, typography } from "@/src/lib/theme";
import { storage } from "@/src/utils/storage";

const CACHE_KEY = (lang: string, cat: string) => `daras.cache.schemes.${lang}.${cat}`;

type Category = { id: string; label: Record<string, string> };

export default function SchemesScreen() {
  const { lang, t } = useI18n();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ContentCard[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCat, setActiveCat] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    (async () => {
      const r = await api.categories();
      if (r.ok) setCategories(r.data.categories as Category[]);
    })();
  }, []);

  const load = useCallback(async () => {
    const cacheKey = CACHE_KEY(lang, activeCat);
    const cached = await storage.getItem<string>(cacheKey, "");
    if (cached) {
      try { setItems(JSON.parse(cached)); } catch {}
    }
    const r = await api.schemes(lang, activeCat);
    if (r.ok) {
      setItems(r.data.items);
      await storage.setItem(cacheKey, JSON.stringify(r.data.items));
    }
    setLoading(false);
  }, [lang, activeCat]);

  useEffect(() => { setLoading(true); load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t("schemes_title")}</Text>
        <LanguagePill />
      </View>

      {/* Category chip row — sticky chrome, horizontal scroll only */}
      <View style={styles.chipRowWrap} testID="scheme-category-row">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRowContent}
        >
          {categories.map((c) => {
            const active = c.id === activeCat;
            const label = c.label[lang] || c.label.en;
            return (
              <Pressable
                key={c.id}
                testID={`scheme-cat-${c.id}`}
                onPress={() => setActiveCat(c.id)}
                style={({ pressed }) => [
                  styles.chip,
                  active && styles.chipActive,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading && items.length === 0 ? (
        <View style={styles.loading}><ActivityIndicator color={colors.accent} size="large" /></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.slug}
          contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: spacing.xxl, paddingTop: spacing.md }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
          renderItem={({ item }) => (
            <Pressable
              testID={`scheme-card-${item.slug}`}
              onPress={() => router.push(`/schemes/${item.slug}`)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
            >
              <View style={[styles.iconCircle, { backgroundColor: item.color + "22" }]}>
                <Ionicons name={(item.icon as React.ComponentProps<typeof Ionicons>["name"]) ?? "ribbon-outline"} size={26} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                <Text style={styles.cardSubtitle} numberOfLines={3}>{item.summary}</Text>
                {item.excerpt ? <Text style={styles.cardExcerpt} numberOfLines={2}>{item.excerpt}</Text> : null}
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

  chipRowWrap: { height: 56, justifyContent: "center", backgroundColor: colors.background },
  chipRowContent: { gap: spacing.sm, paddingHorizontal: spacing.md, alignItems: "center" },
  chip: {
    flexShrink: 0,
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.primary, fontWeight: "600", fontSize: 14 },
  chipTextActive: { color: "#fff", fontWeight: "700" },

  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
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
  cardExcerpt: { fontSize: 12, color: colors.textMuted, marginTop: 4, lineHeight: 16 },
});
