import React from "react";
import { Portal, Snackbar } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type SnackbarPosition = "top" | "bottom";

export function UndoSnackbar({ visible, message, onUndo, onDismiss, position = "bottom", bottomOffset = 0 }: {
  visible: boolean;
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
  position?: SnackbarPosition;
  bottomOffset?: number;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Portal>
      <Snackbar visible={visible} duration={6000} onDismiss={onDismiss} action={{ label: "Undo", onPress: onUndo }}
        onIconPress={onDismiss} iconAccessibilityLabel="Dismiss message"
        wrapperStyle={position === "top" ? { top: insets.top, bottom: "auto", paddingBottom: 0 } : { bottom: bottomOffset }}
        style={{ alignSelf: "center", width: "96%", maxWidth: 560, borderRadius: 16 }}>
        {message}
      </Snackbar>
    </Portal>
  );
}
