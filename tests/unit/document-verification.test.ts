import { describe, expect, it } from "vitest";
import {
  formatCampaignDisplay,
  formatCreatorDisplay,
  formatVerificationDate,
  getDocumentTypeLabel,
  resolveVerificationFinancials,
} from "@/modules/documents/verification";

describe("Public Document Verification Helpers", () => {
  it("maps document types to full PDF-matching titles", () => {
    expect(getDocumentTypeLabel("mou")).toBe(
      "Memorandum of Understanding (MoU)"
    );
    expect(getDocumentTypeLabel("invoice")).toBe("Official Payout Invoice");
  });

  it("formats campaign display cleanly without dangling separators", () => {
    expect(
      formatCampaignDisplay({
        brandName: "KopiKinetik Indonesia",
        title: "Launch Cold Brew",
      })
    ).toBe("KopiKinetik Indonesia — Launch Cold Brew");
    expect(
      formatCampaignDisplay({ brandName: "KopiKinetik", title: "   " })
    ).toBe("KopiKinetik");
    expect(formatCampaignDisplay(null)).toBe("—");
  });

  it("formats creator display without empty parentheses", () => {
    expect(
      formatCreatorDisplay({
        name: "Raka Pratama",
        organization: "Raka Tech Studio",
      })
    ).toBe("Raka Pratama (Raka Tech Studio)");
    expect(
      formatCreatorDisplay({ name: "Raka Pratama", organization: "" })
    ).toBe("Raka Pratama");
    expect(
      formatCreatorDisplay({ name: "Raka Pratama", organization: "   " })
    ).toBe("Raka Pratama");
    expect(formatCreatorDisplay(null)).toBe("—");
  });

  it("formats ISO dates deterministically in UTC and rejects invalid values", () => {
    expect(formatVerificationDate("2026-03-15T08:00:00.000Z")).toBe(
      "Mar 15, 2026"
    );
    expect(formatVerificationDate("")).toBeNull();
    expect(formatVerificationDate("not-a-date")).toBeNull();
  });

  it("resolves MoU financials using gross agreed amount", () => {
    const res = resolveVerificationFinancials({
      docType: "mou",
      agreedAmount: 15_000_000,
      payout: null,
    });

    expect(res.isInvoice).toBe(false);
    expect(res.grossAmount).toBe(15_000_000);
    expect(res.taxAmount).toBeNull();
    expect(res.netAmount).toBeNull();
    expect(res.primaryAmountLabel).toBe("Agreed Sponsorship Value");
    expect(res.terbilang).toBe("Lima belas juta Rupiah");
  });

  it("resolves Invoice financials with 2.5% PPh, net payout, and paid date", () => {
    const res = resolveVerificationFinancials({
      docType: "invoice",
      agreedAmount: 15_000_000,
      payout: {
        grossAmount: 15_000_000,
        taxAmount: 375_000,
        netAmount: 14_625_000,
        status: "paid",
        paidAt: "2026-04-02T10:00:00.000Z",
      },
    });

    expect(res.isInvoice).toBe(true);
    expect(res.grossAmount).toBe(15_000_000);
    expect(res.taxAmount).toBe(375_000);
    expect(res.netAmount).toBe(14_625_000);
    expect(res.primaryAmountLabel).toBe("Net Payout Receivable");
    expect(res.terbilang).toBe(
      "Empat belas juta enam ratus dua puluh lima ribu Rupiah"
    );
    expect(res.payoutStatusLabel).toBe("Paid");
    expect(res.paidAtFormatted).toBe("Apr 2, 2026");
  });

  it("falls back to calculated 2.5% PPh when an invoice has no payout row yet", () => {
    const res = resolveVerificationFinancials({
      docType: "invoice",
      agreedAmount: 20_000_000,
      payout: null,
    });

    expect(res.isInvoice).toBe(true);
    expect(res.taxAmount).toBe(500_000);
    expect(res.netAmount).toBe(19_500_000);
    expect(res.payoutStatusLabel).toBe("Invoiced");
    expect(res.paidAtFormatted).toBeNull();
  });
});
