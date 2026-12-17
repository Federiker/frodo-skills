#!/usr/bin/env bun
// The command-line entry point: only wiring, so the behaviour lives (and is tested) in run.ts.
import { run } from "./run";

const result = run(process.argv.slice(2));
if (result.output) console.log(result.output);
if (result.error) console.error(result.error);
process.exit(result.code);
