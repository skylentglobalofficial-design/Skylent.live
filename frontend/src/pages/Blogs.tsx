import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { ArrowRight, CalendarDays, Newspaper } from "lucide-react";
import Layout from "@/components/Layout";
import SEO from "@/components/SEO";
import { api } from "@/lib/api";
import { publicBlogCoverUrl } from "@/lib/blogs";

export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  coverImageUrl: string | null;
  status: string;
  publishedAt: string | null;
  createdAt: string;
};

function unwrap<T>(value: unknown): T {
  if (!value || typeof value !== "object") return value as T;
  const root = value as { data?: unknown };
  if (root.data && typeof root.data === "object" && "data" in (root.data as object)) {
    return (root.data as { data: T }).data;
  }
  if ("data" in root) return root.data as T;
  return value as T;
}

export default function Blogs() {
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["public-blogs"],
    queryFn: async () => unwrap<BlogPost[]>(await api.get("/public/blogs")),
  });

  return (
    <Layout>
      <SEO title="Blogs & Updates — Skylent Education" description="Product updates, learning insights, and announcements from Skylent Education." />
      <section className="border-b border-white/10 bg-[#050609] px-6 py-20 text-white">
        <div className="container mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#ff8068]">Skylent journal</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">Blogs, updates and learning insights</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-white/60">Follow new platform features, programs, events, and practical guidance from our team.</p>
        </div>
      </section>
      <section className="min-h-[420px] bg-[#07080c] px-6 py-16 text-white">
        <div className="container mx-auto grid max-w-7xl gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isLoading ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-80 animate-pulse rounded-2xl bg-white/5" />) : posts.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center">
              <Newspaper className="mx-auto h-10 w-10 text-white/30" />
              <p className="mt-4 text-white/60">No updates have been published yet.</p>
            </div>
          ) : posts.map((post) => (
            <article key={post.id} className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0a0b10] transition hover:-translate-y-1 hover:border-[#ff6545]/40">
              {post.coverImageUrl ? <img src={publicBlogCoverUrl(post.slug, post.coverImageUrl)} alt="" className="h-48 w-full object-cover" /> : <div className="flex h-48 items-center justify-center bg-gradient-to-br from-[#ff6545]/20 to-white/[0.03]"><Newspaper className="h-12 w-12 text-[#ff8068]" /></div>}
              <div className="p-6">
                <p className="flex items-center gap-2 text-xs text-white/40"><CalendarDays className="h-3.5 w-3.5" />{new Date(post.publishedAt || post.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
                <h2 className="mt-3 text-xl font-semibold group-hover:text-[#ff8068]">{post.title}</h2>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-white/55">{post.excerpt || post.content}</p>
                <Link to={`/blogs/${post.slug}`} className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#ff8068]">Read update <ArrowRight className="h-4 w-4" /></Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </Layout>
  );
}
