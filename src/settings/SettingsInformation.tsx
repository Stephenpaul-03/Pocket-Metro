import React from "react";
import { useTheme } from "react-native-paper";
import { PocketMetroLogo } from "@/components/PocketMetroLogo";
import { appIdentity } from "@/src/config/app";
import appConfig from "../../app.json";
import { AboutModalLayout, InformationModalLayout } from "./InformationModalLayout";

export const information = {
  app: { iconColor: "#8EABD9", label: "About App", icon: "cellphone-information", description: `More details about ${appIdentity.name}` },
  developer: { iconColor: "#BB9ADF", label: "About Developer", icon: "account-hard-hat-outline", description: "More details about the developer" },
  privacy: { iconColor: "#59C7A4", label: "Privacy Policy", icon: "shield-check-outline", description: "How your data is handled" },
  licenses: { iconColor: "#E4B868", label: "Open Source Licenses", icon: "file-document-outline", description: "Third-party acknowledgements" },
  support: { iconColor: "#E891BC", label: "Support Development", icon: "heart-outline", description: "Help fund future updates" },
  issue: { iconColor: "#F29390", label: "Report an Issue", icon: "message-alert-outline", description: `Help improve ${appIdentity.name}` },
  feature: { iconColor: "#E5C56D", label: "Suggest a Feature", icon: "lightbulb-outline", description: "Share an idea for a future update" },
} as const;

const repository = "https://github.com/Stephenpaul-03/Pocket-Metro";
const issues = `${repository}/issues`;
const website = "https://stephenpaul-03.github.io/Zero/pages/pocket-metro";
const supportGuide = { label: "Read the support guide", icon: "book-open-outline", url: `${website}/support/` } as const;
const informationContent = {
  app: {
    sections: [
      { title: "What Pocket Metro does", body: "Load new JavaScript and assets into an installed Android debug build using an Expo export ZIP." },
      { title: "Testing on your phone", body: "Choose the debug app and tap a bundle to select it. Tap Serve, then Open. Reload the debug app after changing bundles." },
      { title: "Supported exports", body: "Import a ZIP from an Expo export that includes its Android JavaScript bundle, metadata, and referenced assets." },
    ],
    actions: [
      { label: "Read about Pocket Metro", icon: "open-in-new", url: `${website}/about/` },
      { label: "Read the setup guide", icon: "book-open-page-variant-outline", url: `${website}/setup-guide/` },
      { label: "View project", icon: "github", url: repository },
    ],
  },
  developer: {
    sections: [{
      title: "Stephen Paul",
      body: "Hi, I’m Stephen Paul. I’m a software engineer, and I built Pocket Metro so I could test JavaScript changes directly on my Android phone. If it helps with your workflow too, I’d love to hear from you.",
      image: require("../../assets/images/stephen-paul.jpg"),
    }],
    actions: [
      { label: "View GitHub profile", icon: "github", url: "https://github.com/Stephenpaul-03" },
      { label: "View LinkedIn profile", icon: "linkedin", url: "https://www.linkedin.com/in/stephen-paul-i/" },
      { label: "Email the developer", icon: "email-outline", url: "mailto:stephenpaul4040@gmail.com" },
    ],
  },
  privacy: {
    sections: [
      { title: "On-device storage", body: "Pocket Metro keeps imported bundles and app preferences in its local app storage. Deleting a bundle removes its extracted files." },
      { title: "Local server", body: "The server listens on the phone’s loopback interface. Imported bundles can be served offline. The debug app has its own network behavior." },
      { title: "Server output", body: "Recent server activity stays in memory on the device. You can select and copy the output when troubleshooting." },
    ],
    actions: [{ label: "Read the privacy policy", icon: "open-in-new", url: `${website}/privacy-policy/` }],
  },
  licenses: {
    sections: [
      { title: "Pocket Metro", body: "Pocket Metro is distributed under GPL-3.0-only." },
      { title: "Dependencies", body: "See the third-party notices for acknowledgements and license information for the libraries Pocket Metro uses." },
      { title: "Fonts", body: "Figtree and Bebas Neue are available under the SIL Open Font License." },
    ],
    actions: [
      { label: "Read open source licenses", icon: "open-in-new", url: `${website}/open-source-licenses/` },
      { label: "View license", icon: "file-document-outline", url: `${repository}/blob/main/LICENSE` },
    ],
  },
  support: {
    sections: [{ title: "Support Pocket Metro", body: "Star the project on GitHub, share it with other Expo developers, or contribute a fix." }],
    actions: [{ label: "Star the project", icon: "star-outline", url: repository },
      supportGuide],
  },
  issue: {
    sections: [
      { title: "Reproduce the issue", body: "Include the Pocket Metro version, Android version, steps to reproduce, and relevant server output." },
      { title: "Public reports", body: "GitHub issues are public. Remove private paths, tokens, and personal data from anything you paste." },
    ],
    actions: [{ label: "Open a bug report", icon: "bug-outline", url: `${issues}/new?title=Bug%3A%20` },
      { label: "View open issues", icon: "format-list-bulleted", url: issues }, supportGuide],
  },
  feature: {
    sections: [
      { title: "Describe your workflow", body: "Explain what you’re trying to do and what change would make it easier." },
      { title: "Before posting", body: "GitHub issues are public. Remove private paths, tokens, and personal data from anything you paste." },
    ],
    actions: [{ label: "Open a feature request", icon: "lightbulb-outline", url: `${issues}/new?title=Feature%20request%3A%20` }, supportGuide],
  },
} as const;

export type InformationDestination = keyof typeof information;
export const supportDestinations = ["support", "issue", "feature"] as const;
const aboutSections = [
  { label: "Info", destinations: ["app", "developer"] },
  { label: "Legal", destinations: ["privacy", "licenses"] },
] as const;
export function AboutModal({ visible, onDismiss, dismissable, onOpen }: {
  visible: boolean;
  onDismiss: () => void;
  dismissable: boolean;
  onOpen: (destination: InformationDestination) => void;
}) {
  const { dark } = useTheme();
  const groups = aboutSections.map(section => ({
    label: section.label,
    rows: section.destinations.map(destination => ({ ...information[destination], onPress: () => onOpen(destination) })),
  }));
  return <AboutModalLayout visible={visible} title="About" onDismiss={onDismiss} dismissable={dismissable}
    name={appIdentity.name} summary="On-device bundle testing for Android" logo={<PocketMetroLogo size={60} light={dark} />}
    groups={groups} version={{ label: "Version", description: "Installed app build", value: appConfig.expo.version }} />;
}

export function InformationModal({ destination, onDismiss }: { destination: InformationDestination | null; onDismiss: () => void }) {
  const detail = destination ? { key: destination, label: information[destination].label, ...informationContent[destination] } : null;
  return <InformationModalLayout detail={detail} onDismiss={onDismiss} openLinkError="Could not open the link" />;
}
