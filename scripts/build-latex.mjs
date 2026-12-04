import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import nunjucks from 'nunjucks';
import { loadProfile, ROOT_DIR } from './lib/load-profile.mjs';
import { latexEscape, stripHash } from './lib/latex-escape.mjs';
import { countPdfPages } from './lib/pdf-utils.mjs';

const args = new Set(process.argv.slice(2));
const noCompile = args.has('--no-compile');

const profile = loadProfile();
const outDir = path.join(ROOT_DIR, 'dist', 'cv');
const publicDir = path.join(ROOT_DIR, 'public');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

const env = new nunjucks.Environment(
  new nunjucks.FileSystemLoader(path.join(ROOT_DIR, 'templates')),
  {
    autoescape: false,
    trimBlocks: false,
    lstripBlocks: false,
    tags: {
      blockStart: '<%',
      blockEnd: '%>',
      variableStart: '<<',
      variableEnd: '>>',
      commentStart: '<#',
      commentEnd: '#>',
    },
  }
);

env.addFilter('tex', (v) => latexEscape(v));
env.addFilter('hex', (v) => stripHash(v));
env.addFilter('ascii', (v) =>
  String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
);

// Split certifications into 2 balanced columns (left = newest half, right = remaining)
function buildCertRows(certs) {
  const splitIdx = Math.floor(certs.length / 2);
  const leftCol = certs.slice(0, splitIdx);
  const rightCol = certs.slice(splitIdx);
  const maxRows = Math.max(leftCol.length, rightCol.length);
  const rows = [];
  for (let i = 0; i < maxRows; i++) {
    rows.push({
      left: leftCol[i] || null,
      right: rightCol[i] || null,
    });
  }
  return rows;
}

function findLatexCompiler() {
  const forced = process.env.LATEX_COMPILER;
  if (forced) return forced;
  for (const bin of ['tectonic', 'pdflatex', 'xelatex']) {
    const check = spawnSync(bin, ['--version'], { stdio: 'ignore', shell: false });
    if (check.status === 0) return bin;
  }
  return null;
}

function compileTex(compiler, texPath, sourceDateEpoch) {
  const cwd = path.dirname(texPath);
  const fileName = path.basename(texPath);
  const childEnv = {
    ...process.env,
    SOURCE_DATE_EPOCH: String(sourceDateEpoch),
  };
  const runPass = (cmdArgs) => {
    try {
      execFileSync(compiler, cmdArgs, {
        cwd,
        env: childEnv,
        stdio: 'pipe',
        encoding: 'utf8',
      });
    } catch (err) {
      if (err.stdout) console.error(err.stdout);
      if (err.stderr) console.error(err.stderr);
      throw err;
    }
  };
  if (path.basename(compiler).toLowerCase().startsWith('tectonic')) {
    runPass(['--keep-logs', fileName]);
  } else {
    // Run twice so \pageref{LastPage} resolves accurately
    for (let pass = 1; pass <= 2; pass++) {
      runPass(['-interaction=nonstopmode', '-halt-on-error', fileName]);
    }
  }
}

const certRows = buildCertRows(profile.certifications);
const generatedDate = profile.meta.last_updated;
const sourceDateEpoch = Math.floor(Date.parse(`${profile.meta.last_updated}T12:00:00Z`) / 1000);
const maxPages = profile.meta.max_cv_pages;

const variants = [
  {
    name: 'private',
    template: 'cv.tex.njk',
    filename: 'juan_perez_cv_private.tex',
    includePhone: profile.privacy.show_phone_in_private_cv,
  },
  {
    name: 'public',
    template: 'cv.tex.njk',
    filename: 'juan_perez_cv_public.tex',
    includePhone: profile.privacy.show_phone_in_public_cv,
  },
  {
    name: 'ats',
    template: 'cv-ats.tex.njk',
    filename: 'juan_perez_cv_ats.tex',
    includePhone: profile.privacy.show_phone_in_private_cv,
  },
];

for (const v of variants) {
  const rendered = env.render(v.template, {
    profile,
    certRows,
    variant: v.name,
    includePhone: v.includePhone,
    generatedDate,
  });
  const texPath = path.join(outDir, v.filename);
  fs.writeFileSync(texPath, rendered, 'utf8');
  console.log(`✔ Rendered ${path.relative(ROOT_DIR, texPath)}`);
}

if (noCompile) {
  console.log('ℹ Skipped PDF compilation (--no-compile)');
  process.exit(0);
}

const compiler = findLatexCompiler();
if (!compiler) {
  console.warn('⚠ No LaTeX compiler (tectonic/pdflatex/xelatex) found on PATH. Generated .tex files only.');
  process.exit(0);
}

console.log(`ℹ Compiling PDFs with ${compiler} (SOURCE_DATE_EPOCH=${sourceDateEpoch})...`);
for (const v of variants) {
  const texPath = path.join(outDir, v.filename);
  compileTex(compiler, texPath, sourceDateEpoch);
  const pdfPath = texPath.replace(/\.tex$/, '.pdf');
  const pageCount = countPdfPages(pdfPath);
  if (pageCount === 0) {
    throw new Error(`Could not determine page count for ${pdfPath}`);
  }
  if (pageCount > maxPages) {
    throw new Error(
      `PDF page limit exceeded for ${path.basename(pdfPath)}: got ${pageCount} pages, max allowed is ${maxPages} (meta.max_cv_pages).`
    );
  }
  console.log(`✔ Compiled ${path.relative(ROOT_DIR, pdfPath)} (${pageCount}/${maxPages} pages)`);
  if (v.name === 'public') {
    const webPdfPath = path.join(publicDir, 'cv.pdf');
    fs.copyFileSync(pdfPath, webPdfPath);
    console.log(`✔ Copied public CV to ${path.relative(ROOT_DIR, webPdfPath)}`);
  }
}
