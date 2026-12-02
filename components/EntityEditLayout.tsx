import React from "react";
import { ScrollView, View } from "react-native";
import { Button, TextInput, useTheme } from "react-native-paper";
import { DesignText } from "./DesignText";
import { AnimatedPaperModal } from "./modal/modal";

/** Presentation only: callers own validation, values, saving, and additional fields. */
export function EntityEditLayout({ visible, title, name, onNameChange, onSave, onDismiss, canSave, children }: {
  visible: boolean;
  title: string;
  name: string;
  onNameChange: (name: string) => void;
  onSave: () => void;
  onDismiss: () => void;
  canSave: boolean;
  children?: React.ReactNode;
}) {
  const theme = useTheme();
  return <AnimatedPaperModal visible={visible} onDismiss={onDismiss} presentation="sheet" scrollable
    contentContainerStyle={{ backgroundColor: theme.colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, gap: 20 }}>
      <DesignText variant="headlineSmall">{title}</DesignText>
      <TextInput label="Name" mode="outlined" value={name} onChangeText={onNameChange} autoCapitalize="sentences" />
      {children}
      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 12 }}>
        <Button onPress={onDismiss}>Cancel</Button>
        <Button mode="contained" disabled={!canSave} onPress={onSave}>Save</Button>
      </View>
    </ScrollView>
  </AnimatedPaperModal>;
}
