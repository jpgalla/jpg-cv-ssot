import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findRootDir() {
  const candidates = [process.cwd(), path.resolve(__dirname, '../..')];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'data', 'profile.yaml'))) {
      return dir;
    }
  }
  return process.cwd();
}

export const ROOT_DIR = findRootDir();
export const PROFILE_PATH = path.join(ROOT_DIR, 'data', 'profile.yaml');

const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Expected 6-digit hex color (#RRGGBB)');

const HighlightSchema = z.object({
  label: z.string().min(1),
  text: z.string().min(1),
});

export const ProfileSchema = z.object({
  meta: z.object({
    schema_version: z.string().min(1),
    version: z.string().regex(/^\d+\.\d+(\.\d+)?$/, 'Expected semantic version like 2.0 or 2.0.1'),
    max_cv_pages: z.number().int().min(1).max(6).default(2),
    career_start_year: z.number().int().min(1980).max(2030),
    locale: z.string().min(2),
    last_updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  }),
  privacy: z.object({
    show_phone_on_web: z.boolean(),
    show_phone_in_public_cv: z.boolean(),
    show_phone_in_private_cv: z.boolean(),
  }),
  theme: z.object({
    name: z.string().min(1),
    light: z.object({
      canvas: hexColor,
      surface: hexColor,
      subtle: hexColor,
      ink: hexColor,
      muted: hexColor,
      light_text: hexColor,
      divider: hexColor,
      accent: hexColor,
      accent_soft: z.string().min(1),
    }),
    dark: z.object({
      canvas: hexColor,
      surface: hexColor,
      subtle: hexColor,
      ink: hexColor,
      muted: hexColor,
      accent: hexColor,
      accent_soft: z.string().min(1),
    }),
  }),
  identity: z.object({
    first_name: z.string().min(1),
    middle_or_first_surname: z.string().min(1),
    last_name: z.string().min(1),
    full_name: z.string().min(1),
    ascii_name: z.string().min(1),
    monogram: z.string().min(1).max(3),
    headline: z.string().min(1).max(220, 'LinkedIn Headline max length is 220 characters'),
    short_title: z.string().min(1),
    location: z.string().min(1),
    location_badge: z.string().min(1),
    timezone: z.string().min(1),
    timezone_label: z.string().min(1),
    email: z.string().email(),
    phone_display: z.string().min(1),
    phone_cv: z.string().min(1),
    phone_href: z.string().min(1),
    cv_tagline: z.string().optional(),
    links: z.object({
      website: z.string().url(),
      website_display: z.string().min(1),
      github: z.string().url(),
      github_handle: z.string().min(1),
      linkedin: z.string().url(),
      linkedin_handle: z.string().min(1),
    }),
  }),
  hero: z.object({
    title_prefix: z.string().min(1),
    title_em_1: z.string().min(1),
    title_middle: z.string().min(1),
    title_em_2: z.string().min(1),
    blurb: z.string().min(1),
    footer_cta_prefix: z.string().min(1),
    footer_cta_em: z.string().min(1),
  }),
  summary: z.object({
    paragraphs: z.array(z.string().min(1)).min(1),
  }),
  key_achievements: z.array(HighlightSchema).min(1),
  dossiers: z.array(
    z.object({
      id: z.string().min(1),
      col_span: z.union([z.literal(5), z.literal(7), z.literal(6), z.literal(12)]),
      kicker: z.string().min(1),
      metric: z.string().optional(),
      title: z.string().min(1),
      title_em: z.string().optional(),
      card_summary: z.string().min(1),
      card_tags: z.array(z.string()).optional(),
      card_footer_left: z.string().optional(),
      card_footer_right: z.string().optional(),
      drawer_title: z.string().min(1),
      drawer_meta: z.string().min(1),
      outcome: z.string().min(1),
      context: z.string().min(1),
      bullets: z.array(z.string().min(1)).min(1),
      stack: z.array(z.string().min(1)).min(1),
      external_link: z
        .object({
          label: z.string().min(1),
          url: z.string().url(),
        })
        .optional(),
    })
  ),
  briefings: z.array(
    z.object({
      key: z.string().min(1),
      pill_label: z.string().optional(),
      keywords: z.array(z.string().min(1)).min(1),
      title: z.string().min(1),
      body: z.string().min(1),
      tags: z.array(z.string().min(1)).min(1),
      link: z
        .object({
          label: z.string().min(1),
          url: z.string().url(),
        })
        .optional(),
    })
  ),
  briefing_fallback: z.object({
    title: z.string().min(1),
    body: z.string().min(1),
    tags: z.array(z.string().min(1)).min(1),
  }),
  experience: z.array(
    z.object({
      id: z.string().min(1),
      company: z.string().min(1),
      role: z.string().min(1),
      location: z.string().min(1),
      start_date: z.string().min(1),
      end_date: z.string().min(1),
      default_open: z.boolean().optional(),
      summary: z.string().min(1),
      highlights: z.array(HighlightSchema).min(1),
    })
  ).min(1),
  skills: z.object({
    web_groups: z.array(
      z.object({
        id: z.string().min(1),
        filter_label: z.string().min(1),
        heading: z.string().min(1),
      })
    ).min(1),
    categories: z.array(
      z.object({
        category: z.string().min(1),
        cv_column: z.union([z.literal(1), z.literal(2), z.literal(3)]),
        web_group: z.string().min(1).nullable(),
        items: z.array(z.string().min(1)).min(1),
        cv_items: z.string().min(1).optional(),
      })
    ).min(1),
  }),
  education: z.array(
    z.object({
      institution: z.string().min(1),
      location: z.string().min(1),
      degree: z.string().min(1),
      short_degree: z.string().min(1),
      web_summary: z.string().min(1),
      highlights: z.array(HighlightSchema).min(1),
      thesis: z
        .object({
          title: z.string().min(1),
          url: z.string().url(),
          description: z.string().min(1),
        })
        .optional(),
    })
  ).min(1),
  certifications: z.array(
    z.object({
      year: z.number().int().min(1990).max(2040),
      name: z.string().min(1),
      cv_name: z.string().min(1),
      issuer: z.string().min(1),
      badge: z.string().min(1),
      vendor_group: z.enum(['gcp', 'aws', 'sec']),
    })
  ).min(1),
});

function interpolateTemplate(str, vars) {
  if (typeof str !== 'string') return str;
  return str.replace(/\{\{(\w+)\}\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
}

function enrichProfile(data) {
  const currentYear = new Date().getFullYear();
  const yearsBucket = Math.floor((currentYear - data.meta.career_start_year) / 5) * 5;
  const vars = {
    cert_count: data.certifications.length,
    years_exp: `${yearsBucket}+`,
    email: data.identity.email,
    website_display: data.identity.links.website_display,
    github_handle: data.identity.links.github_handle,
    linkedin_handle: data.identity.links.linkedin_handle,
  };

  // Derive 3-column LaTeX CV layout and web capability groups from unified skills.categories
  const cvColumns = [[], [], []];
  for (const cat of data.skills.categories) {
    const formatted = cat.cv_items || `${cat.items.join(', ')}.`;
    cvColumns[cat.cv_column - 1].push({
      category: cat.category,
      items: formatted,
    });
  }

  const webGroups = data.skills.web_groups.map((group) => ({
    ...group,
    items: data.skills.categories
      .filter((c) => c.web_group === group.id)
      .flatMap((c) => c.items),
  }));

  const interpolateBriefing = (b) => ({
    ...b,
    title: interpolateTemplate(b.title, vars),
    body: interpolateTemplate(b.body, vars),
    tags: b.tags.map((t) => interpolateTemplate(t, vars)),
  });

  return {
    ...data,
    skills: {
      ...data.skills,
      web_groups: webGroups,
      cv_columns: cvColumns,
    },
    briefings: data.briefings.map(interpolateBriefing),
    briefing_fallback: interpolateBriefing(data.briefing_fallback),
  };
}

export function loadProfile(profilePath = PROFILE_PATH) {
  const raw = fs.readFileSync(profilePath, 'utf8');
  const parsed = yaml.load(raw);
  const result = ProfileSchema.safeParse(parsed);

  if (!result.success) {
    const details = result.error.issues
      .map((i) => `  - ${i.path.join('.') || '<root>'}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid profile.yaml:\n${details}`);
  }

  return enrichProfile(result.data);
}

export function checkLinkedInLimits(profile) {
  const warnings = [];
  const about = profile.summary.paragraphs.join('\n\n');
  if (about.length > 2600) {
    warnings.push(`LinkedIn About exceeds 2,600 chars (${about.length})`);
  }
  if (profile.identity.headline.length > 220) {
    warnings.push(`LinkedIn Headline exceeds 220 chars (${profile.identity.headline.length})`);
  }
  for (const job of profile.experience) {
    const body = [
      job.summary,
      '',
      ...job.highlights.map((h) => `• ${h.label}: ${h.text}`),
    ].join('\n');
    if (body.length > 2000) {
      warnings.push(`LinkedIn Experience "${job.company}" exceeds 2,000 chars (${body.length})`);
    }
  }
  return warnings;
}
