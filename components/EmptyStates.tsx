import React from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";

export function EmptyState({ icon, title, subtitle, actionLabel, actionIcon, actionDisabled, onAction }: {
  icon: string;
  title: string;
  subtitle: string;
  actionLabel?: string;
  actionIcon?: string;
  actionDisabled?: boolean;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      <View importantForAccessibility="no-hide-descendants"
        style={[styles.tile, { backgroundColor: colors.primaryContainer }]}>
        <Icon source={icon} size={25} color={colors.onPrimaryContainer} />
      </View>
      <View style={styles.copy}>
        <Text variant="titleMedium" style={styles.centered}>{title}</Text>
        <Text variant="bodySmall" style={[styles.centered, { color: colors.onSurfaceVariant }]}>{subtitle}</Text>
      </View>
      {actionLabel && onAction ? (
        <Button mode="contained" icon={actionIcon} onPress={onAction} disabled={actionDisabled}
          contentStyle={styles.action}>{actionLabel}</Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 10 },
  tile: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  copy: { alignItems: "center", gap: 2 },
  centered: { textAlign: "center" },
  action: { minHeight: 44 },
});
