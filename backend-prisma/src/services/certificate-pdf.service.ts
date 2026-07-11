import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ApiError } from "../lib/api-error.js";

/**
 * Stamps student name + completion date onto the Skylent certificate artwork.
 * Template is a flat CorelDRAW PDF (no form fields) — we overlay text at fixed coords.
 *
 * Page size: 1440 × 1080 pt. Origin: bottom-left.
 * Coordinates verified against body-text center axis (~719 pt for name).
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Prefer project assets/; fall back to cwd for alternate deploy roots. */
function resolveTemplatePath() {
  const candidates = [
    path.resolve(__dirname, "../../assets/certificates/skylent-template.pdf"),
    path.resolve(process.cwd(), "assets/certificates/skylent-template.pdf"),
    path.resolve(process.cwd(), "backend-prisma/assets/certificates/skylent-template.pdf"),
  ];
  return candidates;
}

const LAYOUT = {
  name: { centerX: 719, baselineY: 453, maxWidth: 620, maxSize: 54, minSize: 22 },
  date: { centerX: 1066, baselineY: 177, size: 26 },
} as const;

let templateCache: Buffer | null = null;

async function getTemplate(): Promise<Buffer> {
  if (templateCache) return templateCache;

  const candidates = resolveTemplatePath();
  for (const filePath of candidates) {
    try {
      templateCache = await fs.readFile(filePath);
      return templateCache;
    } catch {
      /* try next */
    }
  }

  throw new ApiError(
    500,
    "CERTIFICATE_TEMPLATE_MISSING",
    "Certificate template not found. Place skylent-template.pdf in assets/certificates/"
  );
}

function drawCentered(
  page: PDFPage,
  font: PDFFont,
  text: string,
  centerX: number,
  baselineY: number,
  size: number,
  color = rgb(0.1, 0.12, 0.2)
) {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, {
    x: centerX - width / 2,
    y: baselineY,
    size,
    font,
    color,
  });
}

export interface CertificatePdfFields {
  studentName: string;
  issuedAt: Date | string;
}

/** Personalized Skylent certificate PDF bytes. */
export async function generateCertificatePdf(
  fields: CertificatePdfFields
): Promise<Uint8Array> {
  // Always from certificate record / student profile — never a fixed person name
  const studentName = String(fields.studentName ?? "").trim();
  if (!studentName) {
    throw new ApiError(400, "CERTIFICATE_NAME_REQUIRED", "Student name is required on the certificate");
  }
  const pdf = await PDFDocument.load(await getTemplate());
  const page = pdf.getPages()[0];
  if (!page) {
    throw new ApiError(500, "CERTIFICATE_TEMPLATE_INVALID", "Certificate template has no pages");
  }

  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);

  // NAME — auto-shrink so long names still fit on the line
  let size = LAYOUT.name.maxSize;
  while (
    bold.widthOfTextAtSize(studentName, size) > LAYOUT.name.maxWidth &&
    size > LAYOUT.name.minSize
  ) {
    size -= 1;
  }
  drawCentered(
    page,
    bold,
    studentName,
    LAYOUT.name.centerX,
    LAYOUT.name.baselineY,
    size
  );

  // DATE — "11 July 2026"
  const d = new Date(fields.issuedAt);
  const dateText = Number.isNaN(d.getTime())
    ? new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });

  drawCentered(
    page,
    regular,
    dateText,
    LAYOUT.date.centerX,
    LAYOUT.date.baselineY,
    LAYOUT.date.size,
    rgb(0.15, 0.15, 0.15)
  );

  return pdf.save();
}
