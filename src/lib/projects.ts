import fs from "fs";
import path from "path";

export type ProjectMeta = {
  name: string;
  description: string;
  audience?: string;
  sessionLengthMinutes?: number;
  learningGoals?: string[];
  devPort?: number;
  frameUrl?: string;
};

export type ProjectConfig = {
  id: string;
  folder: string;
  metadata: ProjectMeta;
};

const ROOT_DIR = process.cwd();

const IGNORED_FOLDERS = new Set([
  "node_modules",
  ".next",
  ".git",
  "src",
  "drizzle",
  "supabase",
  "scripts",
]);

export function getAllProjects(): ProjectConfig[] {
  const entries = fs.readdirSync(ROOT_DIR, { withFileTypes: true });
  const projects: ProjectConfig[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (IGNORED_FOLDERS.has(entry.name) || entry.name.startsWith(".")) {
      continue;
    }
    const metaPath = path.join(ROOT_DIR, entry.name, "metadata.json");
    if (!fs.existsSync(metaPath)) continue;

    try {
      const raw = fs.readFileSync(metaPath, "utf8");
      const metadata = JSON.parse(raw) as ProjectMeta;
      if (!metadata.name || !metadata.description) {
        continue;
      }

      if (metadata.frameUrl) {
        const trimmed = metadata.frameUrl.trim();
        const isAllowed =
          trimmed.startsWith("https://") ||
          trimmed.startsWith("http://localhost") ||
          trimmed.startsWith("http://127.0.0.1");
        if (!isAllowed) {
          delete (metadata as any).frameUrl;
        } else {
          metadata.frameUrl = trimmed;
        }
      }
      projects.push({
        id: entry.name,
        folder: entry.name,
        metadata,
      });
    } catch {
      // Ignore malformed metadata files
    }
  }

  projects.sort((a, b) => a.metadata.name.localeCompare(b.metadata.name));
  return projects;
}

export function getProjectById(id: string): ProjectConfig | null {
  const projects = getAllProjects();
  return projects.find((project) => project.id === id) ?? null;
}
