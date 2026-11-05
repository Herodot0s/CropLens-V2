<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-01-dev-acceleration-concurrency -->
<!-- DSH-CREATED: 2026-11-05T05:07:40.685Z -->
# 01: Dev Acceleration and Build Concurrency Optimization

**What to build:** Configure Next.js Turbopack development acceleration (`next dev --turbo`) as default, maintain `dev:webpack` as an effortless fallback, and enable experimental multi-threaded compiler flags in `web/next.config.mjs` (`webpackBuildWorker`, `parallelServerBuildTraces`, `parallelServerCompiles`, `workerThreads`) to slash local page compilation delays from ~8s to sub-2s while ensuring production builds complete with maximum concurrency.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `web/package.json` default `dev` script runs `next dev --turbo` and `dev:webpack` script runs `next dev`.
- [x] `web/next.config.mjs` configures `webpackBuildWorker`, `parallelServerBuildTraces`, `parallelServerCompiles`, and `workerThreads` in experimental options.
- [x] Production build (`npm run build` in `web/`) executes cleanly with parallel compilation workers enabled.
- [x] Dev mode boots reliably and compiles routes without errors under Turbopack.

## Comments

### local — 2026-11-05T06:05:27.693Z
Completed dev acceleration and build concurrency configuration:
1. web/package.json dev script set to 'next dev --turbo' and dev:webpack to 'next dev'.
2. web/next.config.mjs configured with webpackBuildWorker: true, parallelServerBuildTraces: true, parallelServerCompiles: true, workerThreads: true.
3. Verified npm run build in web/ completes cleanly with all 4 experimental workers active.
4. Verified pytest tests/test_web_pwa_arkui.py passes (85/85 tests passed).

### local — 2026-11-05T06:05:27.736Z
Completed Turbopack dev acceleration and experimental parallel compilation flags in next.config.mjs. Verified clean production build and pytest test_web_pwa_arkui.py.

## 进度
