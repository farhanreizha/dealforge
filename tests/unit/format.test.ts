import { describe, expect, it } from "vitest";
import {
  formatCompactNumber,
  formatIDR,
  terbilangIDR,
} from "@/lib/format";

describe("Currency & Number Formatters (format.ts)", () => {
  it("formats IDR amounts cleanly and guards non-finite numbers", () => {
    expect(formatIDR(18_000_000)).toMatch(/Rp\s*18\.000\.000/);
    expect(formatIDR(0)).toMatch(/Rp\s*0/);
    expect(formatIDR(Number.NaN)).toMatch(/Rp\s*0/);
    expect(formatIDR(Number.POSITIVE_INFINITY)).toMatch(/Rp\s*0/);
  });

  it("formats compact audience metrics and guards non-finite numbers", () => {
    expect(formatCompactNumber(184_500)).toBe("184.5K");
    expect(formatCompactNumber(1_200_000)).toBe("1.2M");
    expect(formatCompactNumber(Number.NaN)).toBe("0");
  });

  it("spells Indonesian Rupiah across satuan, belas, ratus, ribu, juta, miliar, triliun, and edge inputs", () => {
    expect(terbilangIDR(0)).toBe("Nol Rupiah");
    expect(terbilangIDR(-500)).toBe("Nol Rupiah");
    expect(terbilangIDR(Number.NaN)).toBe("Nol Rupiah");
    expect(terbilangIDR(Number.POSITIVE_INFINITY)).toBe("Nol Rupiah");
    expect(terbilangIDR(15.9)).toBe("Lima belas Rupiah");
    expect(terbilangIDR(115)).toBe("Seratus lima belas Rupiah");
    expect(terbilangIDR(1_001_000)).toBe("Satu juta seribu Rupiah");
    expect(terbilangIDR(24_500_000)).toBe(
      "Dua puluh empat juta lima ratus ribu Rupiah"
    );
    expect(terbilangIDR(2_500_000_000)).toBe(
      "Dua miliar lima ratus juta Rupiah"
    );
    expect(terbilangIDR(1_250_000_000_000)).toBe(
      "Satu triliun dua ratus lima puluh miliar Rupiah"
    );
  });
});
