import React from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { useMotionEnabled } from "@/components/animations/Motion";
import { DesignText as Text } from "@/components/DesignText";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { withOpacity } from "@/utils/color-helpers";

type SlidingPillToggleOption<T extends string> = {
  key: T;
  label: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  color: string;
};

function darkenHex(hex: string, amount = 0.18) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;

  const value = parseInt(clean, 16);
  const r = Math.max(0, Math.round(((value >> 16) & 255) * (1 - amount)));
  const g = Math.max(0, Math.round(((value >> 8) & 255) * (1 - amount)));
  const b = Math.max(0, Math.round((value & 255) * (1 - amount)));

  return `#${[r, g, b]
    .map((part) => part.toString(16).padStart(2, "0"))
    .join("")}`;
}

export function SlidingPillToggle<T extends string>({
  value,
  options,
  onChange,
  colorizeActive = true,
  neutralSlider = false,
}: {
  value: T;
  options: SlidingPillToggleOption<T>[];
  onChange: (value: T) => void;
  colorizeActive?: boolean;
  neutralSlider?: boolean;
}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const motionEnabled = useMotionEnabled();
  const [trackWidth, setTrackWidth] = React.useState(0);
  const slideAnim = React.useRef(new Animated.Value(0)).current;
  const dragProgress = React.useRef(0);
  const hasInitialized = React.useRef(false);
  const trackPadding = 4;
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.key === value),
  );
  const tabWidth =
    options.length > 0 ? (trackWidth - trackPadding * 2) / options.length : 0;
  const activeColor = options[activeIndex]?.color ?? theme.colors.primary;

  const slideTo = React.useCallback(
    (nextValue: T) => {
      const nextIndex = Math.max(
        0,
        options.findIndex((option) => option.key === nextValue),
      );
      slideAnim.stopAnimation(() => {
        Animated.timing(slideAnim, {
          toValue: nextIndex,
          useNativeDriver: true,
          duration: motionEnabled ? 200 : 0,
          easing: Easing.out(Easing.quad),
        }).start();
      });
    },
    [options, slideAnim, motionEnabled],
  );

  React.useEffect(() => {
    if (trackWidth === 0) return;

    if (!hasInitialized.current) {
      slideAnim.setValue(activeIndex);
      hasInitialized.current = true;
      return;
    }

    slideTo(value);
  }, [activeIndex, slideAnim, slideTo, trackWidth, value]);

  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .onBegin(() => {
      dragProgress.current = activeIndex;
      slideAnim.stopAnimation();
    })
    .onUpdate((event) => {
      if (tabWidth <= 0) return;
      const maxIndex = Math.max(0, options.length - 1);
      const next = Math.max(
        0,
        Math.min(
          maxIndex,
          dragProgress.current + event.translationX / tabWidth,
        ),
      );
      slideAnim.setValue(next);
    })
    .onEnd((event) => {
      if (tabWidth <= 0) return;
      const maxIndex = Math.max(0, options.length - 1);
      const nextIndex = Math.max(
        0,
        Math.min(
          maxIndex,
          Math.round(dragProgress.current + event.translationX / tabWidth),
        ),
      );
      const nextValue = options[nextIndex]?.key ?? value;
      slideTo(nextValue);
      if (nextValue !== value) onChange(nextValue);
    });

  return (
    <GestureHandlerRootView style={slidingStyles.root}>
      <GestureDetector gesture={panGesture}>
        <View
          style={[
            slidingStyles.track,
            {
              backgroundColor: theme.expressive
                ? tonalButtonSurface(theme)
                : theme.colors.surface,
              borderColor: theme.colors.outlineVariant,
              padding: trackPadding,
            },
          ]}
          onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
        >
          {trackWidth > 0 ? (
            <Animated.View
              style={[
                slidingStyles.slider,
                {
                  width: tabWidth,
                  top: trackPadding,
                  bottom: trackPadding,
                  left: trackPadding,
                  backgroundColor: neutralSlider
                      ? theme.colors.elevation.level2
                      : withOpacity(activeColor, 0.12),
                  borderColor: neutralSlider
                    ? theme.colors.outlineVariant
                    : withOpacity(darkenHex(activeColor), 0.45),
                  transform: [
                    {
                      translateX: slideAnim.interpolate({
                        inputRange: [0, Math.max(1, options.length - 1)],
                        outputRange: [
                          0,
                          tabWidth * Math.max(1, options.length - 1),
                        ],
                      }),
                    },
                  ],
                },
              ]}
            />
          ) : null}
          {options.map((option) => {
            const selected = option.key === value;
            const contentColor =
              colorizeActive && selected
                ? option.color
                : theme.colors.onSurfaceVariant;

            return (
              <Pressable
                key={option.key}
                accessible
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                accessibilityState={{ checked: selected }}
                onPress={() => { slideTo(option.key); onChange(option.key); }}
                aria-checked={selected}
                style={[
                  slidingStyles.tab,
                  theme.expressive && { minHeight: 44 },
                ]}
              >
                <MaterialCommunityIcons
                  name={option.icon}
                  size={theme.expressive ? 20 : 15}
                  color={contentColor}
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                  style={[
                    slidingStyles.label,
                    { color: contentColor },
                    theme.expressive && {
                      fontSize: 14,
                      lineHeight: 20,
                      fontWeight: "700",
                    },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const slidingStyles = StyleSheet.create({
  root: {
    alignSelf: "stretch",
    width: "100%",
  },
  track: {
    alignSelf: "stretch",
    borderRadius: 999,
    borderWidth: 0.5,
    flexDirection: "row",
    position: "relative",
    width: "100%",
  },
  slider: {
    borderRadius: 999,
    borderWidth: 0.5,
    position: "absolute",
  },
  tab: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 7,
    justifyContent: "center",
    minHeight: 38,
    minWidth: 0,
    paddingHorizontal: 8,
    paddingVertical: 8,
    zIndex: 1,
  },
  label: {
    fontSize: 11,
    lineHeight: 13,
  },
});
