import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type CourseOffering = {
  _id?: string;
  id?: string;
  title: string;
  batch?: { name?: string };
};

type ContentItem = {
  _id?: string;
  id?: string;
  title: string;
  type: string;
  bodyText?: string;
  content?: { fileUrl?: string; description?: string; type?: string };
  video?: { streamUrl?: string; durationSec?: number };
};

type ContentSection = {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  items?: ContentItem[];
};

type CourseContent = CourseOffering & {
  contentSections?: ContentSection[];
};

export default function Materials() {
  const { user } = useAuth();
  const canManage = user?.role === "admin" || user?.role === "teacher";
  const [courseOfferings, setCourseOfferings] = useState<CourseOffering[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [content, setContent] = useState<CourseContent | null>(null);
  const [sectionTitle, setSectionTitle] = useState("");
  const [sectionDescription, setSectionDescription] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [itemType, setItemType] = useState("TEXT");
  const [itemTitle, setItemTitle] = useState("");
  const [itemBody, setItemBody] = useState("");
  const [itemUrl, setItemUrl] = useState("");
  const [videoDuration, setVideoDuration] = useState(600);
  const [loading, setLoading] = useState(false);

  const sections = useMemo(() => content?.contentSections || [], [content]);

  useEffect(() => {
    fetchCourseOfferings();
  }, []);

  useEffect(() => {
    if (selectedCourseId) fetchContent(selectedCourseId);
  }, [selectedCourseId]);

  const fetchCourseOfferings = async () => {
    try {
      const { data } = await api.get("/course-offerings");
      setCourseOfferings(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load course offerings");
    }
  };

  const fetchContent = async (courseOfferingId: string) => {
    try {
      setLoading(true);
      const { data } = await api.get(`/course-offerings/${courseOfferingId}/content`);
      setContent(data);
      const firstSection = data?.contentSections?.[0];
      setSelectedSectionId(firstSection?._id || firstSection?.id || "");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to load materials");
    } finally {
      setLoading(false);
    }
  };

  const createSection = async () => {
    if (!selectedCourseId || !sectionTitle.trim()) {
      toast.error("Select a course and enter section title");
      return;
    }

    try {
      await api.post(`/course-offerings/${selectedCourseId}/sections`, {
        title: sectionTitle.trim(),
        description: sectionDescription || undefined,
        isPublished: true,
      });
      toast.success("Section created");
      setSectionTitle("");
      setSectionDescription("");
      fetchContent(selectedCourseId);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create section");
    }
  };

  const createItem = async () => {
    if (!selectedSectionId || !itemTitle.trim()) {
      toast.error("Select a section and enter item title");
      return;
    }

    try {
      if (itemType === "TEXT") {
        await api.post(`/content-sections/${selectedSectionId}/items/text`, {
          title: itemTitle.trim(),
          bodyText: itemBody,
          isPublished: true,
        });
      } else if (itemType === "VIDEO") {
        await api.post(`/content-sections/${selectedSectionId}/items/video`, {
          title: itemTitle.trim(),
          streamUrl: itemUrl,
          durationSec: videoDuration,
          isPublished: true,
        });
      } else {
        await api.post(`/content-sections/${selectedSectionId}/items/resource`, {
          title: itemTitle.trim(),
          resourceType: "LINK",
          contentType: "LINK",
          fileUrl: itemUrl,
          description: itemBody || undefined,
          isPublished: true,
        });
      }

      toast.success("Material added");
      setItemTitle("");
      setItemBody("");
      setItemUrl("");
      fetchContent(selectedCourseId);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to add material");
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Study Materials</h1>
        <p className="text-muted-foreground">Course sections, notes, links, and videos.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Course</CardTitle>
        </CardHeader>
        <CardContent className="max-w-xl">
          <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
            <SelectTrigger>
              <SelectValue placeholder="Select course offering" />
            </SelectTrigger>
            <SelectContent>
              {courseOfferings.map((course) => {
                const id = course._id || course.id || "";
                return (
                  <SelectItem key={id} value={id}>
                    {course.title}
                    {course.batch?.name ? ` - ${course.batch.name}` : ""}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {canManage && selectedCourseId && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Create Section</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={sectionTitle}
                  onChange={(event) => setSectionTitle(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={sectionDescription}
                  onChange={(event) => setSectionDescription(event.target.value)}
                />
              </div>
              <Button onClick={createSection}>Create Section</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Add Material</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Section</Label>
                  <Select value={selectedSectionId} onValueChange={setSelectedSectionId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select section" />
                    </SelectTrigger>
                    <SelectContent>
                      {sections.map((section) => {
                        const id = section._id || section.id || "";
                        return (
                          <SelectItem key={id} value={id}>
                            {section.title}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={itemType} onValueChange={setItemType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TEXT">Text</SelectItem>
                      <SelectItem value="LINK">Link/File URL</SelectItem>
                      <SelectItem value="VIDEO">Video URL</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Title</Label>
                <Input value={itemTitle} onChange={(event) => setItemTitle(event.target.value)} />
              </div>
              {itemType === "TEXT" ? (
                <div className="space-y-2">
                  <Label>Text Content</Label>
                  <Textarea value={itemBody} onChange={(event) => setItemBody(event.target.value)} />
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>URL</Label>
                    <Input value={itemUrl} onChange={(event) => setItemUrl(event.target.value)} />
                  </div>
                  {itemType === "VIDEO" && (
                    <div className="space-y-2">
                      <Label>Duration Seconds</Label>
                      <Input
                        type="number"
                        min={1}
                        value={videoDuration}
                        onChange={(event) => setVideoDuration(Number(event.target.value))}
                      />
                    </div>
                  )}
                </>
              )}
              <Button onClick={createItem}>Add Material</Button>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              Loading materials...
            </CardContent>
          </Card>
        ) : !content ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              Select a course to view materials.
            </CardContent>
          </Card>
        ) : sections.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              No sections created yet.
            </CardContent>
          </Card>
        ) : (
          sections.map((section) => (
            <Card key={section._id || section.id}>
              <CardHeader>
                <CardTitle>{section.title}</CardTitle>
                {section.description && (
                  <p className="text-sm text-muted-foreground">{section.description}</p>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                {(section.items || []).length === 0 ? (
                  <div className="text-sm text-muted-foreground">No items in this section.</div>
                ) : (
                  section.items?.map((item) => (
                    <div
                      key={item._id || item.id}
                      className="flex flex-col gap-2 rounded-md border p-3 md:flex-row md:items-center md:justify-between"
                    >
                      <div>
                        <div className="font-medium">{item.title}</div>
                        <div className="text-sm text-muted-foreground">
                          {item.bodyText || item.content?.description || item.content?.fileUrl || item.video?.streamUrl}
                        </div>
                      </div>
                      <Badge variant="outline">{item.type}</Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
