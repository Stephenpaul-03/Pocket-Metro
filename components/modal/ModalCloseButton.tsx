import React from "react";
import { IconButton, useTheme } from "react-native-paper";

export function ModalCloseButton({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  const { dark } = useTheme();
  return <IconButton icon="close" size={21} accessibilityLabel="Close" onPress={onPress} disabled={disabled}
    iconColor={dark ? "#FFFFFF" : "#252525"}
    style={{ margin: 0, width: 44, height: 44, borderRadius: 0, backgroundColor: dark ? "#383838" : "#E4E4E4" }} />;
}
