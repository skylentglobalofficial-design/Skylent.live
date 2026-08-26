import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { CloudDownload, CloudUpload, Minus, Plus } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ResumePreview from "@/components/wallet/ResumePreview";
import { asResume, emptyResume, type ResumeData } from "@/lib/resume";

export default function ResumeBuilderPage() {
  const [data, setData] = useState<ResumeData>(emptyResume());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data: raw } = await api.get("/wallet/resume");
        setData(asResume(raw));
      } catch (error: any) {
        toast.error(error?.response?.data?.message || "Unlock Resume Builder from your wallet first");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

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

  if (loading) {
    return <p className="p-8 text-sm text-muted-foreground">Loading builder…</p>;
  }

  return (
    <div className="min-h-screen bg-[#efe7ff] p-3 print:bg-white print:p-0 sm:p-5">
      <style>{`
        @media print {
          [data-sidebar], [data-slot="sidebar"], header, nav, aside { display: none !important; }
          main, [data-slot="sidebar-inset"] { padding: 0 !important; margin: 0 !important; }
          body { background: white !important; }
        }
      `}</style>
      <div className="mb-3 flex items-center justify-between print:hidden">
        <Button asChild variant="ghost" size="sm">
          <Link to="/account/wallet">← Wallet</Link>
        </Button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(320px,420px)_1fr]">
        <form
          className="space-y-4 rounded-3xl bg-[#f3e8ff] p-4 print:hidden"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Button type="button" className="h-14 bg-[#9b4dff] hover:bg-[#8a3df0]" onClick={() => void save()} disabled={saving}>
              <CloudUpload className="mr-2 h-5 w-5" />
              {saving ? "Saving…" : "Save Resume"}
            </Button>
            <Button type="button" className="h-14 bg-[#9b4dff] hover:bg-[#8a3df0]" onClick={() => window.print()}>
              <CloudDownload className="mr-2 h-5 w-5" />
              Download Resume
            </Button>
          </div>

          <Section title="Personal Information">
            <div className="grid grid-cols-2 gap-2">
              <Field value={data.name} onChange={(v) => set("name", v)} placeholder="Name" />
              <Field value={data.role} onChange={(v) => set("role", v)} placeholder="Role" />
              <Field value={data.phone} onChange={(v) => set("phone", v)} placeholder="Phone" />
              <Field value={data.email} onChange={(v) => set("email", v)} placeholder="Email" />
              <Field className="col-span-2" value={data.location} onChange={(v) => set("location", v)} placeholder="City, Country" />
            </div>
          </Section>

          <Section title="Social Media">
            <div className="space-y-2">
              <div className="grid grid-cols-[110px_1fr] gap-2">
                <Field value="GitHub" onChange={() => undefined} />
                <Field value={data.github} onChange={(v) => set("github", v)} placeholder="github.com/you" />
              </div>
              <div className="grid grid-cols-[110px_1fr] gap-2">
                <Field value="LinkedIn" onChange={() => undefined} />
                <Field value={data.linkedin} onChange={(v) => set("linkedin", v)} placeholder="linkedin.com/in/you" />
              </div>
              <div className="grid grid-cols-[110px_1fr] gap-2">
                <Field value="Portfolio" onChange={() => undefined} />
                <Field value={data.portfolio} onChange={(v) => set("portfolio", v)} placeholder="yoursite.com" />
              </div>
            </div>
          </Section>

          <Section title="Summary">
            <Textarea
              className="min-h-28 bg-white"
              value={data.summary}
              onChange={(e) => set("summary", e.target.value)}
              placeholder="A short professional summary"
            />
          </Section>

          <Section
            title="Education"
            onAdd={() => set("education", [...data.education, { school: "", degree: "", start: "", end: "" }])}
            onRemove={() => set("education", data.education.slice(0, -1))}
          >
            <div className="space-y-3">
              {data.education.map((row, i) => (
                <div key={i} className="space-y-2">
                  <Field value={row.school} placeholder="School" onChange={(v) => {
                    const next = [...data.education];
                    next[i] = { ...row, school: v };
                    set("education", next);
                  }} />
                  <Field value={row.degree} placeholder="Degree (2019–2023)" onChange={(v) => {
                    const next = [...data.education];
                    next[i] = { ...row, degree: v };
                    set("education", next);
                  }} />
                  <div className="grid grid-cols-2 gap-2">
                    <Field value={row.start} placeholder="Start" onChange={(v) => {
                      const next = [...data.education];
                      next[i] = { ...row, start: v };
                      set("education", next);
                    }} />
                    <Field value={row.end} placeholder="End" onChange={(v) => {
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
            title="Work Experience"
            onAdd={() => set("experience", [...data.experience, { company: "", position: "", start: "", end: "", bullets: [""] }])}
            onRemove={() => set("experience", data.experience.slice(0, -1))}
          >
            <div className="space-y-3">
              {data.experience.map((row, i) => (
                <div key={i} className="space-y-2 rounded-xl border border-black/10 p-2">
                  <Field value={row.company} placeholder="Company" onChange={(v) => {
                    const next = [...data.experience];
                    next[i] = { ...row, company: v };
                    set("experience", next);
                  }} />
                  <Field value={row.position} placeholder="Position" onChange={(v) => {
                    const next = [...data.experience];
                    next[i] = { ...row, position: v };
                    set("experience", next);
                  }} />
                  <div className="grid grid-cols-2 gap-2">
                    <Field value={row.start} placeholder="Start" onChange={(v) => {
                      const next = [...data.experience];
                      next[i] = { ...row, start: v };
                      set("experience", next);
                    }} />
                    <Field value={row.end} placeholder="End" onChange={(v) => {
                      const next = [...data.experience];
                      next[i] = { ...row, end: v };
                      set("experience", next);
                    }} />
                  </div>
                  <Textarea
                    className="bg-white"
                    value={(row.bullets || []).join("\n")}
                    placeholder="One achievement per line"
                    onChange={(e) => {
                      const next = [...data.experience];
                      next[i] = { ...row, bullets: e.target.value.split("\n") };
                      set("experience", next);
                    }}
                  />
                </div>
              ))}
            </div>
          </Section>

          <Section
            title="Projects"
            onAdd={() => set("projects", [...data.projects, { title: "", description: "", start: "", end: "", bullets: [""] }])}
            onRemove={() => set("projects", data.projects.slice(0, -1))}
          >
            <div className="space-y-3">
              {data.projects.map((row, i) => (
                <div key={i} className="space-y-2 rounded-xl border border-black/10 p-2">
                  <Field value={row.title} placeholder="Project title" onChange={(v) => {
                    const next = [...data.projects];
                    next[i] = { ...row, title: v };
                    set("projects", next);
                  }} />
                  <Textarea
                    className="bg-white"
                    value={row.description}
                    placeholder="What it is"
                    onChange={(e) => {
                      const next = [...data.projects];
                      next[i] = { ...row, description: e.target.value };
                      set("projects", next);
                    }}
                  />
                  <Textarea
                    className="bg-white"
                    value={(row.bullets || []).join("\n")}
                    placeholder="One point per line"
                    onChange={(e) => {
                      const next = [...data.projects];
                      next[i] = { ...row, bullets: e.target.value.split("\n") };
                      set("projects", next);
                    }}
                  />
                </div>
              ))}
            </div>
          </Section>

          <Section title="Technical Skills">
            <Textarea className="bg-white" value={data.technicalSkills} onChange={(e) => set("technicalSkills", e.target.value)} />
          </Section>
          <Section title="Soft Skills">
            <Textarea className="bg-white" value={data.softSkills} onChange={(e) => set("softSkills", e.target.value)} />
          </Section>
          <Section title="Languages">
            <Field value={data.languages} onChange={(v) => set("languages", v)} />
          </Section>
        </form>

        <div className="overflow-auto rounded-3xl bg-white p-3 print:overflow-visible print:p-0 print:rounded-none">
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
    <section>
      {(onAdd || onRemove) && (
        <div className="mb-2 flex gap-2">
          {onAdd && (
            <Button type="button" size="icon" className="bg-[#9b4dff] hover:bg-[#8a3df0]" onClick={onAdd}>
              <Plus className="h-4 w-4" />
            </Button>
          )}
          {onRemove && (
            <Button type="button" size="icon" className="bg-[#9b4dff] hover:bg-[#8a3df0]" onClick={onRemove}>
              <Minus className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
      <h2 className="mb-2 text-lg font-bold text-neutral-900">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <Input
      className={`border-neutral-800 bg-white ${className || ""}`}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
