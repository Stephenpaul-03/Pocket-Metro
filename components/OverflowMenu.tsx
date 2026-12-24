import React from "react";
import { Animated as NativeAnimated, BackHandler, Easing, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import { Icon, IconButton, Portal, useTheme } from "react-native-paper";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DesignText as Text } from "@/components/DesignText";
import { useMotionEnabled } from "@/components/animations/Motion";

type IconSource = React.ComponentProps<typeof IconButton>["icon"];

export type MenuAction = {
  key: string;
  label: string;
  icon?: IconSource;
  disabled?: boolean;
  onPress: () => void;
};

const optionGap = 6;
const optionStagger = 40;
const anchorGap = 8;
const screenGutter = 12;

type AnchorLayout = { x: number; y: number; width: number; height: number; availableWidth: number; availableHeight: number };

export function OverflowMenu({ actions, label = "More actions", icon = "dots-vertical", compact = false }: {
  actions: readonly MenuAction[];
  label?: string;
  icon?: IconSource;
  compact?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const motion = useMotionEnabled();
  const [open, setOpen] = React.useState(false);
  const [anchor, setAnchor] = React.useState<AnchorLayout | null>(null);
  const trigger = React.useRef<View>(null);
  const frame = React.useRef<View>(null);
  const closing = React.useRef(false);
  const exit = React.useRef(new NativeAnimated.Value(0)).current;
  const optionHeight = Math.max(48, Math.ceil(20 * fontScale + 20));

  const close = React.useCallback((onClosed?: () => void) => {
    if (closing.current) return;
    closing.current = true;
    const finish = () => {
      setOpen(false);
      setAnchor(null);
      closing.current = false;
      onClosed?.();
    };
    if (!motion || !anchor) {
      finish();
      return;
    }
    NativeAnimated.timing(exit, { toValue: 1, duration: 150, easing: Easing.out(Easing.cubic), useNativeDriver: true })
      .start(({ finished }) => { if (finished) finish(); });
  }, [anchor, exit, motion]);
  React.useEffect(() => () => exit.stopAnimation(), [exit]);

  function openMenu() {
    exit.setValue(0);
    setOpen(true);
  }
  React.useEffect(() => {
    if (!open) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => { close(); return true; });
    return () => subscription.remove();
  }, [close, open]);

  function measureAnchor({ nativeEvent: { layout } }: LayoutChangeEvent) {
    const currentFrame = frame.current;
    currentFrame?.measureInWindow((left, top) => {
      trigger.current?.measureInWindow((x, y, width, height) => {
        if (currentFrame !== frame.current) return;
        setAnchor({ x: x - left, y: y - top, width, height, availableWidth: layout.width, availableHeight: layout.height });
      });
    });
  }

  function renderOptions() {
    if (!anchor || actions.length === 0) return null;

    const desiredHeight = actions.length * optionHeight + (actions.length - 1) * optionGap;
    const below = anchor.availableHeight - anchor.y - anchor.height - anchorGap;
    const above = anchor.y - anchorGap;
    const opensAbove = below < desiredHeight && above > below;
    const height = Math.min(desiredHeight, opensAbove ? above : below);
    if (height <= 0) return null;

    const width = Math.min(224, anchor.availableWidth);
    const left = Math.max(0, Math.min(anchor.x + anchor.width - width, anchor.availableWidth - width));
    const top = opensAbove ? anchor.y - anchorGap - height : anchor.y + anchor.height + anchorGap;
    const entrance = opensAbove ? FadeInDown : FadeInUp;
    // For an upward menu, start with the last option visible beside the trigger.
    const nearestIndex = opensAbove ? Math.ceil(height / (optionHeight + optionGap)) - 1 : 0;

    return (
      <NativeAnimated.View accessibilityRole="menu" style={[styles.menu, {
        left, top, width,
        opacity: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        transform: [{ translateY: exit.interpolate({ inputRange: [0, 1], outputRange: [0, opensAbove ? 8 : -8] }) }],
      }]}>
        <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: height }} contentContainerStyle={styles.options}>
          {actions.map((action, index) => (
            <Animated.View key={action.key}
              entering={motion ? entrance.duration(180).delay(Math.min(Math.abs(index - nearestIndex), 6) * optionStagger) : undefined}>
              <Pressable disabled={action.disabled}
                accessibilityRole="menuitem" accessibilityLabel={action.label} accessibilityState={{ disabled: action.disabled }}
                style={({ pressed }) => [styles.option, {
                  height: optionHeight,
                  backgroundColor: pressed ? colors.surfaceVariant : colors.elevation.level3,
                  borderColor: colors.outlineVariant,
                  opacity: action.disabled ? 0.55 : 1,
                }]}
                onPress={() => close(action.onPress)}>
                {action.icon ? <Icon source={action.icon} size={20} color={colors.onSurfaceVariant} /> : null}
                <Text variant="labelLarge" numberOfLines={1} style={styles.label}>{action.label}</Text>
              </Pressable>
            </Animated.View>
          ))}
        </ScrollView>
      </NativeAnimated.View>
    );
  }

  return (
    <>
      <IconButton ref={trigger} icon={icon} accessibilityLabel={label} accessibilityState={{ expanded: open }}
        style={[styles.trigger, compact && styles.compactTrigger]} disabled={actions.length === 0} onPress={openMenu} />
      {open ? (
        <Portal>
          <View style={StyleSheet.absoluteFill} accessibilityViewIsModal onAccessibilityEscape={() => close()} pointerEvents="box-none">
            <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={() => close()} style={StyleSheet.absoluteFill} />
            <View ref={frame} collapsable={false} onLayout={measureAnchor} pointerEvents="box-none" style={[StyleSheet.absoluteFill, {
              top: insets.top + screenGutter, bottom: insets.bottom + screenGutter,
              left: insets.left + screenGutter, right: insets.right + screenGutter,
            }]}>
              {renderOptions()}
            </View>
          </View>
        </Portal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { borderRadius: 0 },
  compactTrigger: { margin: 0 },
  menu: { position: "absolute" },
  options: { gap: optionGap },
  option: { borderWidth: StyleSheet.hairlineWidth, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16 },
  label: { flex: 1 },
});
