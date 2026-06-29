import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const frontendTargets = [join(root, "dist", "assets"), join(root, "dist", "index.html")];
const serverOnlyNames = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_JWT_SECRET",
  "RESEND_API_KEY",
  "GEMINI_API_KEY",
  "CRON_SECRET",
];
const serverOnlyValues = serverOnlyNames
  .map((name) => process.env[name])
  .filter((value) => value && value.length >= 8);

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
