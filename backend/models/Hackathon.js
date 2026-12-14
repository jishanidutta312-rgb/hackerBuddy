import mongoose from "mongoose";

export const MODES = ["online", "hybrid", "in-person"];

const hackathonSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    mode: { type: String, enum: MODES, required: true },
    location: { type: String, default: "" },
    tags: { type: [String], default: [] },
    prize: { type: String, default: "" },
    beginnerFriendly: { type: Boolean, default: false },
    url: { type: String, default: "" },
  },
  { timestamps: true }
);

// Status is derived from the dates, so it never goes stale in the database.
export function statusOf(hackathon, now = new Date()) {
  if (now < hackathon.startDate) return "upcoming";
  if (now <= hackathon.endDate) return "live";
  return "ended";
}

hackathonSchema.methods.toJSON = function () {
  return {
    id: this.id,
    slug: this.slug,
    title: this.title,
    description: this.description,
    startDate: this.startDate,
    endDate: this.endDate,
    mode: this.mode,
    location: this.location,
    tags: this.tags,
    prize: this.prize,
    beginnerFriendly: this.beginnerFriendly,
    url: this.url,
    status: statusOf(this),
  };
};

export default mongoose.model("Hackathon", hackathonSchema);