import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/src/components/ScreenHeader";
import { useI18n, type Lang } from "@/src/lib/i18n";
import { colors, radius, spacing, typography } from "@/src/lib/theme";

const ABOUT_TEXT: Record<Lang, { intro: string; mission: string; principles: string[] }> = {
  en: {
    intro:
      "DARAS — your trusted financial friend — helps underprivileged Indians understand loans, EMIs, government schemes and money rights in their own language.",
    mission:
      "We believe financial knowledge should not be a privilege. DARAS gives daily-wage workers, farmers, rickshaw drivers, house-maids and small shopkeepers the same access to safe-loan checks, scheme awareness and counselling that wealthier Indians take for granted.",
    principles: [
      "Honest answers — when we don't know, we say so. Never made up.",
      "Your language, your script — English, Hindi or Bengali, you choose.",
      "Government-grade trust — RBI, NABARD and ministry sources only.",
      "Free and private — no charge to use, no data sold.",
      "Works on slow networks and basic phones.",
    ],
  },
  hi: {
    intro:
      "DARAS — आपका भरोसेमंद वित्तीय मित्र — कम-संसाधन वाले भारतीयों को ऋण, EMI, सरकारी योजनाएँ और पैसे के अधिकार उनकी अपनी भाषा में समझने में मदद करता है।",
    mission:
      "हम मानते हैं कि वित्तीय जानकारी कोई विशेषाधिकार नहीं होनी चाहिए। DARAS दिहाड़ी मज़दूरों, किसानों, रिक्शा चालकों, घरेलू कामगारों और छोटे दुकानदारों को वही जानकारी देता है जो अमीर भारतीय आसानी से पा लेते हैं।",
    principles: [
      "सच्चे जवाब — जो नहीं जानते वो साफ़ कहते हैं। कुछ बनाते नहीं।",
      "आपकी भाषा, आपकी लिपि — अंग्रेज़ी, हिन्दी या बंगाली।",
      "सरकारी स्तर का भरोसा — केवल RBI, NABARD व मंत्रालय स्रोत।",
      "नि:शुल्क और निजी — कोई शुल्क नहीं, कोई डेटा नहीं बिकता।",
      "धीमे नेटवर्क और साधारण फ़ोनों पर भी चलता है।",
    ],
  },
  bn: {
    intro:
      "DARAS — আপনার বিশ্বস্ত আর্থিক বন্ধু — সুবিধাবঞ্চিত ভারতীয়দের ঋণ, EMI, সরকারি প্রকল্প ও অর্থের অধিকার নিজের ভাষায় বুঝতে সহায়তা করে।",
    mission:
      "আমরা বিশ্বাস করি আর্থিক জ্ঞান কোনো বিশেষ অধিকার নয়। DARAS দৈনিক মজুর, কৃষক, রিকশাচালক, গৃহকর্মী ও ছোট দোকানদারদের সেই সব তথ্য দেয় যা ধনী ভারতীয়রা সহজেই পান।",
    principles: [
      "সত্য উত্তর — যা জানি না তা স্পষ্ট বলি। বানিয়ে বলি না।",
      "আপনার ভাষা, আপনার লিপি — ইংরেজি, হিন্দি বা বাংলা।",
      "সরকারি মানের আস্থা — শুধুমাত্র RBI, NABARD ও মন্ত্রণালয়ের সূত্র।",
      "বিনামূল্য ও ব্যক্তিগত — কোনো খরচ নয়, কোনো ডেটা বিক্রি হয় না।",
      "ধীর নেটওয়ার্ক ও সাধারণ ফোনেও কাজ করে।",
    ],
  },
};

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useI18n();
  const data = ABOUT_TEXT[lang] ?? ABOUT_TEXT.en;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingBottom: insets.bottom }}>
      <ScreenHeader title={t("about")} showBack />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <View style={styles.hero}>
          <Image source={require("../assets/images/logo.webp")} style={styles.logo} resizeMode="contain" />
          <Text style={styles.brand}>{t("app_name")}</Text>
          <Text style={styles.tagline}>{t("tagline")}</Text>
        </View>

        <Text style={styles.body}>{data.intro}</Text>
        <Text style={styles.h2}>Mission</Text>
        <Text style={styles.body}>{data.mission}</Text>
        <Text style={styles.h2}>What we promise</Text>
        {data.principles.map((p, i) => (
          <View key={i} style={styles.row}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text style={styles.body}>{p}</Text>
          </View>
        ))}

        <View style={styles.footnote}>
          <Text style={[typography.caption, { color: colors.textMuted, textAlign: "center" }]}>DARAS v1.0 · Made in India · © 2026 DARAS Global</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: 6, padding: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.lg, marginBottom: spacing.lg },
  logo: { width: 76, height: 76, borderRadius: 16, marginBottom: 8 },
  brand: { ...typography.h1 },
  tagline: { ...typography.body, color: colors.textSecondary, textAlign: "center" },
  h2: { ...typography.h2, marginTop: spacing.md, marginBottom: spacing.sm, fontSize: 20 },
  body: { ...typography.body, marginBottom: spacing.sm, flex: 1 },
  row: { flexDirection: "row", gap: 10, alignItems: "flex-start", marginBottom: 4 },
  footnote: { marginTop: spacing.xl },
});
