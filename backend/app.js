import express from "express";
import helmet from "helmet";
import session from "express-session";
import MongoStore from "connect-mongo";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";

import authRoutes, { meRouter } from "./routes/auth.js";
import hackathonRoutes from "./routes/hackathons.js";
import teamRoutes from "./routes/teams.js";
import userRoutes from "./routes/users.js";
import { redirectIfLoggedIn, requirePage } from "./middleware/auth.js";
import { HttpError } from "./utils/http.js";

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../public");

// Pretty URL -> HTML file. File names are case-sensitive on Linux hosts.
const PUBLIC_PAGES = {
  "/": "index.html",
  "/explore": "explore.html",
  "/hackathons": "hackathons.html",
  "/about": "about.html",
  "/how_It_Works": "how_It_Works.html",
};
const GUEST_ONLY_PAGES = { "/login": "login.html", "/signup": "signup.html" };
const PRIVATE_PAGES = {
  "/dashboard": "dashBoard.html",
  "/settings": "settings.html",
  "/myTeam": "myTeam.html",
  "/teams": "myTeam.html", // nav links use /teams
  "/create_team": "create_team.html",
  "/messages": "messages.html",
  "/saved": "saved.html",
};

// The database connection must already be open (mongoose.connect) before calling this.
export function createApp({ sessionSecret, isProduction = false, authLimit = 20, apiLimit = 600 } = {}) {
  const app = express();

  // Behind Render's proxy: needed for secure cookies and per-visitor rate limits.
  if (isProduction) app.set("trust proxy", 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "https://code.jquery.com"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "https://api.dicebear.com"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          formAction: ["'self'"],
          // Upgrading http->https breaks plain-http localhost in some browsers.
          upgradeInsecureRequests: isProduction ? [] : null,
        },
      },
    })
  );

  app.use(express.json({ limit: "300kb" }));

  app.use(
    session({
      name: "hb.sid",
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({ client: mongoose.connection.getClient(), ttl: 14 * 24 * 60 * 60 }),
      cookie: {
        httpOnly: true, // not readable from JavaScript
        sameSite: "lax", // not sent on cross-site POSTs (CSRF protection)
        secure: isProduction,
        maxAge: 14 * 24 * 60 * 60 * 1000,
      },
    })
  );

  // ---- API
  const jsonLimiter = (limit, message) =>
    rateLimit({ windowMs: 15 * 60 * 1000, limit, standardHeaders: "draft-8", legacyHeaders: false, message: { error: message } });

  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use("/api", jsonLimiter(apiLimit, "Too many requests. Please try again later."));
  app.use("/api/auth/login", jsonLimiter(authLimit, "Too many login attempts. Try again in 15 minutes."));
  app.use("/api/auth/signup", jsonLimiter(authLimit, "Too many sign-ups from this network. Try again later."));

  app.use("/api/auth", authRoutes);
  app.use("/api/me", meRouter);
  app.use("/api/hackathons", hackathonRoutes);
  app.use("/api/teams", teamRoutes);
  app.use("/api/users", userRoutes);
  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));

  // ---- Pages
  // Pages are served only through their pretty URLs, so the login check below cannot be bypassed
  // by requesting /dashBoard.html directly.
  app.use((req, res, next) => (req.path.toLowerCase().endsWith(".html") ? res.status(404).send("Page not found") : next()));
  app.use(express.static(publicDir, { index: false }));

  const send = (file) => (req, res) => res.sendFile(path.join(publicDir, file));
  for (const [route, file] of Object.entries(PUBLIC_PAGES)) app.get(route, send(file));
  for (const [route, file] of Object.entries(GUEST_ONLY_PAGES)) app.get(route, redirectIfLoggedIn, send(file));
  for (const [route, file] of Object.entries(PRIVATE_PAGES)) app.get(route, requirePage, send(file));

  app.use((req, res) => res.status(404).send("Page not found"));

  // ---- Errors: always JSON for the API, never a stack trace.
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    let status = 500;
    let message = "Something went wrong. Please try again.";

    if (err instanceof HttpError) {
      status = err.status;
      message = err.message;
    } else if (err.type === "entity.parse.failed") {
      status = 400;
      message = "Invalid JSON in request.";
    } else if (err.type === "entity.too.large") {
      status = 413;
      message = "Request is too large.";
    } else if (err.name === "ValidationError") {
      status = 400;
      message = Object.values(err.errors)[0]?.message || "Invalid data.";
    } else if (err.code === 11000) {
      status = 409;
      message = "That value is already taken.";
    } else {
      console.error(err);
    }

    res.status(status).json({ error: message });
  });

  return app;
}