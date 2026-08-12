import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ImagePlus, Loader2, Save, Upload, X } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { BlogPost } from "../Blogs";

const emptyForm = { title: "", slug: "", excerpt: "", content: "", coverImageUrl: "", status: "draft" };
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");

export default function PlatformBlogEditor() {
  const { id } = useParams<{ id: string }>();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!id) return;
    let objectUrl = "";
    const load = async () => {
      try {
        const response = await api.get(`/admin/blogs/${id}`);
        const post = (response.data?.data ?? response.data) as BlogPost;
        setForm({ title: post.title, slug: post.slug, excerpt: post.excerpt || "", content: post.content, coverImageUrl: post.coverImageUrl || "", status: post.status });
        if (post.coverImageUrl?.startsWith("r2://")) {
          const image = await api.get(`/admin/blogs/${id}/cover`, { responseType: "blob" });
          objectUrl = URL.createObjectURL(image.data);
          setPreviewUrl(objectUrl);
        } else if (post.coverImageUrl) {
          setPreviewUrl(post.coverImageUrl);
        }
      } catch {
        toast.error("Could not load this blog");
        navigate("/platform/blogs", { replace: true });
      } finally {
        setLoading(false);
      }
    };
    void load();
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id, navigate]);

  const uploadCover = async (file: File) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Upload a JPG, PNG, or WebP image");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Cover image must be smaller than 8 MB");
      return;
    }
    try {
      setUploading(true);
      const response = await api.post("/admin/blogs/assets/presign", { filename: file.name, contentType: file.type });
      const data = response.data?.data ?? response.data;
      const upload = await fetch(data.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!upload.ok) throw new Error(`R2 upload failed (${upload.status})`);
      setForm((current) => ({ ...current, coverImageUrl: String(data.storageKey) }));
      setPreviewUrl((current) => { if (current.startsWith("blob:")) URL.revokeObjectURL(current); return URL.createObjectURL(file); });
      toast.success("Cover image uploaded to R2");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    const title = form.title.trim();
    const slug = (form.slug.trim() || slugify(title)).replace(/^-|-$/g, "");
    if (!title || !form.content.trim()) {
      toast.error("Title and content are required");
      return;
    }
    if (!slug) {
      toast.error("Add a title so we can create the blog URL");
      return;
    }
    try {
      setSaving(true);
      const payload = { ...form, title, slug, excerpt: form.excerpt.trim() || null, coverImageUrl: form.coverImageUrl || null };
      if (id) await api.patch(`/admin/blogs/${id}`, payload);
      else await api.post("/admin/blogs", payload);
      toast.success(id ? "Blog updated" : "Blog created");
      navigate("/platform/blogs");
    } catch (error: unknown) {
      const message =
        error && typeof error === "object" && "response" in error
          ? (error as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : undefined;
      toast.error(message || "Could not save blog");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-7 w-7 animate-spin" /></div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-2 -ml-3"><Link to="/platform/blogs"><ArrowLeft className="mr-2 h-4 w-4" />All blogs</Link></Button>
          <h1 className="text-3xl font-bold">{editing ? "Edit blog" : "Create blog"}</h1>
          <p className="text-muted-foreground">Write the update and upload its cover directly to private R2 storage.</p>
        </div>
        <Button disabled={saving || uploading} onClick={() => void save()}><Save className="mr-2 h-4 w-4" />{saving ? "Saving…" : "Save blog"}</Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card><CardHeader><CardTitle>Article</CardTitle></CardHeader><CardContent className="space-y-5">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              className="h-12 text-lg"
              value={form.title}
              onChange={(e) => {
                const title = e.target.value;
                setForm((current) => ({
                  ...current,
                  title,
                  slug: editing ? current.slug : slugify(title),
                }));
              }}
              placeholder="What’s new at Skylent?"
            />
            {(form.slug || form.title) && (
              <p className="text-xs text-muted-foreground">
                Public link: /blogs/{form.slug || slugify(form.title) || "…"}
              </p>
            )}
          </div>
          <div className="space-y-2"><Label>Short summary</Label><Textarea rows={3} maxLength={500} value={form.excerpt} onChange={(e) => setForm((current) => ({ ...current, excerpt: e.target.value }))} placeholder="A short description shown on the blog listing…" /><p className="text-right text-xs text-muted-foreground">{form.excerpt.length}/500</p></div>
          <div className="space-y-2"><Label>Content</Label><Textarea rows={20} value={form.content} onChange={(e) => setForm((current) => ({ ...current, content: e.target.value }))} placeholder="Write the complete update…" className="min-h-[420px] resize-y leading-7" /></div>
        </CardContent></Card>

        <div className="space-y-6">
          <Card><CardHeader><CardTitle className="text-base">Cover image</CardTitle></CardHeader><CardContent className="space-y-4">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const file=e.target.files?.[0]; e.target.value=""; if (file) void uploadCover(file); }} />
            {previewUrl ? <div className="relative overflow-hidden rounded-xl border"><img src={previewUrl} alt="Blog cover preview" className="aspect-[16/9] w-full object-cover" /><button type="button" className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white" onClick={() => { setForm((c) => ({...c,coverImageUrl:""})); setPreviewUrl(""); }} aria-label="Remove cover"><X className="h-4 w-4" /></button></div> : <button type="button" onClick={() => fileRef.current?.click()} className="flex aspect-[16/9] w-full flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 text-muted-foreground hover:border-primary/50 hover:text-foreground"><ImagePlus className="mb-2 h-8 w-8" /><span className="text-sm font-medium">Choose cover image</span><span className="mt-1 text-xs">JPG, PNG or WebP · max 8 MB</span></button>}
            <Button type="button" variant="outline" className="w-full" disabled={uploading} onClick={() => fileRef.current?.click()}>{uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}{uploading ? "Uploading to R2…" : previewUrl ? "Replace image" : "Upload to R2"}</Button>
            {form.coverImageUrl.startsWith("r2://") && <p className="text-xs text-emerald-600">Private R2 image attached</p>}
          </CardContent></Card>
          <Card><CardHeader><CardTitle className="text-base">Publishing</CardTitle></CardHeader><CardContent className="space-y-3"><Label>Status</Label><select className="h-11 w-full rounded-md border bg-background px-3" value={form.status} onChange={(e) => setForm((current) => ({ ...current, status: e.target.value }))}><option value="draft">Draft</option><option value="published">Published</option></select><p className="text-xs leading-5 text-muted-foreground">Published posts become visible immediately on the public Blogs page.</p></CardContent></Card>
        </div>
      </div>
    </div>
  );
}
