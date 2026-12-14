import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Button, Icon, useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";

export function ContentCard({ children, style, title, icon, action }: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  title: string;
  icon?: string;
  action?: { label: string; disabled?: boolean; onPress: () => void };
}) {
  const { colors } = useTheme();
  return (
    <View style={style}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.outline }]}>
        <View style={[styles.header, { borderBottomColor: colors.outline }]}>
          <View style={styles.heading}>
            {icon ? <Icon source={icon} size={18} color={colors.onSurfaceVariant} /> : null}
            <Text variant="labelLarge" accessibilityRole="header" style={[styles.title, { color: colors.onSurfaceVariant }]}>{title}</Text>
          </View>
          {action ? (
            <Button compact disabled={action.disabled} onPress={action.onPress} contentStyle={styles.action}>
              {action.label}
            </Button>
          ) : null}
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexGrow: 1, flexShrink: 1, minHeight: 0, overflow: "hidden", borderWidth: 1 },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8,
    minHeight: 44, paddingLeft: 12, paddingRight: 4, borderBottomWidth: 1,
  },
  heading: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flexShrink: 1 },
  action: { minHeight: 44 },
});
