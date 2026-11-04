# Guide: Creating Custom Agents & Experts in DSH Agency

This guide documents the exact architecture, schema requirements, and step-by-step algorithm used to create, register, and activate custom domain experts within DeepSeek Harness (DSH) via `@michengai/dsh-agency-agents`.

---

## 1. System Architecture Overview

In DSH, domain experts are managed by the `@michengai/dsh-agency-agents` plugin within the active profile runtime (e.g., `web` profile).

### Key Paths & Locations
| Component | Path |
| :--- | :--- |
| **Active Profile Config** | `C:\Users\<User>\AppData\Roaming\dsh-desktop\harness\profiles\web\cordis.patch.yml` |
| **Plugin Package** | `C:\Users\<User>\AppData\Roaming\dsh-desktop\harness\profiles\web\node_modules\@michengai\dsh-agency-agents\` |
| **Bundled Roster Assets** | `...\node_modules\@michengai\dsh-agency-agents\assets\agency-agents\<division>\<slug>.md` |
| **Repository Agents Doc** | `docs/agents/<expert-slug>.md` |

---

## 2. Expert Registration Contracts & Schema Validation

The plugin enforces strict Zod schema validation (`src-C-tLCf9B.js`) when loading custom experts. Any schema violation will cause the expert to be rejected or ignored.

### Validation Rules
1. **`slug`**:
   - Must match the strict UUID v4 regex:
     ```regex
     ^custom-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$
     ```
   - Must be all lowercase.
2. **`name`**:
   - String, length: `1` to `40` characters.
   - Forbidden characters: `@\r\n\u0000-\u001f\u007f`.
   - Must be unique among all active experts (case-insensitive normalized).
3. **`description`**:
   - String, length: `1` to `160` characters.
4. **`division`**:
   - Must match an existing division slug:
     `academic`, `company`, `design`, `engineering`, `finance`, `game-development`, `gis`, `healthcare`, `hr`, `legal`, `marketing`, `paid-media`, `product`, `project-management`, `research`, `sales`, `security`, `spatial-computing`, `specialized`, `support`, `supply-chain`, `testing`.
5. **`emoji`**:
   - Single grapheme cluster emoji (e.g. `🌿`, `🖥️`, `🤖`), length $\le 32$ bytes.
6. **`avatar`**:
   - Integer between `0` and `35` (default: `0`).
7. **`prompt`**:
   - String, length: `1` to `20,000` characters.
8. **`enabled`**:
   - The expert's `slug` must be present in the `agency-agents.config.enabled` array to appear in `list_experts` and be callable via `summon_expert`.

---

## 3. The 3-Tier Integration Architecture

To ensure both immediate in-session availability and permanent persistence, registration uses three tiers:

```
┌─────────────────────────────────────────────────────────────┐
│ 1. cordis.patch.yml (agency-agents config)                   │
│    ├── customExperts: [{ slug, name, prompt, ... }]         │
│    └── enabled: ["custom-<uuid>", ...]                      │
├─────────────────────────────────────────────────────────────┤
│ 2. Agency Roster Asset (.md file)                            │
│    └── assets/agency-agents/<division>/<slug>.md            │
├─────────────────────────────────────────────────────────────┤
│ 3. Live Team Lead Session (Instant Teammate)                │
│    └── spawn_teammate({ name, description, prompt })        │
└─────────────────────────────────────────────────────────────┘
```

1. **`cordis.patch.yml`**: Registers the custom expert into the harness configuration database so the GUI and runtime recognize it.
2. **Agency Roster Assets**: Adds a markdown file to the plugin's catalog root so the file-based catalog walker indexes it.
3. **Team Lead Teammate Spawning**: Spawns a durable, interactive agent in the active team session immediately (bypassing any in-memory catalog cache delays).

---

## 4. Step-by-Step Creation Algorithm

### Step 1: Draft the Expert Specification
Gather domain knowledge and draft:
- **Name**: e.g. `CropLens Frontend Developer` ($\le 40$ chars).
- **Division**: e.g. `engineering`.
- **Emoji**: e.g. `🌿`.
- **Description**: Concise summary ($\le 160$ chars).
- **System Prompt**: Detailed architectural role, design system tokens, domain constraints, critical rules ($\le 20,000$ chars).

### Step 2: Generate a Valid UUID v4 Slug
Generate a UUID v4 in PowerShell or Node:
```powershell
$uuid = [guid]::NewGuid().ToString().ToLower()
$slug = "custom-$uuid"
```

### Step 3: Inject into `cordis.patch.yml` via Script
Always use a Node script with `js-yaml` (located in the profile directory) to parse and dump YAML safely, avoiding line-break or string quotation escaping errors.

```javascript
const fs = require('fs');
const yaml = require('js-yaml');

