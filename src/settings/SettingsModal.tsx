import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { ModalCloseButton } from "@/components/modal/ModalCloseButton";
import { SettingsSheetHandle } from "@/components/modal/SheetHandle";

export function SettingsModal({ visible, onDismiss, title, children, dismissable = true, zIndex, squareCorners = false }: {
  visible: boolean;
  onDismiss: () => void;
  title: string;
  children?: React.ReactNode;
  dismissable?: boolean;
  zIndex?: number;
  squareCorners?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <AnimatedPaperModal visible={visible} onDismiss={onDismiss} presentation="sheet" dismissable={dismissable}
      zIndex={zIndex}
      contentContainerStyle={[styles.panel, { backgroundColor: colors.background }, squareCorners && styles.square]}>
      <SettingsSheetHandle />
      <View style={styles.header}>
        <ModalCloseButton disabled={!dismissable} onPress={onDismiss} />
        <Text variant="headlineSmall" accessibilityRole="header" style={styles.title}>{title}</Text>
      </View>
      {children ? <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
        {children}
      </ScrollView> : null}
    </AnimatedPaperModal>
  );
}

const styles = StyleSheet.create({
  panel: { maxHeight: "92%", overflow: "hidden" },
  square: { borderRadius: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 12 },
  title: { flex: 1, fontSize: 24, lineHeight: 32, fontWeight: "800", letterSpacing: -1 },
  scroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, gap: 16 },
});
