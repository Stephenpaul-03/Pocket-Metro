import React from "react";
import { DesignText } from "./DesignText";
import { useTheme } from "react-native-paper";
export function SectionLabel({ label }: { label: string }) {
  const theme = useTheme();
  return <DesignText style={{ color: theme.colors.onSurfaceVariant, fontSize: 12, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 10 }}>{label}</DesignText>;
}