const patchPath = 'C:\\Users\\Brittol\\AppData\\Roaming\\dsh-desktop\\harness\\profiles\\web\\cordis.patch.yml';
const doc = yaml.load(fs.readFileSync(patchPath, 'utf8'));

const agency = doc.find(e => e.id === 'agency-agents');
if (!agency) throw new Error('agency-agents entry not found');

// 1. Ensure arrays exist
agency.config.customExperts ??= [];
agency.config.enabled ??= [];

// 2. Define custom expert object
const customExpert = {
  slug: 'custom-849939eb-d526-48f4-9552-877ba8f81232', // generated UUID v4
  name: 'CropLens Frontend Developer',
  description: 'Specialist in CropLens V2 Next.js 14 App Router frontend...',
  division: 'engineering',
  emoji: '🌿',
  avatar: 0,
  prompt: `System prompt here...`
};

// 3. Insert or update customExperts
const idx = agency.config.customExperts.findIndex(e => e.slug === customExpert.slug);
if (idx >= 0) {
  agency.config.customExperts[idx] = customExpert;
} else {
  agency.config.customExperts.push(customExpert);
}

// 4. Activate in enabled array
if (!agency.config.enabled.includes(customExpert.slug)) {
  agency.config.enabled.push(customExpert.slug);
}

// 5. Write back safely
fs.writeFileSync(patchPath, yaml.dump(doc, { lineWidth: -1, noRefs: true }), 'utf8');
```

### Step 4: Create the Agency Roster Markdown Asset
Create a markdown file with YAML frontmatter at:
`C:\Users\<User>\AppData\Roaming\dsh-desktop\harness\profiles\web\node_modules\@michengai\dsh-agency-agents\assets\agency-agents\<division>\<slug>.md`

```markdown
---
name: CropLens Frontend Developer
description: CropLens V2 前端架构与 UI 专家...
descriptionEn: Specialist in CropLens V2 Next.js 14 App Router frontend...
color: green
emoji: 🌿
vibe: Builds accessible, high-contrast agricultural diagnostic interfaces.
---

