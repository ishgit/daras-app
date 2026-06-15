// DARAS design tokens — mirrors /app/design_guidelines.json so the JS side
// has a single source of truth without re-reading the JSON at runtime.

export const colors = {
  primary: "#0A1E4F",
  primaryLight: "#1A2340",
  accent: "#2E63F6",
  accentSoft: "#E3ECFE",
  background: "#F0F2F7",
  surface: "#F4F7FE",
  card: "#FFFFFF",
  success: "#138808",
  warning: "#F5A623",
  error: "#D32F2F",
  text: "#0A1E4F",
  textSecondary: "#4A5568",
  textMuted: "#718096",
  border: "#E2E8F0",
  divider: "#EDF2F7",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  pill: 999,
} as const;

export const typography = {
  h1: { fontSize: 28, fontWeight: "800" as const, lineHeight: 34, color: colors.primary, letterSpacing: 0.3 },
  h2: { fontSize: 24, fontWeight: "700" as const, lineHeight: 30, color: colors.primary },
  h3: { fontSize: 20, fontWeight: "700" as const, lineHeight: 26, color: colors.primaryLight },
  bodyLarge: { fontSize: 18, fontWeight: "400" as const, lineHeight: 26, color: colors.primaryLight },
  body: { fontSize: 16, fontWeight: "400" as const, lineHeight: 24, color: colors.primaryLight },
  caption: { fontSize: 14, fontWeight: "500" as const, lineHeight: 20, color: colors.textSecondary },
} as const;

export const shadow = {
  card: {
    shadowColor: "#0A1E4F",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
} as const;
