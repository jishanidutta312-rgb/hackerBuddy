import { readFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import Hackathon from "./models/Hackathon.js";

const dataFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "data/hackathons.json");

// Upserts by slug, so it is safe to run as often as you like.
export async function seedHackathons() {
  const items = JSON.parse(await readFile(dataFile, "utf8"));
  for (const item of items) {
    await Hackathon.updateOne({ slug: item.slug }, { $set: item }, { upsert: true });
  }
  return items.length;
}

// Run on server start: only fills an empty collection, never overwrites edits.
export async function seedIfEmpty() {
  if ((await Hackathon.estimatedDocumentCount()) === 0) return seedHackathons();
  return 0;
}