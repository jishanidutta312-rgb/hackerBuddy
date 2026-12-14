// API routes answer 401 JSON; page routes redirect to the login page.
export function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: "Please log in to continue." });
  req.userId = req.session.userId;
  next();
}

export function requirePage(req, res, next) {
  if (!req.session.userId) return res.redirect("/login");
  next();
}

export function redirectIfLoggedIn(req, res, next) {
  if (req.session.userId) return res.redirect("/dashboard");
  next();
}