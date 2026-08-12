import { useCallback, useEffect, useState } from "react";
import { Edit3, Loader2, Newspaper, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { BlogPost } from "../Blogs";

const empty = { title: "", slug: "", excerpt: "", content: "", coverImageUrl: "", status: "draft" };
const slugify = (v: string) => v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");

export default function PlatformBlogs() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => { try { setLoading(true); const r = await api.get("/admin/blogs"); setPosts(r.data?.data ?? r.data ?? []); } catch { toast.error("Failed to load blogs"); } finally { setLoading(false); } }, []);
  useEffect(() => { void load(); }, [load]);
  const edit = (post?: BlogPost) => { setEditing(post || null); setForm(post ? { title: post.title, slug: post.slug, excerpt: post.excerpt || "", content: post.content, coverImageUrl: post.coverImageUrl || "", status: post.status } : empty); setOpen(true); };
  const save = async () => { if (!form.title.trim() || !form.slug.trim() || !form.content.trim()) return toast.error("Title, slug, and content are required"); try { setSaving(true); const payload = { ...form, excerpt: form.excerpt.trim() || null, coverImageUrl: form.coverImageUrl.trim() || null }; editing ? await api.patch(`/admin/blogs/${editing.id}`, payload) : await api.post("/admin/blogs", payload); toast.success(editing ? "Blog updated" : "Blog created"); setOpen(false); await load(); } catch (e: any) { toast.error(e.response?.data?.message || "Could not save blog"); } finally { setSaving(false); } };
  const remove = async (post: BlogPost) => { if (!window.confirm(`Delete “${post.title}”?`)) return; try { await api.delete(`/admin/blogs/${post.id}`); toast.success("Blog deleted"); await load(); } catch { toast.error("Could not delete blog"); } };
  return <div className="space-y-6 p-6 md:p-8">
    <div className="flex items-center justify-between gap-4"><div><h1 className="text-3xl font-bold">Blogs</h1><p className="text-muted-foreground">Publish site updates, announcements, and learning articles.</p></div><Button onClick={() => edit()}><Plus className="mr-2 h-4 w-4" />New blog</Button></div>
    {loading ? <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin" /></div> : posts.length === 0 ? <Card><CardContent className="py-16 text-center text-muted-foreground"><Newspaper className="mx-auto mb-3 h-9 w-9" />No blogs yet.</CardContent></Card> : <div className="grid gap-4">{posts.map(post => <Card key={post.id}><CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h2 className="truncate font-semibold">{post.title}</h2><Badge variant={post.status === "published" ? "default" : "secondary"}>{post.status}</Badge></div><p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{post.excerpt || post.content}</p><p className="mt-1 text-xs text-muted-foreground">/blogs/{post.slug}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => edit(post)}><Edit3 className="mr-1 h-4 w-4" />Edit</Button><Button size="sm" variant="ghost" className="text-destructive" onClick={() => void remove(post)}><Trash2 className="h-4 w-4" /></Button></div></CardContent></Card>)}</div>}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>{editing ? "Edit blog" : "Create blog"}</DialogTitle><DialogDescription>Published posts appear immediately on the public Blogs page.</DialogDescription></DialogHeader><div className="space-y-4"><div><Label>Title</Label><Input value={form.title} onChange={e => { const title=e.target.value; setForm(f => ({...f,title,slug: editing ? f.slug : slugify(title)})); }} /></div><div><Label>Slug</Label><Input value={form.slug} onChange={e => setForm(f => ({...f,slug:slugify(e.target.value)}))} /></div><div><Label>Short summary</Label><Textarea rows={3} value={form.excerpt} onChange={e => setForm(f => ({...f,excerpt:e.target.value}))} /></div><div><Label>Content</Label><Textarea rows={14} value={form.content} onChange={e => setForm(f => ({...f,content:e.target.value}))} placeholder="Write the complete update..." /></div><div><Label>Cover image URL (optional)</Label><Input value={form.coverImageUrl} onChange={e => setForm(f => ({...f,coverImageUrl:e.target.value}))} /></div><div><Label>Status</Label><select className="mt-1 h-10 w-full rounded-md border bg-background px-3" value={form.status} onChange={e => setForm(f => ({...f,status:e.target.value}))}><option value="draft">Draft</option><option value="published">Published</option></select></div></div><DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={saving} onClick={() => void save()}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save blog</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
