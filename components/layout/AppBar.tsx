import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { Text, useTheme } from "react-native-paper";
import { typography } from "@/theme/typography";

export function AppBar({ title, onSettingsPress, right }: {
  title: string;
  onSettingsPress: () => void;
  right?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Pressable onPress={onSettingsPress} accessibilityRole="button" accessibilityLabel="Open settings" hitSlop={8}
        style={({ pressed }) => [styles.settings, pressed && { opacity: 0.6 }]}>
        <Icon name="cog-outline" size={22} color={colors.onSurface} />
      </Pressable>
      <View pointerEvents="none" style={styles.titleSlot}>
        <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.primary }]}>{title}</Text>
      </View>
      {right ? <View style={styles.rightSlot}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 },
  settings: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  titleSlot: { position: "absolute", left: 64, right: 64, alignItems: "center" },
  title: { ...typography.editorial.sectionLabel, fontSize: 24, lineHeight: 24, letterSpacing: 0.6 },
  rightSlot: { minWidth: 44, alignItems: "flex-end", justifyContent: "center" },
});
