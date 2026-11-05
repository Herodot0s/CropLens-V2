<!-- DSH-FORMAT: md-v1 -->
<!-- DSH-PARENT: 00 -->
<!-- DSH-LABELS: ready-for-agent -->
<!-- DSH-IDEMPOTENCY-KEY: ticket-05-client-graceful-degradation-vouchers -->
<!-- DSH-CREATED: 2026-11-05T05:08:28.876Z -->
# 05: Client Graceful Degradation State Machine and Zero-Dependency Voucher Execution

**What to build:** Integrate client-side graceful degradation for offline or cold-starting inference services and guarantee zero-dependency demonstration voucher execution:

**Blocked by:** 03 (Scan Route Co-located Component Architecture Modularization), 04 (Resilient BFF Diagnostic Routing and Upstream Fault Tolerance)

**Status:** resolved

- [x] Scan workstation presents friendly bilingual error banner when backend returns `BACKEND_UNAVAILABLE` or `BACKEND_TIMEOUT`.
- [x] Inline error banner includes one-click "Test with Demo Leaf Instead" recovery button.
- [x] Clicking recovery button mounts full diagnostic triage and remediation state instantly without network requests.
- [x] All pre-packaged demonstration vouchers in `FIELD_DEMO_SAMPLES` execute seamlessly with zero upstream dependencies.

- Update the diagnosis execution state machine in `web/src/app/scan/page.tsx` (and its co-located components) to specifically recognize `BACKEND_UNAVAILABLE` (503) and `BACKEND_TIMEOUT` (504) response payloads.
- Display actionable, bilingual warning toasts and an inline recovery alert clearly informing the user that the diagnostic engine is offline or starting up, eliminating silent freezes or confusing generic failures.
- Provide a direct recovery trigger ("Test with Demo Leaf Instead" / "Subukan ang Sample Leaf") that immediately loads a verified herbarium specimen voucher (`FIELD_DEMO_SAMPLES`) into the diagnostic workstation without reloading the page.
- Ensure that selecting any demonstration sample from the home page or scan workstation executes completely client-side via `sessionStorage` and local state, requiring zero network calls to the Python inference backend.

## Comments

### local — 2026-11-05T07:09:23.728Z
Client graceful degradation state machine and zero-dependency voucher execution implemented and verified.




## 进度

- 进度：100%（2026-11-05T15:09:23+08:00）：Client graceful degradation state machine and zero-dependency voucher execution completed and verified.
