import fs from "node:fs";
import path from "node:path";
import { HttpError } from "../utils/httpError.js";

export class ProjectService {
  constructor({ projects }) {
    this.projects = projects;
  }

  // create: true makes the folder when it does not exist yet.
  create({ rootPath, name, create = false }) {
    const abs = path.resolve(rootPath);
    if (!fs.existsSync(abs)) {
      if (!create)
        throw new HttpError(
          404,
          `Folder does not exist: ${abs}`,
          "PATH_NOT_FOUND",
        );
      fs.mkdirSync(abs, { recursive: true });
    } else if (!fs.statSync(abs).isDirectory()) {
      throw new HttpError(400, `Not a directory: ${abs}`);
    }
    const real = fs.realpathSync(abs);
    return (
      this.projects.getByPath(real) ??
      this.projects.create({
        name: name || path.basename(real),
        rootPath: real,
      })
    );
  }
  list() {
    return this.projects.list();
  }
  get(id) {
    const p = this.projects.get(id);
    if (!p) throw new HttpError(404, "Project not found");
    return p;
  }
}
