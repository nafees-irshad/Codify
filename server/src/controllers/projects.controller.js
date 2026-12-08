import { z } from "zod";

const createSchema = z.object({
  rootPath: z.string().min(1),
  name: z.string().optional(),
  create: z.boolean().optional(),
});

export const projectsController = ({ projectService }) => ({
  create: (req, res) =>
    res.status(201).json(projectService.create(createSchema.parse(req.body))),
  list: (req, res) => res.json(projectService.list()),
});
