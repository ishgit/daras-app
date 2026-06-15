// Shared screen header with optional logo + title + language pill.
// Sticky/safe-area aware. Use across non-tab screens.

import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguagePill } from "@/src/components/LanguagePill";
import { colors } from "@/src/lib/theme";

export function ScreenHeader({
  title,
  showBack = false,
  showLogo = false,
  rightSlot,
}: {
  title?: string;
  showBack?: boolean;
  showLogo?: boolean;
  rightSlot?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 8 }]} testID="screen-header">
      <View style={styles.row}>
        <View style={styles.left}>
          {showBack ? (
            <Pressable
              testID="header-back"
              onPress={() => router.back()}
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}
              accessibilityLabel="Back"
            >
              <Ionicons name="chevron-back" size={26} color={colors.primary} />
            </Pressable>
          ) : null}
          {showLogo ? (
            <Image source={require("../../assets/images/logo.webp")} style={styles.logo} resizeMode="contain" />
          ) : null}
          {title ? <Text style={styles.title} numberOfLines={1}>{title}</Text> : null}
        </View>
        <View style={styles.right}>
          {rightSlot}
          <LanguagePill />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  left: { flexDirection: "row", alignItems: "center", gap: 10, flexShrink: 1 },
  right: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  logo: { width: 36, height: 36, borderRadius: 8 },
  title: { fontSize: 20, fontWeight: "800", color: colors.primary, flexShrink: 1 },
});
