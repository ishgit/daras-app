// Calculator tab — collects income/expenses/loan details, calls /api/calculator/run
// (which routes to the EXACT formulas in calculator.py), and renders a
// traffic-light result card with an optional TTS readout.

import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguagePill } from "@/src/components/LanguagePill";
import { TTSButton } from "@/src/components/TTSButton";
import { CalcOutput, api } from "@/src/lib/api";
import { useI18n } from "@/src/lib/i18n";
import { colors, radius, shadow, spacing, typography } from "@/src/lib/theme";

type FieldKey = "income" | "expenses" | "loan_amount" | "interest_rate" | "tenure_months";

const fmtINR = (n: number) =>
  "₹" + (n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });

export default function CalculatorScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useI18n();
  const [values, setValues] = useState<Record<FieldKey, string>>({
    income: "15000",
    expenses: "8000",
    loan_amount: "30000",
    interest_rate: "12",
    tenure_months: "24",
  });
  const [result, setResult] = useState<CalcOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fields: { key: FieldKey; label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }[] = [
    { key: "income", label: t("income"), icon: "cash-outline" },
    { key: "expenses", label: t("expenses"), icon: "wallet-outline" },
    { key: "loan_amount", label: t("loan_amount"), icon: "card-outline" },
    { key: "interest_rate", label: t("interest_rate"), icon: "trending-up-outline" },
    { key: "tenure_months", label: t("tenure"), icon: "calendar-outline" },
  ];

  const onCalc = async () => {
    setError(null);
    setLoading(true);
    const r = await api.calculate({
      income: parseFloat(values.income) || 0,
      expenses: parseFloat(values.expenses) || 0,
      loan_amount: parseFloat(values.loan_amount) || 0,
      interest_rate: parseFloat(values.interest_rate) || 0,
      tenure_months: parseInt(values.tenure_months, 10) || 0,
    });
    setLoading(false);
    if (r.ok) setResult(r.data);
    else setError(r.error || t("network_error"));
  };

  const reset = () => { setResult(null); setError(null); };

  const statusInfo = useMemo(() => {
    if (!result) return null;
    const s = result.result.status;
    const map = {
      green: { color: colors.success, bg: "#E8F5E9", icon: "checkmark-circle" as const, label: t("status_green") },
      orange: { color: colors.warning, bg: "#FFF4E0", icon: "warning" as const, label: t("status_orange") },
      red: { color: colors.error, bg: "#FFEBEE", icon: "close-circle" as const, label: t("status_red") },
    };
    return map[s];
  }, [result, t]);

  const message = result
    ? (lang === "hi" ? result.result.message_hi : lang === "bn" ? result.result.message_bn : result.result.message_en)
    : "";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.screen, { paddingTop: insets.top }]} testID="calculator-screen">
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t("calc_title")}</Text>
          <LanguagePill />
        </View>

        <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
          <View style={styles.intro}>
            <Ionicons name="bulb-outline" size={22} color={colors.accent} />
            <Text style={styles.introText}>{t("calc_subtitle")}</Text>
          </View>

          {!result ? (
            <View style={styles.formCard}>
              {fields.map((f) => (
                <View key={f.key} style={styles.fieldRow}>
                  <View style={styles.fieldLabelRow}>
                    <Ionicons name={f.icon} size={18} color={colors.accent} />
                    <Text style={styles.fieldLabel}>{f.label}</Text>
                  </View>
                  <TextInput
                    testID={`calc-input-${f.key}`}
                    value={values[f.key]}
                    onChangeText={(v) => setValues((s) => ({ ...s, [f.key]: v.replace(/[^0-9.]/g, "") }))}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                  />
                </View>
              ))}

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Pressable testID="calc-submit" onPress={onCalc} disabled={loading} style={({ pressed }) => [styles.primaryBtn, (pressed || loading) && { opacity: 0.7 }]}>
                {loading ? <ActivityIndicator color="#fff" /> : <Ionicons name="calculator" size={22} color="#fff" />}
                <Text style={styles.primaryBtnText}>{t("calc_run")}</Text>
              </Pressable>
            </View>
          ) : (
            <View testID="calc-result">
              {/* Status header */}
              {statusInfo ? (
                <View style={[styles.statusCard, { backgroundColor: statusInfo.bg, borderColor: statusInfo.color }]}>
                  <View style={[styles.statusIcon, { backgroundColor: statusInfo.color }]}>
                    <Ionicons name={statusInfo.icon} size={28} color="#fff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.statusLabel, { color: statusInfo.color }]}>{statusInfo.label}</Text>
                    <Text style={styles.statusMessage}>{message}</Text>
                  </View>
                </View>
              ) : null}

              <View style={{ alignItems: "flex-start", marginBottom: spacing.md }}>
                <TTSButton text={message} />
              </View>

              {/* Key metrics */}
              <View style={styles.metricsGrid}>
                <Metric label={t("monthly_emi")} value={fmtINR(result.result.emi)} />
                <Metric label={t("total_interest")} value={fmtINR(result.result.total_interest)} />
                <Metric label={t("total_payable")} value={fmtINR(result.result.total_payable)} />
                <Metric label={t("max_safe")} value={fmtINR(result.result.max_safe_loan)} />
                <Metric label={t("foir")} value={`${result.result.foir}%`} />
                <Metric label={t("dscr")} value={`${result.result.dscr}`} />
              </View>

              <Pressable testID="calc-reset" onPress={reset} style={({ pressed }) => [styles.outlineBtn, pressed && { opacity: 0.7 }]}>
                <Ionicons name="refresh" size={20} color={colors.accent} />
                <Text style={styles.outlineBtnText}>{t("calc_again")}</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metricCell}>
      <Text style={styles.metricLabel} numberOfLines={2}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1}>{value}</Text>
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

  intro: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    alignItems: "center",
  },
  introText: { flex: 1, color: colors.primary, fontSize: 14, lineHeight: 20 },

  formCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  fieldRow: { marginBottom: spacing.md },
  fieldLabelRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  fieldLabel: { fontWeight: "700", color: colors.primary, fontSize: 15 },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
    fontSize: 18,
    minHeight: 52,
    color: colors.primary,
  },
  errorText: { color: colors.error, marginBottom: 12, fontWeight: "600" },

  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 16,
    paddingHorizontal: 24,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  primaryBtnText: { color: "#fff", fontSize: 18, fontWeight: "800" },
  outlineBtn: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 14,
    marginTop: spacing.md,
  },
  outlineBtnText: { color: colors.accent, fontSize: 16, fontWeight: "800" },

  statusCard: {
    flexDirection: "row",
    gap: 16,
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    marginBottom: spacing.md,
  },
  statusIcon: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  statusLabel: { fontSize: 20, fontWeight: "800", marginBottom: 6 },
  statusMessage: { fontSize: 15, color: colors.primary, lineHeight: 22 },

  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metricCell: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricLabel: { color: colors.textSecondary, fontSize: 13, marginBottom: 6, fontWeight: "600" },
  metricValue: { color: colors.primary, fontSize: 20, fontWeight: "800" },
});
