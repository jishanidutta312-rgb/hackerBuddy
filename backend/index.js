import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { seedIfEmpty } from "./seed.js";

const { MONGODB_URI, SESSION_SECRET, PORT = 3000, NODE_ENV } = process.env;
const isProduction = NODE_ENV === "production";

if (!MONGODB_URI) {
  console.error("MONGODB_URI is not set. Copy .env.example to .env and add your MongoDB connection string.");
  process.exit(1);
}
if (isProduction && !SESSION_SECRET) {
  console.error("SESSION_SECRET must be set in production.");
  process.exit(1);
}
if (!SESSION_SECRET) console.warn("SESSION_SECRET is not set: using an insecure development secret.");

try {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  console.log("Connected to MongoDB");
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  process.exit(1);
}

const seeded = await seedIfEmpty();
if (seeded) console.log(`Seeded ${seeded} sample hackathons`);

const app = createApp({
  sessionSecret: SESSION_SECRET || "dev-only-secret-change-me",
  isProduction,
});

app.listen(PORT, () => console.log(`hackerBuddy running on port ${PORT}`));