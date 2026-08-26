import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api, getAuthToken, resolveApiBase } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";

type Claim = {
  id: string;
  kind: string;
  proofUrl?: string | null;
  note?: string | null;
  credits: number;
  status: string;
  createdAt: string;
  user: { name: string; email: string };
};

type ResumeRow = {
  id: string;
  fileName: string;
  status: string;
  expertNote?: string | null;
  createdAt: string;
  user: { name: string; email: string };
};

type Slot = {
  id: string;
  startsAt: string;
  meetingUrl: string;
  isPublished: boolean;
  bookedBy?: { name: string; email: string } | null;
};

export default function PlatformWallet() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [note, setNote] = useState("");
  const [slotAt, setSlotAt] = useState("");
  const [slotUrl, setSlotUrl] = useState("https://meet.google.com/skylent-mentor");

  const load = useCallback(async () => {
    try {
      const [c, r, s] = await Promise.all([
        api.get("/wallet/admin/claims"),
        api.get("/wallet/admin/resume-reviews"),
        api.get("/wallet/admin/mentor-slots"),
      ]);
      setClaims(c.data || []);
      setResumes(r.data || []);
      setSlots(s.data || []);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to load wallet inbox");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const reviewClaim = async (id: string, approve: boolean) => {
    try {
      await api.post(`/wallet/admin/claims/${id}/review`, { approve, reviewNote: note });
      toast.success(approve ? "Credits added" : "Rejected");
      setNote("");
      await load();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not review");
    }
  };

  const reviewResume = async (id: string, status: "IN_REVIEW" | "COMPLETED" | "REJECTED") => {
    try {
      await api.post(`/wallet/admin/resume-reviews/${id}/review`, {
        status,
        expertNote: note,
      });
      toast.success("Resume updated");
      setNote("");
      await load();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not update resume");
    }
  };

  const openResumeFile = async (id: string) => {
    try {
      const base = resolveApiBase();
      const token = getAuthToken();
      const res = await fetch(`${base}/wallet/admin/resume-reviews/${id}/file`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Could not open file");
      const blob = await res.blob();
      window.open(URL.createObjectURL(blob), "_blank");
    } catch {
      toast.error("Could not open that resume");
    }
  };

  const addSlot = async () => {
    try {
      await api.post("/wallet/admin/mentor-slots", {
        startsAt: new Date(slotAt).toISOString(),
        meetingUrl: slotUrl,
      });
      toast.success("Slot added");
      setSlotAt("");
      await load();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not add slot");
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Wallet review</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Approve LinkedIn posts and Google reviews, read uploaded resumes by hand, and manage mentor dates.
        </p>
      </div>

      <Textarea
        placeholder="Optional note to the learner (used for the next approve / reject / complete action)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />

      <Tabs defaultValue="claims">
        <TabsList>
          <TabsTrigger value="claims">LinkedIn & Google</TabsTrigger>
          <TabsTrigger value="resumes">Resume reviews</TabsTrigger>
          <TabsTrigger value="slots">Mentor dates</TabsTrigger>
        </TabsList>

        <TabsContent value="claims" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Person</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Proof</TableHead>
                    <TableHead>Credits</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {claims.filter((row) => row.kind === "LINKEDIN_POST" || row.kind === "GOOGLE_REVIEW")
                    .length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-muted-foreground">
                        No LinkedIn posts or Google reviews waiting.
                      </TableCell>
                    </TableRow>
                  )}
                  {claims
                    .filter((row) => row.kind === "LINKEDIN_POST" || row.kind === "GOOGLE_REVIEW")
                    .map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <p className="font-medium">{row.user.name}</p>
                        <p className="text-xs text-muted-foreground">{row.user.email}</p>
                        {row.note && <p className="mt-1 text-xs">{row.note}</p>}
                      </TableCell>
                      <TableCell>
                        {row.kind === "LINKEDIN_POST" ? "LinkedIn post" : "Google review"}
                      </TableCell>
                      <TableCell>
                        {row.proofUrl ? (
                          <a className="text-primary underline" href={row.proofUrl} target="_blank" rel="noreferrer">
                            Open link
                          </a>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>{row.credits}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{row.status}</Badge>
                      </TableCell>
                      <TableCell className="space-x-2">
                        {row.status === "PENDING" && (
                          <>
                            <Button size="sm" onClick={() => void reviewClaim(row.id, true)}>
                              Approve
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => void reviewClaim(row.id, false)}>
                              Reject
                            </Button>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resumes" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Person</TableHead>
                    <TableHead>File</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resumes.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground">
                        No resumes uploaded.
                      </TableCell>
                    </TableRow>
                  )}
                  {resumes.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <p className="font-medium">{row.user.name}</p>
                        <p className="text-xs text-muted-foreground">{row.user.email}</p>
                      </TableCell>
                      <TableCell>{row.fileName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{row.status}</Badge>
                      </TableCell>
                      <TableCell className="space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void openResumeFile(row.id)}
                        >
                          Open file
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void reviewResume(row.id, "IN_REVIEW")}>
                          Mark reviewing
                        </Button>
                        <Button size="sm" onClick={() => void reviewResume(row.id, "COMPLETED")}>
                          Mark done
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="slots" className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input type="datetime-local" value={slotAt} onChange={(e) => setSlotAt(e.target.value)} className="w-56" />
            <Input value={slotUrl} onChange={(e) => setSlotUrl(e.target.value)} className="min-w-64 flex-1" />
            <Button onClick={() => void addSlot()}>Add date</Button>
          </div>
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Link</TableHead>
                    <TableHead>Booked by</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {slots.map((slot) => (
                    <TableRow key={slot.id}>
                      <TableCell>
                        {new Date(slot.startsAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </TableCell>
                      <TableCell className="max-w-[240px] truncate">{slot.meetingUrl}</TableCell>
                      <TableCell>{slot.bookedBy ? `${slot.bookedBy.name} · ${slot.bookedBy.email}` : "Open"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
