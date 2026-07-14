/**
 * Resolve a cover image for a course card.
 * Prefer stored imageUrl; otherwise pick a subject-relevant Unsplash image.
 */

const UNSPLASH = (id: string, sig = 1) =>
  `https://images.unsplash.com/${id}?w=800&h=450&fit=crop&auto=format&q=80&sig=${sig}`;

/** Keyword → Unsplash photo id (learning / tech themed). */
const KEYWORD_IMAGES: Array<{ keys: string[]; url: string }> = [
  {
    keys: ["network", "networking", "cn ", " computer network"],
    url: UNSPLASH("photo-1558494949-ef010cbdcc31", 1), // server racks / network
  },
  {
    keys: ["web", "html", "css", "frontend", "react", "javascript", "js "],
    url: UNSPLASH("photo-1498050108023-c5249f4df085", 2), // laptop code
  },
  {
    keys: ["python"],
    url: UNSPLASH("photo-1526379095098-d400fd0bf935", 3), // python code
  },
  {
    keys: ["git", "github", "version control"],
    url: UNSPLASH("photo-1618401471353-b98afee0b2eb", 4), // github/code collab
  },
  {
    keys: ["data", "database", "sql", "analytics"],
    url: UNSPLASH("photo-1551288049-bebda4e38f71", 5), // data charts
  },
  {
    keys: ["ai", "machine learning", "ml ", "neural", "deep learning"],
    url: UNSPLASH("photo-1677442136019-21780ecad995", 6), // AI abstract
  },
  {
    keys: ["security", "cyber", "hack", "crypto"],
    url: UNSPLASH("photo-1563986768609-322da13575f3", 7), // cybersecurity
  },
  {
    keys: ["math", "mathematics", "algebra", "calculus"],
    url: UNSPLASH("photo-1635070041078-e363dbe005cb", 8), // math formulas
  },
  {
    keys: ["physics", "science"],
    url: UNSPLASH("photo-1636466497217-26a8cbeaf0aa", 9), // physics
  },
  {
    keys: ["design", "ui", "ux", "art", "sketch"],
    url: UNSPLASH("photo-1561070791-2526d30994b5", 10), // design
  },
  {
    keys: ["cloud", "aws", "devops", "docker"],
    url: UNSPLASH("photo-1451187580459-43490279c0fa", 11), // earth/cloud tech
  },
  {
    keys: ["mobile", "android", "ios", "app"],
    url: UNSPLASH("photo-1512941937669-90a1b58e7e9c", 12), // mobile
  },
  {
    keys: ["business", "management", "finance", "mba"],
    url: UNSPLASH("photo-1454165804606-c3d57bc86b40", 13), // business
  },
  {
    keys: ["english", "language", "communication"],
    url: UNSPLASH("photo-14565130808af052d7925429d759", 14), // books
  },
];

const DEFAULT_IMAGE = UNSPLASH("photo-1516321318423-f06f85e504b3", 0); // learning / laptop

export function resolveCourseImage(opts: {
  imageUrl?: string | null;
  title?: string | null;
  subjectName?: string | null;
  subjectCode?: string | null;
}): string {
  if (opts.imageUrl?.trim()) return opts.imageUrl.trim();

  const hay = [opts.title, opts.subjectName, opts.subjectCode]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  for (const entry of KEYWORD_IMAGES) {
    if (entry.keys.some((k) => hay.includes(k.trim().toLowerCase()))) {
      return entry.url;
    }
  }

  return DEFAULT_IMAGE;
}
