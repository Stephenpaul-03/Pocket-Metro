import React from "react";
import { StyleSheet, View } from "react-native";
import { Button, Icon, useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";

export function LoadingSkeleton({ rows = 3, label = "Loading content" }: { rows?: number; label?: string }) {
  const { colors } = useTheme();
  const fill = { backgroundColor: colors.surfaceVariant };
  return (
    <View accessible accessibilityLabel={label} accessibilityRole="progressbar" accessibilityState={{ busy: true }} style={styles.skeleton}>
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} style={styles.skeletonRow}>
          <View style={[styles.skeletonIcon, fill]} />
          <View style={styles.skeletonLines}>
            <View style={[styles.skeletonLine, fill, { width: "70%" }]} />
            <View style={[styles.skeletonLine, fill, { width: "46%" }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function OfflineBanner({ visible, message = "You’re offline. Check your connection and try again.", onRetry }: {
  visible: boolean;
  message?: string;
  onRetry?: () => void;
}) {
  const { colors } = useTheme();
  if (!visible) return null;
  return (
    <View style={[styles.feedback, { backgroundColor: colors.elevation.level2 }]}>
      <View style={styles.offlineMessage}>
        <Icon source="wifi-off" size={24} color={colors.onSurfaceVariant} />
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.offlineText}>{message}</Text>
      </View>
      {onRetry ? <Button mode="contained-tonal" icon="refresh" onPress={onRetry}>Retry connection</Button> : null}
    </View>
  );
}

export function InlineError({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  const { colors } = useTheme();
  const textColor = { color: colors.onErrorContainer };
  return (
    <View style={[styles.feedback, { backgroundColor: colors.errorContainer }]}>
      <Icon source="alert-circle-outline" size={24} color={colors.onErrorContainer} />
      <Text variant="titleSmall" accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.centeredText, textColor]}>{title}</Text>
      <Text style={[styles.centeredText, textColor]}>{message}</Text>
      {onRetry ? <Button mode="contained" icon="refresh" onPress={onRetry} buttonColor={colors.error} textColor={colors.onError}>Retry</Button> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: { gap: 10 },
  skeletonRow: { flexDirection: "row", gap: 12, alignItems: "center", minHeight: 48 },
  skeletonIcon: { height: 36, width: 36, borderRadius: 12 },
  skeletonLines: { flex: 1, gap: 8 },
  skeletonLine: { height: 9, borderRadius: 6 },
  feedback: { borderRadius: 16, padding: 16, gap: 10, alignItems: "center" },
  offlineMessage: { flexDirection: "row", alignItems: "center", gap: 10 },
  offlineText: { flexShrink: 1 },
  centeredText: { textAlign: "center" },
});
