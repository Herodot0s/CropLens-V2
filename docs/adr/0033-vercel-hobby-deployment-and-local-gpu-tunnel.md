---
status: accepted
---

# Vercel Hobby Deployment Hardening and Local RTX 3070 Cloudflare Tunnel

Extending ADR-0021 for production deployment on Vercel's free Hobby tier with Supabase hosted in North EU (`eu-north-1`, Stockholm) and PyTorch DINOv3 inference running on a local/on-campus RTX 3070 workstation (`server.py`, 343 MB TorchScript artifact) requires resolving non-obvious serverless, latency, and availability constraints. We decided to deploy `web/` on Vercel Hobby pinned to `arn1` (Stockholm) and expose the local FastAPI backend via a Cloudflare Tunnel (Named Tunnel primary, Quick Tunnel fallback) guarded by a shared `FASTAPI_API_KEY` header, `CORS_ALLOWED_ORIGINS` restriction, `4 MB` upload capping, `maxDuration = 60` (`50s`/`30s` upstream timeouts), and `images: { unoptimized: true }` plus `robots.txt` / `X-Robots-Tag: noindex, nofollow`. Because Cloudflare Tunnels return HTML `502`/`530`/`524` gateway errors when the workstation is powered off and Root Directory `web/` cannot read `../reports/metrics.json`, the BFF normalizes upstream gateway HTML into structured `BACKEND_UNAVAILABLE`/`BACKEND_TIMEOUT` codes, exposes `GET /api/health` for a proactive bilingual offline notice with Demo Leaf fallback on `/scan`, and serves `reports/metrics.json` live via FastAPI `GET /api/metrics` while displaying an explicit offline card on `/admin/model` whenever unreachable.

## Considered Options

- **Pin Vercel to Singapore (`sin1`) instead of Stockholm (`arn1`)**: rejected because multi-query Prisma routes (`/api/admin/telemetry`, `/api/scans`, `/api/auth/profile`) would pay ~200 ms cross-continent round-trips per sequential query to Supabase Stockholm, whereas inference only pays one network hop from Vercel to the local tunnel.
- **Host FastAPI on Hugging Face Spaces Free CPU or Render Free Tier**: rejected because Render's 512 MB RAM tier cannot load PyTorch + DINOv3 ViT-B/16 and CPU inference degrades 3-view TTA latency, while the campus/local RTX 3070 already delivers sub-second GPU inference at zero hosting cost.
- **Duplicate `reports/metrics.json` inside `web/src/generated/`**: rejected so `/admin/model` accurately reflects live inference server availability and reports an explicit offline state when the local GPU tunnel is disconnected.

## Consequences

- `web/next.config.mjs` enforces TypeScript checks during `next build` (`ignoreBuildErrors: false`), drops experimental build-worker flags, and disables Next.js Image Optimization (`unoptimized: true`) so Hobby image transformation quotas cannot be exhausted via open `remotePatterns`.
- When the local RTX 3070 tunnel is offline, `/scan` proactively guides farmers to verified demo specimens (`GET /api/health`), `/admin/model` continues showing live Supabase field validation alongside an explicit offline notice for held-out gates, and `GLOSSARY.md` remains unchanged because no new agricultural domain concepts were introduced.
