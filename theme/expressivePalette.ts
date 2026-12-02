import Color from "color";

/** Slightly richer category hues without adding a gray/black overlay. */
export function richerCategoryColor(value: string): string {
  return Color(value).saturate(0.4).darken(0.04).hex();
}

/** Mix explicit entity colors; app surfaces always use the neutral palette below. */
export function mixHex(
  surface: string,
  accent: string,
  amount: number,
): string {
  return (
    "#" +
    [1, 3, 5]
      .map((index) =>
        Math.round(
          parseInt(surface.slice(index, index + 2), 16) * (1 - amount) +
            parseInt(accent.slice(index, index + 2), 16) * amount,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
export function expressiveSurfaces(
  _primary: string,
  dark: boolean,
  trueBlack = false,
) {
  return dark ? {
    background: trueBlack ? "#000000" : "#111111",
    surface: "#1A1A1A",
    surfaceVariant: "#292929",
    onSurface: "#E3E3E3",
    onSurfaceVariant: "#C4C4C4",
  } : {
    background: "#EFEFEF",
    surface: "#FCFCFC",
    surfaceVariant: "#E7E7E7",
    onSurface: "#1B1B1B",
    onSurfaceVariant: "#474747",
  };
}
