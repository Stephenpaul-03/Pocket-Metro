import React from "react";
import { View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppBar } from "@/components/layout/AppBar";
import type { RootParamList } from "@/navigation/types";
import { HomeScreen } from "./HomeScreen";

export function MainScreen({ onInitialLayout, launchRevealed }: { onInitialLayout: () => void; launchRevealed: boolean }) {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const insets = useSafeAreaInsets();
  return (
    <View onLayout={onInitialLayout} style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}>
      <AppBar title="Pocket Metro" onSettingsPress={() => navigation.navigate("Settings")} />
      <HomeScreen launchRevealed={launchRevealed} />
    </View>
  );
}
