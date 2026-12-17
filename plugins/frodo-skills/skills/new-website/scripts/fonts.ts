// Looks fonts up on npm (Fontsource packages) and prints the `fonts` entries render.ts takes:
//
//   bun fonts.ts display=fraunces body=source-sans-3 [mono=commit-mono] [--italic] [--subset=latin]
//
// The name is the Fontsource id (https://fontsource.org/fonts/<id>). The variable package is taken when there is one.
// `--italic` adds the body font's italic; `--subset` is the script whose file is preloaded (the others are fetched
// when a page uses them) and must be one the font has. A font is refused unless its package declares a licence that
// allows hosting the files with a site (OFL, Apache, Ubuntu, MIT, BSD or CC0), so none is used without checking.
import type { FontChoice } from "./font-choice";

const ALLOWED = /^(OFL-1\.[01]|Apache-2\.0|UFL-1\.0|MIT|BSD-[23]-Clause|CC0-1\.0)$/;
const STATIC_WEIGHTS = { display: [400, 600, 700], body: [400, 600, 700], mono: [400] };

interface Metadata {
  family: string;
  weights: number[];
  styles: string[];
  subsets: string[];
  category: string;
}

/** The font as its package describes it; the run stops if there is none, or its licence is not one of those allowed. */
export async function lookUp(
  role: FontChoice["role"],
  id: string,
  { subset = "latin", italic = false }: { subset?: string; italic?: boolean } = {},
): Promise<FontChoice> {
  if (!/^[a-z0-9-]+$/.test(id ?? "")) fail(`"${id}" is not a Fontsource id (as source-sans-3).`);
  const variable = await manifest(`@fontsource-variable/${id}`);
  const found = variable ?? (await manifest(`@fontsource/${id}`));
  if (!found) fail(`Fontsource has no "${id}" on npm.`);
  const licence = found.license ?? "none";
  if (!ALLOWED.test(licence)) fail(`${found.name} has the licence "${licence}", not one of those allowed. Choose another.`);

  const files = `https://cdn.jsdelivr.net/npm/${found.name}@${found.version}`;
  const metadata = (await (await get(`${files}/metadata.json`)).json()) as Metadata;
  if (!metadata.subsets.includes(subset)) fail(`${metadata.family} has no ${subset} (it has ${metadata.subsets.join(", ")}).`);
  const weights = STATIC_WEIGHTS[role].filter((weight) => metadata.weights.includes(weight));
  if (weights.length === 0) weights.push(metadata.weights[0] ?? 400);
  const slanted = italic && role === "body" && metadata.styles.includes("italic");
  const stylesheets = variable
    ? ["index.css", ...(slanted ? ["wght-italic.css"] : [])]
    : [...weights.map((weight) => `${weight}.css`), ...(slanted ? [`${weights[0]}-italic.css`] : [])];
  const preload = `files/${id}-${subset}-${variable ? "wght" : weights[0]}-normal.woff2`;
  // What the site will name must be there: not every family is laid out alike.
  for (const file of [...stylesheets, preload]) await get(`${files}/${file}`);
  return {
    role,
    package: found.name,
    version: `^${found.version}`,
    family: variable ? `${metadata.family} Variable` : metadata.family,
    licence,
    stylesheets,
    preload,
    generic: role === "mono" ? "monospace" : metadata.category === "serif" ? "serif" : "sans-serif",
  };
}

async function manifest(name: string): Promise<{ name: string; version: string; license?: string } | undefined> {
  const response = await fetch(`https://registry.npmjs.org/${name}/latest`);
  if (response.status === 404) return undefined;
  if (!response.ok) fail(`${name}: npm answered ${response.status}.`);
  return (await response.json()) as { name: string; version: string; license?: string };
}

async function get(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) fail(`${url}: ${response.status}.`);
  return response;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const italic = args.includes("--italic");
  const subset = (args.find((arg) => arg.startsWith("--subset=")) ?? "--subset=latin").slice(9);
  const wanted = args.filter((arg) => !arg.startsWith("--")).map((arg) => arg.split("=") as [string, string]);
  if (wanted.length === 0) fail("Usage: bun fonts.ts display=<id> body=<id> [mono=<id>] [--italic] [--subset=latin]");
  if (!wanted.some(([role]) => role === "body")) fail("A site needs a body font: body=<id>.");

  const choices: FontChoice[] = [];
  for (const [role, id] of wanted) {
    if (role !== "display" && role !== "body" && role !== "mono") fail(`Unknown role "${role}": display, body or mono.`);
    const choice = await lookUp(role, id, { italic, subset });
    if (choices.some((other) => other.package === choice.package)) {
      fail(`${choice.package} has two roles: name it once (headings use the body font where there is no display font).`);
    }
    choices.push(choice);
  }
  console.log(JSON.stringify(choices, null, 2));
}
