<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: admin-console/spec.md -->
<!-- DSH-STATUS: done -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: admin-console-ticket-04 -->
<!-- DSH-CREATED: 2026-11-14T14:25:00.000Z -->
# 04: Campus Surveillance & Rolling Outbreak Signals

**Parent:** `admin-console/spec.md`

**What to build:** Build `/admin/surveillance` presenting configurable rolling-window Outbreak Signals (default 7d, >=3 confirmed cases at >=0.70 confidence), crop/pathology frequency bars distinguishing diseased vs healthy foliage, and cascade resolution breakdown.

**Blocked by:** `02`

**Status:** done

- [x] Outbreak Signals display triggering crop/condition, count, avg confidence, unique farmers, and deep-link to `/admin/scans`.
- [x] Window (`7d`, `14d`, `30d`) and minimum case threshold (`3`, `5`) dynamically re-query telemetry.
- [x] Crop distribution, condition prevalence, and cascade breakdown render cleanly without fake constants.
