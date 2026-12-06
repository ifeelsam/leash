import Anthropic from "@anthropic-ai/sdk";

export type DecideInput = { system: string; user: string };
/** Returns the raw (untrusted) structured output of the model. */
export type Decider = (i: DecideInput) => Promise<unknown>;

const schema = {
  type: "object",
  properties: {
    action: { type: "string", enum: ["buy", "hold"] },
    tokenIn: { type: "string" },
    tokenOut: { type: "string" },
    amountIn: { type: "string", description: "decimal amount of tokenIn, e.g. 100" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    reasoning: { type: "string", description: "short plain text, max 240 chars" },
    inputsUsed: { type: "object", additionalProperties: true },
  },
  required: ["action", "tokenIn", "tokenOut", "amountIn", "confidence", "reasoning", "inputsUsed"],
} as const;

/** Anthropic provider: forces a single tool call so the output is structured JSON. */
export function anthropicDecider(model = process.env.LLM_MODEL ?? "claude-sonnet-5-5", apiKey = process.env.ANTHROPIC_API_KEY): Decider {
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY not set");
  const client = new Anthropic({ apiKey });
  return async ({ system, user }) => {
    const res = await client.messages.create({
      model,
      max_tokens: 600,
      system,
      messages: [{ role: "user", content: user }],
      tools: [{ name: "decide", description: "Submit the trading decision.", input_schema: schema as any }],
      tool_choice: { type: "tool", name: "decide" },
    });
    const block = res.content.find((b) => b.type === "tool_use");
    return block && block.type === "tool_use" ? block.input : null;
  };
}

/**
 * Claude Code CLI provider: same model, structured output via --json-schema, no API key needed (uses the local
 * `claude` login). Hooks/skills are disabled so only the prompt matters.
 */
export function claudeCliDecider(model = process.env.LLM_MODEL ?? "claude-sonnet-5-5"): Decider {
  return async ({ system, user }) => {
    const { execFileSync } = await import("node:child_process");
    const out = execFileSync(
      "claude",
      ["-p", user, "--model", model, "--system-prompt", system, "--json-schema", JSON.stringify(schema), "--output-format", "json",
        "--no-session-persistence", "--disable-slash-commands", "--tools", ""],
      { encoding: "utf8", maxBuffer: 16 * 1024 * 1024, timeout: 180_000, stdio: ["ignore", "pipe", "pipe"] },
    );
    const j = JSON.parse(out);
    if (j.structured_output) return j.structured_output;
    try { return JSON.parse(j.result); } catch { return null; }
  };
}
