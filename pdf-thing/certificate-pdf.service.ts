import { PDFDocument, StandardFonts, rgb, PDFFont } from 'pdf-lib';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Stamps student name + date onto the Skylent certificate artwork.
 * The template is a flat CorelDRAW PDF (no text layer / no form fields),
 * so we overlay text at fixed coordinates. Real PDF out, pixel-identical art.
 *
 * Coordinates are in PDF points, origin bottom-left. Template = 1440 x 1080.
 */

const TEMPLATE_PATH = path.resolve(
  process.cwd(),
  'assets/certificates/skylent-template.pdf', // <-- put Certificate.pdf here
);

const LAYOUT = {
  name: { centerX: 719, baselineY: 453, maxWidth: 620, maxSize: 54, minSize: 22 },
  date: { centerX: 1066, baselineY: 177, size: 26 },
} as const;

// Load + cache the template bytes once (avoid disk hit per download).
let templateCache: Buffer | null = null;
async function getTemplate(): Promise<Buffer> {
  if (!templateCache) templateCache = await fs.readFile(TEMPLATE_PATH);
  return templateCache;
}

function drawCentered(
  page: ReturnType<PDFDocument['getPages']>[number],
  font: PDFFont,
  text: string,
  centerX: number,
  baselineY: number,
  size: number,
  color = rgb(0.10, 0.12, 0.20),
) {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: centerX - width / 2, y: baselineY, size, font, color });
}

export interface CertificateFields {
  studentName: string; // studentNameSnapshot
  issuedAt: Date | string; // completion / issue date
  // courseTitle?: string; // optional — add a LAYOUT entry + drawCentered call if you want it on-cert
}

/** Returns a Uint8Array containing the finished, personalized PDF. */
export async function generateCertificatePdf(f: CertificateFields): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(await getTemplate());
  const page = pdf.getPages()[0];
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);

  // NAME — auto-shrink so long names still fit on the line
  let size = LAYOUT.name.maxSize;
  while (
    bold.widthOfTextAtSize(f.studentName, size) > LAYOUT.name.maxWidth &&
    size > LAYOUT.name.minSize
  ) {
    size -= 1;
  }
  drawCentered(page, bold, f.studentName, LAYOUT.name.centerX, LAYOUT.name.baselineY, size);

  // DATE — formatted "11 July 2026"
  const d = new Date(f.issuedAt);
  const dateText = d.toLocaleDateString('en-GB', {
    day: '2-digit', month: 'long', year: 'numeric',
  });
  drawCentered(
    page, reg, dateText, LAYOUT.date.centerX, LAYOUT.date.baselineY, LAYOUT.date.size,
    rgb(0.15, 0.15, 0.15),
  );

  return pdf.save();
}
