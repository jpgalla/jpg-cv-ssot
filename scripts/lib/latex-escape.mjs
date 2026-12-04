export function latexEscape(input) {
  if (input === null || input === undefined) return '';
  let str = String(input);
  // Normalize typographic punctuation before escaping
  str = str
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([&%$#_{}])/g, '\\$1')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}')
    .replace(/—/g, '---')
    .replace(/–/g, '--')
    .replace(/−/g, '--')
    .replace(/“/g, '``')
    .replace(/”/g, "''")
    .replace(/’/g, "'")
    .replace(/‘/g, '`');
  return str;
}

export function stripHash(hex) {
  return String(hex || '').replace(/^#/, '').toUpperCase();
}
