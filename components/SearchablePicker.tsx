import React from "react";
import { FlatList, Image, Keyboard, StyleSheet, View, useWindowDimensions } from "react-native";
import { Button, Checkbox, RadioButton, useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { SettingsSheetHandle } from "@/components/modal/SheetHandle";

export type PickerOption = { key: string; label: string; iconUri?: string; disabled?: boolean };

type PickerSelection =
  | { multiple?: false; value: string | null; onChange: (value: string) => void }
  | { multiple: true; value: readonly string[]; onChange: (value: string[]) => void };

export function SearchablePicker(props: PickerSelection & {
  visible: boolean;
  title: string;
  options: readonly PickerOption[];
  onDismiss: () => void;
  searchPlaceholder?: string;
}) {
  const { visible, title, options, onDismiss, searchPlaceholder = "Search options" } = props;
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const [query, setQuery] = React.useState("");
  const [draft, setDraft] = React.useState<readonly string[]>([]);
  const wasVisible = React.useRef(false);

  React.useLayoutEffect(() => {
    if (visible && !wasVisible.current) {
      setQuery("");
      setDraft(props.multiple ? props.value : []);
    }
    wasVisible.current = visible;
  }, [visible, props.multiple, props.value]);

  const search = query.trim().toLocaleLowerCase();
  const results = options.filter(option => option.label.toLocaleLowerCase().includes(search));

  const choose = (key: string) => {
    if (props.multiple) {
      setDraft(current => current.includes(key) ? current.filter(item => item !== key) : [...current, key]);
    } else {
      props.onChange(key);
      close();
    }
  };

  function close() {
    Keyboard.dismiss();
    onDismiss();
  }

  return (
    <AnimatedPaperModal visible={visible} presentation="sheet" keyboardAware onDismiss={close}
      contentContainerStyle={{ backgroundColor: colors.surface, maxWidth: 520, alignSelf: "center" }}>
      <SettingsSheetHandle />
      <View style={styles.content}>
        <Text variant="headlineSmall" accessibilityRole="header">{title}</Text>
        <UniversalSearchBar value={query} onChangeText={setQuery} bg={colors.surfaceVariant} placeholder={searchPlaceholder} />
        <FlatList
          data={results}
          keyExtractor={option => option.key}
          keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0, flexShrink: 1, minHeight: 0, maxHeight: Math.min(320, height * 0.42) }}
          ListEmptyComponent={
            <Text accessibilityLiveRegion="polite" style={[styles.empty, { color: colors.onSurfaceVariant }]}>
              {search ? "No matching options" : "No options available"}
            </Text>
          }
          renderItem={({ item }) => (
            <View style={styles.row}>
              {item.iconUri ? <Image source={{ uri: item.iconUri }} style={styles.icon} /> : null}
              {props.multiple ? (
                <Checkbox.Item label={item.label} status={draft.includes(item.key) ? "checked" : "unchecked"}
                  disabled={item.disabled} onPress={() => choose(item.key)} style={styles.option} />
              ) : (
                <RadioButton.Item label={item.label} value={item.key} status={props.value === item.key ? "checked" : "unchecked"}
                  disabled={item.disabled} onPress={() => choose(item.key)} style={styles.option} />
              )}
            </View>
          )}
        />
        <View style={styles.actions}>
          <Button mode={props.multiple ? "outlined" : "text"} style={props.multiple ? styles.splitAction : undefined} onPress={close}>
            Cancel
          </Button>
          {props.multiple ? (
            <Button mode="contained" style={styles.splitAction} onPress={() => { props.onChange([...draft]); close(); }}>Apply</Button>
          ) : null}
        </View>
      </View>
    </AnimatedPaperModal>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, flexShrink: 1, minHeight: 0 },
  row: { flexDirection: "row", alignItems: "center" },
  icon: { width: 28, height: 28, borderRadius: 7, marginLeft: 8 },
  option: { flex: 1, paddingHorizontal: 8 },
  empty: { padding: 16, textAlign: "center" },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
  splitAction: { flex: 1, minWidth: 0 },
});
