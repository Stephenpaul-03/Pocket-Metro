import React from "react";
import { ScrollView, StyleSheet, Text as NativeText, type StyleProp, type ViewStyle } from "react-native";
import { useTheme } from "react-native-paper";
import { ContentCard } from "@/components/ContentCard";
import { DesignText as Text } from "@/components/DesignText";
import { EmptyState } from "@/components/EmptyStates";
import PocketMetro, { type ServerLogEntry } from "@/modules/pocket-metro-server";

// Older development builds can clear the displayed output before a native rebuild.
let clearedThrough = -1;

function readOutput() {
  return PocketMetro.getServerLog().filter(entry => entry.id > clearedThrough);
}

export function ServerConsole({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors, dark } = useTheme();
  const [entries, setEntries] = React.useState(readOutput);
  const scroll = React.useRef<ScrollView>(null);
  const follow = React.useRef(true);

  React.useEffect(() => {
    const refresh = () => {
      const next = readOutput();
      setEntries(current => current.at(-1)?.id === next.at(-1)?.id ? current : next);
    };
    refresh();
    const timer = setInterval(refresh, 750);
    return () => clearInterval(timer);
  }, []);

  function clear() {
    if (PocketMetro.clearServerLog) PocketMetro.clearServerLog();
    else clearedThrough = readOutput().at(-1)?.id ?? clearedThrough;
    follow.current = true;
    setEntries([]);
  }

  const levelColors: Record<ServerLogEntry["level"], string> = {
    INFO: dark ? "#8BDAAA" : "#226749",
    WARN: dark ? "#FFD166" : "#805500",
    ERROR: colors.error,
    LOG: dark ? "#91BDFF" : "#245EAB",
  };

  return (
    <ContentCard style={style} title="Server Output" icon="console-line"
      action={{ label: "Clear", disabled: !entries.length, onPress: clear }}>
      {entries.length ? (
        <ScrollView ref={scroll} contentContainerStyle={styles.transcript}
          onContentSizeChange={() => { if (follow.current) scroll.current?.scrollToEnd({ animated: false }); }}
          onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
            follow.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 36;
          }} scrollEventThrottle={32}>
          <Text selectable style={[styles.logText, { color: colors.onSurface }]}>
            {entries.map((entry, index) => (
              <NativeText key={entry.id} style={{ color: levelColors[entry.level] }}>
                {index > 0 ? "\n" : ""}{formatEntry(entry)}
              </NativeText>
            ))}
          </Text>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.emptyBody}>
          <EmptyState icon="console-line" title="No server output" subtitle="Server activity will appear here." />
        </ScrollView>
      )}
    </ContentCard>
  );
}

function formatEntry(entry: ServerLogEntry) {
  const time = new Date(entry.time).toLocaleTimeString([], { hour12: false });
  return `${time}  ${entry.level.padEnd(5)}  ${entry.message}`;
}

const styles = StyleSheet.create({
  transcript: { padding: 12 },
  logText: { fontFamily: "monospace", fontSize: 12, lineHeight: 19 },
  emptyBody: { flexGrow: 1 },
});
