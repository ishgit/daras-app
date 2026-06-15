import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { ScreenHeader } from "@/src/components/ScreenHeader";
import { useAuth } from "@/src/lib/auth";
import { useI18n } from "@/src/lib/i18n";
import { colors, radius, spacing, typography } from "@/src/lib/theme";

export default function RegisterScreen() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    if (!email || !password || !name) { setError(t("required")); return; }
    setLoading(true);
    const r = await signUp(email.trim().toLowerCase(), password, name.trim(), lang);
    setLoading(false);
    if (!r.ok) { setError(r.error ?? "Registration failed"); return; }
    router.replace("/(tabs)");
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScreenHeader title={t("register")} showBack />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }} keyboardShouldPersistTaps="handled">
        <View style={styles.heroCard}>
          <Ionicons name="person-add-outline" size={28} color={colors.accent} />
          <Text style={typography.h2}>{t("register")}</Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>{t("tagline")}</Text>
        </View>

        <View>
          <Text style={styles.label}>{t("name")}</Text>
          <TextInput testID="register-name" value={name} onChangeText={setName} style={styles.input} placeholder="Aarti Devi" placeholderTextColor={colors.textMuted} />
        </View>
        <View>
          <Text style={styles.label}>{t("email")}</Text>
          <TextInput testID="register-email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" style={styles.input} placeholder="you@example.com" placeholderTextColor={colors.textMuted} />
        </View>
        <View>
          <Text style={styles.label}>{t("password")}</Text>
          <TextInput testID="register-password" value={password} onChangeText={setPassword} secureTextEntry style={styles.input} placeholder="At least 6 characters" placeholderTextColor={colors.textMuted} />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable testID="register-submit" onPress={onSubmit} disabled={loading} style={({ pressed }) => [styles.primaryBtn, (pressed || loading) && { opacity: 0.7 }]}>
          {loading ? <ActivityIndicator color="#fff" /> : <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />}
          <Text style={styles.primaryBtnText}>{t("register")}</Text>
        </Pressable>

        <Pressable testID="register-guest" onPress={() => router.replace("/(tabs)")} style={styles.ghostBtn}>
          <Text style={styles.ghostBtnText}>{t("continue_guest")}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  heroCard: { alignItems: "center", gap: 8, padding: spacing.lg, backgroundColor: colors.surface, borderRadius: radius.lg },
  label: { fontSize: 14, color: colors.textSecondary, marginBottom: 6, fontWeight: "700" },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
    fontSize: 16,
    minHeight: 52,
    color: colors.primary,
  },
  error: { color: colors.error, fontWeight: "700" },
  primaryBtn: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 16,
    minHeight: 56,
    marginTop: spacing.sm,
  },
  primaryBtnText: { color: "#fff", fontWeight: "800", fontSize: 17 },
  ghostBtn: { alignItems: "center", paddingVertical: 16 },
  ghostBtnText: { color: colors.textSecondary, fontWeight: "700", fontSize: 15, textDecorationLine: "underline" },
});
