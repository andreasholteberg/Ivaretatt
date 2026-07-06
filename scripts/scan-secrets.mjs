import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const frontendTargets = [join(root, "dist", "assets"), join(root, "dist", "index.html")];
const serverOnlyNames = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_JWT_SECRET",
  "RESEND_API_KEY",
  "GEMINI_API_KEY",
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "CRON_SECRET",
];
function readEnvFile() {
  const envPath = join(root, ".env");
  if (!existsSync(envPath)) return {};
  const out = {};
  for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    out[key] = val;
  }
  return out;
}

// Scan for actual secret VALUES from both process.env and a local .env file,
// so a leaked key is caught even when it only exists in .env.
const envFileValues = readEnvFile();
const serverOnlyValues = [...new Set(
  serverOnlyNames
    .map((name) => process.env[name] || envFileValues[name])
    .filter((value) => value && value.length >= 8)
)];

function listFiles(target) {
  if (!existsSync(target)) return [];
  const info = statSync(target);
  if (info.isFile()) return [target];
  return readdirSync(target, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(target, entry.name);
    return entry.isDirectory() ? listFiles(fullPath) : [fullPath];
  });
}

const files = frontendTargets.flatMap(listFiles).filter((file) => /\.(js|css|html|map)$/.test(file));
const leaks = [];

for (const file of files) {
  const content = readFileSync(file, "utf8");
  for (const forbidden of serverOnlyNames) {
    if (content.includes(forbidden)) leaks.push(`${file}: variable name ${forbidden}`);
  }
  for (const value of serverOnlyValues) {
    if (content.includes(value)) leaks.push(`${file}: server secret value`);
  }
}

if (leaks.length > 0) {
  console.error("FRONTEND_BUNDLE_SECRET_SCAN=failed");
  for (const leak of leaks) console.error(leak);
  process.exit(1);
}

console.log(`FRONTEND_BUNDLE_SECRET_SCAN=clean files=${files.length}`);