# CropLens Frontend Developer Agent Personality
... prompt body ...
```

Also add the asset slug (e.g. `engineering-croplens-frontend-developer`) to `agency.config.enabled` in `cordis.patch.yml`.

### Step 5: Save Repository Documentation
Save a copy of the persona in `docs/agents/<name-slug>.md` in the project repository for version control and developer reference.

### Step 6: Spawn Teammate for Live Collaboration (Immediate Execution)
If working in a live session under Team Lead mode, call `spawn_teammate`:
```json
spawn_teammate({
  "name": "croplens-frontend-developer",
  "description": "CropLens V2 specialized frontend engineer and UI architect",
  "prompt": "You are CropLens Frontend Developer...",
  "context": "fresh"
})
```
This spawns the expert immediately as an addressable teammate (`send_message({ target: "...", message: "..." })`) without requiring any application restart.

---

## 5. Automated Creation Script Template

Save and run this script whenever a new custom expert is needed:

```javascript
/**
 * register-custom-expert.js
 * Run with: node register-custom-expert.js
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const yaml = require('js-yaml');

// --- Configuration ---
const APPDATA = process.env.APPDATA || 'C:\\Users\\Brittol\\AppData\\Roaming';
const PROFILE_DIR = path.join(APPDATA, 'dsh-desktop', 'harness', 'profiles', 'web');
const PATCH_PATH = path.join(PROFILE_DIR, 'cordis.patch.yml');
const ASSETS_DIR = path.join(PROFILE_DIR, 'node_modules', '@michengai', 'dsh-agency-agents', 'assets', 'agency-agents');

function registerExpert({ name, division, emoji, description, descriptionEn, prompt }) {
  // 1. Generate compliant UUID v4 slug
  const uuid = crypto.randomUUID();
  const customSlug = `custom-${uuid}`;
  const assetSlug = `${division}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  console.log(`Creating expert: ${name}`);
  console.log(`Custom Slug: ${customSlug}`);
  console.log(`Asset Slug:  ${assetSlug}`);

  // 2. Backup cordis.patch.yml
  fs.copyFileSync(PATCH_PATH, `${PATCH_PATH}.bak`);

  // 3. Update cordis.patch.yml
  const doc = yaml.load(fs.readFileSync(PATCH_PATH, 'utf8'));
  const agency = doc.find(e => e.id === 'agency-agents');
  if (!agency) throw new Error('agency-agents entry not found in cordis.patch.yml');

  agency.config.customExperts ??= [];
  agency.config.enabled ??= [];

  const expertObj = {
    slug: customSlug,
    name,
    description,
    division,
    emoji,
    avatar: 0,
    prompt
  };

  agency.config.customExperts.push(expertObj);
  if (!agency.config.enabled.includes(customSlug)) agency.config.enabled.push(customSlug);
  if (!agency.config.enabled.includes(assetSlug)) agency.config.enabled.push(assetSlug);

  fs.writeFileSync(PATCH_PATH, yaml.dump(doc, { lineWidth: -1, noRefs: true }), 'utf8');
  console.log('Updated cordis.patch.yml');

  // 4. Write bundled markdown asset
  const targetDir = path.join(ASSETS_DIR, division);
  if (fs.existsSync(targetDir)) {
    const assetPath = path.join(targetDir, `${assetSlug}.md`);
    const assetContent = `---
name: ${name}
description: ${description}
descriptionEn: ${descriptionEn || description}
color: green
emoji: ${emoji}
vibe: Custom domain expert
---

${prompt}
`;
    fs.writeFileSync(assetPath, assetContent, 'utf8');
    console.log(`Created asset at: ${assetPath}`);
  }

  return { customSlug, assetSlug };
}

// Example invocation:
// registerExpert({
//   name: "CropLens ML Engineer",
//   division: "engineering",
//   emoji: "🧬",
//   description: "Specialist in CropLens DINOv3 ViT-B/16 model retraining and PyTorch inference.",
//   prompt: "You are CropLens ML Engineer..."
// });
```

---

## 6. Common Pitfalls & Troubleshooting

| Issue | Root Cause | Resolution |
| :--- | :--- | :--- |
| **`ZodError: Invalid regex`** | `slug` does not strictly match `custom-<uuid-v4>` | Ensure standard UUID v4 format: 8-4-4-4-12 hex characters. |
| **`ZodError: Name contains invalid characters`** | `name` contains `@`, newlines, or control chars | Strip `@`, carriage returns, and non-printable characters. |
| **`ZodError: Description length > 160`** | `description` exceeds 160 characters | Condense the description summary to under 160 characters. |
| **Expert missing from `list_experts`** | Slug not appended to `enabled` array | Append both the `custom-<uuid>` and the asset slug to `agency-agents.config.enabled`. |
| **In-memory cache not refreshing** | DSH host in-memory catalog was loaded at launch | Spawn the expert as an active teammate (`spawn_teammate`) for instant use without restarting DSH. |
