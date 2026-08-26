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
  languages: "",
});

export function asResume(raw: unknown): ResumeData {
  const base = emptyResume();
  if (!raw || typeof raw !== "object") return base;
  const value = raw as Partial<ResumeData>;
  return {
    ...base,
    ...value,
    education: Array.isArray(value.education) && value.education.length ? value.education : base.education,
    experience: Array.isArray(value.experience) && value.experience.length ? value.experience : base.experience,
    projects: Array.isArray(value.projects) && value.projects.length ? value.projects : base.projects,
  };
}

export function filledEducation(data: ResumeData) {
  return (data.education || []).filter((row) => row.school.trim() || row.degree.trim());
}

export function filledExperience(data: ResumeData) {
  return (data.experience || []).filter(
    (row) => row.company.trim() || row.position.trim() || (row.bullets || []).some((item) => item.trim())
  );
}

export function filledProjects(data: ResumeData) {
  return (data.projects || []).filter(
    (row) => row.title.trim() || row.description.trim() || (row.bullets || []).some((item) => item.trim())
  );
}

export function hasResumeContent(data: ResumeData) {
  return Boolean(
    data.name.trim() ||
      data.role.trim() ||
      data.summary.trim() ||
      data.phone.trim() ||
      data.email.trim() ||
      filledEducation(data).length ||
      filledExperience(data).length ||
      filledProjects(data).length ||
      data.technicalSkills.trim() ||
      data.softSkills.trim() ||
      data.languages.trim()
  );
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function dates(start?: string, end?: string) {
  return [start, end].map((item) => item?.trim()).filter(Boolean).join(" – ");
}

export function resumeToHtml(data: ResumeData) {
  const contact = [data.phone, data.email, data.location].filter((item) => item.trim());
  const links = [data.github, data.linkedin, data.portfolio].filter((item) => item.trim());
  const education = filledEducation(data);
  const experience = filledExperience(data);
  const projects = filledProjects(data);

  const section = (title: string, body: string) =>
    body
      ? `<section class="block"><h2>${esc(title)}</h2><div class="rule"></div>${body}</section>`
      : "";

  const left = [
    data.summary.trim()
      ? section("Summary", `<p>${esc(data.summary)}</p>`)
      : "",
    education.length
      ? section(
          "Education",
          education
            .map(
              (row) =>
                `<div class="item"><p class="strong">${esc(row.degree || row.school)}</p>${
                  row.school && row.degree ? `<p>${esc(row.school)}</p>` : ""
                }${dates(row.start, row.end) ? `<p class="muted">${esc(dates(row.start, row.end))}</p>` : ""}</div>`
            )
            .join("")
        )
      : "",
    data.technicalSkills.trim() ? section("Technical Skills", `<p>${esc(data.technicalSkills)}</p>`) : "",
    data.softSkills.trim() ? section("Soft Skills", `<p>${esc(data.softSkills)}</p>`) : "",
    data.languages.trim() ? section("Languages", `<p>${esc(data.languages)}</p>`) : "",
  ].join("");

  const jobHtml = (row: ResumeJob | ResumeProject, title: string, subtitle?: string) => {
    const bullets = (row.bullets || []).filter((item) => item.trim());
    return `<div class="item"><p class="strong">${esc(title)}</p>${
      subtitle ? `<p>${esc(subtitle)}</p>` : ""
    }${
      "description" in row && row.description ? `<p>${esc(row.description)}</p>` : ""
    }${dates(row.start, row.end) ? `<p class="muted">${esc(dates(row.start, row.end))}</p>` : ""}${
      bullets.length
        ? `<ul>${bullets.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>`
        : ""
    }</div>`;
  };

  const right = [
    experience.length
      ? section(
          "Work Experience",
          experience.map((row) => jobHtml(row, row.company || row.position, row.position !== row.company ? row.position : "")).join("")
        )
      : "",
    projects.length
      ? section(
          "Projects",
          projects.map((row) => jobHtml(row, row.title, "")).join("")
        )
      : "",
  ].join("");

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(data.name || "Resume")}</title>
  <style>
    @page { margin: 16mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "Segoe UI", Helvetica, Arial, sans-serif; color: #171717; background: #fff; }
    .sheet { max-width: 800px; margin: 0 auto; padding: 32px; }
    h1 { margin: 0; font-size: 28px; text-align: center; }
    .role { margin: 6px 0 0; text-align: center; font-size: 14px; font-weight: 600; }
    .meta { margin-top: 10px; text-align: center; font-size: 12px; color: #404040; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 18px; padding-top: 16px; border-top: 2px solid #171717; }
    h2 { margin: 0; font-size: 15px; }
    .rule { height: 1px; background: #171717; margin: 6px 0 10px; }
    p, li { font-size: 13px; line-height: 1.45; margin: 0 0 4px; }
    .strong { font-weight: 700; }
    .muted { color: #737373; font-size: 12px; }
    ul { margin: 6px 0 0; padding-left: 18px; }
    .item { margin-bottom: 12px; }
    @media print { .sheet { padding: 0; } }
    @media (max-width: 700px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <div class="sheet">
    <h1>${esc(data.name || "Your name")}</h1>
    ${data.role.trim() ? `<p class="role">${esc(data.role)}</p>` : ""}
    ${contact.length ? `<p class="meta">${contact.map(esc).join(" · ")}</p>` : ""}
    ${links.length ? `<p class="meta">${links.map(esc).join(" · ")}</p>` : ""}
    <div class="grid">
      <div>${left || "<p class='muted'>Add your summary, education and skills on the left.</p>"}</div>
      <div>${right || "<p class='muted'>Add work and projects on the left.</p>"}</div>
    </div>
  </div>
</body>
</html>`;
}

export function downloadResume(data: ResumeData) {
  const html = resumeToHtml(data);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const popup = window.open(url, "_blank", "noopener,noreferrer,width=900,height=1100");
  if (popup) {
    const timer = window.setInterval(() => {
      if (popup.document.readyState === "complete") {
        window.clearInterval(timer);
        popup.focus();
        popup.print();
      }
    }, 200);
    window.setTimeout(() => window.clearInterval(timer), 4000);
  } else {
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(data.name || "resume").replace(/\s+/g, "-").toLowerCase()}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
