import React from "react";
import { Image, Linking, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { ActionRow } from "@/components/ActionRow";
import { DesignText as Text } from "@/components/DesignText";
import { SheetCard } from "@/components/SheetCard";
import { toast } from "@/components/toast/ToastProvider";
import { SettingsModal } from "./SettingsModal";

type InformationRow = { label: string; description: string; icon: string; iconColor: string };
type AboutGroup = { label: string; rows: readonly (InformationRow & { onPress: () => void })[] };
type InformationDetail = {
  key: string;
  label: string;
  sections: readonly { title: string; body: string; image?: ImageSourcePropType }[];
  actions: readonly { label: string; icon: string; url: string }[];
};

export function AboutModalLayout({ visible, title, onDismiss, dismissable, name, summary, logo, groups, version, compactText }: {
  visible: boolean;
  title: string;
  onDismiss: () => void;
  dismissable: boolean;
  name: string;
  summary: string;
  logo: React.ReactNode;
  groups: readonly AboutGroup[];
  compactText?: boolean;
  version: { label: string; description: string; value: string };
}) {
  const theme = useTheme();
  return (
    <SettingsModal visible={visible} title={title} onDismiss={onDismiss} dismissable={dismissable} squareCorners>
      <View style={styles.identity}>
        {logo}
        <View style={styles.identityText}>
          <Text variant="titleLarge">{name}</Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>{summary}</Text>
        </View>
      </View>
      {groups.map(({ label, rows }) => (
        <SheetCard key={label} sectionLabel={label} theme={theme} style={styles.group}>
          {rows.map(row => <ActionRow key={row.label} {...row} theme={theme} compactText={compactText} />)}
        </SheetCard>
      ))}
      <SheetCard sectionLabel={version.label} theme={theme} style={styles.group}>
        <ActionRow icon="information-outline" label={version.label} description={version.description} theme={theme} showChevron={false} compactText={compactText}
          rightElement={<Text style={{ color: theme.colors.onSurfaceVariant }}>{version.value}</Text>} />
      </SheetCard>
    </SettingsModal>
  );
}

export function InformationModalLayout({ detail, onDismiss, openLinkError }: {
  detail: InformationDetail | null;
  onDismiss: () => void;
  openLinkError: string;
}) {
  const theme = useTheme();
  return (
    <SettingsModal visible={detail !== null} title={detail?.label ?? ""} onDismiss={onDismiss} zIndex={1200} squareCorners>
      {detail ? <React.Fragment key={detail.key}>
        <SheetCard theme={theme} style={styles.group}>
          {detail.sections.map(({ title, body, image }, index) => <View key={title} style={[styles.section, index > 0 && {
            borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant,
          }]}>
            <View style={styles.identity}>
              {image ? <Image source={image} style={styles.portrait} accessible={false} /> : null}
              <Text variant={image ? "titleMedium" : "titleSmall"} accessibilityRole="header" style={styles.identityText}>{title}</Text>
            </View>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>{body}</Text>
          </View>)}
        </SheetCard>
        <View style={styles.actions}>
          {detail.actions.map(({ label, icon, url }, index) => <Button key={label} mode={index ? "outlined" : "contained"}
            accessibilityRole="link" icon={icon} style={styles.button} contentStyle={styles.buttonContent}
            onPress={() => { void Linking.openURL(url).catch(() => toast.error(openLinkError)); }}>
            {label}
          </Button>)}
        </View>
      </React.Fragment> : null}
    </SettingsModal>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: "row", alignItems: "center", gap: 12 },
  identityText: { flex: 1 },
  portrait: { width: 60, height: 60, borderRadius: 30 },
  group: { marginHorizontal: 0, marginBottom: 0, borderRadius: 0 },
  section: { padding: 14, gap: 5 },
  actions: { gap: 8 },
  button: { borderRadius: 0 },
  buttonContent: { minHeight: 48 },
});
