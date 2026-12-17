import { greeting } from "%%scope%%/core";

/** What a run prints and its exit code, kept apart from the process so it can be tested. */
export interface RunResult {
  code: number;
  output?: string;
  error?: string;
}

const USAGE = "Usage: %%name%% <name>";

export function run(args: string[]): RunResult {
  if (args.includes("--help") || args.includes("-h")) return { code: 0, output: USAGE };
  const [name, ...rest] = args;
  if (name === undefined || rest.length > 0) return { code: 2, error: USAGE };
  try {
    return { code: 0, output: greeting(name) };
  } catch (error) {
    return { code: 1, error: error instanceof Error ? error.message : String(error) };
  }
}
