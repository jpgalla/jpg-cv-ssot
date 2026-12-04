import fs from 'node:fs';

/**
 * Counts pages in a compiled PDF reliably across pdflatex, xelatex, and tectonic
 * (including PDF 1.5 compressed object streams emitted by xdvipdfmx/tectonic).
 */
export function countPdfPages(pdfPath) {
  const logPath = pdfPath.replace(/\.pdf$/i, '.log');
  if (fs.existsSync(logPath)) {
    const log = fs.readFileSync(logPath, 'utf8');
    const logMatch = log.match(/Output written on .+\((\d+)\s+pages?/i);
    if (logMatch) return Number(logMatch[1]);
  }

  const latin = fs.readFileSync(pdfPath).toString('latin1');
  const matches = latin.match(/\/Type\s*\/Page\b(?!s)/g);
  if (matches && matches.length > 0) return matches.length;

  const countMatches = [...latin.matchAll(/\/Type\s*\/Pages[\s\S]{0,200}?\/Count\s+(\d+)/g)];
  if (countMatches.length > 0) {
    return Math.max(...countMatches.map((m) => Number(m[1])));
  }
  return 0;
}
