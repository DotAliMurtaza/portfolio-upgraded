import type { PortfolioData } from '../src/types/portfolio.ts';

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      if (current) lines.push(current);
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function buildResumePdfBuffer(portfolio: PortfolioData): Buffer {
  const { profile, experience, skills, projects } = portfolio;
  const ops: string[] = [];
  let y = 760;

  const addLine = (text: string, size: number, bold = false, gap = 16, x = 50) => {
    if (y < 55) return;
    const font = bold ? '/F2' : '/F1';
    ops.push(`BT ${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${escapePdfText(text)}) Tj ET`);
    y -= gap;
  };

  addLine(profile.name, 22, true, 24);
  addLine(profile.title, 12, true, 16);
  addLine(`${profile.location} | ${profile.email} | ${profile.whatsappDisplay}`, 9.5, false, 14);
  addLine(`GitHub: ${profile.githubUrl}`, 9.5, false, 22);

  addLine('SUMMARY', 11, true, 15);
  for (const line of wrapText(profile.aboutParagraph1, 90)) {
    addLine(line, 9.5, false, 13);
  }
  y -= 8;

  addLine('EXPERIENCE', 11, true, 15);
  for (const exp of experience.slice(0, 4)) {
    addLine(`${exp.title} - ${exp.focus}`, 10, true, 13);
    for (const pt of exp.points.slice(0, 4)) {
      addLine(`• ${pt}`, 9, false, 12, 60);
    }
    y -= 4;
  }
  y -= 4;

  addLine('TECHNICAL SKILLS', 11, true, 15);
  const skillNames = skills.map((s) => `${s.name} (${s.defaultLevel}%)`).join(' | ');
  for (const line of wrapText(skillNames, 92)) {
    addLine(line, 9, false, 13);
  }
  y -= 8;

  addLine('SELECTED PROJECTS', 11, true, 15);
  for (const proj of projects.slice(0, 6)) {
    addLine(`${proj.title} [${proj.primaryLanguage}] - ${proj.homepageUrl || proj.htmlUrl}`, 9.5, true, 13);
    for (const line of wrapText(proj.description, 90).slice(0, 2)) {
      addLine(line, 8.8, false, 12, 60);
    }
    y -= 2;
  }

  const streamContent = ops.join('\n');
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}
