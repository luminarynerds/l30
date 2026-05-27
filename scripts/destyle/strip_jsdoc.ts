import { Project, Node } from "ts-morph";
import * as path from "path";

const APPLY = process.argv.includes("--apply");
const ROOT = process.argv.find(a => !a.startsWith("--") && a !== process.argv[0] && a !== process.argv[1]) ?? "frontend/src";

const project = new Project({
  tsConfigFilePath: path.join(ROOT, "..", "tsconfig.json"),
  skipAddingFilesFromTsConfig: true,
});

project.addSourceFilesAtPaths(`${ROOT}/**/*.{ts,tsx}`);

let changed = 0;

function isTestFile(filePath: string): boolean {
  return /\.(test|spec)\.tsx?$/.test(filePath);
}

for (const sf of project.getSourceFiles()) {
  const fp = sf.getFilePath();
  if (isTestFile(fp)) continue;
  if (fp.endsWith('.d.ts')) continue;

  let touched = false;
  sf.forEachDescendant((node) => {
    // Targets: function declarations, methods, classes, interfaces, type aliases.
    // Skip arrow functions in props objects (low value, risk of accidental strip).
    const removable =
      Node.isFunctionDeclaration(node) ||
      Node.isMethodDeclaration(node) ||
      Node.isClassDeclaration(node) ||
      Node.isInterfaceDeclaration(node) ||
      Node.isTypeAliasDeclaration(node) ||
      Node.isEnumDeclaration(node) ||
      Node.isPropertyDeclaration(node);
    if (!removable) return;

    const getJsDocs = (node as any).getJsDocs;
    if (typeof getJsDocs !== "function") return;
    const docs = getJsDocs.call(node);
    if (!docs || docs.length === 0) return;
    for (const doc of docs) {
      const text = doc.getText();
      if (/SPDX|Copyright|License/i.test(text)) continue;
      try {
        doc.remove();
        touched = true;
      } catch (e) {
        console.warn(`SKIP: ${fp}: failed to remove JSDoc (${(e as Error).message.slice(0, 60)}...)`);
      }
    }
  });

  if (touched) {
    changed++;
    console.log((APPLY ? "CHANGE" : "WOULD CHANGE"), fp);
    if (APPLY) sf.saveSync();
  }
}

console.log(`${changed} file(s)`);
