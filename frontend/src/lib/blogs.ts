const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001/api";

export function publicBlogCoverUrl(slug: string, value?: string | null) {
  if (!value) return "";
  if (value.startsWith("/")) return `${apiBase}${value}`;
  if (!value.startsWith("r2://")) return value;
  return `${apiBase}/public/blogs/${encodeURIComponent(slug)}/cover`;
}
