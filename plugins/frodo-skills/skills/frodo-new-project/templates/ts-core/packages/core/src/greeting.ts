/** The greeting for a name: the scaffold's sample, to be replaced by the project's first real code. */
export function greeting(name: string): string {
  const trimmed = name.trim();
  if (trimmed === "") throw new Error("A name is needed.");
  return `Hello, ${trimmed}!`;
}
