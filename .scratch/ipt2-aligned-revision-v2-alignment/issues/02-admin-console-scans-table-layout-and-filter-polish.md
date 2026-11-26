<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-TITLE: Admin Console Scans Table Layout and Filter Polish -->
<!-- DSH-STATUS: ready-for-agent -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-KIND: spec-ticket -->
<!-- DSH-PARENT: ipt2-aligned-revision-v2-alignment/spec.md -->
<!-- DSH-IDEMPOTENCY-KEY: ipt2-alignment-ticket-02 -->
<!-- DSH-CREATED: 2026-11-26T03:32:00.000Z -->

# 02: Admin Console Scans Table Layout & Filter Polish

**Parent:** [spec.md](../spec.md)

**What to build:** Fix the `Admin Console` scan audit table layout on `/admin/scans` across standard desktop viewports so campus `Admin` reviewers can filter and inspect `Diagnostic Scan Records` cleanly without clipped controls:
- Adjust filter dropdown sizing, flex/grid wrapping, and label widths so default dropdown labels (such as Review status and Tier filters) render completely without mid-word ellipsis truncation (`"All R..."`, `"All Ti..."`).
- Ensure the right-hand inspection action column remains fully inside the visible table frame without horizontal clipping on standard desktop widths (`1280px` and `1440px`), while preserving full keyboard/click drawer access and all existing review filters.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] All `/admin/scans` filter dropdowns render complete, untruncated option labels across `1280px` and `1440px` desktop widths
- [ ] The right-hand inspection action button column renders cleanly inside the container with zero horizontal clipping
- [ ] Existing `Admin Review` drawer opening, filtering, and Web Vitest / TypeScript / Next.js production build checks pass cleanly
