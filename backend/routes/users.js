import { Router } from "express";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { escapeRegex } from "../utils/http.js";

const router = Router();

// GET /api/users?q=text   (logged-in users only; never returns emails)
router.get("/", requireAuth, async (req, res) => {
  const filter = { _id: { $ne: req.userId } };

  if (typeof req.query.q === "string" && req.query.q.trim()) {
    const rx = new RegExp(escapeRegex(req.query.q.trim().slice(0, 60)), "i");
    filter.$or = [{ name: rx }, { role: rx }, { college: rx }, { skills: rx }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(30);
  res.json({ users: users.map((u) => u.toPublic()) });
});

export default router;