// Home — landing hub with logo, quick action cards, footer links to About/Privacy/Login.

import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import React from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguagePill } from "@/src/components/LanguagePill";
import { useAuth } from "@/src/lib/auth";
import { useI18n } from "@/src/lib/i18n";
import { colors, radius, shadow, spacing, typography } from "@/src/lib/theme";

type Tile = { key: string; title: string; subtitle: string; icon: React.ComponentProps<typeof Ionicons>["name"]; bg: string; route: "/(tabs)/calculator" | "/(tabs)/chat" | "/(tabs)/learn" | "/(tabs)/schemes" };

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t } = useI18n();
  const { user, signOut } = useAuth();

  const tiles: Tile[] = [
    { key: "calc", title: t("tab_calculator"), subtitle: t("home_calc_card"), icon: "calculator", bg: "#E3ECFE", route: "/(tabs)/calculator" },
    { key: "chat", title: t("tab_chat"), subtitle: t("home_chat_card"), icon: "chatbubbles", bg: "#E8F5E9", route: "/(tabs)/chat" },
    { key: "learn", title: t("tab_learn"), subtitle: t("home_learn_card"), icon: "book", bg: "#FFF4E0", route: "/(tabs)/learn" },
    { key: "schemes", title: t("tab_schemes"), subtitle: t("home_schemes_card"), icon: "ribbon", bg: "#FCE4EC", route: "/(tabs)/schemes" },
  ];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]} testID="home-screen">
      {/* Top bar */}
      <View style={styles.topbar}>
        <View style={styles.brandRow}>
          <Image source={require("../../assets/images/logo.webp")} style={styles.logo} resizeMode="contain" />
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.brand}>{t("app_name")}</Text>
            <Text style={styles.tagline} numberOfLines={1}>{t("tagline")}</Text>
          </View>
        </View>
        <LanguagePill />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero greeting */}
        <View style={styles.hero} testID="home-hero">
          <Text style={styles.greeting}>{t("home_greeting")}</Text>
          <Text style={styles.heroTitle}>
            {user ? user.name : t("app_name")}
          </Text>
          <Text style={styles.heroIntro}>{t("home_intro")}</Text>
        </View>

        {/* Quick action tiles */}
        <Text style={styles.sectionLabel}>{t("home_quick")}</Text>
        <View style={styles.tileGrid}>
          {tiles.map((tile) => (
            <Pressable
              key={tile.key}
              testID={`home-tile-${tile.key}`}
              onPress={() => router.push(tile.route)}
              style={({ pressed }) => [styles.tile, { backgroundColor: tile.bg }, pressed && { opacity: 0.85 }]}
            >
              <View style={styles.tileIcon}>
                <Ionicons name={tile.icon} size={28} color={colors.primary} />
              </View>
              <Text style={styles.tileTitle} numberOfLines={1}>{tile.title}</Text>
              <Text style={styles.tileSubtitle} numberOfLines={2}>{tile.subtitle}</Text>
            </Pressable>
          ))}
        </View>

        {/* Account / footer links */}
        <View style={styles.footerCard}>
          {user ? (
            <>
              <View style={styles.footerRow}>
                <Ionicons name="person-circle-outline" size={22} color={colors.primary} />
                <Text style={styles.footerText} numberOfLines={1}>{user.email}</Text>
              </View>
              <Pressable testID="home-logout" onPress={signOut} style={styles.footerAction}>
                <Text style={styles.footerActionText}>{t("logout")}</Text>
              </Pressable>
            </>
          ) : (
            <Pressable testID="home-signin" onPress={() => router.push("/login")} style={styles.footerAction}>
              <Ionicons name="log-in-outline" size={20} color={colors.accent} />
              <Text style={styles.footerActionText}>{t("login")}</Text>
            </Pressable>
          )}

          <View style={styles.linkRow}>
            <Link href="/about" asChild>
              <Pressable testID="home-about-link" style={styles.linkBtn}>
                <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
                <Text style={styles.linkText}>{t("about")}</Text>
              </Pressable>
            </Link>
            <Link href="/privacy" asChild>
              <Pressable testID="home-privacy-link" style={styles.linkBtn}>
                <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
                <Text style={styles.linkText}>{t("privacy")}</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topbar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 },
  logo: { width: 42, height: 42, borderRadius: 10 },
  brand: { ...typography.h2, fontSize: 22, color: colors.primary },
  tagline: { ...typography.caption, color: colors.textSecondary },

  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  greeting: { color: "#C5D2F2", fontSize: 16, fontWeight: "600", marginBottom: 4 },
  heroTitle: { color: "#fff", fontSize: 28, fontWeight: "800", marginBottom: 6 },
  heroIntro: { color: "#DCE3F2", fontSize: 16, lineHeight: 24 },

  sectionLabel: { ...typography.h3, marginBottom: spacing.sm },
  tileGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  tile: {
    flexBasis: "47%",
    flexGrow: 1,
    minHeight: 152,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...shadow.card,
  },
  tileIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.7)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  tileTitle: { fontSize: 17, fontWeight: "800", color: colors.primary, marginBottom: 4 },
  tileSubtitle: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },

  footerCard: {
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  footerRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  footerText: { fontSize: 14, color: colors.textSecondary, flexShrink: 1 },
  footerAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
  },
  footerActionText: { color: colors.accent, fontSize: 15, fontWeight: "700" },
  linkRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: spacing.sm },
  linkBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 4 },
  linkText: { color: colors.primary, fontWeight: "600" },
});
