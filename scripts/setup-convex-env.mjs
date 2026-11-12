#!/usr/bin/env node
/**
 * Runs on Vercel before `convex deploy`. Makes sure the Convex deployment has
 * the environment variables the Knowledge Hub needs:
 *
 * - JWT_PRIVATE_KEY / JWKS: Convex Auth signing keys. Generated here once, the
 *   first time, and stored only on the Convex deployment; never printed.
 * - SITE_URL: the Hub's public address (HUB_SITE_URL, or Vercel's production URL).
 * - RESEND_API_KEY, AUTH_EMAIL_FROM: copied from the Vercel project when present.
 *
 * Values are passed to the Convex CLI as arguments, never through a shell, and
 * nothing secret is logged. Runs only for production builds that have a
 * CONVEX_DEPLOY_KEY.
 */
import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";

const log = (msg) => console.log(`[setup-convex-env] ${msg}`);

if (!process.env.CONVEX_DEPLOY_KEY) {
  log("No CONVEX_DEPLOY_KEY: skipping (connect the Convex integration in Vercel).");
  process.exit(0);
}
if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  log(`VERCEL_ENV=${process.env.VERCEL_ENV}: skipping (production only).`);
  process.exit(0);
}

function convex(args, { quiet = true } = {}) {
  const res = spawnSync("npx", ["convex", ...args], {
    encoding: "utf8",
    stdio: quiet ? ["ignore", "pipe", "pipe"] : "inherit",
    env: process.env,
  });
  if (res.status !== 0) {
    // stderr from the CLI does not contain values we passed; stdout might.
    throw new Error(`convex ${args[0]} ${args[1] ?? ""} failed: ${(res.stderr || "").slice(0, 400)}`);
  }
  return res.stdout || "";
}

function existingNames() {
  const out = convex(["env", "list"]);
  return new Set(
    out
      .split("\n")
      .map((line) => line.split("=")[0].trim())
      .filter(Boolean),
  );
}

function setVar(name, value) {
  // "--" so values that start with "-" (PEM keys) are not read as flags.
  convex(["env", "set", "--", name, value]);
  log(`set ${name}`);
}

const names = existingNames();

if (!names.has("JWT_PRIVATE_KEY") || !names.has("JWKS")) {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const jwk = publicKey.export({ format: "jwk" });
  setVar("JWT_PRIVATE_KEY", pem.trimEnd().replace(/\n/g, " "));
  setVar("JWKS", JSON.stringify({ keys: [{ use: "sig", alg: "RS256", ...jwk }] }));
} else {
  log("signing keys already present");
}

const siteUrl =
  process.env.HUB_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "");
if (siteUrl) setVar("SITE_URL", siteUrl.replace(/\/+$/, ""));

for (const name of ["RESEND_API_KEY", "AUTH_EMAIL_FROM"]) {
  if (process.env[name]) setVar(name, process.env[name]);
}

log("done");
