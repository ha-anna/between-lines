import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("./files/", import.meta.url));
const project = resolve(process.argv[2] ?? ".");

async function listFiles(directory, prefix = "") {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = join(prefix, entry.name);
    if (entry.isDirectory()) files.push(...await listFiles(join(directory, entry.name), relative));
    if (entry.isFile()) files.push(relative);
  }
  return files;
}

async function exists(path) {
  try {
    const info = await stat(path);
    if (!info.isFile()) throw new Error("Expected a file at " + path);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

async function install() {
  const packagePath = join(project, "package.json");
  if (!await exists(packagePath)) throw new Error("Run this from the existing between-lines project root.");
  const pkg = JSON.parse(await readFile(packagePath, "utf8"));
  if (!pkg.dependencies?.next && !pkg.devDependencies?.next) {
    throw new Error("This package expects an existing Next.js project.");
  }

  for (const required of ["src/lib/session.ts", "src/app/login/actions.ts"]) {
    if (!await exists(join(project, required))) {
      throw new Error("Set up your working password gate first. Missing " + required);
    }
  }

  const files = await listFiles(source);
  const existing = new Set();
  for (const file of files) {
    if (await exists(join(project, file))) existing.add(file);
  }

  const backup = existing.size ? await mkdtemp(join(tmpdir(), "between-the-lines-backup-")) : null;
  if (backup) {
    for (const file of existing) {
      const path = join(backup, file);
      await mkdir(dirname(path), { recursive: true });
      await copyFile(join(project, file), path);
    }
    console.log("Original files backed up at " + backup);
  }

  const touched = [];
  try {
    for (const file of files) {
      const path = join(project, file);
      await mkdir(dirname(path), { recursive: true });
      touched.push(file);
      await copyFile(join(source, file), path);
    }
  } catch (error) {
    const restoreErrors = [];
    for (const file of touched.reverse()) {
      const path = join(project, file);
      try {
        if (backup && existing.has(file)) await copyFile(join(backup, file), path);
        else await rm(path, { force: true });
      } catch {
        restoreErrors.push(file);
      }
    }
    if (restoreErrors.length) console.error("Could not restore: " + restoreErrors.join(", "));
    throw error;
  }

  console.log("Installed " + files.length + " files in " + project);
  console.log("Run npm install google-auth-library @fontsource-variable/literata @fontsource-variable/instrument-sans @fontsource/gowun-batang");
}

try {
  await install();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
