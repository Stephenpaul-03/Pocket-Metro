import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export function assertFontsInstalled(projectRoot = root) {
  const fonts = ["Figtree-400.ttf", "Figtree-600.ttf", "Figtree-700.ttf", "Figtree-800.ttf", "BebasNeue-Regular.ttf"];
  const missing = fonts.filter(font => !existsSync(path.join(projectRoot, "assets/fonts", font)));
  if (missing.length) throw new Error(`Bundled fonts are missing: ${missing.join(", ")}. Restore them from Git.`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assertFontsInstalled();
  console.log("Bundled fonts are ready.");
}
