// Thin API client. All requests go through EXPO_PUBLIC_BACKEND_URL + /api.
// Errors are surfaced as { ok: false, error } so callers don't have to
// remember to wrap fetch in try/catch.

import { storage } from "@/src/utils/storage";

const BASE = (process.env.EXPO_PUBLIC_BACKEND_URL || "").replace(/\/$/, "");
const ROOT = BASE ? `${BASE}/api` : "/api";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

async function authHeader(): Promise<Record<string, string>> {
  const token = await storage.secureGet<string>("daras.token", "");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(init.headers as Record<string, string> | undefined),
      ...(await authHeader()),
    };
    const res = await fetch(`${ROOT}${path}`, { ...init, headers });
    const text = await res.text();
    const body = text ? JSON.parse(text) : {};
    if (!res.ok) {
      return { ok: false, status: res.status, error: body?.detail || body?.error || res.statusText };
    }
    return { ok: true, data: body as T };
  } catch (e: unknown) {
    return { ok: false, status: 0, error: e instanceof Error ? e.message : "Network error" };
  }
}

// ---------------------------------------------------------------------------
// Endpoint helpers
// ---------------------------------------------------------------------------
export const api = {
  // auth
  register: (body: { email: string; password: string; name: string; language: string }) =>
    request<{ token: string; user: PublicUser }>("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: PublicUser }>("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  me: () => request<{ user: PublicUser }>("/auth/me"),

  // content
  learn: (language: string) => request<{ items: ContentCard[] }>(`/learn?language=${language}`),
  learnDetail: (slug: string, language: string) => request<ContentDetail>(`/learn/${slug}?language=${language}`),
  schemes: (language: string, category = "all") =>
    request<{ items: ContentCard[] }>(`/schemes?language=${language}&category=${category}`),
  schemeDetail: (slug: string, language: string) => request<ContentDetail>(`/schemes/${slug}?language=${language}`),
  categories: () => request<{ categories: { id: string; label: Record<string, string> }[] }>("/categories"),

  // calculator
  calculate: (body: CalcInput) => request<CalcOutput>("/calculator/run", { method: "POST", body: JSON.stringify(body) }),

  // chat
  chat: (body: { question: string; language: string; session_id?: string; history?: ChatTurn[] }) =>
    request<{ answer: string; language: string; session_id: string; sources: ChatSource[]; rag_used: boolean }>(
      "/chat",
      { method: "POST", body: JSON.stringify(body) }
    ),
};

// ---------------------------------------------------------------------------
// Types shared with the rest of the app
// ---------------------------------------------------------------------------
export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: string;
  language: string;
}
export interface ContentCard {
  slug: string;
  title: string;
  summary: string;
  icon: string;
  color: string;
  category?: string;
  excerpt?: string;
}
export interface ContentDetail extends ContentCard {
  body: string;
  language_resolved: string;
}
export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}
export interface ChatSource {
  topic: string;
  lang: string;
  title: string;
  score: number;
}
export interface CalcInput {
  income: number;
  expenses: number;
  loan_amount: number;
  interest_rate: number;
  tenure_months: number;
}
export interface CalcOutput {
  result: {
    income: number;
    expenses_total: number;
    loan_amount: number;
    emi_principal: number;
    interest_rate: number;
    tenure_months: number;
    monthly_savings: number;
    emi: number;
    after_emi_savings: number;
    total_interest: number;
    monthly_interest: number;
    total_payable: number;
    lti_ratio: number;
    foir: number;
    dscr: number;
    max_safe_loan: number;
    status: "green" | "orange" | "red";
    conclusion: string;
    message_en: string;
    message_hi: string;
    message_bn: string;
  };
  summary: Record<string, number | unknown>;
  affordability: { gates: unknown[]; all_ok: boolean; savings_after_all_payments: number };
  kul_jama: number;
  cross_check: number;
}
