/**
 * Safe Markdown formatting helpers to prevent user-controlled content from
 * breaking report structure, injecting raw HTML, or causing path traversal
 * in download filenames.
 */

export function stripControlChars(value) {
  if (value === null || value === undefined) return "";
  return Array.from(String(value))
    .filter(ch => {
      const code = ch.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127);
    })
    .join("");
}

/**
 * Escapes HTML angle brackets and Markdown structural characters for inline text.
 */
export function escapeMarkdownInline(value, maxLength = 500) {
  const cleaned = stripControlChars(value)
    .replace(/\r?\n+/g, " ")
    .trim()
    .slice(0, maxLength);

  if (!cleaned) return "—";

  return cleaned
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\|/g, "\\|")
    .replace(/`/g, "\\`")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/\*/g, "\\*")
    .replace(/_/g, "\\_")
    .replace(/#/g, "\\#");
}

/**
 * Formats multi-line untrusted text inside a blockquote with angle brackets escaped.
 */
export function toSafeBlockquote(value, maxLength = 3000) {
  const cleaned = stripControlChars(value).trim().slice(0, maxLength);
  if (!cleaned) return "> *(Not provided)*";

  const escaped = cleaned
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return escaped
    .split(/\r?\n/)
    .map(line => `> ${line}`)
    .join("\n");
}

/**
 * Wraps untrusted text in a Markdown code fence whose length exceeds any
 * backtick sequence inside the content.
 */
export function toSafeCodeFence(value, language = "text", maxLength = 3000) {
  const cleaned = stripControlChars(value).trim().slice(0, maxLength);
  const longestRun = (cleaned.match(/`+/g) || []).reduce(
    (max, run) => Math.max(max, run.length),
    2
  );
  const fence = "`".repeat(Math.max(3, longestRun + 1));
  return `${fence}${language}\n${cleaned}\n${fence}`;
}

export function formatUtcTimestamp(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC");
}

export function formatPercent(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "N/A";
  }
  return `${Number(Number(value).toFixed(1))}%`;
}

/**
 * Generates a safe, portable filename stripped of path traversal sequences
 * and unsafe characters.
 */
export function buildSafeFilename(prefix, identifier, extension = "md") {
  const cleanPart = (text, fallback) => {
    const slug = stripControlChars(text)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48);
    return slug || fallback;
  };

  const safePrefix = cleanPart(prefix, "verifylog-report");
  const safeId = cleanPart(identifier, "export");
  const safeExt = cleanPart(extension, "md");
  const dateStamp = new Date().toISOString().slice(0, 10);

  return `${safePrefix}-${safeId}-${dateStamp}.${safeExt}`;
}

export function sanitizeExternalLink(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}
