import React from "react";
import { Platform } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import * as NavigationBar from "expo-navigation-bar";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ToastProvider } from "@/components/toast/ToastProvider";
import { AppThemeProvider, useAppTheme } from "@/hooks/use-app-theme";
import { ThemeModeProvider, useThemeMode } from "@/hooks/use-theme-mode";
import { AppNavigator } from "@/navigation/AppNavigator";
import { getPaperTheme, getNavigationTheme } from "@/theme";
import { useAppFonts } from "@/theme/typography";

void SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 0, fade: false });
function AppContent() {
  const [fontsLoaded, fontError] = useAppFonts();
  const { mode, isHydrated: modeReady } = useThemeMode();
  const { themeId, trueBlack, isHydrated: themeReady } = useAppTheme();
  const theme = React.useMemo(() => {
    return getPaperTheme({ mode, themeId, trueBlack });
  }, [mode, themeId, trueBlack]);
  const ready = (fontsLoaded || Boolean(fontError)) && modeReady && themeReady;
  const splashScheduled = React.useRef(false);
  const splashFrame = React.useRef<number | null>(null);
  const hideNativeSplash = React.useCallback(() => {
    if (splashScheduled.current) return;
    splashScheduled.current = true;
    // Let the initial native screen draw before the system splash is removed.
    splashFrame.current = requestAnimationFrame(() => {
      splashFrame.current = requestAnimationFrame(() => {
        splashFrame.current = null;
        void SplashScreen.hideAsync().catch(() => {});
      });
    });
  }, []);
  React.useEffect(() => () => {
    if (splashFrame.current !== null) {
      cancelAnimationFrame(splashFrame.current);
      splashScheduled.current = false;
    }
  }, []);
  React.useEffect(() => {
    if (Platform.OS === "android") void NavigationBar.setButtonStyleAsync(theme.dark ? "light" : "dark").catch(() => {});
  }, [theme.dark]);
  if (!ready) return null;

  return <SafeAreaProvider><GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.colors.background }}>
    <KeyboardProvider><PaperProvider theme={theme}>
      <NavigationContainer theme={getNavigationTheme(theme)}>
        <ToastProvider><AppNavigator onInitialLayout={hideNativeSplash} /></ToastProvider>
      </NavigationContainer>
      <StatusBar style={theme.dark ? "light" : "dark"} />
    </PaperProvider></KeyboardProvider>
  </GestureHandlerRootView></SafeAreaProvider>;
}
export default function App() {
  return <ThemeModeProvider><AppThemeProvider><AppContent /></AppThemeProvider></ThemeModeProvider>;
}
