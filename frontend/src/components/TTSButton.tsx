// Tap-to-listen TTS button — wraps expo-speech with a play/stop toggle.
// Picks the language code (hi-IN / bn-IN / en-IN) from the current i18n lang
// so pronunciation actually matches the content.

import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/src/lib/theme";
import { useI18n, type Lang } from "@/src/lib/i18n";

const LOCALE: Record<Lang, string> = {
  en: "en-IN",
  hi: "hi-IN",
  bn: "bn-IN",
};

export function TTSButton({ text, lang, compact = false }: { text: string; lang?: Lang; compact?: boolean }) {
  const { t, lang: ctxLang } = useI18n();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => { Speech.stop(); }, []);

  const onPress = async () => {
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    if (!text?.trim()) return;
    setSpeaking(true);
    Speech.speak(text, {
      language: LOCALE[lang || ctxLang],
      rate: 0.95,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  return (
    <Pressable
      testID="tts-button"
      onPress={onPress}
      style={({ pressed }) => [
        compact ? styles.compact : styles.pill,
        speaking && styles.active,
        pressed && { opacity: 0.7 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={speaking ? t("stop") : t("listen")}
    >
      <Ionicons
        name={speaking ? "stop-circle" : "volume-high"}
        size={compact ? 22 : 20}
        color={speaking ? "#fff" : colors.accent}
      />
      {!compact ? (
        <Text style={[styles.label, speaking && styles.labelActive]}>
          {speaking ? t("stop") : t("listen")}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignSelf: "flex-start",
    minHeight: 40,
  },
  compact: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accentSoft,
  },
  active: { backgroundColor: colors.accent },
  label: { color: colors.accent, fontSize: 15, fontWeight: "600" },
  labelActive: { color: "#fff" },
});
