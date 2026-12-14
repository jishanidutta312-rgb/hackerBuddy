import { Router } from "express";
import mongoose from "mongoose";
import Team, { ROLES } from "../models/Team.js";
import Hackathon from "../models/Hackathon.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError, badRequest, escapeRegex, httpUrl, text } from "../utils/http.js";

const router = Router();

const userFields = "name role avatar";
const hackathonFields = "slug title";

function serialize(team, viewerId) {
  const members = team.members.map((m) => m.user).filter((u) => u && u.name); // populated users only
  const ownerId = String(team.owner?._id ?? team.owner);
  const isMember = viewerId ? team.members.some((m) => String(m.user?._id ?? m.user) === viewerId) : false;
  const filledSlots = team.members.length;

  return {
    id: team.id,
    name: team.name,
    pitch: team.pitch,
    capacity: team.capacity,
    memberCount: filledSlots,
    isFull: filledSlots >= team.capacity,
    openRoles: team.openRoles,
    hackathon: team.hackathon ? { slug: team.hackathon.slug, title: team.hackathon.title } : null,
    owner: team.owner?.name ? { id: ownerId, name: team.owner.name } : { id: ownerId },
    isOwner: viewerId ? ownerId === viewerId : false,
    isMember,
    repoUrl: team.repoUrl,
    // Chat/community link only for people already in the team.
    discordUrl: isMember ? team.discordUrl : "",
    members: members.map((u) => ({ id: u.id, name: u.name, role: u.role, avatar: u.avatar, isOwner: u.id === ownerId })),
  };
}

const populate = (query) =>
  query
    .populate("hackathon", hackathonFields)
    .populate("owner", userFields)
    .populate("members.user", userFields);

function objectId(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Team not found.");
  return id;
}

// GET /api/teams?hackathon=<slug>&q=text   (public: teams that still have open slots)
router.get("/", async (req, res) => {
  const filter = {};

  if (typeof req.query.hackathon === "string" && req.query.hackathon) {
    const hackathon = await Hackathon.findOne({ slug: req.query.hackathon.toLowerCase() });
    if (!hackathon) return res.json({ teams: [] });
    filter.hackathon = hackathon._id;
  }
  if (typeof req.query.q === "string" && req.query.q.trim()) {
    const rx = new RegExp(escapeRegex(req.query.q.trim().slice(0, 60)), "i");
    filter.$or = [{ name: rx }, { pitch: rx }, { openRoles: rx }];
  }
  // Only teams with room left: fewer members than capacity.
  filter.$expr = { $lt: [{ $size: "$members" }, "$capacity"] };

  const teams = await populate(Team.find(filter).sort({ createdAt: -1 }).limit(50));
  res.json({ teams: teams.map((t) => serialize(t, req.session.userId)) });
});

// GET /api/teams/mine
router.get("/mine", requireAuth, async (req, res) => {
  const teams = await populate(Team.find({ "members.user": req.userId }).sort({ createdAt: -1 }));
  res.json({ teams: teams.map((t) => serialize(t, req.userId)) });
});

// POST /api/teams
router.post("/", requireAuth, async (req, res) => {
  const body = req.body;
  const name = text(body.name, "Team name", { min: 2, max: 50 });
  const pitch = text(body.pitch, "Project pitch", { min: 10, max: 500 });

  const capacity = Number(body.capacity ?? 4);
  if (!Number.isInteger(capacity) || capacity < 2 || capacity > 5) throw badRequest("Team size must be between 2 and 5.");

  const openRoles = Array.isArray(body.openRoles) ? [...new Set(body.openRoles)] : [];
  if (openRoles.some((role) => !ROLES.includes(role))) throw badRequest("Unknown role selected.");

  let hackathon = null;
  if (body.hackathon) {
    hackathon = await Hackathon.findOne({ slug: String(body.hackathon).toLowerCase() });
    if (!hackathon) throw badRequest("That hackathon does not exist.");
  }

  const team = await Team.create({
    name,
    pitch,
    capacity,
    openRoles,
    hackathon: hackathon?._id ?? null,
    owner: req.userId,
    members: [{ user: req.userId }],
    repoUrl: httpUrl(body.repoUrl, "Repository link"),
    discordUrl: text(body.discordUrl, "Chat link", { max: 100, required: false }),
  });

  const full = await populate(Team.findById(team._id));
  res.status(201).json({ team: serialize(full, req.userId) });
});

// POST /api/teams/:id/join
// One atomic update: it only matches while the user is not a member AND a slot is free,
// so two people clicking "Join" for the last slot can never both get in.
router.post("/:id/join", requireAuth, async (req, res) => {
  const id = objectId(req.params.id);

  const updated = await Team.findOneAndUpdate(
    {
      _id: id,
      "members.user": { $ne: req.userId },
      $expr: { $lt: [{ $size: "$members" }, "$capacity"] },
    },
    { $push: { members: { user: req.userId } } },
    { returnDocument: "after" }
  );

  if (!updated) {
    const team = await Team.findById(id);
    if (!team) throw new HttpError(404, "Team not found.");
    if (team.members.some((m) => String(m.user) === req.userId)) throw new HttpError(409, "You are already in this team.");
    throw new HttpError(409, "This team is already full.");
  }

  const full = await populate(Team.findById(id));
  res.json({ team: serialize(full, req.userId) });
});

// POST /api/teams/:id/leave   (the owner deletes the team instead)
router.post("/:id/leave", requireAuth, async (req, res) => {
  const id = objectId(req.params.id);
  const team = await Team.findById(id);
  if (!team) throw new HttpError(404, "Team not found.");
  if (String(team.owner) === req.userId) throw new HttpError(409, "Team owners cannot leave. Delete the team instead.");

  const result = await Team.updateOne({ _id: id, "members.user": req.userId }, { $pull: { members: { user: req.userId } } });
  if (result.modifiedCount === 0) throw new HttpError(409, "You are not in this team.");
  res.json({ ok: true });
});

// DELETE /api/teams/:id   (owner only)
router.delete("/:id", requireAuth, async (req, res) => {
  const id = objectId(req.params.id);
  const result = await Team.deleteOne({ _id: id, owner: req.userId });
  if (result.deletedCount === 0) throw new HttpError(404, "Team not found, or you are not its owner.");
  res.json({ ok: true });
});

export default router;