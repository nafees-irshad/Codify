export class ToolService {
  constructor(tools) {
    this.tools = new Map(tools.map((t) => [t.name, t]));
  }
  definitions() {
    return [...this.tools.values()].map((t) => ({
      type: "function",
      function: { name: t.name, description: t.description, parameters: t.parameters },
    }));
  }
  get(name) { return this.tools.get(name); }
  async run(name, args, ctx) {
    const tool = this.get(name);
    if (!tool) throw new Error(`Unknown tool: ${name}`);
    for (const key of tool.parameters.required ?? []) {
      if (args[key] === undefined) throw new Error(`Missing required argument: ${key}`);
    }
    return tool.run(args, ctx);
  }
}
