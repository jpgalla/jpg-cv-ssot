import { loadProfile, checkLinkedInLimits } from './lib/load-profile.mjs';

const profile = loadProfile();
const warnings = checkLinkedInLimits(profile);

console.log(`✔ profile.yaml is valid (schema v${profile.meta.schema_version})`);
console.log(
  `  Identity: ${profile.identity.full_name} | ${profile.experience.length} roles | ${profile.certifications.length} certifications | ${profile.dossiers.length} dossiers`
);

if (warnings.length > 0) {
  console.warn('⚠ LinkedIn character limit warnings:');
  for (const w of warnings) console.warn(`  - ${w}`);
  process.exitCode = 1;
} else {
  console.log('✔ All LinkedIn character limits respected (Headline ≤ 220, About ≤ 2,600, Roles ≤ 2,000)');
}
