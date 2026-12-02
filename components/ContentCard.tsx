import React from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { useTheme } from "react-native-paper";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
export function ContentCard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme<ExtendedMD3Theme>();
  return <View style={[{ padding: 22, gap: 14, borderRadius: theme.expressive ? 28 : 20, backgroundColor: theme.colors.surface,
    borderWidth: theme.expressive ? 0 : 0.5, borderColor: theme.colors.outlineVariant }, style]}>{children}</View>;
}
