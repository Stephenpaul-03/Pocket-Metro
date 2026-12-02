import React from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import * as NavigationBar from "expo-navigation-bar";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "react-native-reanimated";
import { ToastProvider } from "@/components/toast/ToastProvider";
import { TabBarProvider } from "@/components/tabbar/TabBarContext";
import { AppThemeProvider, useAppTheme } from "@/hooks/use-app-theme";
import { ThemeModeProvider, useThemeMode } from "@/hooks/use-theme-mode";
import { InterfacePreferencesProvider, useInterfacePreferences } from "@/hooks/use-interface-preferences";
import { AppNavigator } from "@/navigation/AppNavigator";
import { getPaperTheme, getNavigationTheme } from "@/theme";
import { useAppFonts } from "@/theme/typography";

void SplashScreen.preventAutoHideAsync().catch(() => {});
function AppContent() {
  const [fontsLoaded, fontError] = useAppFonts();
  const { mode, isHydrated: modeReady } = useThemeMode();
  const { themeId, trueBlack, isHydrated: themeReady } = useAppTheme();
  const { isHydrated: interfaceReady } = useInterfacePreferences();
  const theme = React.useMemo(() => {
    return getPaperTheme({ mode, themeId, trueBlack });
  }, [mode, themeId, trueBlack]);
  const ready = (fontsLoaded || Boolean(fontError)) && modeReady && themeReady && interfaceReady;
  React.useEffect(() => { if (ready) void SplashScreen.hideAsync(); }, [ready]);
  React.useEffect(() => {
    if (Platform.OS === "android") void NavigationBar.setButtonStyleAsync(theme.dark ? "light" : "dark").catch(() => {});
  }, [theme.dark]);
  return <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.colors.background }}>
    <SafeAreaProvider><KeyboardProvider><PaperProvider theme={theme}>
      {ready ? <NavigationContainer theme={getNavigationTheme(theme)}>
        <ToastProvider><TabBarProvider><AppNavigator /></TabBarProvider></ToastProvider>
      </NavigationContainer> : <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={theme.colors.primary} /></View>}
      <StatusBar style={theme.dark ? "light" : "dark"} />
    </PaperProvider></KeyboardProvider></SafeAreaProvider>
  </GestureHandlerRootView>;
}
export default function App() {
  return <ThemeModeProvider><AppThemeProvider><InterfacePreferencesProvider><AppContent /></InterfacePreferencesProvider></AppThemeProvider></ThemeModeProvider>;
}
