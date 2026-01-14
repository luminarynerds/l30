#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const target = path.join(process.cwd(), "node_modules", "drizzle-kit", "bin.cjs");

if (!fs.existsSync(target)) {
  process.exit(0);
}

const snippet = "              let checkValue = checks.constraint_definition;\n              const constraintName = checks.constraint_name;\n";
const replacement = [
  "              let checkValue = checks.constraint_definition;",
  "              const constraintName = checks.constraint_name;",
  "              if (typeof checkValue !== \"string\") {",
  "                console.warn(\"[drizzle-kit] Skipping check constraint without definition:\", constraintName);",
  "                continue;",
  "              }",
  ""
].join("\n");

const fileContents = fs.readFileSync(target, "utf8");
if (!fileContents.includes(snippet)) {
  process.exit(0);
}

const updated = fileContents.replace(snippet, replacement);
fs.writeFileSync(target, updated);
