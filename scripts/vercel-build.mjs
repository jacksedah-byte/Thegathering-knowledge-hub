// Vercel build. Production (and any environment with a Convex deploy key) deploys the Convex
// functions and builds against them. Previews without a key build the interface only, pointing at
// the production backend, so every branch gets a preview to look at.
import { execSync } from "node:child_process";
import fs from "node:fs";

const run = (cmd) => execSync(cmd, { stdio: "inherit" });

if (process.env.CONVEX_DEPLOY_KEY) {
  run("node scripts/setup-convex-env.mjs");
  run("npx convex deploy --cmd 'npx convex codegen && npm run build' --cmd-url-env-var-name VITE_CONVEX_URL");
} else {
  const url = process.env.VITE_CONVEX_URL || "https://robust-pigeon-321.convex.cloud";
  console.log(`[vercel-build] No CONVEX_DEPLOY_KEY (${process.env.VERCEL_ENV || "local"}): building the interface only against ${url}.`);
  const dir = "src/convex/_generated";
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(`${dir}/api.js`)) {
    fs.writeFileSync(`${dir}/api.js`, 'import { anyApi } from "convex/server";\nexport const api = anyApi;\nexport const internal = anyApi;\n');
    fs.writeFileSync(`${dir}/dataModel.js`, "export {};\n");
    fs.writeFileSync(`${dir}/server.js`, "export {};\n");
  }
  run(`VITE_CONVEX_URL=${url} npx vite build`);
}
