export type UpdateMeta = {
  package: string;
  appName?: string;
  scheme?: string;
  branch?: string;
  gitSha: string;
  commitMessage?: string;
  createdAt: string;
  fingerprint?: string;
};

type JsonObject = Record<string, unknown>;

export function object(value: unknown): JsonObject {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected a JSON object");
  return value as JsonObject;
}

function optionalText(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function readUpdateMeta(value: unknown, now: Date): UpdateMeta {
  if (value == null) return { package: "unknown", gitSha: "unknown", createdAt: now.toISOString() };
  const raw = object(value);
  const packageName = optionalText(raw.package);
  const gitSha = optionalText(raw.gitSha);
  const createdAt = optionalText(raw.createdAt);
  if (!packageName || !/^[\w]+(?:\.[\w]+)+$/.test(packageName) ||
      !gitSha || !/^[a-f0-9]{7,64}$/i.test(gitSha) ||
      !createdAt || !Number.isFinite(Date.parse(createdAt))) {
    throw new Error("pocket-metro.json must contain a valid package, gitSha, and createdAt");
  }
  const scheme = optionalText(raw.scheme);
  return {
    package: packageName,
    appName: optionalText(raw.appName),
    scheme: scheme && /^[a-z][a-z0-9+.-]*$/i.test(scheme) ? scheme : undefined,
    branch: optionalText(raw.branch),
    gitSha: gitSha.toLowerCase(),
    commitMessage: optionalText(raw.commitMessage),
    createdAt: new Date(createdAt).toISOString(),
    fingerprint: optionalText(raw.fingerprint),
  };
}

export function readBundlePath(value: unknown) {
  const android = object(object(object(value).fileMetadata).android);
  const path = android.bundle;
  if (typeof path !== "string" || !path.endsWith(".js") ||
      !path.split("/").every(segment => /^[\w.-]+$/.test(segment) && segment !== ".." && segment !== ".")) {
    throw new Error("The export must contain an Android JavaScript bundle. Use --no-bytecode.");
  }
  return path;
}

export function buildAssetPaths(value: unknown) {
  const paths: Record<string, string> = Object.create(null);
  for (const entry of Object.values(object(value))) {
    const { httpServerLocation, name, type, scales, fileHashes } = object(entry);
    if (typeof httpServerLocation !== "string" || typeof name !== "string" ||
        typeof type !== "string" || !Array.isArray(scales) || !Array.isArray(fileHashes) ||
        scales.length !== fileHashes.length) {
      throw new Error("Invalid Expo export asset map");
    }
    const location = "/" + httpServerLocation.replace(/^\/+|\/+$/g, "");
    if (location !== "/assets" && !location.startsWith("/assets/")) {
      throw new Error("Asset paths must be under /assets");
    }
    scales.forEach((scale, index) => {
      const hash = fileHashes[index];
      if (typeof scale !== "number" || !Number.isFinite(scale) || scale <= 0 ||
          typeof hash !== "string" || !/^[a-f0-9]+$/i.test(hash) ||
          !name || /[/\\?#]/.test(name) || !/^[a-z0-9]+$/i.test(type)) {
        throw new Error("Invalid asset scale, name, type or file hash");
      }
      const path = `${location}/${name}${scale === 1 ? "" : `@${scale}x`}.${type}`;
      const file = "assets/" + hash;
      // Expo Asset uses the first match when an export repeats a scale.
      paths[path] ??= file;
    });
  }
  return paths;
}
