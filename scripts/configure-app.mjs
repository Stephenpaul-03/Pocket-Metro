import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
export function validateIdentity({ name, slug, packageId }) {
  if (typeof name !== "string" || !name.trim() || name.trim().length > 60) throw new Error("Choose an app name between 1 and 60 characters.");
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(slug)) throw new Error("Use a lowercase slug, for example my-app.");
  if (!/^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*){2,}$/.test(packageId)) throw new Error("Use a lowercase package ID, for example com.example.myapp.");
  return { name: name.trim(), slug, scheme: slug, androidPackage: packageId, iosBundleIdentifier: packageId };
}
export function configureApp(root, options) {
  const identity = validateIdentity(options);
  const files = ["package.json", "package-lock.json"].map(file => {
    const value = JSON.parse(readFileSync(path.join(root, file), "utf8"));
    value.name = identity.slug;
    if (value.packages?.[""]) value.packages[""].name = identity.slug;
    return [file, value];
  });
  writeFileSync(path.join(root, "app.identity.json"), JSON.stringify(identity, null, 2) + "\n");
  for (const [file, value] of files) writeFileSync(path.join(root, file), JSON.stringify(value, null, 2) + "\n");
  return identity;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length !== 3) throw new Error('Usage: npm run configure -- "My App" my-app com.example.myapp');
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const identity = configureApp(root, { name: args[0], slug: args[1], packageId: args[2] });
  console.log(`Configured ${identity.name}. Rebuild native apps after changing identity.`);
}
