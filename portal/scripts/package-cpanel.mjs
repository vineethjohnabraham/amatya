// Builds release/amatya-portal/: a self-contained copy for cPanel or any Node host.
// The server and Express are bundled into server/index.mjs, so the host never needs "npm install".
//   npm run package:cpanel     (run `npm run build` first for the front end)
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "release", "amatya-portal");

if (!fs.existsSync(path.join(ROOT, "dist", "index.html"))) {
  console.error("dist/ is missing. Run `npm run build` first.");
  process.exit(1);
}
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "server"), { recursive: true });

// ESM output that can still load Express's CommonJS internals.
const banner = { js: "import { createRequire as __amatyaRequire } from 'node:module'; const require = __amatyaRequire(import.meta.url);" };
const common = {
  bundle: true, platform: "node", format: "esm", target: "node22", banner, legalComments: "none",
  external: ["vite", "node:*"], // vite is only used in local development
  logLevel: "warning",
};
await build({ ...common, entryPoints: [path.join(ROOT, "server", "index.js")], outfile: path.join(OUT, "server", "index.mjs") });
await build({ ...common, entryPoints: [path.join(ROOT, "server", "demo-accounts.js")], outfile: path.join(OUT, "server", "demo-accounts.mjs") });

fs.cpSync(path.join(ROOT, "dist"), path.join(OUT, "dist"), { recursive: true });
fs.copyFileSync(path.join(ROOT, "README-CPANEL.md"), path.join(OUT, "README-CPANEL.md"));
const startup = fs.readFileSync(path.join(ROOT, "app.cjs"), "utf8")
  .replace('import("./server/index.js")', 'import("./server/index.mjs")')
  // The packaged build is always production (setup code required, built pages served),
  // even if the hosting panel's "Application mode" is left on Development.
  .replace('process.env.NODE_ENV = process.env.NODE_ENV || "production";', 'process.env.NODE_ENV = "production";\nprocess.argv.push("--prod");');
// cPanel's default startup file is app.js (it writes an "It works!" placeholder there), so ship
// both names with the same CommonJS code. package.json has no "type": "module", so app.js is CommonJS.
fs.writeFileSync(path.join(OUT, "app.cjs"), startup);
fs.writeFileSync(path.join(OUT, "app.js"), startup);
fs.writeFileSync(
  path.join(OUT, "package.json"),
  JSON.stringify({
    name: "amatya-portal",
    version: "1.2.0",
    private: true,
    description: "AMATYA Portal: self-contained Node.js build (no npm install needed)",
    main: "app.js",
    engines: { node: ">=22.13" },
    scripts: { start: "node app.js", "demo-accounts": "node server/demo-accounts.mjs" },
    dependencies: {},
  }, null, 2) + "\n"
);

const size = (p) => fs.statSync(p).size;
console.log(`Packaged ${OUT}`);
console.log(`  server/index.mjs  ${(size(path.join(OUT, "server", "index.mjs")) / 1024).toFixed(0)} KB (server + Express)`);
