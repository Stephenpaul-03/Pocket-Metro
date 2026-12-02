import React from "react";
import { useTheme } from "react-native-paper";
import { ActionRow } from "@/components/ActionRow";
import { DesignText as Text } from "@/components/DesignText";
import { EmptyState } from "@/components/EmptyStates";
import { SheetCard } from "@/components/SheetCard";
import { appIdentity } from "@/src/config/app";
import appConfig from "../../app.json";
import { SettingsModal } from "./SettingsModal";

export const information = {
  app: { label: "About App", icon: "cellphone-information", description: `More details about ${appIdentity.name}` },
  developer: { label: "About Developer", icon: "account-hard-hat-outline", description: "More details about the developer" },
  privacy: { label: "Privacy Policy", icon: "shield-check-outline", description: "How your data is handled" },
  licenses: { label: "Open Source Licenses", icon: "file-document-outline", description: "Third-party acknowledgements" },
  support: { label: "Support Development", icon: "heart-outline", description: "Help fund future updates" },
  issue: { label: "Report an Issue", icon: "message-alert-outline", description: `Help improve ${appIdentity.name}` },
  feature: { label: "Suggest a Feature", icon: "lightbulb-outline", description: "Share an idea for a future update" },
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
      {aboutSections.map(section => (
        <SheetCard key={section.label} sectionLabel={section.label} theme={theme} style={groupedCard}>
          {section.destinations.map(destination => {
            const { label, description, icon } = information[destination];
            return <ActionRow key={destination} label={label} description={description} icon={icon} theme={theme} onPress={() => onOpen(destination)} />;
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
  const item = destination ? information[destination] : null;
  return (
    <SettingsModal visible={item !== null} title={item?.label ?? ""} onDismiss={onDismiss} zIndex={1200}>
      {item ? <EmptyState icon={item.icon} title="Coming soon" subtitle="Pocket Metro is currently in beta. Details will be available in a future update." /> : null}
    </SettingsModal>
  );
}
