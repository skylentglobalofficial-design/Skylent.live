import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { Download, Play } from "lucide-react";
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
  mode?: string;
  isCertificateEnabled?: boolean;
  batch?: { name?: string };
};


type ContentSection = {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  items?: any[];
};

type CourseContent = CourseOffering & {
  contentSections?: ContentSection[];
};

const getEmbedUrl = (url: string) => {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|v=))([\w-]{11})/);
  return match ? match[1] : null; // Return video ID
};

function CustomVideoPlayer({ url, title }: { url: string; title: string }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const videoId = getEmbedUrl(url);

  if (!videoId) {
    return <video src={url} controls className="absolute top-0 left-0 w-full h-full" />;
  }

  const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;

  if (isPlaying) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`}
        title={title}
        className="absolute top-0 left-0 w-full h-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return (
    <div 
      className="absolute top-0 left-0 w-full h-full group cursor-pointer overflow-hidden bg-zinc-900"
      onClick={() => setIsPlaying(true)}
    >
      <img 
        src={thumbnailUrl} 
        alt={title} 
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-80"
      />
      <div className="absolute inset-0 bg-black/40 transition-colors group-hover:bg-black/20" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-16 h-16 flex items-center justify-center rounded-full bg-primary/90 text-primary-foreground shadow-[0_0_30px_rgba(var(--primary),0.6)] backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
          <Play className="w-8 h-8 ml-1" fill="currentColor" />
        </div>
      </div>
    </div>
  );
}

export default function Materials() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const canManage = user?.role === "admin" || user?.role === "teacher";
  const [courseOfferings, setCourseOfferings] = useState<CourseOffering[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState(
    () => searchParams.get("courseOfferingId") || ""
  );
  const [content, setContent] = useState<CourseContent | null>(null);
  const [sectionTitle, setSectionTitle] = useState("");
  const [sectionDescription, setSectionDescription] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [itemType, setItemType] = useState("FILE");
  const [itemTitle, setItemTitle] = useState("");
  const [itemBody, setItemBody] = useState("");
  const [itemUrl, setItemUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const sections = useMemo(() => content?.contentSections || [], [content]);

  useEffect(() => {
    fetchCourseOfferings();
  }, []);

  useEffect(() => {
    const fromUrl = searchParams.get("courseOfferingId");
    if (fromUrl && fromUrl !== selectedCourseId) {
      setSelectedCourseId(fromUrl);
    }
  }, [searchParams]);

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
      if (itemType === "FILE") {
        if (!selectedFile) {
          toast.error("Please select a file to upload");
          return;
        }

        const formData = new FormData();
        formData.append("file", selectedFile);

        const uploadRes = await api.post("/upload", formData);

        // The axios response interceptor strips { status, data } and returns the inner data object
        const uploadedUrl = (uploadRes.data as any).url;

        await api.post(`/content-sections/${selectedSectionId}/items/resource`, {
          title: itemTitle.trim(),
          resourceType: "FILE",
          contentType: "PDF",
          fileUrl: uploadedUrl,
          description: itemBody || undefined,
          isPublished: true,
        });
      } else if (itemType === "TEXT") {
        await api.post(`/content-sections/${selectedSectionId}/items/text`, {
          title: itemTitle.trim(),
          bodyText: itemBody,
          isPublished: true,
        });
      } else if (itemType === "VIDEO") {
        await api.post(`/content-sections/${selectedSectionId}/items/video`, {
          title: itemTitle.trim(),
          streamUrl: itemUrl,
          durationSec: 1, // Defaulting to 1 to remove manual input requirement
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
      setSelectedFile(null);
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
                    {course.mode === "CERTIFICATE" ? "[Cert] " : ""}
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
                      <SelectItem value="FILE">File Upload</SelectItem>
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
              ) : itemType === "FILE" ? (
                <div className="space-y-2">
                  <Label>Select File</Label>
                  <Input type="file" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
                  <div className="space-y-2 mt-3">
                    <Label>Description (Optional)</Label>
                    <Textarea value={itemBody} onChange={(event) => setItemBody(event.target.value)} />
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>URL</Label>
                    <Input value={itemUrl} onChange={(event) => setItemUrl(event.target.value)} />
                  </div>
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
                      className={`flex flex-col gap-2 rounded-md border p-4 ${item.type !== "VIDEO" ? 'md:flex-row md:items-center md:justify-between' : ''}`}
                    >
                      {item.type === "VIDEO" && item.video?.streamUrl ? (
                        <div className="w-full space-y-3">
                          <div className="flex justify-between items-start">
                            <div className="font-medium text-lg">{item.title}</div>
                            <Badge variant="outline">{item.type}</Badge>
                          </div>
                          <div className="relative w-full max-w-3xl aspect-video overflow-hidden rounded-lg bg-black/5">
                            <CustomVideoPlayer url={item.video.streamUrl} title={item.title} />
                          </div>
                          {item.bodyText && (
                            <div className="text-sm text-muted-foreground mt-1">
                              {item.bodyText}
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <div>
                            <div className="font-medium">
                              {item.content?.fileUrl ? (
                                <a href={item.content.fileUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                                  {item.title} <Download className="h-3 w-3" />
                                </a>
                              ) : (
                                item.title
                              )}
                            </div>
                            <div className="text-sm text-muted-foreground mt-1">
                              {item.bodyText || item.content?.description}
                            </div>
                          </div>
                          <Badge variant="outline">{item.type}</Badge>
                        </>
                      )}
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
