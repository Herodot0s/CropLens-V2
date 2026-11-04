<!-- DSH-ISSUE-KIND: map -->
<!-- DSH-STATUS: closed -->
# CropLens Redwood Botanical System App Redesign

## Destination

Full redesign of remaining unmigrated CropLens V2 surfaces (`/history`, `/admin`, `/auth/login`, `/auth/register`, and shared dialogs like `prescription-card-dialog.tsx`), persona alignment for CropLens Frontend Developer expert, and whole-app Impeccable craft-floor zero-shadow audit.

## Notes

- Execution-enabled map: this effort carries execution into the map tickets directly.
- Design Authority: `DESIGN.md` (CropLens Redwood Botanical System).
- Primary Agents: `CropLens Frontend Developer` (`docs/agents/croplens-frontend-developer.md`).
- Primary Skills: `impeccable`, `wayfinder`, `domain-modeling`.
- Standing Rules:
  - Six-rung warm botanical neutral ladder (`canvas`, `canvas-soft`, `canvas-tint`, `canvas-warm`, `hairline`, `ink-deep`).
  - Action Charcoal (`#2a2e2a`) carries every primary interactive action; zero bright green CTA buttons.
  - Institutional Leaf Green (`#15803d`) strictly reserved for the masthead wordmark.
  - Absolute zero box-shadow baseline (`shadow-none`) across all surfaces.
  - Georgia serif display typography for editorial headlines and plant taxonomy; Inter for telemetry and body.
  - Minimum 48px field touch target envelope for outdoor agricultural usability.
  - Zero-reload bilingual (Tagalog/English) parity across all UI strings.

## Decisions so far
- [Synchronize CropLens Frontend Developer Persona with Redwood Botanical System](issues/01-synchronize-croplens-frontend-developer-persona.md): Synchronized docs/agents/croplens-frontend-developer.md with Redwood Botanical System specifications: purged legacy Stra…
- [Redesign History and Agronomic Scan Logs (/history)](issues/02-redesign-history-and-agronomic-scan-logs.md): Completed Linnaean herbarium archive redesign of /history with zero shadows, 48px touch targets, Action Charcoal buttons…
- [Redesign Admin Telemetry and Surveillance Portal (/admin)](issues/03-redesign-admin-telemetry-portal.md): Completed Linnaean research instrument redesign of /admin with stat-panel wells on canvas-warm, ex-data-table-cell telem…
- [Redesign Authentication Suite (/auth/login and /auth/register)](issues/04-redesign-authentication-suite.md): Completed Redwood Botanical System redesign of /auth/login and /auth/register with ex-auth-form-card styling, canvas-war…
- [Redesign Prescription Card Dialog and Foliar Inspection Modals](issues/05-redesign-prescription-card-dialog.md): Completed Redwood Botanical System redesign of PrescriptionCardDialog and LeafSpecimenPreview with ex-modal-card styling…
- [Whole-App Impeccable Craft-Floor and Zero-Shadow Audit](issues/06-whole-app-impeccable-craft-floor-audit.md): Whole-app audit passed: 100% zero-shadow across all surfaces, >=48px mobile touch targets, 100% bilingual i18n key parit…

## Not yet specified

- Cross-surface visual regression snapshot suite
- Print CSS fine-tuning for field prescription cards

## Out of scope

- DINOv3 model retraining, dataset repartitioning, or weights update
- Backend FastAPI `/predict` REST inference logic changes
