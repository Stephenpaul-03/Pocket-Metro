import React from "react";
import { Linking, StyleSheet, View } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { ActionRow } from "@/components/ActionRow";
import { DesignText as Text } from "@/components/DesignText";
import { PocketMetroLogo } from "@/components/PocketMetroLogo";
import { toast } from "@/components/toast/ToastProvider";
import { InformationAnimation } from "./InformationAnimation";
import { SheetCard } from "@/components/SheetCard";
import { appIdentity } from "@/src/config/app";
import appConfig from "../../app.json";
import { SettingsModal } from "./SettingsModal";

export const information = {
  app: { color: "#8EABD9", label: "About App", icon: "cellphone-information", description: `More details about ${appIdentity.name}` },
  developer: { color: "#BB9ADF", label: "About Developer", icon: "account-hard-hat-outline", description: "More details about the developer" },
  privacy: { color: "#59C7A4", label: "Privacy Policy", icon: "shield-check-outline", description: "How your data is handled" },
  licenses: { color: "#E4B868", label: "Open Source Licenses", icon: "file-document-outline", description: "Third-party acknowledgements" },
  support: { color: "#E891BC", label: "Support Development", icon: "heart-outline", description: "Help fund future updates" },
  issue: { color: "#F29390", label: "Report an Issue", icon: "message-alert-outline", description: `Help improve ${appIdentity.name}` },
  feature: { color: "#E5C56D", label: "Suggest a Feature", icon: "lightbulb-outline", description: "Share an idea for a future update" },
} as const;

const repository = "https://github.com/Stephenpaul-03/Pocket-Metro";
const issues = `${repository}/issues`;
const informationContent = {
  app: {
    sections: [
      { title: "What Pocket Metro does", body: "Load new JavaScript and assets into an installed Android debug build using an Expo export ZIP." },
      { title: "Testing on your phone", body: "Choose the debug app and bundle, then serve it locally. Open the app and reload it after changing bundles." },
    ],
    actions: [{ label: "Read the setup guide", icon: "book-open-outline", url: `${repository}#try-an-update` },
      { label: "View project", icon: "github", url: repository }],
  },
  developer: {
    sections: [{ title: "Stephen Paul", body: "Software engineer and developer of Pocket Metro." }],
    actions: [{ label: "View GitHub profile", icon: "github", url: "https://github.com/Stephenpaul-03" }],
  },
  privacy: {
    sections: [
      { title: "On-device storage", body: "Pocket Metro keeps imported bundles and app preferences in its local app storage. Deleting a bundle removes its extracted files." },
      { title: "Local server", body: "The server listens on the phone’s loopback interface. Imported bundles can be served offline. The debug app has its own network behavior." },
      { title: "Server output", body: "Recent server activity stays in memory on the device. You can select and copy the output when troubleshooting." },
    ],
    actions: [{ label: "Read how the server works", icon: "book-open-outline", url: `${repository}#how-it-works` }],
  },
  licenses: {
    sections: [
      { title: "Pocket Metro", body: "Pocket Metro is distributed under GPL-3.0-only." },
      { title: "Fonts and dependencies", body: "Figtree and Bebas Neue are available under the SIL Open Font License. See the third-party notices for acknowledgements." },
    ],
    actions: [{ label: "View license", icon: "file-document-outline", url: `${repository}/blob/main/LICENSE` },
      { label: "View third-party notices", icon: "open-in-new", url: `${repository}/blob/main/THIRD_PARTY_NOTICES.md` }],
  },
  support: {
    sections: [{ title: "Support Pocket Metro", body: "Star the project on GitHub, share it with other Expo developers, or contribute a fix." }],
    actions: [{ label: "Star the project", icon: "star-outline", url: repository },
      { label: "Read the contribution guide", icon: "book-open-outline", url: `${repository}/blob/main/CONTRIBUTING.md` }],
  },
  issue: {
    sections: [
      { title: "Reproduce the issue", body: "Include the Pocket Metro version, Android version, steps to reproduce, and relevant server output." },
      { title: "Public reports", body: "GitHub issues are public. Remove private paths, tokens, and personal data from anything you paste." },
    ],
    actions: [{ label: "Open a bug report", icon: "bug-outline", url: `${issues}/new?title=Bug%3A%20` },
      { label: "View open issues", icon: "format-list-bulleted", url: issues }],
  },
  feature: {
    sections: [{ title: "Describe your workflow", body: "Explain what you’re trying to do and what change would make it easier." }],
    actions: [{ label: "Open a feature request", icon: "lightbulb-outline", url: `${issues}/new?title=Feature%20request%3A%20` }],
  },
} as const;

