import React from "react";
import { Pressable } from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";

type Props = {
  label: string;
  icon: React.ComponentProps<typeof Icon>["name"];
  selected?: boolean;
  onPress: () => void;
  settings?: boolean;
};

export function ExpressiveRailDestination({ label, icon, selected, onPress, settings }: Props) {
  const { colors: c } = useTheme();
  return <Pressable accessibilityRole={settings ? "button" : "tab"} accessibilityLabel={label}
    accessibilityState={{ selected }} aria-selected={selected} onPress={onPress}
    style={({ pressed }) => ({ alignItems: "center", justifyContent: "center", gap: 7, minHeight: 88,
      borderRadius: 30, paddingVertical: 12, backgroundColor: selected ? c.primary : "transparent", opacity: pressed ? 0.65 : 1 })}>
    <Icon name={icon} size={26} color={selected ? c.onPrimary : c.onSurfaceVariant} />
    <Text style={{ fontSize: 11, fontWeight: selected ? "800" : "600", color: selected ? c.onPrimary : c.onSurfaceVariant }}>{label}</Text>
  </Pressable>;
}
