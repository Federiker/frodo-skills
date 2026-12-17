import { invoke } from "@tauri-apps/api/core";
import { z } from "zod";

// The native commands (packages/app/src-tauri/src/commands.rs), each with the shape of its answer
// checked, so the interface never works with something the Rust side did not send.

const Greeting = z.string();

/** The native side's greeting for a name; rejects with its error message. */
export async function greet(name: string): Promise<string> {
  return Greeting.parse(await invoke("greet", { name }));
}
