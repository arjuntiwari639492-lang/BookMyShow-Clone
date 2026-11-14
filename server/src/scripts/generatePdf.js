import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const mdPath = path.resolve('/Users/arjun/Downloads/SystemDesign/SYSTEM_DESIGN_DOCUMENT.md');
const pdfPath = path.resolve('/Users/arjun/Downloads/SystemDesign/SYSTEM_DESIGN_DOCUMENT.pdf');

console.log('[PDF Generator] Reading Markdown file:', mdPath);
const markdownContent = fs.readFileSync(mdPath, 'utf8');

// Initialize PDF Document
const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 50, bottom: 50, left: 50, right: 50 },
  bufferPages: true,
  info: {
    Title: 'CinePass (BookMyShow Clone) — System Design Document',
    Author: 'Student Engineer',
    Subject: 'B.Tech Full Stack & System Design Semester Project',
    Keywords: 'System Design, HLD, LLD, BookMyShow, Database, Node.js, React',
  },
});

const writeStream = fs.createWriteStream(pdfPath);
doc.pipe(writeStream);

// Color Palette
const PRIMARY = '#c41d3d';    // CinePass Deep Red
const TEXT = '#22243a';       // Dark Slate
const MUTED = '#64748b';      // Slate Muted
const CODE_BG = '#f1f5f9';    // Light Gray

// Helper: sanitize line
function cleanText(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`(.*?)`/g, '$1')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\\rightarrow/g, '->')
    .replace(/\\leftrightarrow/g, '<->')
    .replace(/\\times/g, 'x')
    .replace(/\\/g, '');
}

// Split lines
const lines = markdownContent.split('\n');
let inCodeBlock = false;
let codeBuffer = [];

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  // Code Block detection
  if (line.trim().startsWith('```')) {
    if (inCodeBlock) {
      // Flush code block
      const codeText = codeBuffer.join('\n');
      doc.moveDown(0.3);
      doc
        .font('Courier')
        .fontSize(8)
        .fillColor('#334155')
        .text(codeText, {
          indent: 10,
          lineGap: 1.5,
        });
      doc.moveDown(0.5);
      codeBuffer = [];
      inCodeBlock = false;
    } else {
      inCodeBlock = true;
      codeBuffer = [];
    }
    continue;
  }

  if (inCodeBlock) {
    codeBuffer.push(line);
    continue;
  }

  const trimmed = line.trim();

  // Empty Line
  if (!trimmed) {
    doc.moveDown(0.3);
    continue;
  }

  // Horizontal Rule
  if (trimmed === '---') {
    doc.moveDown(0.4);
    doc
      .strokeColor('#e2e8f0')
      .lineWidth(1)
      .moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .stroke();
    doc.moveDown(0.4);
    continue;
  }

  // Heading 1 (#)
  if (trimmed.startsWith('# ')) {
    const text = cleanText(trimmed.replace(/^#\s+/, ''));
    doc.moveDown(0.8);
    doc
      .font('Helvetica-Bold')
      .fontSize(20)
      .fillColor(PRIMARY)
      .text(text);
    doc.moveDown(0.3);
    continue;
  }

  // Heading 2 (##)
  if (trimmed.startsWith('## ')) {
    const text = cleanText(trimmed.replace(/^##\s+/, ''));
    doc.moveDown(0.6);
    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .fillColor('#1e293b')
      .text(text);
    doc.moveDown(0.3);
    continue;
  }

  // Heading 3 (###)
  if (trimmed.startsWith('### ')) {
    const text = cleanText(trimmed.replace(/^###\s+/, ''));
    doc.moveDown(0.4);
    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#334155')
      .text(text);
    doc.moveDown(0.2);
    continue;
  }

  // Blockquote (> )
  if (trimmed.startsWith('> ')) {
    const text = cleanText(trimmed.replace(/^>\s+/, ''));
    doc
      .font('Helvetica-Oblique')
      .fontSize(9.5)
      .fillColor('#475569')
      .text(text, { indent: 15 });
    doc.moveDown(0.2);
    continue;
  }

  // Bullet point (- or *)
  if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
    const text = cleanText(trimmed.replace(/^[-*]\s+/, ''));
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(TEXT)
      .text('•  ' + text, { indent: 10, lineGap: 1.5 });
    continue;
  }

  // Numbered list
  if (/^\d+\.\s+/.test(trimmed)) {
    const text = cleanText(trimmed);
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(TEXT)
      .text(text, { indent: 10, lineGap: 1.5 });
    continue;
  }

  // Table row detection
  if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
    // Skip table divider rows
    if (/^\|[-:\s|]+\|$/.test(trimmed)) continue;

    const cells = trimmed
      .split('|')
      .filter((_, idx, arr) => idx !== 0 && idx !== arr.length - 1)
      .map(c => cleanText(c.trim()));

    const rowText = cells.join('  |  ');
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#334155')
      .text(rowText, { indent: 8, lineGap: 1 });
    continue;
  }

  // Regular paragraph
  doc
    .font('Helvetica')
    .fontSize(9.5)
    .fillColor(TEXT)
    .text(cleanText(trimmed), { lineGap: 2 });
}

// Add page numbering & running header to all pages
const totalPages = doc.bufferedPageRange().count;
for (let p = 0; p < totalPages; p++) {
  doc.switchToPage(p);

  // Header (skip on page 0)
  if (p > 0) {
    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor(MUTED)
      .text('CinePass — System Design Document (HLD & Architecture)', 50, 30, {
        align: 'left',
      });

    doc
      .strokeColor('#f1f5f9')
      .lineWidth(0.5)
      .moveTo(50, 42)
      .lineTo(545, 42)
      .stroke();
  }

  // Footer on all pages
  doc
    .strokeColor('#f1f5f9')
    .lineWidth(0.5)
    .moveTo(50, 790)
    .lineTo(545, 790)
    .stroke();

  doc
    .font('Helvetica')
    .fontSize(7.5)
    .fillColor(MUTED)
    .text('B.Tech Semester Project Evaluation Edition', 50, 798, {
      align: 'left',
    });

  doc
    .font('Helvetica')
    .fontSize(7.5)
    .fillColor(MUTED)
    .text(`Page ${p + 1} of ${totalPages}`, 50, 798, {
      align: 'right',
    });
}

doc.end();

writeStream.on('finish', () => {
  console.log(`[PDF Generator] Successfully generated: ${pdfPath}`);
  console.log(`[PDF Generator] Total Pages: ${totalPages}`);
});
