const LATEX_CHAR_MAP = {
  '\\': '\\textbackslash{}',
  '&': '\\&',
  '%': '\\%',
  '$': '\\$',
  '#': '\\#',
  '_': '\\_',
  '{': '\\{',
  '}': '\\}',
  '~': '\\textasciitilde{}',
  '^': '\\textasciicircum{}',
};

export function latexEscape(input) {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/[\\&%$#_{}~^]/g, (ch) => LATEX_CHAR_MAP[ch])
    .replace(/—/g, '---')
    .replace(/–/g, '--')
    .replace(/−/g, '--')
    .replace(/“/g, '``')
    .replace(/”/g, "''")
    .replace(/’/g, "'")
    .replace(/‘/g, '`');
}

export function stripHash(hex) {
  return String(hex || '').replace(/^#/, '').toUpperCase();
}
