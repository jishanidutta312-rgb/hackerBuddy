import { Router } from "express";
import Hackathon, { MODES, statusOf } from "../models/Hackathon.js";
import { escapeRegex } from "../utils/http.js";

const router = Router();
const STATUS_ORDER = { live: 0, upcoming: 1, ended: 2 };

// GET /api/hackathons?mode=online|hybrid|in-person&beginner=true&q=text
router.get("/", async (req, res) => {
  const filter = {};
  if (MODES.includes(req.query.mode)) filter.mode = req.query.mode;
  if (req.query.beginner === "true") filter.beginnerFriendly = true;
  if (typeof req.query.q === "string" && req.query.q.trim()) {
    const rx = new RegExp(escapeRegex(req.query.q.trim().slice(0, 60)), "i");
    filter.$or = [{ title: rx }, { location: rx }, { tags: rx }];
  }

  const list = await Hackathon.find(filter).sort({ startDate: 1 });
  // Live first, then upcoming (soonest first), then ended.
  list.sort((a, b) => STATUS_ORDER[statusOf(a)] - STATUS_ORDER[statusOf(b)] || a.startDate - b.startDate);
  res.json({ hackathons: list });
});

export default router;