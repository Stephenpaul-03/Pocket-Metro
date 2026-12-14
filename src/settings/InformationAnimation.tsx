import React from "react";
import { UIManager, View } from "react-native";
import type LottieView from "lottie-react-native";
import { Icon, useTheme } from "react-native-paper";
import { useMotionEnabled } from "@/components/animations/Motion";
import type { InformationDestination } from "./SettingsInformation";

const animations = {
  app: require("../../assets/information/app.json"),
  developer: require("../../assets/information/developer.json"),
  privacy: require("../../assets/information/privacy.json"),
  licenses: require("../../assets/information/licenses.json"),
  support: require("../../assets/information/support.json"),
  issue: require("../../assets/information/issue.json"),
  feature: require("../../assets/information/feature.json"),
} as const;

const NativeLottie: typeof LottieView | null = UIManager.getViewManagerConfig("LottieAnimationView")
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- Keep a static fallback on older native builds.
  ? require("lottie-react-native").default : null;

export function InformationAnimation({ name, icon, color }: { name: InformationDestination; icon: string; color: string }) {
  const motion = useMotionEnabled();
  const { colors } = useTheme();
  return <View accessible={false} importantForAccessibility="no-hide-descendants"
    style={{ height: 148, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: colors.surface }}>
    {NativeLottie ? <NativeLottie key={`${name}:${motion}`} source={animations[name]} autoPlay={motion} loop={motion}
      progress={motion ? undefined : 0.5} style={{ width: 144, height: 144 }} />
      : <Icon source={icon} color={color} size={64} />}
  </View>;
}
