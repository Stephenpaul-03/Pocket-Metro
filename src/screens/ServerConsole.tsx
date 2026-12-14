import React from "react";
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "react-native-paper";
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { DesignText as Text } from "@/components/DesignText";
import PocketMetro, { type ServerLogEntry } from "@/modules/pocket-metro-server";

const consoleHeight = 180;

export function ServerConsole({ open, close, bottom, toggleHeight }: { open: boolean; close: () => void; bottom: number; toggleHeight: number }) {
  const { colors } = useTheme();
  const [entries, setEntries] = React.useState<ServerLogEntry[]>([]);
  const height = useSharedValue(0);
  const scroll = React.useRef<ScrollView>(null);
  const follow = React.useRef(true);

  React.useEffect(() => {
    height.value = withTiming(open ? consoleHeight : 0, { duration: 200, reduceMotion: ReduceMotion.System });
    if (!open) return;
    follow.current = true;
    const refresh = () => {
      const next = PocketMetro.getServerLog();
      setEntries(current => current.at(-1)?.id === next.at(-1)?.id ? current : next);
    };
    refresh();
    const timer = setInterval(refresh, 750);
    const back = BackHandler.addEventListener("hardwareBackPress", () => { close(); return true; });
    return () => { clearInterval(timer); back.remove(); };
  }, [close, height, open]);

  const size = useAnimatedStyle(() => ({ height: height.value }));
  const transcript = entries.map(entry => {
    const time = new Date(entry.time).toLocaleTimeString([], { hour12: false });
    return `${time}  ${entry.level.padEnd(5)}  ${entry.message}`;
  }).join("\n");

  return (
    <View pointerEvents={open ? "box-none" : "none"} style={StyleSheet.absoluteFill} importantForAccessibility={open ? "auto" : "no-hide-descendants"}>
      {open ? <Pressable style={[StyleSheet.absoluteFill, { bottom: toggleHeight }]} onPress={close}
        accessibilityLabel="Collapse server log" /> : null}
      <Animated.View style={[styles.console, { bottom, backgroundColor: colors.surface, borderColor: colors.outlineVariant }, size]}>
        <ScrollView ref={scroll} style={{ height: consoleHeight }} contentContainerStyle={styles.transcript}
          onContentSizeChange={() => { if (follow.current) scroll.current?.scrollToEnd({ animated: false }); }}
          onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
            follow.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 36;
          }} scrollEventThrottle={32}>
          <Text selectable style={{ color: colors.onSurface, fontFamily: "monospace", fontSize: 12, lineHeight: 19 }}>
            {transcript || "No server output yet."}
          </Text>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  console: { position: "absolute", width: "94%", maxWidth: 600, alignSelf: "center",
    overflow: "hidden", borderRadius: 16, borderWidth: StyleSheet.hairlineWidth },
  transcript: { padding: 12 },
});
