import { asc } from "drizzle-orm";

import type { Database } from "./database";
import { greetings } from "./schema";

/** One stored greeting: the scaffold's sample, to be replaced by the project's own data. */
export type Greeting = typeof greetings.$inferSelect;

/** Stores a greeting for a name and returns it as saved. */
export async function addGreeting(db: Database, name: string): Promise<Greeting> {
  const [row] = await db.insert(greetings).values({ name }).returning();
  if (!row) throw new Error("The database returned no row for the new greeting.");
  return row;
}

/** Every stored greeting, oldest first. */
export async function listGreetings(db: Database): Promise<Greeting[]> {
  return db.select().from(greetings).orderBy(asc(greetings.id));
}
