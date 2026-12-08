import { z } from "zod";
import { HttpError } from "../utils/httpError.js";

const bodySchema = z.object({ allow: z.boolean() });

export const approvalsController = ({ approvals }) => ({
  respond: (req, res) => {
    const { allow } = bodySchema.parse(req.body);
    if (!approvals.respond(req.params.id, allow)) throw new HttpError(404, "No such pending approval");
    res.json({ ok: true });
  },
});
