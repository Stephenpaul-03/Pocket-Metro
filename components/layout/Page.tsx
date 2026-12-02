import React from "react";
import { ScrollView, View } from "react-native";
import { useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTabletLandscape } from "@/hooks/use-tablet-landscape";
export function Page({ children, bottomSpace = true }: { children: React.ReactNode; bottomSpace?: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const rail = useTabletLandscape();
  return <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }} keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + (bottomSpace && !rail ? 104 : 32), paddingLeft: rail ? 0 : insets.left, paddingRight: rail ? 0 : insets.right }}>
    <View style={{ width: "100%", maxWidth: 1180, alignSelf: "center", paddingHorizontal: 20, paddingTop: 14, gap: 20 }}>{children}</View>
  </ScrollView>;
}
