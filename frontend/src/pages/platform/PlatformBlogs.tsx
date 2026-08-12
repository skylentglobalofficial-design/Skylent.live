import { useCallback, useEffect, useState } from "react";
import { Edit3, Loader2, Newspaper, Plus, Trash2 } from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { BlogPost } from "../Blogs";
import CustomAlert from "@/components/global/CustomAlert";

export default function PlatformBlogs() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<BlogPost | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get("/admin/blogs");
      setPosts(response.data?.data ?? response.data ?? []);
    } catch {
      toast.error("Failed to load blogs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const confirmRemove = async () => {
    if (!pendingDelete) return;
    const post = pendingDelete;
    setPendingDelete(null);
    try {
      await api.delete(`/admin/blogs/${post.id}`);
      toast.success("Blog deleted");
      await load();
    } catch {
      toast.error("Could not delete blog");
    }
  };

  return (
    <div className="space-y-6 p-6 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Blogs</h1>
          <p className="text-muted-foreground">Publish site updates, announcements, and learning articles.</p>
        </div>
        <Button onClick={() => navigate("/platform/blogs/new")}>
          <Plus className="mr-2 h-4 w-4" /> New blog
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : posts.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground"><Newspaper className="mx-auto mb-3 h-9 w-9" />No blogs yet.</CardContent></Card>
      ) : (
        <div className="grid gap-4">
          {posts.map((post) => (
            <Card key={post.id}>
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate font-semibold">{post.title}</h2>
                    <Badge variant={post.status === "published" ? "default" : "secondary"}>{post.status}</Badge>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{post.excerpt || post.content}</p>
                  <p className="mt-1 text-xs text-muted-foreground">/blogs/{post.slug}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => navigate(`/platform/blogs/${post.id}/edit`)}><Edit3 className="mr-1 h-4 w-4" />Edit</Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setPendingDelete(post)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CustomAlert
        isOpen={!!pendingDelete}
        setIsOpen={(open) => {
          if (!open) setPendingDelete(null);
        }}
        handleDelete={() => void confirmRemove()}
        title={pendingDelete ? `Delete “${pendingDelete.title}”?` : "Delete blog?"}
        description="This will remove the post from the site. You cannot undo this."
        confirmLabel="Yes, delete"
      />
    </div>
  );
}
