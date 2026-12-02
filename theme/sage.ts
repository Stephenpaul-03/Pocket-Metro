import { expressiveSurfaces, mixHex } from "./expressivePalette";
import type { ExtendedMD3Theme } from "./buildPaperTheme";
export const sageType = {
  fontFamily: "Figtree-400",
  fontVariant: ["tabular-nums"] as "tabular-nums"[],
};
export function sageTheme(
  base: ExtendedMD3Theme,
  trueBlack = false,
): ExtendedMD3Theme {
  const colors = expressiveSurfaces(base.colors.primary, base.dark, trueBlack);
  const fonts = Object.fromEntries(
    Object.entries(base.fonts).map(([key, value]) => [
      key,
      {
        ...value,
        fontFamily: `Figtree-${key.startsWith("display") || key.startsWith("headline") ? 800 : key.startsWith("title") ? 700 : key.startsWith("label") ? 600 : 400}`,
        fontWeight: "normal",
      },
    ]),
  );
  return {
    ...base,
    expressive: true,
    roundness: 6,
    fonts: fonts as typeof base.fonts,
    colors: {
      ...base.colors,
      ...colors,
      onBackground: colors.onSurface,
      elevation: {
        ...base.colors.elevation,
        level1: colors.surface,
        level0: "transparent",
        level2: colors.surfaceVariant,
        level3: colors.surfaceVariant,
        level4: colors.surfaceVariant,
        level5: colors.surfaceVariant,
      },
    },
  };
}
/** A neutral tint for arbitrary entity colors; no product category defaults. */
export function entityTone(dark: boolean, color: string): [string, string] {
  const seed = /^#[0-9a-f]{6}$/i.test(color) ? color : "#006B5B";
  return dark
    ? [mixHex("#161D1A", seed, 0.26), "#DDE4DF"]
    : [mixHex("#FFFFFF", seed, 0.22), "#161D1A"];
}

export function isExpressiveTheme(theme: { expressive?: boolean }): boolean {
  return theme.expressive === true;
}
