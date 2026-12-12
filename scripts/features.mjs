// Feature log tooling (see CLAUDE.md → Feature Log).
//
//   node scripts/features.mjs check   checks public/data/features.js
//   node scripts/features.mjs md      checks it, then writes FEATURES.md from it
//
// The check fails on: duplicate or non-kebab-case ids, unknown categories, statuses,
// audiences or layers, missing fields, features out of order (category, then name),
// file paths that don't exist, or anything that looks like a secret value.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import log, { CATEGORIES } from "../public/data/features.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const STATUSES = ["live", "beta", "partial", "deprecated", "planned"];
const AUDIENCES = ["user", "admin", "internal", "developer"];
const LAYERS = ["frontend", "backend", "fullstack", "infra", "tooling"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LABELS = { ai: "AI", db: "DB" }; // stack keys that aren't simply capitalised

function check() {
  const errors = [];
  const ids = new Set();
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  if (log.version !== pkg.version) errors.push(`version ${log.version} doesn't match package.json (${pkg.version})`);
  if (!DATE_RE.test(log.lastUpdated)) errors.push("lastUpdated must be YYYY-MM-DD");
  let prev = null;
  for (const f of log.features) {
    const at = `feature ${f.id ?? "(no id)"}`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.id ?? "")) errors.push(`${at}: id must be kebab-case`);
    if (ids.has(f.id)) errors.push(`${at}: duplicate id`);
    ids.add(f.id);
    for (const k of ["name", "description"]) if (!f[k]) errors.push(`${at}: missing ${k}`);
    if (!CATEGORIES.includes(f.category)) errors.push(`${at}: unknown category "${f.category}"`);
    if (!STATUSES.includes(f.status)) errors.push(`${at}: unknown status "${f.status}"`);
    if (!AUDIENCES.includes(f.audience)) errors.push(`${at}: unknown audience "${f.audience}"`);
    if (!LAYERS.includes(f.layer)) errors.push(`${at}: unknown layer "${f.layer}"`);
    if (f.addedOn && !DATE_RE.test(f.addedOn)) errors.push(`${at}: addedOn must be YYYY-MM-DD`);
    if (!f.files?.length) errors.push(`${at}: needs at least one file`);
    for (const file of f.files ?? []) if (file !== "FEATURES.md" && !existsSync(join(ROOT, file))) errors.push(`${at}: ${file} doesn't exist`);
    for (const v of f.envVars ?? []) if (!/^[A-Z][A-Z0-9_]*$/.test(v)) errors.push(`${at}: env var "${v}" should be a NAME only`);
    if (prev) {
      const order = CATEGORIES.indexOf(prev.category) - CATEGORIES.indexOf(f.category) || prev.name.localeCompare(f.name);
      if (order > 0) errors.push(`${at}: out of order (sort by category, then name; it should come before ${prev.id})`);
    }
    prev = f;
  }
  for (const c of log.changelog) if (!DATE_RE.test(c.date) || !c.summary) errors.push(`changelog entry ${JSON.stringify(c)} needs a date and summary`);
  // Rough guard against pasted secrets: long random-looking tokens or key prefixes.
  const text = readFileSync(join(ROOT, "public/data/features.js"), "utf8");
  if (/\b(sk-ant-|sk-|ghp_|xox[bp]-|AIza)[\w-]{10,}|\b(?=[A-Za-z0-9+_]*\d)(?=[A-Za-z0-9+_]*[A-Z])[A-Za-z0-9+_]{32,}\b/.test(text)) errors.push("features.js contains something that looks like a secret");
  return errors;
}

function markdown() {
  const files = (f) => f.files.map((p) => `\`${p}\``).join(", ");
  const extra = (f) => [
    `Files: ${files(f)}`,
    f.services?.length ? `Services: ${f.services.join(", ")}` : "",
    f.envVars?.length ? `Env: ${f.envVars.map((v) => `\`${v}\``).join(", ")}` : "",
    f.addedOn ? `Added: ${f.addedOn}` : "",
  ].filter(Boolean).join(" · ");
  const byCat = CATEGORIES.map((c) => [c, log.features.filter((f) => f.category === c)]).filter(([, list]) => list.length);
  const lines = [
    `# ${log.app} — Feature Log`,
    `Version ${log.version} · Last updated ${log.lastUpdated} · ${log.features.length} features`,
    "",
    "<!-- Generated from public/data/features.js by `npm run features:md`. Don't edit by hand. -->",
    "",
    "## Stack",
    ...Object.entries(log.stack).map(([k, v]) => `- ${LABELS[k] ?? k[0].toUpperCase() + k.slice(1).replace(/([A-Z])/g, " $1").toLowerCase()}: ${v}`),
    "",
    "## Summary",
    "| Category | Count | Live | Partial/Planned |",
    "|---|---|---|---|",
    ...byCat.map(([c, list]) => `| ${c} | ${list.length} | ${list.filter((f) => f.status === "live").length} | ${list.filter((f) => f.status !== "live").length} |`),
    `| **Total** | **${log.features.length}** | **${log.features.filter((f) => f.status === "live").length}** | **${log.features.filter((f) => f.status !== "live").length}** |`,
    "",
  ];
  for (const [c, list] of byCat) {
    lines.push(`## ${c}`);
    for (const f of list) {
      lines.push(`- **${f.name}** (\`${f.status}\`, ${f.audience}, ${f.layer}) — ${f.description}${f.notes ? ` _Note: ${f.notes}_` : ""}`);
      lines.push(`  ${extra(f)}`);
    }
    lines.push("");
  }
  lines.push("## Changelog", ...log.changelog.map((c) => `- ${c.date} — ${c.summary}`), "");
  return lines.join("\n");
}

const cmd = process.argv[2] ?? "check";
const errors = check();
if (errors.length) {
  console.error(`Feature log has ${errors.length} problem(s):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
if (cmd === "md") {
  writeFileSync(join(ROOT, "FEATURES.md"), markdown());
  console.log(`Wrote FEATURES.md (${log.features.length} features)`);
} else {
  console.log(`Feature log OK (${log.features.length} features)`);
}
