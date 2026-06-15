// Bottom tabs — 5 destinations sized for one-handed use on low-end Android.

import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useI18n } from "@/src/lib/i18n";
import { colors } from "@/src/lib/theme";

function TabLabel({ children, focused }: { children: React.ReactNode; focused: boolean }) {
  return (
    <Text numberOfLines={1} style={[styles.tabLabel, focused && styles.tabLabelActive]}>
      {children}
    </Text>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.divider,
          borderTopWidth: 1,
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom + (Platform.OS === "ios" ? 0 : 6),
          paddingTop: 6,
        },
        tabBarItemStyle: { gap: 2 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarLabel: ({ focused }) => <TabLabel focused={focused}>{t("tab_home")}</TabLabel>,
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
          tabBarTestID: "tab-home",
        }}
      />
      <Tabs.Screen
        name="learn"
        options={{
          tabBarLabel: ({ focused }) => <TabLabel focused={focused}>{t("tab_learn")}</TabLabel>,
          tabBarIcon: ({ color, size }) => <Ionicons name="book-outline" size={size} color={color} />,
          tabBarTestID: "tab-learn",
        }}
      />
      <Tabs.Screen
        name="schemes"
        options={{
          tabBarLabel: ({ focused }) => <TabLabel focused={focused}>{t("tab_schemes")}</TabLabel>,
          tabBarIcon: ({ color, size }) => <Ionicons name="ribbon-outline" size={size} color={color} />,
          tabBarTestID: "tab-schemes",
        }}
      />
      <Tabs.Screen
        name="calculator"
        options={{
          tabBarLabel: ({ focused }) => <TabLabel focused={focused}>{t("tab_calculator")}</TabLabel>,
          tabBarIcon: ({ color, size }) => <Ionicons name="calculator-outline" size={size} color={color} />,
          tabBarTestID: "tab-calculator",
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          tabBarLabel: ({ focused }) => <TabLabel focused={focused}>{t("tab_chat")}</TabLabel>,
          tabBarIcon: ({ color, size }) => (
            <View>
              <Ionicons name="chatbubbles-outline" size={size} color={color} />
            </View>
          ),
          tabBarTestID: "tab-chat",
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabLabel: { fontSize: 11, fontWeight: "600", color: colors.textSecondary, textAlign: "center" },
  tabLabelActive: { color: colors.accent, fontWeight: "800" },
});
