export class AgentService {
  constructor({
    llm,
    context,
    tools,
    approvals,
    sessions,
    projects,
    messages,
    toolCalls,
    maxSteps = 25,
  }) {
    Object.assign(this, {
      llm,
      context,
      tools,
      approvals,
      sessions,
      projects,
      messages,
      toolCalls,
      maxSteps,
    });
    this.running = new Set();
  }

  async run({ sessionId, userText, emit }) {
    if (this.running.has(sessionId))
      throw new Error("This session is already running");
    this.running.add(sessionId);
    try {
      const session = this.sessions.get(sessionId);
      const project = this.projects.get(session.project_id);
      const ctx = { root: project.root_path };

      this.messages.add(sessionId, { role: "user", content: userText });
      if (session.title === "New session") {
        this.sessions.rename?.(
          sessionId,
          userText.replace(/\s+/g, " ").trim().slice(0, 50),
        );
      }

      for (let step = 0; step < this.maxSteps; step++) {
        const prompt = this.context.build({
          project,
          messages: this.messages.list(sessionId),
        });
        const reply = await this.llm.chat({
          model: session.model,
          messages: prompt,
          tools: this.tools.definitions(),
        });

        this.messages.add(sessionId, {
          role: "assistant",
          content: reply.content ?? null,
          tool_calls: reply.tool_calls,
        });
        if (reply.content) emit("assistant", { text: reply.content });

        if (!reply.tool_calls?.length) {
          this.sessions.touch?.(sessionId);
          emit("done", {});
          return;
        }

        for (const call of reply.tool_calls) {
          const name = call.function.name;
          let args = {};
          let result;
          let status = "done";

          try {
            args = JSON.parse(call.function.arguments || "{}");
          } catch {
            result = "Error: arguments were not valid JSON";
            status = "error";
          }

          emit("tool_call", { id: call.id, name, args });

          if (result === undefined) {
            try {
              const tool = this.tools.get(name);
              if (tool?.needsApproval) {
                const ok = await this.approvals.request({
                  sessionId,
                  name,
                  args,
                  emit,
                });
                if (!ok) {
                  result = "The user denied this action.";
                  status = "denied";
                }
              }
              if (result === undefined)
                result = String(await this.tools.run(name, args, ctx));
            } catch (e) {
              result = `Error: ${e.message}`;
              status = "error";
            }
          }

          this.toolCalls.log({
            sessionId,
            callId: call.id,
            name,
            args,
            result,
            status,
          });
          this.messages.add(sessionId, {
            role: "tool",
            tool_call_id: call.id,
            content: result,
          });
          emit("tool_result", {
            id: call.id,
            name,
            status,
            result: result.slice(0, 2000),
          });
        }
      }
      emit("error", { message: `Stopped after ${this.maxSteps} steps` });
    } finally {
      this.running.delete(sessionId);
    }
  }
}
