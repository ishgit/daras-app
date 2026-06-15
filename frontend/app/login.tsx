import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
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

export default function LoginScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    if (!email || !password) { setError(t("required")); return; }
    setLoading(true);
    const r = await signIn(email.trim().toLowerCase(), password);
    setLoading(false);
    if (!r.ok) { setError(r.error ?? "Login failed"); return; }
    router.replace("/(tabs)");
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScreenHeader title={t("login")} showBack />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }} keyboardShouldPersistTaps="handled">
        <View style={styles.heroCard}>
          <Ionicons name="lock-closed-outline" size={28} color={colors.accent} />
          <Text style={typography.h2}>{t("app_name")}</Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>{t("tagline")}</Text>
        </View>

        <Field label={t("email")}>
          <TextInput
            testID="login-email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
            placeholder="you@example.com"
            placeholderTextColor={colors.textMuted}
          />
        </Field>
        <Field label={t("password")}>
          <TextInput
            testID="login-password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor={colors.textMuted}
          />
        </Field>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable testID="login-submit" onPress={onSubmit} disabled={loading} style={({ pressed }) => [styles.primaryBtn, (pressed || loading) && { opacity: 0.7 }]}>
          {loading ? <ActivityIndicator color="#fff" /> : <Ionicons name="log-in-outline" size={22} color="#fff" />}
          <Text style={styles.primaryBtnText}>{t("login")}</Text>
        </Pressable>

        <Link href="/register" asChild>
          <Pressable testID="login-register-link" style={styles.outlineBtn}>
            <Ionicons name="person-add-outline" size={22} color={colors.accent} />
            <Text style={styles.outlineBtnText}>{t("register")}</Text>
          </Pressable>
        </Link>

        <Pressable testID="login-guest" onPress={() => router.replace("/(tabs)")} style={styles.ghostBtn}>
          <Text style={styles.ghostBtnText}>{t("continue_guest")}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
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
  outlineBtn: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    paddingVertical: 14,
    minHeight: 52,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  outlineBtnText: { color: colors.accent, fontWeight: "800", fontSize: 16 },
  ghostBtn: { alignItems: "center", paddingVertical: 16 },
  ghostBtnText: { color: colors.textSecondary, fontWeight: "700", fontSize: 15, textDecorationLine: "underline" },
});
