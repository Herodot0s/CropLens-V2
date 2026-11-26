import React from "react";
(globalThis as any).React = React;

import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import AdminScansPage from "@/app/admin/scans/page";

vi.mock("@/components/admin/admin-shell", () => ({
  useAdminSession: () => ({ accessToken: "tok-admin-test" }),
}));

vi.mock("@/components/admin/scan-detail-drawer", () => ({
  ScanDetailDrawer: ({ open }: { open: boolean }) => (
    <div data-testid="scan-detail-drawer" data-open={String(open)} />
  ),
}));

vi.mock("@/components/ui/toast", () => ({
  toaster: { create: vi.fn() },
}));

function renderAdminScansHtml(): string {
  return ReactDOMServer.renderToString(<AdminScansPage />).replace(/&#x27;/g, "'");
}

describe("AdminScansPage layout and filter polish (Ticket 02)", () => {
  it("renders the search input on a dedicated full-width row and lays out the 4 filter dropdowns in a balanced 4-column grid", () => {
    const html = renderAdminScansHtml();

    // Must NOT use the cramped xl:grid-cols-5 + nested grid-cols-2 layout
    expect(html).not.toContain("xl:grid-cols-5");
    expect(html).not.toContain("xl:col-span-2");

    // Must render the 4 filter selects inside a balanced 1/2/4-column grid
    expect(html).toContain("grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3");

    // Each select must have w-full min-w-[140px] and px-3 pr-8 to prevent mid-word truncation
    const selectTags = html.match(/<select[^>]*>/g) ?? [];
    expect(selectTags).toHaveLength(4);
    for (const tag of selectTags) {
      expect(tag).toContain("w-full");
      expect(tag).toContain("min-w-[140px]");
      expect(tag).toContain("px-3");
      expect(tag).toContain("pr-8");
    }

    // Complete default option labels must be present
    expect(html).toContain(">All Crops<");
    expect(html).toContain(">All Outcomes<");
    expect(html).toContain(">All Reviews<");
    expect(html).toContain(">All Time<");
  });

  it("uses compact table column padding (py-2.5 px-1.5) while preserving all columns, exports, and pagination", () => {
    const html = renderAdminScansHtml();

    // Compact header cell padding so all 9 columns + Review button fit inside ~894px
    const theadMatch = html.match(/<thead>[\s\S]*?<\/thead>/);
    expect(theadMatch).not.toBeNull();
    const theadHtml = theadMatch![0];
    expect(theadHtml).toContain("text-xs");
    expect(theadHtml).not.toContain("text-[11px]");
    expect(html).not.toContain("text-[11px]");

    const thTags = html.match(/<th\b[^>]*>/g) ?? [];
    expect(thTags).toHaveLength(9);
    for (const th of thTags) {
      expect(th).toContain("py-2.5");
      expect(th).toContain("px-1.5");
    }

    // All 9 expected columns remain intact
    for (const heading of [
      "Leaf",
      "Timestamp &amp; ID",
      "Farmer",
      "Predicted Diagnosis",
      "Confidence",
      "Resolution",
      "Latency",
      "Admin Review",
      "Inspect",
    ]) {
      expect(html).toContain(heading);
    }

    // Export actions and pagination remain intact
    expect(html).toContain("Export Reviewed Ground-Truth CSV");
    expect(html).toContain("Export Telemetry CSV");
    expect(html).toContain("Previous");
    expect(html).toContain("Next");
  });
});
