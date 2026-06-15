// DARAS i18n — three languages (en / hi / bn). Strings are kept inline for
// fast startup on low-end Android. Use ``useI18n()`` from a component:
//   const { t, lang, setLang } = useI18n();
//
// Persists the chosen language to AsyncStorage so it survives restarts.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { storage } from "@/src/utils/storage";

export type Lang = "en" | "hi" | "bn";

export const LANGUAGES: { code: Lang; label: string; native: string }[] = [
  { code: "en", label: "English", native: "English" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "bn", label: "Bengali", native: "বাংলা" },
];

type Dict = Record<string, { en: string; hi: string; bn: string }>;

export const STRINGS: Dict = {
  app_name: { en: "DARAS", hi: "दरस", bn: "দরস" },
  tagline: {
    en: "Your trusted financial friend",
    hi: "आपका भरोसेमंद वित्तीय मित्र",
    bn: "আপনার বিশ্বস্ত আর্থিক বন্ধু",
  },
  // Tabs
  tab_home: { en: "Home", hi: "मुख्य", bn: "হোম" },
  tab_learn: { en: "Learn", hi: "सीखें", bn: "শিখুন" },
  tab_schemes: { en: "Schemes", hi: "योजनाएँ", bn: "প্রকল্প" },
  tab_calculator: { en: "Calculator", hi: "कैलकुलेटर", bn: "ক্যালকুলেটর" },
  tab_chat: { en: "Ask DARAS", hi: "DARAS से पूछें", bn: "DARAS-কে জিজ্ঞাসা" },

  // Home
  home_greeting: { en: "Namaste 🙏", hi: "नमस्ते 🙏", bn: "নমস্কার 🙏" },
  home_intro: {
    en: "Learn about loans, schemes and your money rights — in your language.",
    hi: "ऋण, योजनाओं और अपने पैसे के अधिकारों के बारे में अपनी भाषा में जानें।",
    bn: "ঋণ, প্রকল্প এবং আপনার অর্থের অধিকার সম্পর্কে আপনার ভাষায় জানুন।",
  },
  home_calc_card: {
    en: "Check if a loan is safe for you",
    hi: "जानें कि कोई ऋण आपके लिए सुरक्षित है या नहीं",
    bn: "ঋণ আপনার জন্য নিরাপদ কিনা যাচাই করুন",
  },
  home_chat_card: {
    en: "Ask any money question",
    hi: "पैसे का कोई भी सवाल पूछें",
    bn: "অর্থ সংক্রান্ত যেকোনো প্রশ্ন করুন",
  },
  home_learn_card: {
    en: "Read short, simple guides",
    hi: "छोटे, सरल गाइड पढ़ें",
    bn: "ছোট, সরল গাইড পড়ুন",
  },
  home_schemes_card: {
    en: "Find government schemes for you",
    hi: "अपने लिए सरकारी योजनाएँ खोजें",
    bn: "আপনার জন্য সরকারি প্রকল্প খুঁজুন",
  },
  home_quick: { en: "Quick actions", hi: "त्वरित विकल्प", bn: "দ্রুত পদক্ষেপ" },

  // Learn / Schemes
  learn_title: { en: "Learn", hi: "सीखें", bn: "শিখুন" },
  schemes_title: { en: "Government Schemes", hi: "सरकारी योजनाएँ", bn: "সরকারি প্রকল্প" },
  read_more: { en: "Read more", hi: "और पढ़ें", bn: "আরও পড়ুন" },
  listen: { en: "Listen", hi: "सुनें", bn: "শুনুন" },
  stop: { en: "Stop", hi: "रोकें", bn: "বন্ধ করুন" },
  offline_saved: { en: "Saved offline", hi: "ऑफ़लाइन सहेजा गया", bn: "অফলাইনে সংরক্ষিত" },
  loading: { en: "Loading…", hi: "लोड हो रहा है…", bn: "লোড হচ্ছে…" },

  // Calculator
  calc_title: { en: "Loan Safety Calculator", hi: "ऋण सुरक्षा कैलकुलेटर", bn: "ঋণ নিরাপত্তা ক্যালকুলেটর" },
  calc_subtitle: {
    en: "We use your real income and expenses to check if a loan is safe.",
    hi: "हम आपकी असली आय और खर्च से जाँचते हैं कि ऋण सुरक्षित है या नहीं।",
    bn: "আমরা আপনার প্রকৃত আয় ও খরচ থেকে ঋণটি নিরাপদ কিনা যাচাই করি।",
  },
  income: { en: "Monthly income (₹)", hi: "मासिक आय (₹)", bn: "মাসিক আয় (₹)" },
  expenses: { en: "Monthly expenses (₹)", hi: "मासिक खर्च (₹)", bn: "মাসিক খরচ (₹)" },
  loan_amount: { en: "Loan amount (₹)", hi: "ऋण राशि (₹)", bn: "ঋণের পরিমাণ (₹)" },
  interest_rate: { en: "Interest rate (%/year)", hi: "ब्याज दर (%/वर्ष)", bn: "সুদের হার (%/বছর)" },
  tenure: { en: "Tenure (months)", hi: "अवधि (माह)", bn: "মেয়াদ (মাস)" },
  calc_run: { en: "Calculate", hi: "गणना करें", bn: "গণনা করুন" },
  calc_again: { en: "Calculate again", hi: "फिर से गणना करें", bn: "আবার গণনা করুন" },
  monthly_emi: { en: "Monthly EMI", hi: "मासिक EMI", bn: "মাসিক EMI" },
  total_interest: { en: "Total interest", hi: "कुल ब्याज", bn: "মোট সুদ" },
  total_payable: { en: "Total payable", hi: "कुल देय", bn: "মোট দেয়" },
  foir: { en: "FOIR", hi: "FOIR", bn: "FOIR" },
  dscr: { en: "DSCR", hi: "DSCR", bn: "DSCR" },
  max_safe: { en: "Max safe loan", hi: "अधिकतम सुरक्षित ऋण", bn: "সর্বোচ্চ নিরাপদ ঋণ" },
  status_green: { en: "Safe to take", hi: "लेना सुरक्षित है", bn: "নেওয়া নিরাপদ" },
  status_orange: { en: "Risky — be careful", hi: "जोखिम भरा — सावधान रहें", bn: "ঝুঁকিপূর্ণ — সাবধান" },
  status_red: { en: "Do NOT take", hi: "ऋण न लें", bn: "ঋণ নেবেন না" },

  // Chat
  chat_placeholder: {
    en: "Ask a question — in any language",
    hi: "अपनी भाषा में सवाल पूछें",
    bn: "আপনার ভাষায় প্রশ্ন করুন",
  },
  chat_send: { en: "Send", hi: "भेजें", bn: "পাঠান" },
  chat_welcome: {
    en: "Hello! I am DARAS. Ask me about loans, EMI, schemes or your money rights.",
    hi: "नमस्ते! मैं DARAS हूँ। ऋण, EMI, योजनाओं या पैसे के अधिकारों के बारे में पूछें।",
    bn: "নমস্কার! আমি DARAS। ঋণ, EMI, প্রকল্প বা অর্থের অধিকার সম্পর্কে জিজ্ঞাসা করুন।",
  },

  // Auth / About / Privacy
  login: { en: "Sign in", hi: "साइन इन", bn: "সাইন ইন" },
  register: { en: "Create account", hi: "खाता बनाएँ", bn: "অ্যাকাউন্ট তৈরি" },
  email: { en: "Email", hi: "ईमेल", bn: "ইমেল" },
  password: { en: "Password", hi: "पासवर्ड", bn: "পাসওয়ার্ড" },
  name: { en: "Your name", hi: "आपका नाम", bn: "আপনার নাম" },
  continue_guest: { en: "Continue as guest", hi: "अतिथि के रूप में जारी रखें", bn: "অতিথি হিসাবে চালিয়ে যান" },
  logout: { en: "Sign out", hi: "साइन आउट", bn: "সাইন আউট" },
  about: { en: "About DARAS", hi: "DARAS के बारे में", bn: "DARAS সম্পর্কে" },
  privacy: { en: "Privacy", hi: "गोपनीयता", bn: "গোপনীয়তা" },
  settings: { en: "Settings", hi: "सेटिंग्स", bn: "সেটিংস" },
  language: { en: "Language", hi: "भाषा", bn: "ভাষা" },

  // Errors / Empty
  empty_chat: { en: "Your conversation starts here.", hi: "आपकी बातचीत यहाँ से शुरू होगी।", bn: "আপনার কথোপকথন এখানে শুরু হবে।" },
  network_error: { en: "Network problem. Please try again.", hi: "नेटवर्क समस्या। कृपया पुनः प्रयास करें।", bn: "নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।" },
  required: { en: "Required", hi: "ज़रूरी", bn: "প্রয়োজনীয়" },
  category_filter: { en: "Filter by category", hi: "श्रेणी से छाँटें", bn: "বিভাগ অনুযায়ী ফিল্টার" },
};

type I18nCtx = {
  lang: Lang;
  setLang: (l: Lang) => Promise<void>;
  t: (key: keyof typeof STRINGS, fallback?: string) => string;
};

const Ctx = createContext<I18nCtx | null>(null);
const STORAGE_KEY = "daras.lang";

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("hi");

  useEffect(() => {
    (async () => {
      const stored = await storage.getItem<string>(STORAGE_KEY, "hi");
      if (stored === "en" || stored === "hi" || stored === "bn") {
        setLangState(stored);
      }
    })();
  }, []);

  const setLang = useCallback(async (l: Lang) => {
    setLangState(l);
    await storage.setItem(STORAGE_KEY, l);
  }, []);

  const t = useCallback(
    (key: keyof typeof STRINGS, fallback?: string) => {
      const entry = STRINGS[key];
      if (!entry) return fallback ?? String(key);
      return entry[lang] || entry.en || fallback || String(key);
    },
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18nCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
