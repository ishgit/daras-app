// Chat tab — RAG-grounded assistant. Renders message bubbles, parses
// [[OPTIONS: a | b | c]] tags into tappable chips, and offers TTS on every
// assistant message.

import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguagePill } from "@/src/components/LanguagePill";
import { TTSButton } from "@/src/components/TTSButton";
import { api } from "@/src/lib/api";
import { useI18n } from "@/src/lib/i18n";
import { colors, radius, spacing, typography } from "@/src/lib/theme";

type Msg = { id: string; role: "user" | "assistant"; text: string; options?: string[] };

const OPTIONS_RE = /\[\[OPTIONS:([^\]]+)\]\]/i;

function parseOptions(text: string): { clean: string; options: string[] } {
  const m = text.match(OPTIONS_RE);
  if (!m) return { clean: text, options: [] };
  const opts = m[1].split("|").map((s) => s.trim()).filter(Boolean).slice(0, 5);
  return { clean: text.replace(OPTIONS_RE, "").trim(), options: opts };
}

export default function ChatScreen() {
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const listRef = useRef<FlatList<Msg>>(null);

  // Seed with a welcome message that updates with the active language.
  useEffect(() => {
    setMessages((prev) => {
      const welcome: Msg = { id: "welcome", role: "assistant", text: t("chat_welcome") };
      if (prev.length === 0) return [welcome];
      const out = [...prev];
      out[0] = welcome;
      return out;
    });
  }, [t, lang]);

  const send = useCallback(async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || sending) return;
    setInput("");
    const userMsg: Msg = { id: `u-${Date.now()}`, role: "user", text };
    setMessages((m) => [...m, userMsg]);
    setSending(true);

    // Build history payload (skip the welcome card).
    const history = messages.filter((m) => m.id !== "welcome").map((m) => ({ role: m.role, text: m.text }));

    const r = await api.chat({ question: text, language: lang, session_id: sessionId, history });
    setSending(false);
    if (r.ok) {
      setSessionId(r.data.session_id);
      const { clean, options } = parseOptions(r.data.answer);
      setMessages((m) => [...m, { id: `a-${Date.now()}`, role: "assistant", text: clean, options }]);
    } else {
      setMessages((m) => [...m, { id: `e-${Date.now()}`, role: "assistant", text: t("network_error") }]);
    }
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  }, [input, sending, messages, lang, sessionId, t]);

  const renderMessage = ({ item }: { item: Msg }) => {
    if (item.role === "user") {
      return (
        <View style={styles.userRow} testID={`msg-user-${item.id}`}>
          <View style={styles.userBubble}>
            <Text style={styles.userText}>{item.text}</Text>
          </View>
        </View>
      );
    }
    return (
      <View style={styles.botRow} testID={`msg-bot-${item.id}`}>
        <View style={styles.avatar}>
          <Ionicons name="sparkles" size={16} color={colors.accent} />
        </View>
        <View style={styles.botColumn}>
          <View style={styles.botBubble}>
            <Text style={styles.botText}>{item.text}</Text>
          </View>
          <View style={styles.botMeta}>
            <TTSButton text={item.text} compact />
          </View>
          {item.options && item.options.length > 0 ? (
            <View style={styles.optionsWrap}>
              {item.options.map((opt, i) => (
                <Pressable
                  key={`${item.id}-opt-${i}`}
                  testID={`msg-option-${item.id}-${i}`}
                  onPress={() => send(opt)}
                  style={({ pressed }) => [styles.optChip, pressed && { opacity: 0.7 }]}
                >
                  <Text style={styles.optChipText}>{opt}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.screen, { paddingTop: insets.top }]} testID="chat-screen">
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t("tab_chat")}</Text>
          <LanguagePill />
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={renderMessage}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: spacing.lg }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={<Text style={styles.empty}>{t("empty_chat")}</Text>}
        />

        <View style={[styles.composer, { paddingBottom: Math.max(spacing.sm, insets.bottom) }]}>
          <TextInput
            testID="chat-input"
            value={input}
            onChangeText={setInput}
            placeholder={t("chat_placeholder")}
            placeholderTextColor={colors.textMuted}
            style={styles.composerInput}
            multiline
            maxLength={2000}
            returnKeyType="send"
            onSubmitEditing={() => send()}
            blurOnSubmit
          />
          <Pressable
            testID="chat-send"
            onPress={() => send()}
            disabled={!input.trim() || sending}
            style={({ pressed }) => [styles.sendBtn, (!input.trim() || sending) && { opacity: 0.5 }, pressed && { opacity: 0.7 }]}
          >
            {sending ? <ActivityIndicator color="#fff" /> : <Ionicons name="send" size={22} color="#fff" />}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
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
  headerTitle: { ...typography.h1, fontSize: 24 },
  empty: { textAlign: "center", color: colors.textSecondary, marginTop: spacing.xl },

  userRow: { alignItems: "flex-end" },
  userBubble: {
    backgroundColor: colors.accent,
    borderRadius: 18,
    borderBottomRightRadius: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
    maxWidth: "85%",
  },
  userText: { color: "#fff", fontSize: 16, lineHeight: 22 },

  botRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  botColumn: { flex: 1 },
  botBubble: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: "92%",
  },
  botText: { color: colors.primary, fontSize: 16, lineHeight: 24 },
  botMeta: { marginTop: 6 },
  optionsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  optChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.card,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.accent,
    minHeight: 40,
    justifyContent: "center",
  },
  optChipText: { color: colors.accent, fontWeight: "700", fontSize: 14 },

  composer: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    backgroundColor: colors.card,
    alignItems: "flex-end",
  },
  composerInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 12 : 8,
    minHeight: 48,
    maxHeight: 140,
    fontSize: 16,
    color: colors.primary,
  },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
});
