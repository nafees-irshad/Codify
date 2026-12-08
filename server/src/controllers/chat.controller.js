import { z } from "zod";

const bodySchema = z.object({ content: z.string().min(1) });

export const chatController = ({ agent, approvals, sessionService }) => ({
  send: async (req, res) => {
    const sessionId = Number(req.params.id);
    sessionService.get(sessionId);
    const { content } = bodySchema.parse(req.body);

    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    const emit = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
    res.on("close", () => approvals.cancelSession(sessionId));

    try {
      await agent.run({ sessionId, userText: content, emit });
    } catch (e) {
      emit("error", { message: e.message });
    }
    res.end();
  },
});
