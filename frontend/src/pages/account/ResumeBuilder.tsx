import { useEffect, useId, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { ArrowLeft, Download, Minus, Plus, Save } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ResumePreview from "@/components/wallet/ResumePreview";
import { asResume, downloadResume, emptyResume, hasResumeContent, type ResumeData } from "@/lib/resume";

export default function ResumeBuilderPage() {
  const { user } = useAuth();
  const [data, setData] = useState<ResumeData>(emptyResume());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data: raw } = await api.get("/wallet/resume");
        const next = asResume(raw);
        if (!next.name && user?.name) next.name = user.name;
        if (!next.email && user?.email) next.email = user.email;
        setData(next);
      } catch (error: any) {
        toast.error(error?.response?.data?.message || "Unlock Resume Builder from your wallet first");
      } finally {
        setLoading(false);
      }
    })();
  }, [user?.name, user?.email]);

  const set = <K extends keyof ResumeData>(key: K, value: ResumeData[K]) =>
    setData((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    try {
      setSaving(true);
      await api.put("/wallet/resume", data);
      toast.success("Resume saved");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async () => {
    if (!hasResumeContent(data)) {
      toast.error("Add your name and a few details first");
      return;
    }
    try {
      await api.put("/wallet/resume", data);
    } catch {
      /* still allow download */
    }
    try {
      await downloadResume(data);
      toast.success("PDF downloaded");
    } catch {
      toast.error("Could not download PDF");
    }
  };

  if (loading) {
    return <p className="p-8 text-sm text-muted-foreground">Loading builder…</p>;
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
            <Link to="/dashboard">
              <ArrowLeft className="mr-1 h-4 w-4" /> Dashboard
            </Link>
          </Button>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Resume Builder</h1>
          <p className="text-sm text-muted-foreground">Fill the form. Watch the resume update. Save or download.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void save()} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving…" : "Save"}
          </Button>
          <Button className="bg-[#ff6545] hover:bg-[#ed5638]" onClick={() => void handleDownload()}>
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(320px,420px)_1fr]">
        <form
          className="space-y-6 rounded-2xl border border-border bg-card p-4 sm:p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <Section title="Personal information">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Full name" value={data.name} onChange={(v) => set("name", v)} placeholder="Satvik Srivastava" />
              <Field label="Role / title" value={data.role} onChange={(v) => set("role", v)} placeholder="Frontend developer" />
              <Field label="Phone" value={data.phone} onChange={(v) => set("phone", v)} placeholder="+91 90000 00000" />
              <Field label="Email" value={data.email} onChange={(v) => set("email", v)} placeholder="you@email.com" />
              <Field className="col-span-2" label="Location" value={data.location} onChange={(v) => set("location", v)} placeholder="Bengaluru, India" />
            </div>
          </Section>

          <Section title="Links">
            <div className="space-y-3">
              <Field label="GitHub" value={data.github} onChange={(v) => set("github", v)} placeholder="github.com/you" />
              <Field label="LinkedIn" value={data.linkedin} onChange={(v) => set("linkedin", v)} placeholder="linkedin.com/in/you" />
              <Field label="Portfolio" value={data.portfolio} onChange={(v) => set("portfolio", v)} placeholder="yoursite.com" />
            </div>
          </Section>

          <Section title="Summary">
            <Textarea
              className="min-h-24"
              value={data.summary}
              onChange={(e) => set("summary", e.target.value)}
              placeholder="2–3 lines about you and what you want next."
            />
          </Section>

          <Section
            title="Education"
            onAdd={() => set("education", [...data.education, { school: "", degree: "", start: "", end: "" }])}
            onRemove={() => data.education.length > 1 && set("education", data.education.slice(0, -1))}
          >
            <div className="space-y-4">
              {data.education.map((row, i) => (
                <div key={i} className="space-y-3 rounded-xl border border-border/80 p-3">
                  <Field label="School / college" value={row.school} placeholder="XYZ School" onChange={(v) => {
                    const next = [...data.education];
                    next[i] = { ...row, school: v };
                    set("education", next);
                  }} />
                  <Field label="Degree" value={row.degree} placeholder="B.Tech CSE (2019–2023)" onChange={(v) => {
                    const next = [...data.education];
                    next[i] = { ...row, degree: v };
                    set("education", next);
                  }} />
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Start" value={row.start} placeholder="2019" onChange={(v) => {
                      const next = [...data.education];
                      next[i] = { ...row, start: v };
                      set("education", next);
                    }} />
                    <Field label="End" value={row.end} placeholder="2023" onChange={(v) => {
                      const next = [...data.education];
                      next[i] = { ...row, end: v };
                      set("education", next);
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section
            title="Work experience"
            onAdd={() => set("experience", [...data.experience, { company: "", position: "", start: "", end: "", bullets: [""] }])}
            onRemove={() => data.experience.length > 1 && set("experience", data.experience.slice(0, -1))}
          >
            <div className="space-y-4">
              {data.experience.map((row, i) => (
                <div key={i} className="space-y-3 rounded-xl border border-border/80 p-3">
                  <Field label="Company" value={row.company} placeholder="Company name" onChange={(v) => {
                    const next = [...data.experience];
                    next[i] = { ...row, company: v };
                    set("experience", next);
                  }} />
                  <Field label="Role" value={row.position} placeholder="Software intern" onChange={(v) => {
                    const next = [...data.experience];
                    next[i] = { ...row, position: v };
                    set("experience", next);
                  }} />
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Start" value={row.start} placeholder="Jan 2023" onChange={(v) => {
                      const next = [...data.experience];
                      next[i] = { ...row, start: v };
                      set("experience", next);
                    }} />
                    <Field label="End" value={row.end} placeholder="Present" onChange={(v) => {
                      const next = [...data.experience];
                      next[i] = { ...row, end: v };
                      set("experience", next);
                    }} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>What you did (one point per line)</Label>
                    <Textarea
                      value={(row.bullets || []).join("\n")}
                      placeholder={"Built the student dashboard\nImproved page load time"}
                      onChange={(e) => {
                        const next = [...data.experience];
                        next[i] = { ...row, bullets: e.target.value.split("\n") };
                        set("experience", next);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section
            title="Projects"
            onAdd={() => set("projects", [...data.projects, { title: "", description: "", start: "", end: "", bullets: [""] }])}
            onRemove={() => data.projects.length > 1 && set("projects", data.projects.slice(0, -1))}
          >
            <div className="space-y-4">
              {data.projects.map((row, i) => (
                <div key={i} className="space-y-3 rounded-xl border border-border/80 p-3">
                  <Field label="Project name" value={row.title} placeholder="Campus app" onChange={(v) => {
                    const next = [...data.projects];
                    next[i] = { ...row, title: v };
                    set("projects", next);
                  }} />
                  <div className="space-y-1.5">
                    <Label>Short description</Label>
                    <Textarea
                      value={row.description}
                      placeholder="What it does, in one or two lines."
                      onChange={(e) => {
                        const next = [...data.projects];
                        next[i] = { ...row, description: e.target.value };
                        set("projects", next);
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Highlights (one per line)</Label>
                    <Textarea
                      value={(row.bullets || []).join("\n")}
                      placeholder="Used React and Postgres"
                      onChange={(e) => {
                        const next = [...data.projects];
                        next[i] = { ...row, bullets: e.target.value.split("\n") };
                        set("projects", next);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Skills">
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Technical skills</Label>
                <Textarea value={data.technicalSkills} placeholder="React, Node.js, SQL" onChange={(e) => set("technicalSkills", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Soft skills</Label>
                <Textarea value={data.softSkills} placeholder="Communication, teamwork" onChange={(e) => set("softSkills", e.target.value)} />
              </div>
              <Field label="Languages" value={data.languages} onChange={(v) => set("languages", v)} placeholder="English, Hindi" />
            </div>
          </Section>
        </form>

        <div className="overflow-hidden rounded-2xl border border-border bg-white">
          <ResumePreview data={data} />
        </div>
      </div>
    </div>
  );
}

function Section({
  title,
  children,
  onAdd,
  onRemove,
}: {
  title: string;
  children: React.ReactNode;
  onAdd?: () => void;
  onRemove?: () => void;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[#ff6545]">{title}</h2>
        {(onAdd || onRemove) && (
          <div className="flex gap-1">
            {onAdd && (
              <Button type="button" size="icon" variant="outline" className="h-8 w-8" onClick={onAdd}>
                <Plus className="h-4 w-4" />
              </Button>
            )}
            {onRemove && (
              <Button type="button" size="icon" variant="outline" className="h-8 w-8" onClick={onRemove}>
                <Minus className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={`space-y-1.5 ${className || ""}`}>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