export type InformationDestination = keyof typeof information;
export const supportDestinations = ["support", "issue", "feature"] as const;
const aboutSections = [
  { label: "Info", destinations: ["app", "developer"] },
  { label: "Legal", destinations: ["privacy", "licenses"] },
] as const;
const groupedCard = { marginHorizontal: 0, marginBottom: 0 };

export function AboutModal({ visible, onDismiss, dismissable, onOpen }: {
  visible: boolean;
  onDismiss: () => void;
  dismissable: boolean;
  onOpen: (destination: InformationDestination) => void;
}) {
  const theme = useTheme();
  return (
    <SettingsModal visible={visible} title="About" onDismiss={onDismiss} dismissable={dismissable}>
      <View style={styles.identity}>
        <PocketMetroLogo size={60} light={theme.dark} />
        <View style={{ flex: 1 }}>
          <Text variant="titleLarge">{appIdentity.name}</Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>On-device bundle testing for Android</Text>
        </View>
      </View>
      {aboutSections.map(section => (
        <SheetCard key={section.label} sectionLabel={section.label} theme={theme} style={groupedCard}>
          {section.destinations.map(destination => {
            const { label, description, icon, color } = information[destination];
            return <ActionRow key={destination} label={label} description={description} icon={icon} iconColor={color} theme={theme} onPress={() => onOpen(destination)} />;
          })}
        </SheetCard>
      ))}
      <SheetCard sectionLabel="Version" theme={theme} style={groupedCard}>
        <ActionRow icon="information-outline" label="Version" description="Installed app build" theme={theme} showChevron={false}
          rightElement={<Text style={{ color: theme.colors.onSurfaceVariant }}>{appConfig.expo.version}</Text>} />
      </SheetCard>
    </SettingsModal>
  );
}

export function InformationModal({ destination, onDismiss }: { destination: InformationDestination | null; onDismiss: () => void }) {
  const theme = useTheme();
  const item = destination ? information[destination] : null;
  const content = destination ? informationContent[destination] : null;
  return (
    <SettingsModal visible={item !== null} title={item?.label ?? ""} onDismiss={onDismiss} zIndex={1200}>
      {destination && item && content ? <React.Fragment key={destination}>
        <InformationAnimation name={destination} icon={item.icon} color={item.color} />
        <SheetCard theme={theme} style={groupedCard}>
          {content.sections.map(({ title, body }, index) => <View key={title} style={[styles.section, index > 0 && {
            borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.outlineVariant,
          }]}>
            <Text variant="titleSmall" accessibilityRole="header">{title}</Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>{body}</Text>
          </View>)}
        </SheetCard>
        <View style={styles.actions}>
          {content.actions.map(({ label, icon, url }, index) => <Button key={label} mode={index ? "outlined" : "contained"}
            accessibilityRole="link" icon={icon} contentStyle={{ minHeight: 48 }}
            onPress={() => { void Linking.openURL(url).catch(() => toast.error("Could not open the link")); }}>
            {label}
          </Button>)}
        </View>
      </React.Fragment> : null}
    </SettingsModal>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: "row", alignItems: "center", gap: 12 },
  section: { padding: 14, gap: 5 },
  actions: { gap: 8 },
});
