import React from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { motionLayout, useMotionEnabled } from "./Motion";
import { SettingsDetailContext } from "@/components/layout/DetailContext";
import { useManagementEntranceReady } from "./UseManagementEntrance";

/** One UI-thread timeline survives row rerenders, sorting and native completion. */
export function useManagementEntranceProgress(duration = 500) {
  const ready = useManagementEntranceReady();
  const enabled = useMotionEnabled();
  const started = React.useRef(false);
  const progress = useSharedValue(enabled ? 0 : 1);
  React.useEffect(() => {
    if (!enabled) {
      started.current = true;
      progress.value = 1;
    } else if (ready && !started.current) {
      started.current = true;
      progress.value = withTiming(1, { duration, easing: Easing.linear });
    }
  }, [ready, enabled, progress, duration]);
  return progress;
}

/** Keep the final row style owned by the UI thread after the entrance ends. */
export function ManagementEntranceItem({
  children,
  progress,
  animate = true,
  index,
  duration = 500,
  stagger = 30,
  style,
}: {
  children: React.ReactNode;
  progress: SharedValue<number>;
  animate?: boolean;
  index: number;
  duration?: number;
  stagger?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const embedded = React.useContext(SettingsDetailContext);
  const enabled = useMotionEnabled();
  const animatedStyle = useAnimatedStyle(() => {
    const phase = animate
      ? Math.max(
          0,
          Math.min(1, (progress.value * duration - Math.min(index * stagger, duration - 260)) / 260),
        )
      : 1;
    const shown = 1 - Math.pow(1 - phase, 3);
    return {
      opacity: shown,
      transform: [{ translateY: (1 - shown) * 10 }],
    };
  });
  return (
    <Animated.View collapsable={false} layout={embedded && enabled ? motionLayout : undefined} style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}
