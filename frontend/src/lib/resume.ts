export type ResumeEducation = {
  school: string;
  degree: string;
  start: string;
  end: string;
};

export type ResumeJob = {
  company: string;
  position: string;
  start: string;
  end: string;
  bullets: string[];
};

export type ResumeProject = {
  title: string;
  description: string;
  start: string;
  end: string;
  bullets: string[];
};

export type ResumeData = {
  name: string;
  role: string;
  phone: string;
  email: string;
  location: string;
  github: string;
  linkedin: string;
  portfolio: string;
  summary: string;
  education: ResumeEducation[];
  experience: ResumeJob[];
  projects: ResumeProject[];
  technicalSkills: string;
  softSkills: string;
  languages: string;
};

export const emptyResume = (): ResumeData => ({
  name: "",
  role: "",
  phone: "",
  email: "",
  location: "",
  github: "",
  linkedin: "",
  portfolio: "",
  summary: "",
  education: [{ school: "", degree: "", start: "", end: "" }],
  experience: [{ company: "", position: "", start: "", end: "", bullets: [""] }],
  projects: [{ title: "", description: "", start: "", end: "", bullets: [""] }],
  technicalSkills: "",
  softSkills: "",
  languages: "English, Hindi",
});

export function asResume(raw: unknown): ResumeData {
  const base = emptyResume();
  if (!raw || typeof raw !== "object") return base;
  return { ...base, ...(raw as ResumeData) };
}
