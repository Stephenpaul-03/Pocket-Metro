import React from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "react-native-paper";
import { ExpressiveRailDestination } from "./TabletRailDestinations";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import type { ComponentProps } from "react";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
export type RailRoute = { key: string; title: string; icon: ComponentProps<typeof MaterialCommunityIcons>["name"] };
export function TabletNavigationRail({ routes, activeKey, onSelect, onSettings, side = "left" }: {
  routes: readonly RailRoute[];
  activeKey: string;
  onSelect: (key: string) => void;
  onSettings: () => void;
  side?: "left" | "right";
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const insets = useSafeAreaInsets();
  const Destination = ExpressiveRailDestination;
  const edgeInset = side === "left" ? insets.left : insets.right;
  return <View style={{ width: 112 + edgeInset, backgroundColor: theme.colors.surface,
    paddingLeft: side === "left" ? edgeInset : 0, paddingRight: side === "right" ? edgeInset : 0,
    borderColor: theme.colors.outlineVariant, borderRightWidth: side === "left" ? 0.5 : 0, borderLeftWidth: side === "right" ? 0.5 : 0 }}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", gap: 10, paddingHorizontal: 10, paddingTop: insets.top + 16 }}>
      {routes.map(route => <Destination key={route.key} label={route.title} icon={route.icon} selected={route.key === activeKey} onPress={() => onSelect(route.key)} />)}
    </ScrollView>
    <View style={{ paddingHorizontal: 10, paddingBottom: insets.bottom + 16 }}>
      <Destination label="Settings" icon="cog-outline" settings onPress={onSettings} />
    </View>
  </View>;
}
