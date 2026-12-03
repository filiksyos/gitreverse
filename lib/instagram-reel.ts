export function parseInstagramVideoPath(path: string) {
  const match = /^\/(reel|reels|p)\/([A-Za-z0-9_-]{5,32})\/?$/.exec(path);
  return match ? { kind: match[1] === "p" ? "p" : "reel", shortcode: match[2] } : null;
}

export function parseInstagramReel(input: string): string | null {
  try {
    const url = new URL(input.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (!["instagram.com", "www.instagram.com", "m.instagram.com"].includes(url.hostname)) return null;
    return parseInstagramVideoPath(url.pathname)?.shortcode ?? null;
  } catch {
    return null;
  }
}

export function isInstagramMediaUrl(input: string): boolean {
  try {
    const url = new URL(input);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      (url.hostname.endsWith(".cdninstagram.com") || url.hostname.endsWith(".fbcdn.net"));
  } catch {
    return false;
  }
}
