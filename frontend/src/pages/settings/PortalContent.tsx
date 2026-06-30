import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { CheckCircle2, FileText, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type CmsContent = {
  _id?: string;
  id?: string;
  type: string;
  title?: string | null;
  body?: string | null;
  imageUrl?: string | null;
  linkUrl?: string | null;
  isPublished: boolean;
  sortOrder: number;
  createdAt?: string;
};

type CmsForm = {
  type: string;
  title: string;
  body: string;
  imageUrl: string;
  linkUrl: string;
  isPublished: boolean;
  sortOrder: number;
};

const emptyForm: CmsForm = {
  type: "ANNOUNCEMENT",
  title: "",
  body: "",
  imageUrl: "",
  linkUrl: "",
  isPublished: false,
  sortOrder: 0,
};

export default function PortalContent() {
  const [items, setItems] = useState<CmsContent[]>([]);
  const [form, setForm] = useState<CmsForm>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchContent();
  }, []);

  const fetchContent = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/cms");
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load portal content");
    } finally {
      setLoading(false);
    }
  };

  const saveContent = async () => {
    if (!form.type.trim()) {
      toast.error("Content type is required");
      return;
    }

    try {
      setSaving(true);
      const payload = toPayload(form, Boolean(editingId));
      if (editingId) {
        await api.patch(`/cms/${editingId}`, payload);
        toast.success("Content updated");
      } else {
        await api.post("/cms", payload);
        toast.success("Content created");
      }
      resetForm();
      await fetchContent();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to save content");
    } finally {
      setSaving(false);
    }
  };

  const editContent = (item: CmsContent) => {
    setEditingId(getId(item));
    setForm({
      type: item.type || "ANNOUNCEMENT",
      title: item.title || "",
      body: item.body || "",
      imageUrl: item.imageUrl || "",
      linkUrl: item.linkUrl || "",
      isPublished: item.isPublished,
      sortOrder: item.sortOrder || 0,
    });
  };

  const togglePublished = async (item: CmsContent) => {
    try {
      await api.patch(`/cms/${getId(item)}`, {
        isPublished: !item.isPublished,
      });
      toast.success(item.isPublished ? "Content unpublished" : "Content published");
      await fetchContent();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update content");
    }
  };

  const deleteContent = async (item: CmsContent) => {
    try {
      await api.delete(`/cms/${getId(item)}`);
      toast.success("Content deleted");
      if (editingId === getId(item)) resetForm();
      await fetchContent();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to delete content");
    }
  };

  const resetForm = () => {
    setEditingId("");
    setForm(emptyForm);
  };

  const setField = <K extends keyof CmsForm>(key: K, value: CmsForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Portal Content</h1>
        <p className="text-muted-foreground">Manage tenant-scoped website content.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{editingId ? "Edit Content" : "New Content"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Type">
              <Input value={form.type} onChange={(event) => setField("type", event.target.value)} />
            </Field>
            <Field label="Title">
              <Input value={form.title} onChange={(event) => setField("title", event.target.value)} />
            </Field>
            <Field label="Sort Order">
              <Input
                type="number"
                value={form.sortOrder}
                onChange={(event) => setField("sortOrder", Number(event.target.value) || 0)}
              />
            </Field>
          </div>
          <Field label="Body">
            <Textarea value={form.body} onChange={(event) => setField("body", event.target.value)} />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Image URL">
              <Input value={form.imageUrl} onChange={(event) => setField("imageUrl", event.target.value)} />
            </Field>
            <Field label="Link URL">
              <Input value={form.linkUrl} onChange={(event) => setField("linkUrl", event.target.value)} />
            </Field>
          </div>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <Checkbox
                id="cms-published"
                checked={form.isPublished}
                onCheckedChange={(checked) => setField("isPublished", checked === true)}
              />
              <Label htmlFor="cms-published">Published</Label>
            </div>
            <div className="flex gap-2">
              {editingId && (
                <Button variant="outline" onClick={resetForm} disabled={saving}>
                  <X className="mr-2 h-4 w-4" />
                  Cancel
                </Button>
              )}
              <Button onClick={saveContent} disabled={saving}>
                {editingId ? (
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                {saving ? "Saving" : editingId ? "Update" : "Create"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Content Library</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Content</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sort</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    Loading content...
                  </TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No content yet.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow key={getId(item)}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{item.title || "Untitled"}</div>
                          <div className="line-clamp-1 max-w-xl text-xs text-muted-foreground">
                            {item.body || item.linkUrl || item.imageUrl || "-"}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{item.type}</TableCell>
                    <TableCell>
                      <Badge variant={item.isPublished ? "default" : "secondary"}>
                        {item.isPublished ? "Published" : "Draft"}
                      </Badge>
                    </TableCell>
                    <TableCell>{item.sortOrder}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => editContent(item)}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => togglePublished(item)}>
                          {item.isPublished ? "Unpublish" : "Publish"}
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => deleteContent(item)}>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function getId(item: { _id?: string; id?: string }) {
  return item._id || item.id || "";
}

function toPayload(form: CmsForm, isUpdate: boolean) {
  return {
    type: form.type.trim(),
    title: optionalText(form.title, isUpdate),
    body: optionalText(form.body, isUpdate),
    imageUrl: optionalText(form.imageUrl, isUpdate),
    linkUrl: optionalText(form.linkUrl, isUpdate),
    isPublished: form.isPublished,
    sortOrder: form.sortOrder,
  };
}

function optionalText(value: string, isUpdate: boolean) {
  const trimmed = value.trim();
  if (trimmed) return trimmed;
  return isUpdate ? null : undefined;
}
