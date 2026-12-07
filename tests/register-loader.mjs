import { register } from "node:module";

const loaderSource = `
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC_DIR = "C:/Capstone/ceciz-fe-buyer/src";

async function resolveTsTarget(candidatePath) {
  for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    const full = candidatePath + ext;
    try {
      const st = await fs.stat(full);
      if (st.isFile()) return pathToFileURL(full).href;
    } catch {
      // continue
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const target = path.join(SRC_DIR, specifier.slice(2));
    const resolved = await resolveTsTarget(target);
    if (resolved) return { url: resolved, shortCircuit: true };
  }
  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.startsWith("file:///C:/Capstone/ceciz-fe-buyer/src/")
  ) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const target = path.resolve(parentDir, specifier);
    const resolved = await resolveTsTarget(target);
    if (resolved) return { url: resolved, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  const result = await nextLoad(url, context);
  if (url.startsWith("file:///C:/Capstone/ceciz-fe-buyer/src/") && result.source != null) {
    const text =
      typeof result.source === "string"
        ? result.source
        : Buffer.from(result.source).toString("utf8");
    if (text.includes("import.meta.env")) {
      const patched = text.replaceAll(
        "import.meta.env",
        "({ DEV: true, PROD: false, VITE_API_BASE_URL: 'http://localhost:3005', VITE_AUTH_URL: 'http://localhost:3005' })"
      );
      return {
        ...result,
        source: patched,
      };
    }
  }
  return result;
}
`;

register(`data:text/javascript;base64,${Buffer.from(loaderSource).toString("base64")}`, import.meta.url);
