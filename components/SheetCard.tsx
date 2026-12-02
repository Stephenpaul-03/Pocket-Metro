import { settingsShape } from "@/theme/settingsShape";
import { ManagementEntranceItem, useManagementEntranceProgress } from "@/components/animations/ManagementEntranceItem";
import { SettingsCardEntranceContext } from "@/components/animations/SettingsCardEntrance";
import { SectionLabel } from "@/components/SectionLabel";
import type { SharedValue } from "react-native-reanimated";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import React from "react";
import { View, StyleProp, ViewStyle } from "react-native";
import { type MD3Theme } from "react-native-paper";

interface SheetCardProps {
  children: React.ReactNode;
  theme: MD3Theme;
  sectionLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function SheetCard(props: SheetCardProps) {
  const scope = React.useContext(SettingsCardEntranceContext);
  const id = React.useId();
  const rows = flattenRows(props.children);
  return scope
    ? <AnimatedSheetCard {...props} rows={rows} progress={scope.progress} duration={scope.duration} stagger={scope.stagger}
        cardIndex={scope.indexFor(id, rows.length + 1)} />
    : <StandaloneSheetCard {...props} rows={rows} />;
}
function StandaloneSheetCard(props: SheetCardProps & { rows: React.ReactNode[] }) {
  const progress = useManagementEntranceProgress();
  return <AnimatedSheetCard {...props} progress={progress} cardIndex={0} />;
}
function flattenRows(children: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(children).flatMap(child =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment
      ? flattenRows(child.props.children) : [child]);
}
function AnimatedSheetCard({ rows, theme, style, sectionLabel, progress, cardIndex, duration, stagger }: SheetCardProps & {
  rows: React.ReactNode[]; progress: SharedValue<number>; cardIndex: number; duration?: number; stagger?: number;
}) {
  const expressive = (theme as ExtendedMD3Theme).expressive;
  const cardStyle: StyleProp<ViewStyle> = [
    {
      marginHorizontal: 20,
      borderRadius: 20,
      overflow: "hidden",
      marginBottom: 20,
      backgroundColor: theme.colors.surface,
      borderWidth: 0.5,
      borderColor: theme.colors.outlineVariant,
    },
    expressive && { marginHorizontal: 16, borderRadius: 28, borderWidth: 0, padding: 4, marginBottom: 14 },
    style,
    settingsShape(theme as ExtendedMD3Theme, "group"),
  ];
  const content = (
    <>
      {sectionLabel ? (
        <ManagementEntranceItem progress={progress} index={cardIndex} duration={duration} stagger={stagger}>
          <SectionLabel label={sectionLabel} />
        </ManagementEntranceItem>
      ) : null}
      <ManagementEntranceItem progress={progress} index={cardIndex + (sectionLabel ? 1 : 0)} duration={duration} stagger={stagger} style={cardStyle}>
        {rows.map((child, index) => (
          <ManagementEntranceItem key={`${React.isValidElement(child) ? child.key : "row"}:${index}`}
            progress={progress} index={cardIndex + index + 1} duration={duration} stagger={stagger}>
            {child}
          </ManagementEntranceItem>
        ))}
      </ManagementEntranceItem>
    </>
  );
  return sectionLabel ? <View>{content}</View> : content;
}
