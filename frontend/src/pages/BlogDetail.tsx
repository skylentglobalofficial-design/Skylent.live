import { useQuery } from "@tanstack/react-query";
import { Link, Navigate, useParams } from "react-router";
import { ArrowLeft, CalendarDays } from "lucide-react";
import Layout from "@/components/Layout";
import SEO from "@/components/SEO";
import { api } from "@/lib/api";
import type { BlogPost } from "./Blogs";
import { publicBlogCoverUrl } from "@/lib/blogs";

export default function BlogDetail() {
  const { slug } = useParams();
  const { data: post, isLoading, isError } = useQuery({
    queryKey: ["public-blog", slug],
    queryFn: async () => {
      const response = await api.get(`/public/blogs/${encodeURIComponent(slug || "")}`);
      return (response.data?.data ?? response.data) as BlogPost;
    },
    enabled: Boolean(slug),
  });
  if (isError) return <Navigate to="/blogs" replace />;
  return <Layout>
    {post && <SEO title={`${post.title} — Skylent Education`} description={post.excerpt || post.content.slice(0, 160)} />}
    <article className="min-h-[70vh] bg-[#050609] px-6 py-16 text-white">
      <div className="mx-auto max-w-3xl">
        <Link to="/blogs" className="inline-flex items-center gap-2 text-sm text-white/50 hover:text-white"><ArrowLeft className="h-4 w-4" />All blogs</Link>
        {isLoading || !post ? <div className="mt-10 h-80 animate-pulse rounded-2xl bg-white/5" /> : <>
          <p className="mt-10 flex items-center gap-2 text-sm text-[#ff8068]"><CalendarDays className="h-4 w-4" />{new Date(post.publishedAt || post.createdAt).toLocaleDateString("en-IN", { dateStyle: "long" })}</p>
          <h1 className="mt-4 text-4xl font-bold leading-tight md:text-5xl">{post.title}</h1>
          {post.excerpt && <p className="mt-5 text-xl leading-8 text-white/60">{post.excerpt}</p>}
          {post.coverImageUrl && <img src={publicBlogCoverUrl(post.slug, post.coverImageUrl)} alt="" className="mt-10 max-h-[480px] w-full rounded-2xl object-cover" />}
          <div className="mt-10 whitespace-pre-wrap text-base leading-8 text-white/75">{post.content}</div>
        </>}
      </div>
    </article>
  </Layout>;
}
