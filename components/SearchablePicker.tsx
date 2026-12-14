import React from "react";
import { FlatList, Image, Keyboard, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Button, Icon, useTheme } from "react-native-paper";
import { DesignText as Text } from "@/components/DesignText";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { ModalCloseButton } from "@/components/modal/ModalCloseButton";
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
        <View style={styles.header}>
          <ModalCloseButton onPress={close} />
          <Text variant="headlineSmall" accessibilityRole="header" style={styles.title}>{title}</Text>
        </View>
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
          renderItem={({ item }) => {
            const checked = props.multiple ? draft.includes(item.key) : props.value === item.key;
            return (
              <Pressable accessibilityRole={props.multiple ? "checkbox" : "radio"} accessibilityLabel={item.label}
                accessibilityState={{ checked, disabled: item.disabled }} disabled={item.disabled} onPress={() => choose(item.key)}
                style={({ pressed }) => [styles.row, (pressed || item.disabled) && styles.dimmed]}>
                {item.iconUri ? <Image source={{ uri: item.iconUri }} style={styles.icon} accessible={false} /> : null}
                <Text variant="bodyLarge" style={styles.optionLabel}>{item.label}</Text>
                <Icon source={checked ? "checkbox-marked" : "checkbox-blank-outline"} size={24}
                  color={checked ? colors.primary : colors.onSurfaceVariant} />
              </Pressable>
            );
          }}
        />
        {props.multiple ? (
          <Button mode="contained" onPress={() => { props.onChange([...draft]); close(); }}>Apply</Button>
        ) : null}
      </View>
    </AnimatedPaperModal>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, flexShrink: 1, minHeight: 0 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingVertical: 8 },
  dimmed: { opacity: 0.55 },
  icon: { width: 28, height: 28 },
  optionLabel: { flex: 1, minWidth: 0 },
  title: { flex: 1, paddingHorizontal: 8 },
  empty: { padding: 16, textAlign: "center" },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
});
