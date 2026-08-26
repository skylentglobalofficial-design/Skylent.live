import type { ResumeData } from "@/lib/resume";

function Line({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return <p className="text-[13px] leading-5 text-neutral-800">{children}</p>;
}

export default function ResumePreview({ data }: { data: ResumeData }) {
  const name = data.name || "Your Name";
  const role = data.role || "Your Role";
  return (
    <article className="resume-sheet mx-auto w-full max-w-[800px] bg-white px-8 py-8 text-neutral-900 shadow-sm print:max-w-none print:shadow-none">
      <header className="text-center">
        <h1 className="text-2xl font-bold tracking-tight">{name}</h1>
        <p className="mt-1 text-sm font-medium text-neutral-700">{role}</p>
        <p className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] text-neutral-700">
          {data.phone && <span>☎ {data.phone}</span>}
          {data.email && <span>✉ {data.email}</span>}
          {data.location && <span>📍 {data.location}</span>}
        </p>
        <p className="mt-1 flex flex-wrap items-center justify-center gap-x-4 text-[12px] text-neutral-600">
          {data.github && <span>{data.github}</span>}
          {data.linkedin && <span>{data.linkedin}</span>}
          {data.portfolio && <span>{data.portfolio}</span>}
        </p>
      </header>
      <div className="mt-4 grid grid-cols-1 gap-6 border-t border-neutral-800 pt-4 sm:grid-cols-2">
        <div className="space-y-5">
          <section>
            <h2 className="text-base font-bold">Summary</h2>
            <div className="mt-1 h-px bg-neutral-800" />
            <p className="mt-2 text-[13px] leading-5 text-neutral-800">
              {data.summary || "A short summary of your skills and what you want next."}
            </p>
          </section>
          <section>
            <h2 className="text-base font-bold">Education</h2>
            <div className="mt-1 h-px bg-neutral-800" />
            <div className="mt-2 space-y-3">
              {(data.education || []).map((row, i) => (
                <div key={i}>
                  <p className="text-[13px] font-semibold">{row.degree || "Degree"}</p>
                  <p className="text-[13px]">{row.school || "School"}</p>
                  <p className="text-[12px] text-neutral-500">
                    {[row.start, row.end].filter(Boolean).join(" - ")}
                  </p>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h2 className="text-base font-bold">Technical Skills</h2>
            <div className="mt-1 h-px bg-neutral-800" />
            <Line>{data.technicalSkills || "Add your tools and languages."}</Line>
          </section>
          <section>
            <h2 className="text-base font-bold">Soft Skills</h2>
            <div className="mt-1 h-px bg-neutral-800" />
            <Line>{data.softSkills || "Communication, teamwork"}</Line>
          </section>
          <section>
            <h2 className="text-base font-bold">Languages</h2>
            <div className="mt-1 h-px bg-neutral-800" />
            <Line>{data.languages}</Line>
          </section>
        </div>
        <div className="space-y-5">
          <section>
            <h2 className="text-base font-bold">Work Experience</h2>
            <div className="mt-1 h-px bg-neutral-800" />
            <div className="mt-2 space-y-3">
              {(data.experience || []).map((row, i) => (
                <div key={i}>
                  <p className="text-[13px] font-semibold">{row.company || "Company"}</p>
                  <p className="text-[13px]">{row.position || "Role"}</p>
                  <p className="text-[12px] text-neutral-500">
                    {[row.start, row.end].filter(Boolean).join(" - ")}
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[13px]">
                    {(row.bullets || []).filter(Boolean).map((bullet, j) => (
                      <li key={j}>{bullet}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h2 className="text-base font-bold">Projects</h2>
            <div className="mt-1 h-px bg-neutral-800" />
            <div className="mt-2 space-y-3">
              {(data.projects || []).map((row, i) => (
                <div key={i}>
                  <p className="text-[13px] font-semibold">{row.title || "Project"}</p>
                  {row.description && <p className="text-[13px]">{row.description}</p>}
                  <p className="text-[12px] text-neutral-500">
                    {[row.start, row.end].filter(Boolean).join(" - ")}
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[13px]">
                    {(row.bullets || []).filter(Boolean).map((bullet, j) => (
                      <li key={j}>{bullet}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </article>
  );
}
