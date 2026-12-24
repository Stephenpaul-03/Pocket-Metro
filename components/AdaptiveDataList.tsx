import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { DataTable, IconButton, useTheme } from "react-native-paper";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";
import { DesignText as Text } from "@/components/DesignText";
import { OverflowMenu, type MenuAction } from "@/components/OverflowMenu";

export type DataColumn<Item> = {
  key: string;
  label: string;
  value: (item: Item) => string | number;
  numeric?: boolean;
};

type Selection = { keys: readonly string[]; onChange: (keys: string[]) => void };
type Sort = { key: string; direction: "ascending" | "descending" };

export function AdaptiveDataList<Item>({ rows, columns, getKey, rowActions, selection, compact, emptyMessage = "No items" }: {
  rows: readonly Item[];
  columns: readonly [DataColumn<Item>, ...DataColumn<Item>[]];
  getKey: (item: Item) => string;
  rowActions?: (item: Item) => readonly MenuAction[];
  selection?: Selection;
  compact?: {
    detail: (item: Item) => string;
    badges: (item: Item) => React.ReactNode;
    selected: (item: Item) => boolean;
    onPress: (item: Item) => void;
    disabled?: boolean;
    staggerOnMount?: boolean;
  };
  emptyMessage?: string;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = React.useState(0);
  const [sort, setSort] = React.useState<Sort>({ key: columns[0].key, direction: "ascending" });
  const table = width >= 600;
  const primary = columns[0];
  const sortColumn = columns.find(column => column.key === sort.key) ?? primary;
  const direction = sortColumn.key === sort.key ? sort.direction : "ascending";
  const sorted = React.useMemo(() => [...rows].sort((left, right) => {
    const a = sortColumn.value(left);
    const b = sortColumn.value(right);
    const comparison = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
    return direction === "ascending" ? comparison : -comparison;
  }), [rows, sortColumn, direction]);
  const selected = new Set(selection?.keys);
  const visibleKeys = rows.map(getKey);
  const selectedCount = visibleKeys.filter(key => selected.has(key)).length;
  const allSelected = selectedCount > 0 && selectedCount === visibleKeys.length;

  function sortBy(key: string) {
    setSort(current => ({ key, direction: current.key === key && current.direction === "ascending" ? "descending" : "ascending" }));
  }

  function toggleAll() {
    if (!selection) return;
    const visible = new Set(visibleKeys);
    selection.onChange(allSelected
      ? selection.keys.filter(key => !visible.has(key))
      : [...new Set([...selection.keys, ...visibleKeys])]);
  }

  const selectAll = selection && rows.length > 0 ? (
    <SelectionButton label={allSelected ? "Clear visible selection" : "Select all visible items"}
      checked={allSelected || (selectedCount > 0 ? "mixed" : false)} onPress={toggleAll} />
  ) : null;
  if (rows.length === 0) {
    return <Text accessibilityLiveRegion="polite" style={{ color: colors.onSurfaceVariant }}>{emptyMessage}</Text>;
  }

  if (compact) {
    return <View>{rows.map((item, index) => {
      const label = String(primary.value(item));
      return (
        <Animated.View key={getKey(item)}
          entering={compact.staggerOnMount ? FadeInDown.duration(200).delay(Math.min(index, 8) * 45).reduceMotion(ReduceMotion.System) : undefined}
          style={[styles.listRow, styles.compactRow, { borderBottomColor: colors.outline }]}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: compact.selected(item) }}
            disabled={compact.disabled} onPress={() => compact.onPress(item)} style={styles.details}>
            <Text variant="titleMedium">{label}</Text>
            <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{compact.detail(item)}</Text>
          </Pressable>
          {compact.badges(item)}
          {rowActions ? <OverflowMenu label={`Actions for ${label}`} actions={rowActions(item)} compact /> : null}
        </Animated.View>
      );
    })}</View>;
  }

  return (
    <View onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {table ? (
        <DataTable>
          <DataTable.Header style={styles.tableRow}>
            {selection ? <View style={styles.selectionSlot}>{selectAll}</View> : null}
            {columns.map(column => (
              <DataTable.Title key={column.key} numeric={column.numeric}
                accessibilityLabel={sortColumn.key === column.key ? `${column.label}, sorted ${direction}` : `Sort by ${column.label}`}
                sortDirection={sortColumn.key === column.key ? direction : undefined} onPress={() => sortBy(column.key)}>
                {column.label}
              </DataTable.Title>
            ))}
            {rowActions ? <View style={styles.actionSlot} /> : null}
          </DataTable.Header>
          {sorted.map(item => {
            const key = getKey(item);
            const label = String(primary.value(item));
            return (
              <DataTable.Row key={key} style={styles.tableRow}>
                {selection ? <View style={styles.selectionSlot}>{selectionButton(selection, key, label, selected.has(key))}</View> : null}
                {columns.map(column => <DataTable.Cell key={column.key} numeric={column.numeric}>{column.value(item)}</DataTable.Cell>)}
                {rowActions ? <View style={styles.actionSlot}><OverflowMenu label={`Actions for ${label}`} actions={rowActions(item)} /></View> : null}
              </DataTable.Row>
            );
          })}
        </DataTable>
      ) : (
        <>
          <View style={[styles.listRow, { borderBottomColor: colors.outlineVariant }]}>
            {selectAll}
            <Text style={styles.details} accessibilityLiveRegion="polite">{sortColumn.label}, {direction}</Text>
            <OverflowMenu label="Sort items" icon="sort" actions={columns.map(column => ({
              key: column.key, label: column.label,
              icon: column.key === sortColumn.key ? (direction === "ascending" ? "arrow-up" : "arrow-down") : undefined,
              onPress: () => sortBy(column.key),
            }))} />
          </View>
          {sorted.map(item => {
            const key = getKey(item);
            const label = String(primary.value(item));
            return (
              <View key={key} style={[styles.listRow, { borderBottomColor: colors.outlineVariant }]}>
                {selection ? selectionButton(selection, key, label, selected.has(key)) : null}
                <View style={styles.details}>
                  <Text variant="titleMedium">{label}</Text>
                  {columns.slice(1).map(column => (
                    <Text key={column.key} variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{column.label} · {column.value(item)}</Text>
                  ))}
                </View>
                {rowActions ? <OverflowMenu label={`Actions for ${label}`} actions={rowActions(item)} /> : null}
              </View>
            );
          })}
        </>
      )}
    </View>
  );
}

function selectionButton(selection: Selection, key: string, label: string, checked: boolean) {
  return <SelectionButton label={label} checked={checked} onPress={() => selection.onChange(
    checked ? selection.keys.filter(item => item !== key) : [...selection.keys, key],
  )} />;
}

function SelectionButton({ label, checked, onPress }: { label: string; checked: boolean | "mixed"; onPress: () => void }) {
  return <IconButton icon={checked === "mixed" ? "minus-box" : checked ? "checkbox-marked" : "checkbox-blank-outline"}
    style={{ borderRadius: 0 }} accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }} size={20} onPress={onPress} />;
}

const styles = StyleSheet.create({
  tableRow: { paddingHorizontal: 0 },
  selectionSlot: { width: 52 },
  actionSlot: { width: 52, alignItems: "flex-end" },
  listRow: { flexDirection: "row", alignItems: "center", minHeight: 48, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  compactRow: { paddingStart: 16, paddingEnd: 8, borderBottomWidth: 1 },
  details: { flex: 1, minWidth: 0, paddingVertical: 8, gap: 2 },
});
