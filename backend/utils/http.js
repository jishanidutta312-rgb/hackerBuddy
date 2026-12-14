// Small helpers for validating input and returning consistent JSON errors.

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const badRequest = (message) => new HttpError(400, message);

export const isEmail = (value) =>
  typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

// Returns a trimmed string, or throws a 400 with a readable message.
export function text(value, label, { min = 0, max = 500, required = true } = {}) {
  const str = typeof value === "string" ? value.trim() : "";
  if (!str) {
    if (required) throw badRequest(`${label} is required.`);
    return "";
  }
  if (str.length < min) throw badRequest(`${label} must be at least ${min} characters.`);
  if (str.length > max) throw badRequest(`${label} must be at most ${max} characters.`);
  return str;
}

export function httpUrl(value, label) {
  const str = typeof value === "string" ? value.trim() : "";
  if (!str) return "";
  if (str.length > 300) throw badRequest(`${label} is too long.`);
  let url;
  try {
    url = new URL(str);
  } catch {
    throw badRequest(`${label} must be a valid URL.`);
  }
  if (!["http:", "https:"].includes(url.protocol)) throw badRequest(`${label} must start with http:// or https://.`);
  return url.toString();
}

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");