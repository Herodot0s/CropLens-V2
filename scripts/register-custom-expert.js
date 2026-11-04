/**
 * register-custom-expert.js
 *
 * Automation utility to register and activate custom domain experts in DeepSeek Harness (DSH).
 *
 * Usage via CLI:
 *   node scripts/register-custom-expert.js --name "CropLens ML Engineer" --division "engineering" --emoji "🧬" --desc "..." --prompt-file "path/to/prompt.md"
 *
 * Or require in Node:
 *   const { registerCustomExpert } = require('./scripts/register-custom-expert');
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const yaml = require('js-yaml');

const APPDATA = process.env.APPDATA || 'C:\\Users\\Brittol\\AppData\\Roaming';
const PROFILE_DIR = path.join(APPDATA, 'dsh-desktop', 'harness', 'profiles', 'web');
const PATCH_PATH = path.join(PROFILE_DIR, 'cordis.patch.yml');
const ASSETS_DIR = path.join(PROFILE_DIR, 'node_modules', '@michengai', 'dsh-agency-agents', 'assets', 'agency-agents');

const VALID_DIVISIONS = [
  'academic', 'company', 'design', 'engineering', 'finance', 'game-development',
  'gis', 'healthcare', 'hr', 'legal', 'marketing', 'paid-media', 'product',
  'project-management', 'research', 'sales', 'security', 'spatial-computing',
  'specialized', 'support', 'supply-chain', 'testing'
];

function registerCustomExpert({ name, division, emoji, description, descriptionEn, prompt }) {
  if (!name || name.length > 40) throw new Error('Expert name must be 1-40 characters.');
  if (/[@\r\n\u0000-\u001f\u007f]/.test(name)) throw new Error('Expert name contains illegal characters.');
  if (!VALID_DIVISIONS.includes(division)) throw new Error(`Invalid division: ${division}. Must be one of: ${VALID_DIVISIONS.join(', ')}`);
  if (!description || description.length > 160) throw new Error('Description must be 1-160 characters.');
  if (!prompt || prompt.length > 20000) throw new Error('Prompt must be 1-20,000 characters.');

  const uuid = crypto.randomUUID();
  const customSlug = `custom-${uuid}`;
  const assetSlug = `${division}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

  console.log(`\n=== Registering Custom Expert: ${name} ===`);
  console.log(`Slug: ${customSlug}`);
  console.log(`Asset Identifier: ${assetSlug}`);

  // 1. Backup cordis.patch.yml
  fs.copyFileSync(PATCH_PATH, `${PATCH_PATH}.bak`);

  // 2. Parse YAML
  const doc = yaml.load(fs.readFileSync(PATCH_PATH, 'utf8'));
  const agency = doc.find(e => e.id === 'agency-agents');
  if (!agency) throw new Error('Entry "agency-agents" not found in cordis.patch.yml');

  agency.config.customExperts ??= [];
  agency.config.enabled ??= [];

  const expertObj = {
    slug: customSlug,
    name,
    description,
    division,
    emoji: emoji || '🧩',
    avatar: 0,
    prompt
  };

  const existingIdx = agency.config.customExperts.findIndex(e => e.slug === customSlug);
  if (existingIdx >= 0) {
    agency.config.customExperts[existingIdx] = expertObj;
  } else {
    agency.config.customExperts.push(expertObj);
  }

  if (!agency.config.enabled.includes(customSlug)) agency.config.enabled.push(customSlug);
  if (!agency.config.enabled.includes(assetSlug)) agency.config.enabled.push(assetSlug);

  fs.writeFileSync(PATCH_PATH, yaml.dump(doc, { lineWidth: -1, noRefs: true }), 'utf8');
  console.log(`[OK] Updated ${PATCH_PATH}`);

  // 3. Write plugin markdown asset
  const targetDir = path.join(ASSETS_DIR, division);
  if (fs.existsSync(targetDir)) {
    const assetPath = path.join(targetDir, `${assetSlug}.md`);
    const assetContent = `---
name: ${name}
description: ${description}
descriptionEn: ${descriptionEn || description}
color: green
emoji: ${emoji || '🧩'}
vibe: Custom expert for ${division}
---

${prompt}
`;
    fs.writeFileSync(assetPath, assetContent, 'utf8');
    console.log(`[OK] Wrote plugin asset: ${assetPath}`);
  }

  return { customSlug, assetSlug };
}

module.exports = { registerCustomExpert };
