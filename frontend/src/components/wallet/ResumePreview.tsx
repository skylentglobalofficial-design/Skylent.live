import {
  filledEducation,
  filledExperience,
  filledProjects,
  hasResumeContent,
  type ResumeData,
} from "@/lib/resume";

function dates(start?: string, end?: string) {
  return [start, end].map((item) => item?.trim()).filter(Boolean).join(" – ");
}

function Heading({ children }: { children: string }) {
  return (
    <div className="mb-2">
      <h2 className="text-[15px] font-bold tracking-tight" style={{ color: "#171717" }}>{children}</h2>
      <div className="mt-1 h-px" style={{ background: "#171717" }} />
    </div>
  );
}

export default function ResumePreview({ data }: { data: ResumeData }) {
  const education = filledEducation(data);
  const experience = filledExperience(data);
  const projects = filledProjects(data);
  const contact = [data.phone, data.email, data.location].filter((item) => item.trim());
  const links = [data.github, data.linkedin, data.portfolio].filter((item) => item.trim());

  if (!hasResumeContent(data)) {
    return (
      <div className="flex min-h-[520px] flex-col items-center justify-center bg-white px-8 text-center">
        <p className="text-lg font-semibold" style={{ color: "#171717" }}>Your resume appears here</p>
        <p className="mt-2 max-w-sm text-sm" style={{ color: "#737373" }}>
          Type your name, role and details on the left. This page updates as you type, then you can save or download it.
        </p>
      </div>
    );
  }

  return (
    <article
      className="mx-auto w-full max-w-[800px] bg-white px-8 py-8 [&_h1]:text-[#171717] [&_h2]:text-[#171717] [&_p]:text-[#171717] [&_li]:text-[#171717]"
      style={{ color: "#171717", colorScheme: "light" }}
    >
      <header className="text-center">
        <h1 className="text-[28px] font-bold tracking-tight" style={{ color: "#171717" }}>
          {data.name || "Your name"}
        </h1>
        {data.role.trim() ? (
          <p className="mt-1 text-sm font-semibold" style={{ color: "#404040" }}>{data.role}</p>
        ) : null}
        {contact.length > 0 ? (
          <p className="mt-2 text-[12px]" style={{ color: "#404040" }}>{contact.join("  ·  ")}</p>
        ) : null}
        {links.length > 0 ? (
          <p className="mt-1 text-[12px]" style={{ color: "#737373" }}>{links.join("  ·  ")}</p>
        ) : null}
      </header>

      <div className="mt-5 grid grid-cols-1 gap-8 border-t-2 border-neutral-900 pt-5 sm:grid-cols-2">
        <div className="space-y-5">
          {data.summary.trim() ? (
            <section>
              <Heading>Summary</Heading>
              <p className="text-[13px] leading-5">{data.summary}</p>
            </section>
          ) : null}
          {education.length > 0 ? (
            <section>
              <Heading>Education</Heading>
              <div className="space-y-3">
                {education.map((row, index) => (
                  <div key={`${row.school}-${index}`}>
                    <p className="text-[13px] font-semibold">{row.degree || row.school}</p>
                    {row.school && row.degree ? <p className="text-[13px]">{row.school}</p> : null}
                    {dates(row.start, row.end) ? (
                      <p className="text-[12px] text-neutral-500">{dates(row.start, row.end)}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}
          {data.technicalSkills.trim() ? (
            <section>
              <Heading>Technical Skills</Heading>
              <p className="text-[13px] leading-5">{data.technicalSkills}</p>
            </section>
          ) : null}
          {data.softSkills.trim() ? (
            <section>
              <Heading>Soft Skills</Heading>
              <p className="text-[13px] leading-5">{data.softSkills}</p>
            </section>
          ) : null}
          {data.languages.trim() ? (
            <section>
              <Heading>Languages</Heading>
              <p className="text-[13px] leading-5">{data.languages}</p>
            </section>
          ) : null}
        </div>

        <div className="space-y-5">
          {experience.length > 0 ? (
            <section>
              <Heading>Work Experience</Heading>
              <div className="space-y-3">
                {experience.map((row, index) => (
                  <div key={`${row.company}-${index}`}>
                    <p className="text-[13px] font-semibold">{row.company || row.position}</p>
                    {row.position ? <p className="text-[13px]">{row.position}</p> : null}
                    {dates(row.start, row.end) ? (
                      <p className="text-[12px] text-neutral-500">{dates(row.start, row.end)}</p>
                    ) : null}
                    {(row.bullets || []).filter((item) => item.trim()).length > 0 ? (
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-[13px] leading-5">
                        {row.bullets.filter((item) => item.trim()).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}
          {projects.length > 0 ? (
            <section>
              <Heading>Projects</Heading>
              <div className="space-y-3">
                {projects.map((row, index) => (
                  <div key={`${row.title}-${index}`}>
                    <p className="text-[13px] font-semibold">{row.title}</p>
                    {row.description ? <p className="text-[13px] leading-5">{row.description}</p> : null}
                    {dates(row.start, row.end) ? (
                      <p className="text-[12px] text-neutral-500">{dates(row.start, row.end)}</p>
                    ) : null}
                    {(row.bullets || []).filter((item) => item.trim()).length > 0 ? (
                      <ul className="mt-1 list-disc space-y-1 pl-4 text-[13px] leading-5">
                        {row.bullets.filter((item) => item.trim()).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </article>
  );
}
