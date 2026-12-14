import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError, badRequest, isEmail, text } from "../utils/http.js";

const router = Router();
const BCRYPT_ROUNDS = 12;
// Compared against when the email is unknown, so login takes about the same time either way.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

function startSession(req, userId) {
  return new Promise((resolve, reject) => {
    // New session id on login prevents session fixation.
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = userId;
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });
}

function checkPassword(password) {
  if (typeof password !== "string" || password.length < 8) throw badRequest("Password must be at least 8 characters.");
  // bcrypt only uses the first 72 bytes, so longer passwords would be silently truncated.
  if (Buffer.byteLength(password) > 72) throw badRequest("Password must be at most 72 bytes.");
}

router.post("/signup", async (req, res) => {
  const name = text(req.body.name, "Name", { min: 2, max: 40 });
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!isEmail(email)) throw badRequest("Enter a valid email address.");
  checkPassword(req.body.password);

  if (await User.exists({ email })) throw new HttpError(409, "An account with this email already exists.");

  const passwordHash = await bcrypt.hash(req.body.password, BCRYPT_ROUNDS);
  const user = await User.create({ name, email, passwordHash });

  await startSession(req, user.id);
  res.status(201).json({ user: user.toSelf() });
});

router.post("/login", async (req, res) => {
  const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";

  const user = isEmail(email) ? await User.findOne({ email }).select("+passwordHash") : null;
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, "Invalid email or password.");

  await startSession(req, user.id);
  res.json({ user: user.toSelf() });
});

router.post("/logout", (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie("hb.sid");
    res.json({ ok: true });
  });
});

export const meRouter = Router();

meRouter.get("/", requireAuth, async (req, res, next) => {
  const user = await User.findById(req.userId);
  if (!user) {
    // Account was deleted while the session was still alive.
    return req.session.destroy((err) => (err ? next(err) : res.status(401).json({ error: "Please log in to continue." })));
  }
  res.json({ user: user.toSelf() });
});

meRouter.put("/", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new HttpError(401, "Please log in to continue.");

  const { name, role, college, bio, skills, avatar } = req.body;

  if (name !== undefined) user.name = text(name, "Name", { min: 2, max: 40 });
  if (role !== undefined) user.role = text(role, "Role", { max: 60, required: false });
  if (college !== undefined) user.college = text(college, "College", { max: 80, required: false });
  if (bio !== undefined) user.bio = text(bio, "Bio", { max: 500, required: false });

  if (skills !== undefined) {
    if (!Array.isArray(skills)) throw badRequest("Skills must be a list.");
    user.skills = [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))];
  }

  if (avatar !== undefined) {
    if (avatar !== "" && !/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar)) {
      throw badRequest("Avatar must be a PNG, JPEG or WebP image.");
    }
    if (avatar.length > 200000) throw badRequest("Avatar image is too large.");
    user.avatar = avatar;
  }

  await user.save();
  res.json({ user: user.toSelf() });
});

export default router;