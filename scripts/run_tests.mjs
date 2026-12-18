import esbuild from "esbuild";
import { createRequire } from "node:module";

const out = esbuild.buildSync({
  entryPoints: ["scripts/test_organic.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
});

const require = createRequire(import.meta.url);
const fn = new Function("require", "module", "exports", out.outputFiles[0].text);
const mod = { exports: {} };
fn(require, mod, mod.exports);
