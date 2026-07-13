import type { MediaDescriptor, MediaVariant } from "@/content/types";
import type { ImageFormat } from "@/storage/settings";

/** Recognized template tokens. Anything else in a template is literal text. */
export interface FilenameTokens {
  username: string;
  date: string; // YYYY-MM-DD
  time: string; // HHMMSS
  id: string;
}

const p2 = (n: number): string => String(n).padStart(2, "0");

/** Local-time date/time parts for the download moment. */
export function nowParts(d = new Date()): { date: string; time: string } {
  const date = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const time = `${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
  return { date, time };
}

/**
 * Substitute {username} {date} {time} {id}. Unknown {tokens} are dropped; all
 * other characters pass through literally, so `pre_{username}_x` → `pre_natgeo_x`.
 */
export function renderTemplate(
  template: string,
  tokens: FilenameTokens,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in tokens ? tokens[key as keyof FilenameTokens] : "",
  );
}

/**
 * Filesystem-safe name (no extension): strips illegal chars, collapses
 * whitespace, and trims leading/trailing dots, spaces and underscores. May
 * return "".
 */
export function sanitizeFilename(name: string): string {
  return name
    .replace(/[/\\?%*:|"<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[.\s_]+|[.\s_]+$/g, "");
}

/** Lowercased extension (no dot) from a URL, or the fallback. */
export function extFromUrl(url: string, fallback: string): string {
  try {
    const m = new URL(url).pathname.match(/\.(jpe?g|png|webp|mp4|mov)/i);
    return m ? m[1].toLowerCase() : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Final on-disk filename, resolved at download time. Renders the user's
 * template, then appends the carousel index (multi-item posts) and, for a chosen
 * variant, its dimensions — so distinct files never share a name — then the
 * extension. Falls back to `username_id` if the template renders to nothing.
 *
 * When imageFormat forces a conversion (jpg/png), the extension follows the
 * converted bytes, not the source URL — otherwise a transcoded PNG would keep a
 * .jpg name and mislabel the file. Videos and "original" keep the URL-derived
 * extension.
 */
export function buildFilename(
  d: MediaDescriptor,
  template: string,
  variant?: MediaVariant,
  imageFormat: ImageFormat = "original",
): string {
  const url = variant?.url ?? d.sourceUrl;

  const convert = d.mediaType === "image" && imageFormat !== "original";
  const ext = convert
    ? imageFormat // "jpg" | "png"
    : extFromUrl(url, d.mediaType === "video" ? "mp4" : "jpg");

  const { date, time } = nowParts();
  const username = (d.source ?? "instagram").replace(/^@/, "");
  const id = d.code ?? "media";
  const rendered = sanitizeFilename(
    renderTemplate(template, { username, date, time, id }),
  );
  let base =
    rendered || sanitizeFilename(`${username}_${id}`) || "instagram_media";
  if (d.carouselIndex !== undefined) base += `_${d.carouselIndex}`;
  if (variant) base += `_${variant.width}x${variant.height}`;
  return `${base}.${ext}`;
}
