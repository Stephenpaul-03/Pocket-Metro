import React from "react";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";

export function StatusBadge({ label, tone = "neutral", announce }: {
  label: string;
  tone?: "neutral" | "success" | "accent";
  announce?: boolean;
}) {
  const { colors, semantic } = useTheme<ExtendedMD3Theme>();
  const foreground = {
    neutral: colors.onSurfaceVariant,
    success: semantic.success,
    accent: colors.onSecondaryContainer,
  }[tone];
  return (
    <Text variant="labelSmall" accessibilityLiveRegion={announce ? "polite" : undefined}
      style={{ color: foreground, backgroundColor: tone === "accent" ? colors.secondaryContainer : colors.surfaceVariant,
        paddingHorizontal: 8, paddingVertical: 4 }}>
      {label}
    </Text>
  );
}
