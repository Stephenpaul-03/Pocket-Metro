import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "react-native-paper";
import { useMotionEnabled } from "@/components/animations/Motion";
import { MainScreen } from "@/src/screens/MainScreen";
import { SettingsScreen } from "@/src/settings/SettingsScreen";
import type { RootParamList } from "./types";
const Stack = createNativeStackNavigator<RootParamList>();
export function AppNavigator({ onInitialLayout, launchRevealed }: { onInitialLayout: () => void; launchRevealed: boolean }) {
  const theme = useTheme();
  const motion = useMotionEnabled();
  return <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background }, animation: motion ? "slide_from_right" : "none" }}>
    <Stack.Screen name="Main">{() => <MainScreen onInitialLayout={onInitialLayout} launchRevealed={launchRevealed} />}</Stack.Screen>
    <Stack.Screen name="Settings" component={SettingsScreen} />
  </Stack.Navigator>;
}
