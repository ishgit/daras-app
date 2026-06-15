import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenHeader } from "@/src/components/ScreenHeader";
import { useI18n, type Lang } from "@/src/lib/i18n";
import { colors, radius, spacing, typography } from "@/src/lib/theme";

const PRIVACY: Record<Lang, { sections: { title: string; body: string }[] }> = {
  en: {
    sections: [
      {
        title: "What we collect",
        body:
          "If you create an account, we store your email, your chosen display name and your preferred language. If you use the calculator or chatbot as a guest we keep an anonymous record of the question and answer so we can improve answer quality.",
      },
      {
        title: "What we never sell",
        body:
          "Your data is never sold to a third party, never shared for advertising, and never combined with credit bureau records. Period.",
      },
      {
        title: "AI chat content",
        body:
          "Chat questions are sent to Google Gemini through our server. The Gemini API key stays on our server — your phone never sees it. We log only the question and the final answer; we never log device identifiers or location.",
      },
      {
        title: "Your rights",
        body:
          "You can sign out at any time, ask us to delete your account, or use DARAS entirely as a guest with no account at all.",
      },
      {
        title: "Contact",
        body: "For any privacy concern, write to privacy@daras.in",
      },
    ],
  },
  hi: {
    sections: [
      {
        title: "हम क्या इकट्ठा करते हैं",
        body:
          "अगर आप खाता बनाते हैं, तो हम आपका ईमेल, चुना हुआ नाम और भाषा रखते हैं। यदि आप कैलकुलेटर या चैटबोट को अतिथि के रूप में उपयोग करते हैं तो उत्तर सुधारने के लिए हम सवाल और जवाब का गुमनाम रिकॉर्ड रखते हैं।",
      },
      {
        title: "हम कभी क्या नहीं बेचते",
        body: "आपका डेटा कभी किसी तीसरे पक्ष को नहीं बेचा जाता, विज्ञापन के लिए साझा नहीं किया जाता, और क्रेडिट ब्यूरो रिकॉर्ड से नहीं जोड़ा जाता।",
      },
      {
        title: "AI चैट सामग्री",
        body:
          "चैट के सवाल हमारे सर्वर के माध्यम से Google Gemini को भेजे जाते हैं। Gemini API कुंजी केवल सर्वर पर रहती है — आपके फ़ोन पर कभी नहीं।",
      },
      {
        title: "आपके अधिकार",
        body: "आप कभी भी साइन आउट कर सकते हैं, खाता हटाने के लिए कह सकते हैं, या बिना खाते के अतिथि के रूप में DARAS उपयोग कर सकते हैं।",
      },
      { title: "संपर्क", body: "किसी भी गोपनीयता संबंधी चिंता के लिए privacy@daras.in पर लिखें।" },
    ],
  },
  bn: {
    sections: [
      {
        title: "আমরা কী সংগ্রহ করি",
        body:
          "অ্যাকাউন্ট তৈরি করলে আমরা আপনার ইমেল, প্রদর্শিত নাম ও ভাষা সংরক্ষণ করি। অতিথি হিসাবে ব্যবহার করলে শুধু প্রশ্ন ও উত্তরের নামহীন রেকর্ড রাখি।",
      },
      {
        title: "আমরা কখনো বিক্রি করি না",
        body: "আপনার তথ্য কোনো তৃতীয় পক্ষকে বিক্রি করা হয় না, বিজ্ঞাপনের জন্য শেয়ার হয় না।",
      },
      {
        title: "AI চ্যাট কনটেন্ট",
        body: "চ্যাট প্রশ্ন আমাদের সার্ভারের মাধ্যমে Google Gemini-তে যায়। Gemini API কী শুধু সার্ভারে থাকে — ফোনে কখনই নয়।",
      },
      {
        title: "আপনার অধিকার",
        body: "যে কোনো সময় সাইন আউট, অ্যাকাউন্ট মুছে ফেলার অনুরোধ, বা অতিথি হিসেবে DARAS ব্যবহার করতে পারেন।",
      },
      { title: "যোগাযোগ", body: "যে কোনো গোপনীয়তা সংক্রান্ত উদ্বেগের জন্য privacy@daras.in -এ লিখুন।" },
    ],
  },
};

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useI18n();
  const data = PRIVACY[lang] ?? PRIVACY.en;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingBottom: insets.bottom }}>
      <ScreenHeader title={t("privacy")} showBack />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <Text style={[typography.h2, { marginBottom: spacing.md }]}>{t("privacy")}</Text>
        {data.sections.map((s, i) => (
          <View key={i} style={styles.section}>
            <Text style={styles.sectionTitle}>{s.title}</Text>
            <Text style={styles.sectionBody}>{s.body}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  sectionTitle: { ...typography.h3, fontSize: 17, marginBottom: 6 },
  sectionBody: { ...typography.body, color: colors.textSecondary },
});
