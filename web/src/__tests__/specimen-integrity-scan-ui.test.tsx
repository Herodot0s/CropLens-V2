import React from "react";
(globalThis as any).React = React;

import fs from "fs";
import path from "path";
import ReactDOMServer from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import {
  en,
  fil,
  getSpecimenIntegrityCopy,
} from "@/lib/i18n";
import { REJECTION_REASONS, type RejectionReason } from "@/lib/specimen-integrity";
import { LanguageProvider } from "@/components/language-provider";
import ScanPage, { type DiagnosisResult } from "@/app/scan/page";
import {
  OodAlertCard,
  OodWarningDialog,
  OodRecaptureChecklist,
} from "@/app/scan/_components/OodWarningDialog";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
    },
  },
}));

function renderWithLang(ui: React.ReactElement, lang: "en" | "fil" = "en") {
  return ReactDOMServer.renderToString(
    <LanguageProvider initialLanguage={lang}>{ui}</LanguageProvider>
  )
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");
}

describe("Ticket 03: Specimen Integrity Scan UI & Bilingual QC Taglish Copy", () => {
  describe("Slice 1: Bilingual i18n dictionary & getSpecimenIntegrityCopy helper", () => {
    it("provides English-only guest and signed-in Gemini disclosure keys in en (and not fil)", () => {
      const enDict = en as Record<string, string>;
      const filDict = fil as Record<string, string>;

      expect(enDict["scan.geminiDisclosureGuest"]).toBeDefined();
      expect(enDict["scan.geminiDisclosureGuest"]).toMatch(/integrity/i);
      expect(enDict["scan.geminiDisclosureGuest"]).toMatch(/species/i);

      expect(enDict["scan.geminiDisclosureSignedIn"]).toBeDefined();
      expect(enDict["scan.geminiDisclosureSignedIn"]).toMatch(/integrity/i);
      expect(enDict["scan.geminiDisclosureSignedIn"]).toMatch(/verification/i);
      expect(enDict["scan.geminiDisclosureSignedIn"]).toContain("Specimen Advisory");

      expect(filDict["scan.geminiDisclosureGuest"]).toBeUndefined();
      expect(filDict["scan.geminiDisclosureSignedIn"]).toBeUndefined();
    });

    it("provides bilingual ood.checkUnedited checklist copy in both EN and FIL", () => {
      const enDict = en as Record<string, string>;
      const filDict = fil as Record<string, string>;

      expect(enDict["ood.checkUnedited"]).toBeDefined();
      expect(enDict["ood.checkUnedited"].toLowerCase()).toContain("unedited");
      expect(enDict["ood.checkUnedited"].toLowerCase()).toContain("collage");

      expect(filDict["ood.checkUnedited"]).toBeDefined();
      expect(filDict["ood.checkUnedited"].toLowerCase()).toContain("edited");
      expect(filDict["ood.checkUnedited"].toLowerCase()).toContain("collage");
      expect(filDict["ood.checkUnedited"]).not.toBe(enDict["ood.checkUnedited"]);
    });

    it.each(REJECTION_REASONS)(
      "returns complete, distinct EN and FIL copy for canonical reason %s",
      (reason: RejectionReason) => {
        const enCopy = getSpecimenIntegrityCopy(reason, "en");
        const filCopy = getSpecimenIntegrityCopy(reason, "fil");

        expect(enCopy).not.toBeNull();
        expect(filCopy).not.toBeNull();

        expect(enCopy!.reasonCode).toBe(reason);
        expect(filCopy!.reasonCode).toBe(reason);

        for (const field of [
          "badge",
          "title",
          "subtitle",
          "statusLabel",
          "reason",
          "advice",
        ] as const) {
          expect(enCopy![field].trim().length).toBeGreaterThan(0);
          expect(filCopy![field].trim().length).toBeGreaterThan(0);
          expect(filCopy![field]).not.toBe(enCopy![field]);
        }
      }
    );

    it("normalizes casing/hyphens/whitespace and returns null for null, undefined, or unknown reasons", () => {
      const normalized = getSpecimenIntegrityCopy(
        "  Digitally-Edited-or-Annotated ",
        "en"
      );
      expect(normalized?.reasonCode).toBe("digitally_edited_or_annotated");

      expect(getSpecimenIntegrityCopy(null, "en")).toBeNull();
      expect(getSpecimenIntegrityCopy(undefined, "fil")).toBeNull();
      expect(getSpecimenIntegrityCopy("", "en")).toBeNull();
      expect(getSpecimenIntegrityCopy("unknown_reason", "en")).toBeNull();
    });
  });

  describe("Slice 2: OodRecaptureChecklist, OodAlertCard, and OodWarningDialog typed rejections", () => {
    it("renders unedited single-leaf requirement in OodRecaptureChecklist for EN and FIL", () => {
      const enHtml = renderWithLang(<OodRecaptureChecklist />, "en");
      expect(enHtml).toContain(
        (en as Record<string, string>)["ood.checkUnedited"]
      );

      const filHtml = renderWithLang(<OodRecaptureChecklist />, "fil");
      expect(filHtml).toContain(
        (fil as Record<string, string>)["ood.checkUnedited"]
      );
    });

    it.each(REJECTION_REASONS)(
      "renders tailored OodAlertCard for %s in EN and FIL",
      (reason: RejectionReason) => {
        const enCopy = getSpecimenIntegrityCopy(reason, "en")!;
        const enHtml = renderWithLang(
          <OodAlertCard
            isMismatch={false}
            rejectionReason={reason}
            diagnosticRationale="Specific gate note"
            onOpenChecklist={vi.fn()}
            onRetake={vi.fn()}
          />,
          "en"
        );

        expect(enHtml).toContain('data-testid="integrity-rejection-alert"');
        expect(enHtml).toContain(`data-rejection-reason="${reason}"`);
        expect(enHtml).toContain(enCopy.title);
        expect(enHtml).toContain(enCopy.subtitle);
        expect(enHtml).toContain(enCopy.badge);
        expect(enHtml).toContain(enCopy.reason);
        expect(enHtml).toContain(enCopy.advice);
        expect(enHtml).toContain("Specific gate note");
        expect(enHtml).toContain("Inspect Recapture Checklist");
        expect(enHtml).toContain("Retake Photo");
        expect(enHtml).not.toContain("Unrecognized Foliage / Recapture Advised");

        const filCopy = getSpecimenIntegrityCopy(reason, "fil")!;
        const filHtml = renderWithLang(
          <OodAlertCard
            isMismatch={false}
            rejectionReason={reason}
            onOpenChecklist={vi.fn()}
            onRetake={vi.fn()}
          />,
          "fil"
        );

        expect(filHtml).toContain('data-testid="integrity-rejection-alert"');
        expect(filHtml).toContain(`data-rejection-reason="${reason}"`);
        expect(filHtml).toContain(filCopy.title);
        expect(filHtml).toContain(filCopy.subtitle);
        expect(filHtml).toContain(filCopy.badge);
        expect(filHtml).toContain(filCopy.reason);
        expect(filHtml).toContain(filCopy.advice);
        expect(filHtml).toContain("Tingnan ang Checklist sa Pagkuha");
        expect(filHtml).toContain("Kumuha Ulit ng Photo");
        expect(filHtml).not.toContain("Hindi Ma-recognize ang Dahon / Mababa ang Match");
      }
    );

    it.each(REJECTION_REASONS)(
      "renders tailored OodWarningDialog for %s in EN and FIL with updated checklist",
      (reason: RejectionReason) => {
        const enCopy = getSpecimenIntegrityCopy(reason, "en")!;
        const enHtml = renderWithLang(
          <OodWarningDialog
            open={true}
            onOpenChange={() => {}}
            isMismatch={false}
            rejectionReason={reason}
            onRetake={vi.fn()}
          />,
          "en"
        );

        expect(enHtml).toContain('data-testid="integrity-warning-dialog"');
        expect(enHtml).toContain(`data-rejection-reason="${reason}"`);
        expect(enHtml).toContain(enCopy.title);
        expect(enHtml).toContain(enCopy.statusLabel);
        expect(enHtml).toContain(enCopy.reason);
        expect(enHtml).toContain(enCopy.advice);
        expect(enHtml).toContain((en as Record<string, string>)["ood.checkUnedited"]);
        expect(enHtml).toContain("Dismiss & Review");
        expect(enHtml).toContain("Retake Photo");
        expect(enHtml).not.toContain('data-testid="ood-warning-dialog"');

        const filCopy = getSpecimenIntegrityCopy(reason, "fil")!;
        const filHtml = renderWithLang(
          <OodWarningDialog
            open={true}
            onOpenChange={() => {}}
            isMismatch={false}
            rejectionReason={reason}
            onRetake={vi.fn()}
          />,
          "fil"
        );

        expect(filHtml).toContain('data-testid="integrity-warning-dialog"');
        expect(filHtml).toContain(`data-rejection-reason="${reason}"`);
        expect(filHtml).toContain(filCopy.title);
        expect(filHtml).toContain(filCopy.statusLabel);
        expect(filHtml).toContain(filCopy.reason);
        expect(filHtml).toContain(filCopy.advice);
        expect(filHtml).toContain((fil as Record<string, string>)["ood.checkUnedited"]);
        expect(filHtml).toContain("Isara at I-check");
        expect(filHtml).toContain("Kumuha Ulit ng Photo");
      }
    );

    it("falls back to generic OOD alert card and dialog when rejectionReason is null or unrecognized", () => {
      for (const badReason of [null, undefined, "unrecognized_code"]) {
        const cardHtml = renderWithLang(
          <OodAlertCard
            isMismatch={false}
            rejectionReason={badReason}
            onOpenChecklist={() => {}}
            onRetake={() => {}}
          />,
          "en"
        );
        expect(cardHtml).toContain("Unrecognized Foliage / Recapture Advised");
        expect(cardHtml).not.toContain('data-testid="integrity-rejection-alert"');

        const dialogHtml = renderWithLang(
          <OodWarningDialog
            open={true}
            onOpenChange={() => {}}
            isMismatch={false}
            rejectionReason={badReason}
            onRetake={() => {}}
          />,
          "en"
        );
        expect(dialogHtml).toContain('data-testid="ood-warning-dialog"');
        expect(dialogHtml).toContain("Unrecognized Foliage / Recapture Advised");
        expect(dialogHtml).not.toContain('data-testid="integrity-warning-dialog"');
      }
    });
  });

  describe("Slice 3: ScanPage typed rejection rendering and universal Gemini disclosure", () => {
    it.each(REJECTION_REASONS)(
      "renders typed integrity alert in ScanPage for %s in EN and FIL without Scan Another Leaf or guest hint",
      (reason: RejectionReason) => {
        const integrityResult: DiagnosisResult = {
          crop: "Out of Distribution",
          condition: "Specimen Integrity Rejected",
          vernacular_name: "Na-reject ang Photo ng Dahon",
          confidence: 0.96,
          is_ood: true,
          crop_mismatch: false,
          verifier_used: true,
          verification_status: "integrity_rejected",
          rejection_reason: reason,
          integrity_checked: true,
          diagnostic_rationale: "Gate flagged non-single-leaf submission.",
          remediation: { cultural: "", organic: "", chemical: "" },
          advisory_source: "none",
        };

        const enCopy = getSpecimenIntegrityCopy(reason, "en")!;
        const enHtml = renderWithLang(
          <ScanPage
            initialResult={integrityResult}
            initialIsAuthenticated={false}
          />,
          "en"
        );
        expect(enHtml).toContain('data-testid="integrity-rejection-alert"');
        expect(enHtml).toContain(`data-rejection-reason="${reason}"`);
        expect(enHtml).toContain(enCopy.title);
        expect(enHtml).toContain(enCopy.reason);
        expect(enHtml).toContain(enCopy.advice);
        expect(enHtml).toContain("Gate flagged non-single-leaf submission.");
        expect(enHtml).not.toContain("Scan Another Leaf");
        expect(enHtml).not.toContain('data-testid="guest-signin-hint"');

        const filCopy = getSpecimenIntegrityCopy(reason, "fil")!;
        const filHtml = renderWithLang(
          <ScanPage
            initialResult={integrityResult}
            initialIsAuthenticated={true}
          />,
          "fil"
        );
        expect(filHtml).toContain('data-testid="integrity-rejection-alert"');
        expect(filHtml).toContain(`data-rejection-reason="${reason}"`);
        expect(filHtml).toContain(filCopy.title);
        expect(filHtml).toContain(filCopy.reason);
        expect(filHtml).toContain(filCopy.advice);
      }
    );

    it("renders universal Gemini disclosure tailored to guests and signed-in Urban Farmers", () => {
      const guestHtml = renderWithLang(
        <ScanPage initialResult={null} initialIsAuthenticated={false} />,
        "en"
      );
      expect(guestHtml).toContain('data-testid="gemini-disclosure"');
      expect(guestHtml).toContain('data-disclosure-audience="guest"');
      expect(guestHtml).toContain((en as Record<string, string>)["scan.geminiDisclosureGuest"]);

      const authedHtml = renderWithLang(
        <ScanPage initialResult={null} initialIsAuthenticated={true} />,
        "en"
      );
      expect(authedHtml).toContain('data-testid="gemini-disclosure"');
      expect(authedHtml).toContain('data-disclosure-audience="authenticated"');
      expect(authedHtml).toContain(
        (en as Record<string, string>)["scan.geminiDisclosureSignedIn"]
      );
    });

    it("wires rejectionReason and diagnosticRationale from ScanPage to both OodAlertCard and OodWarningDialog", () => {
      const scanPageSrc = fs.readFileSync(
        path.resolve(__dirname, "../app/scan/page.tsx"),
        "utf-8"
      );
      const alertMatches = scanPageSrc.match(/rejectionReason=\{result\.rejection_reason \?\? null\}/g) ?? [];
      const rationaleMatches =
        scanPageSrc.match(/diagnosticRationale=\{result\.diagnostic_rationale \?\? null\}/g) ?? [];
      expect(alertMatches.length).toBeGreaterThanOrEqual(2);
      expect(rationaleMatches.length).toBeGreaterThanOrEqual(2);
    });
  });
});
