import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";

export function AppBar({ title, onSettingsPress }: { title: string; onSettingsPress: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Text variant="titleLarge" accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.primary }]}>{title}</Text>
      <Pressable onPress={onSettingsPress} accessibilityRole="button" accessibilityLabel="Open settings" hitSlop={8}
        style={({ pressed }) => [styles.settings, pressed && { opacity: 0.6 }]}>
        <Icon name="cog-outline" size={22} color={colors.onSurface} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  settings: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { flex: 1 },
});
