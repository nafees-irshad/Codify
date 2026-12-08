import fs from "node:fs";
import path from "node:path";

const inside = (root, target) => {
  const rel = path.relative(root, target);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel));
};

export const isEnvFile = (name) => /^\.env(\..*)?$/i.test(name) && !/\.(example|sample)$/i.test(name);

export function resolveInside(root, p) {
  if (typeof p !== "string" || !p) throw new Error("path is required");
  const rootReal = fs.realpathSync(root);
  const abs = path.resolve(rootReal, p);
  if (!inside(rootReal, abs)) throw new Error(`Path is outside the project: ${p}`);

  let probe = abs;
  while (!fs.existsSync(probe)) probe = path.dirname(probe);
  if (!inside(rootReal, fs.realpathSync(probe))) throw new Error(`Path escapes the project via symlink: ${p}`);

  if (path.relative(rootReal, abs).split(path.sep).includes(".git")) throw new Error("Access to .git is not allowed");
  if (isEnvFile(path.basename(abs))) throw new Error("Access to .env files is not allowed");
  return abs;
}

export const toRel = (root, abs) => path.relative(fs.realpathSync(root), abs).split(path.sep).join("/");
