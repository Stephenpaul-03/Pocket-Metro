import React from "react";
import { Platform, StyleSheet, Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import * as NavigationBar from "expo-navigation-bar";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Animated, { FadeOut, ReduceMotion } from "react-native-reanimated";
import { PocketMetroLogo } from "@/components/PocketMetroLogo";
import { appIdentity } from "@/src/config/app";
import { ToastProvider } from "@/components/toast/ToastProvider";
import { AppThemeProvider, useAppTheme } from "@/hooks/use-app-theme";
import { ThemeModeProvider, useThemeMode } from "@/hooks/use-theme-mode";
import { AppNavigator } from "@/navigation/AppNavigator";
import { getPaperTheme, getNavigationTheme } from "@/theme";
import { useAppFonts } from "@/theme/typography";

void SplashScreen.preventAutoHideAsync().catch(() => {});
function AppContent() {
  const [fontsLoaded, fontError] = useAppFonts();
  const { mode, isHydrated: modeReady } = useThemeMode();
  const { themeId, trueBlack, isHydrated: themeReady } = useAppTheme();
  const theme = React.useMemo(() => {
    return getPaperTheme({ mode, themeId, trueBlack });
  }, [mode, themeId, trueBlack]);
  const ready = (fontsLoaded || Boolean(fontError)) && modeReady && themeReady;
  const [showSplash, setShowSplash] = React.useState(true);
  const hideNativeSplash = React.useCallback(() => { void SplashScreen.hideAsync().catch(() => {}); }, []);
  React.useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => setShowSplash(false), 320);
    return () => clearTimeout(timer);
  }, [ready]);
  React.useEffect(() => {
    if (Platform.OS === "android") void NavigationBar.setButtonStyleAsync(theme.dark ? "light" : "dark").catch(() => {});
  }, [theme.dark]);
  return <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.colors.background }}>
    <SafeAreaProvider><KeyboardProvider><PaperProvider theme={theme}>
      {ready ? <NavigationContainer theme={getNavigationTheme(theme)}>
        <ToastProvider><AppNavigator /></ToastProvider>
      </NavigationContainer> : null}
      {showSplash ? <Animated.View onLayout={hideNativeSplash}
        exiting={FadeOut.duration(180).reduceMotion(ReduceMotion.System)} style={styles.splash}>
        <PocketMetroLogo size={116} light />
        <Text accessibilityRole="header" style={styles.splashTitle}>{appIdentity.name}</Text>
      </Animated.View> : null}
      <StatusBar style={showSplash || theme.dark ? "light" : "dark"} />
    </PaperProvider></KeyboardProvider></SafeAreaProvider>
  </GestureHandlerRootView>;
}
export default function App() {
  return <ThemeModeProvider><AppThemeProvider><AppContent /></AppThemeProvider></ThemeModeProvider>;
}


const styles = StyleSheet.create({
  splash: { ...StyleSheet.absoluteFillObject, backgroundColor: "#181818", alignItems: "center", justifyContent: "center" },
  splashTitle: { color: "#F8F8F8", fontSize: 30, fontWeight: "700" },
});
