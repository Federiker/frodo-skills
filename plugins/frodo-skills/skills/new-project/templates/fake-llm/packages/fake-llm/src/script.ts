/** One scripted answer: used when the last user message contains `when` (any message, without it). */
export interface Rule {
  when?: string;
  reply: string;
}

/** What the fake model says: the first matching rule answers; with none, it echoes the prompt. */
export interface Script {
  rules: Rule[];
}

/** The reply to a prompt under a script. */
export function replyTo(script: Script, prompt: string): string {
  const rule = script.rules.find(({ when }) => when === undefined || prompt.includes(when));
  return rule ? rule.reply : `Echo: ${prompt}`;
}

/** Reads a script from parsed JSON, refusing anything that is not one. */
export function parseScript(value: unknown): Script {
  if (!isRecord(value) || !Array.isArray(value.rules)) throw new Error("A script is an object with a rules array.");
  const rules = value.rules.map((rule, index): Rule => {
    if (!isRecord(rule) || typeof rule.reply !== "string") throw new Error(`Rule ${index} needs a reply string.`);
    if (rule.when !== undefined && typeof rule.when !== "string") throw new Error(`Rule ${index}'s when is not text.`);
    return rule.when === undefined ? { reply: rule.reply } : { when: rule.when, reply: rule.reply };
  });
  return { rules };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
