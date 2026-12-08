import { z } from "zod";

const createSchema = z.object({
  projectId: z.number().int(),
  title: z.string().optional(),
  model: z.string().optional(),
});

export const sessionsController = ({ sessionService }) => ({
  create: (req, res) =>
    res.status(201).json(sessionService.create(createSchema.parse(req.body))),
  list: (req, res) =>
    res.json(sessionService.listByProject(Number(req.query.projectId))),
  remove: (req, res) => {
    sessionService.remove(Number(req.params.id));
    res.json({ ok: true });
  },
  history: (req, res) =>
    res.json(sessionService.history(Number(req.params.id))),
});
