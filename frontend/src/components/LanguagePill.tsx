// Globally accessible language switcher — pill button + bottom sheet picker.
// Top-right of every screen header.

import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/src/lib/theme";
import { LANGUAGES, useI18n, type Lang } from "@/src/lib/i18n";

export function LanguagePill() {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  return (
    <>
      <Pressable
        testID="language-pill"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.pill, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel="Change language"
      >
        <Ionicons name="globe-outline" size={18} color={colors.primary} />
        <Text style={styles.pillText}>{current.native}</Text>
        <Ionicons name="chevron-down" size={16} color={colors.primary} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.title}>Select language / भाषा / ভাষা</Text>
            {LANGUAGES.map((l) => {
              const active = l.code === lang;
              return (
                <Pressable
                  key={l.code}
                  testID={`language-option-${l.code}`}
                  onPress={async () => {
                    await setLang(l.code as Lang);
                    setOpen(false);
                  }}
                  style={({ pressed }) => [styles.row, active && styles.rowActive, pressed && { opacity: 0.6 }]}
                >
                  <Text style={[styles.rowText, active && styles.rowTextActive]}>{l.native}</Text>
                  <Text style={[styles.rowSub, active && styles.rowTextActive]}>{l.label}</Text>
                  {active ? <Ionicons name="checkmark-circle" size={22} color={colors.accent} /> : null}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.card,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 40,
  },
  pillText: { color: colors.primary, fontWeight: "700", fontSize: 14 },

  backdrop: { flex: 1, backgroundColor: "rgba(10,30,79,0.45)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
  },
  title: { fontSize: 18, fontWeight: "700", color: colors.primary, marginBottom: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.surface,
    marginBottom: 8,
  },
  rowActive: { backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.accent },
  rowText: { fontSize: 20, fontWeight: "700", color: colors.primary, flexGrow: 1 },
  rowTextActive: { color: colors.accent },
  rowSub: { fontSize: 14, color: colors.textSecondary, marginRight: 8 },
});
