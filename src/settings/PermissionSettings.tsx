import React from "react";
import { AppState } from "react-native";
import { useTheme } from "react-native-paper";
import { ActionRow } from "@/components/ActionRow";
import { DesignText as Text } from "@/components/DesignText";
import { SheetCard } from "@/components/SheetCard";
import { toast } from "@/components/toast/ToastProvider";
import PocketMetro from "@/modules/pocket-metro-server";

export function PermissionSettings() {
  const theme = useTheme();
  const [notificationsEnabled, setNotificationsEnabled] = React.useState(() => PocketMetro.notificationsEnabled());

  React.useEffect(() => {
    const listener = AppState.addEventListener("change", state => {
      if (state === "active") setNotificationsEnabled(PocketMetro.notificationsEnabled());
    });
    return () => listener.remove();
  }, []);

  return (
    <SheetCard sectionLabel="Permissions" theme={theme} style={{ marginHorizontal: 0, marginBottom: 0 }}>
      <ActionRow
        theme={theme}
        label="Server notifications"
        description="See what’s serving and stop the server from the notification shade."
        icon={notificationsEnabled ? "bell-check-outline" : "bell-off-outline"}
        onPress={() => {
          void PocketMetro.openNotificationSettings().catch(() => toast.error("Could not open notification settings."));
        }}
        rightElement={
          <Text variant="labelSmall" accessibilityLiveRegion="polite"
            style={{ color: notificationsEnabled ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant,
              backgroundColor: notificationsEnabled ? theme.colors.secondaryContainer : theme.colors.surfaceVariant,
              borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4 }}>
            {notificationsEnabled ? "Allowed" : "Off"}
          </Text>
        }
      />
    </SheetCard>
  );
}
