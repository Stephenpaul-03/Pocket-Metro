import React from "react";
import { BackHandler, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { Switch, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DesignText as Text } from "@/components/DesignText";
import { ActionRow } from "@/components/ActionRow";
import { SheetCard } from "@/components/SheetCard";
import { SettingsCardEntranceProvider } from "@/components/animations/SettingsCardEntrance";
import { SettingsDetailContext } from "@/components/layout/DetailContext";
import { useThemeMode } from "@/hooks/use-theme-mode";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useInterfacePreferences } from "@/hooks/use-interface-preferences";
import { useTabletLayout } from "@/hooks/use-tablet-layout";
import { THEME_PRESETS, type ThemeId } from "@/theme/presets";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import type { RootParamList } from "@/navigation/types";
import { AboutModal, InformationModal, information, supportDestinations, type InformationDestination } from "./SettingsInformation";
import { SettingsModal } from "./SettingsModal";

const groupedCard = { marginHorizontal: 0, marginBottom: 0 };
const displayModes = [
  { id: "light", label: "Light", icon: "weather-sunny" },
  { id: "dark", label: "Dark", icon: "weather-night" },
  { id: "system", label: "System", icon: "cellphone-cog" },
] as const;

export function SettingsScreen() {
  const theme = useTheme<ExtendedMD3Theme>();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tablet = useTabletLayout();
  const split = tablet && width >= 900;
  const [interfaceOpen, setInterfaceOpen] = React.useState(false);
  const [panel, setPanel] = React.useState<"appearance" | "about" | null>(null);
  const [destination, setDestination] = React.useState<InformationDestination | null>(null);
  React.useEffect(() => {
    if (split || !interfaceOpen) return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => { setInterfaceOpen(false); return true; });
    return () => listener.remove();
  }, [interfaceOpen, split]);
  const interfacePage = !split && interfaceOpen;
  const back = () => { if (interfacePage) setInterfaceOpen(false); else navigation.goBack(); };
  return <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top }}>
    <View style={{ paddingHorizontal: 16 + insets.left, paddingRight: 16 + insets.right, paddingVertical: 14, flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={back} style={{ padding: 12, borderRadius: 24 }}><Icon name="arrow-left" size={24} color={theme.colors.onSurface} /></Pressable>
      <Text variant="headlineSmall" accessibilityRole="header" style={{ fontWeight: "800" }}>{interfacePage ? "Interface" : "Settings"}</Text>
    </View>
    <View style={{ flex: 1, flexDirection: "row", width: "100%", maxWidth: 1180, alignSelf: "center", paddingLeft: insets.left, paddingRight: insets.right }}>
      {!interfacePage ? <ScrollView style={{ width: split ? 340 : "100%", flexGrow: split ? 0 : 1 }} contentContainerStyle={{ padding: 20, gap: 22, paddingBottom: insets.bottom + 32 }}>
        <SettingsCardEntranceProvider>
            <SheetCard sectionLabel="Preferences" theme={theme} style={groupedCard}>
              <ActionRow label="Appearance" description="Display mode and accent colors" icon="palette-outline" theme={theme} onPress={() => setPanel("appearance")} />
              <ActionRow label="Interface" description="Motion preferences" icon="view-dashboard-outline" theme={theme} onPress={() => setInterfaceOpen(true)}
                style={split ? { backgroundColor: theme.colors.secondaryContainer } : undefined} />
            </SheetCard>
            <SheetCard sectionLabel="Support" theme={theme} style={groupedCard}>
              {supportDestinations.map(item => {
                const { label, description, icon } = information[item];
                return <ActionRow key={item} label={label} description={description} icon={icon} theme={theme} onPress={() => setDestination(item)} />;
              })}
            </SheetCard>
            <SheetCard sectionLabel="Others" theme={theme} style={groupedCard}>
              <ActionRow label="About" description="Version information, credits, and policies" icon="information-outline" theme={theme} onPress={() => setPanel("about")} />
            </SheetCard>
        </SettingsCardEntranceProvider>
      </ScrollView> : null}
      {split || interfacePage ? <ScrollView style={{ flex: 1, minWidth: 0 }} contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: insets.bottom + 32 }}>
        <SettingsDetailContext.Provider value={split}>
          {split ? <Text variant="headlineMedium" accessibilityRole="header" style={{ fontWeight: "800" }}>Interface</Text> : null}
          <InterfaceSettings />
        </SettingsDetailContext.Provider>
      </ScrollView> : null}
    </View>
    <SettingsModal visible={panel === "appearance"} title="Appearance" onDismiss={() => setPanel(null)}>
      <AppearanceSettings />
    </SettingsModal>
    <AboutModal visible={panel === "about"} onDismiss={() => setPanel(null)} dismissable={destination === null} onOpen={setDestination} />
    <InformationModal destination={destination} onDismiss={() => setDestination(null)} />
  </View>;
}
function AppearanceSettings() {
  const theme = useTheme();
  const mode = useThemeMode();
  const { themeId, setThemeId, trueBlack, setTrueBlack } = useAppTheme();
  const [gridWidth, setGridWidth] = React.useState(0);
  const activeMode = mode.isFollowingSystem ? "system" : mode.mode;
  return <>
      <SheetCard sectionLabel="Main theme" theme={theme} style={{ ...groupedCard, padding: 10 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {displayModes.map(option => {
            const selected = activeMode === option.id;
            return <Pressable key={option.id} accessibilityRole="button" accessibilityLabel={`${option.label} theme`}
              accessibilityState={{ selected }} onPress={() => option.id === "system" ? mode.resetToSystem() : mode.setMode(option.id)}
              style={{ flex: 1, alignItems: "center", gap: 6, paddingVertical: 12, paddingHorizontal: 8, borderRadius: 12, borderWidth: 1,
                borderColor: selected ? theme.colors.secondary : theme.colors.outlineVariant, backgroundColor: theme.colors.background }}>
              <Icon name={option.icon} size={18} color={selected ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant} />
              <Text style={{ fontSize: 12, fontWeight: selected ? "600" : "400" }}>{option.label}</Text>
            </Pressable>;
          })}
        </View>
        <ToggleRow title="AMOLED Dark Mode" icon="theme-light-dark" description="Use true black surfaces in dark mode" value={trueBlack} onChange={setTrueBlack} />
      </SheetCard>
      <SheetCard sectionLabel="Accent colors" theme={theme} style={{ ...groupedCard, padding: 10 }}>
        <View onLayout={event => setGridWidth(event.nativeEvent.layout.width)} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {(Object.entries(THEME_PRESETS) as [ThemeId, (typeof THEME_PRESETS)[ThemeId]][]).map(([id, preset]) => (
            <Pressable key={id} accessibilityRole="radio" accessibilityLabel={preset.label} accessibilityState={{ checked: themeId === id }}
              aria-checked={themeId === id} onPress={() => setThemeId(id)}
              style={{ width: gridWidth > 16 ? Math.floor((gridWidth - 16) / 3) : "30%", padding: 12, alignItems: "center", gap: 8, borderRadius: 12, borderWidth: 1,
                borderColor: themeId === id ? theme.colors.primary : theme.colors.outlineVariant,
                backgroundColor: themeId === id ? theme.colors.primaryContainer : theme.colors.background }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: preset.primarySeed, alignItems: "center", justifyContent: "center" }}>
                {themeId === id ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
              </View>
              <Text numberOfLines={1} style={{ fontSize: 12, color: themeId === id ? theme.colors.onPrimaryContainer : theme.colors.onSurface }}>{preset.label}</Text>
            </Pressable>
          ))}
        </View>
      </SheetCard>
  </>;
}
function InterfaceSettings() {
  const theme = useTheme();
  const { preferences, update } = useInterfacePreferences();
  return <SettingsCardEntranceProvider>
    <SheetCard sectionLabel="Interaction" theme={theme} style={{ ...groupedCard, padding: 12 }}>
      <ToggleRow title="Animations" description="Gentle transitions throughout the app" value={preferences.animationsEnabled} onChange={animationsEnabled => update({ animationsEnabled })} />
    </SheetCard>
  </SettingsCardEntranceProvider>;
}
function ToggleRow({ title, description, icon, value, onChange }: { title: string; description: string; icon?: React.ComponentProps<typeof Icon>["name"]; value: boolean; onChange: (value: boolean) => void }) {
  const theme = useTheme();
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 8 }}>{icon ? <Icon name={icon} size={18} color={theme.colors.primary} /> : null}<View style={{ flex: 1, gap: 4 }}><Text variant="titleMedium">{title}</Text><Text style={{ fontSize: 12, color: theme.colors.onSurfaceVariant }}>{description}</Text></View><Switch accessibilityLabel={title} value={value} onValueChange={onChange} /></View>;
}
