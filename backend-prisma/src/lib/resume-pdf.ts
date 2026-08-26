import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

export type ResumePdfInput = {
  name?: string;
  role?: string;
  phone?: string;
  email?: string;
  location?: string;
  github?: string;
  linkedin?: string;
  portfolio?: string;
  summary?: string;
  education?: Array<{ school?: string; degree?: string; start?: string; end?: string }>;
  experience?: Array<{
    company?: string;
    position?: string;
    start?: string;
    end?: string;
    bullets?: string[];
  }>;
  projects?: Array<{
    title?: string;
    description?: string;
    start?: string;
    end?: string;
    bullets?: string[];
  }>;
  technicalSkills?: string;
  softSkills?: string;
  languages?: string;
};

const BLACK = rgb(0.09, 0.09, 0.09);
const GRAY = rgb(0.35, 0.35, 0.35);

function dates(start?: string, end?: string) {
  return [start, end].map((item) => item?.trim()).filter(Boolean).join(" – ");
}

function wrap(font: PDFFont, text: string, size: number, maxWidth: number) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ");
  if (!words[0]) return [];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function buildResumePdf(data: ResumePdfInput) {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const pageSize: [number, number] = [595.28, 841.89];
  let page = doc.addPage(pageSize);
  const margin = 48;
  const width = pageSize[0] - margin * 2;
  const colGap = 22;
  const colWidth = (width - colGap) / 2;
  let y = pageSize[1] - 50;

  const ensure = (need: number) => {
    if (y - need < 48) {
      page = doc.addPage(pageSize);
      y = pageSize[1] - 50;
    }
  };

  const center = (text: string, font: PDFFont, size: number, color = BLACK) => {
    const tw = font.widthOfTextAtSize(text, size);
    page.drawText(text, {
      x: (pageSize[0] - tw) / 2,
      y,
      size,
      font,
      color,
    });
  };

  const name = (data.name || "Resume").trim();
  center(name, bold, 22);
  y -= 18;
  if (data.role?.trim()) {
    center(data.role.trim(), bold, 11, GRAY);
    y -= 14;
  }
  const contact = [data.phone, data.email, data.location].filter((item) => item?.trim()).join("  ·  ");
  if (contact) {
    center(contact, regular, 9, GRAY);
    y -= 12;
  }
  const links = [data.github, data.linkedin, data.portfolio].filter((item) => item?.trim()).join("  ·  ");
  if (links) {
    center(links, regular, 9, GRAY);
    y -= 14;
  }

  page.drawLine({
    start: { x: margin, y },
    end: { x: margin + width, y },
    thickness: 1.5,
    color: BLACK,
  });
  y -= 18;

  const leftX = margin;
  const rightX = margin + colWidth + colGap;
  let leftY = y;
  let rightY = y;

  const drawSection = (
    onPage: { page: PDFPage; y: number; x: number },
    title: string,
    blocks: string[][]
  ) => {
    if (!blocks.length) return;
    if (onPage.y < 80) {
      page = doc.addPage(pageSize);
      onPage.page = page;
      onPage.y = pageSize[1] - 50;
    }
    onPage.page.drawText(title, { x: onPage.x, y: onPage.y, size: 11, font: bold, color: BLACK });
    onPage.y -= 6;
    onPage.page.drawLine({
      start: { x: onPage.x, y: onPage.y },
      end: { x: onPage.x + colWidth, y: onPage.y },
      thickness: 0.8,
      color: BLACK,
    });
    onPage.y -= 14;
    for (const block of blocks) {
      for (const line of block) {
        if (onPage.y < 50) {
          page = doc.addPage(pageSize);
          onPage.page = page;
          onPage.y = pageSize[1] - 50;
        }
        const isBullet = line.startsWith("• ");
        const isStrong = line.startsWith("**");
        const text = isStrong ? line.slice(2) : line;
        onPage.page.drawText(text, {
          x: onPage.x + (isBullet ? 8 : 0),
          y: onPage.y,
          size: isStrong ? 10 : 9,
          font: isStrong ? bold : regular,
          color: isBullet || !isStrong ? BLACK : BLACK,
        });
        onPage.y -= isStrong ? 13 : 12;
      }
      onPage.y -= 6;
    }
  };

  const para = (text: string) => wrap(regular, text, 9, colWidth);

  const left: { page: PDFPage; y: number; x: number } = { page, y: leftY, x: leftX };
  const right: { page: PDFPage; y: number; x: number } = { page, y: rightY, x: rightX };

  if (data.summary?.trim()) {
    drawSection(left, "Summary", [para(data.summary)]);
  }
  const education = (data.education || []).filter((row) => row.school || row.degree);
  if (education.length) {
    drawSection(
      left,
      "Education",
      education.map((row) => {
        const lines = [`**${row.degree || row.school || ""}`];
        if (row.school && row.degree) lines.push(row.school);
        const d = dates(row.start, row.end);
        if (d) lines.push(d);
        return lines;
      })
    );
  }
  if (data.technicalSkills?.trim()) drawSection(left, "Technical Skills", [para(data.technicalSkills)]);
  if (data.softSkills?.trim()) drawSection(left, "Soft Skills", [para(data.softSkills)]);
  if (data.languages?.trim()) drawSection(left, "Languages", [para(data.languages)]);

  const jobs = (data.experience || []).filter((row) => row.company || row.position);
  if (jobs.length) {
    drawSection(
      right,
      "Work Experience",
      jobs.map((row) => {
        const lines = [`**${row.company || row.position || ""}`];
        if (row.position) lines.push(row.position);
        const d = dates(row.start, row.end);
        if (d) lines.push(d);
        for (const bullet of (row.bullets || []).filter((item) => item.trim())) {
          lines.push(`• ${bullet}`);
        }
        return lines;
      })
    );
  }
  const projects = (data.projects || []).filter((row) => row.title || row.description);
  if (projects.length) {
    drawSection(
      right,
      "Projects",
      projects.map((row) => {
        const lines = [`**${row.title || "Project"}`];
        if (row.description) lines.push(...para(row.description));
        for (const bullet of (row.bullets || []).filter((item) => item.trim())) {
          lines.push(`• ${bullet}`);
        }
        return lines;
      })
    );
  }

  void ensure;
  return doc.save();
}
