// npm run seed : add or update the hackathons from data/hackathons.json
import "dotenv/config";
import mongoose from "mongoose";
import { seedHackathons } from "./seed.js";

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is not set.");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
console.log(`Upserted ${await seedHackathons()} hackathons`);
await mongoose.disconnect();