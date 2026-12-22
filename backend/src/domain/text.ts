export function truncateAtWordBoundary(value: string, maxLength: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= maxLength) return trimmed;

  const shortened = trimmed.slice(0, maxLength + 1);
  const boundary = shortened.lastIndexOf(" ");
  return (boundary > 0 ? shortened.slice(0, boundary) : shortened.slice(0, maxLength)).trim();
}

/** The words of `text` as they go in an address, or "" when none are left. */
export function wordSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

const WORDS_PER_MINUTE = 200;

export function estimateReadMinutes(
  body: string,
  sections: Array<{ heading: string; body: string }> = [],
): number {
  const words = [body, ...sections.flatMap((section) => [section.heading, section.body])]
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .length;

  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}