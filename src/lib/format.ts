const IDR_FORMATTER = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const COMPACT_FORMATTER = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
  timeZoneName: "short",
});

export function formatShortDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return SHORT_DATE_FORMATTER.format(parsed);
}

export function formatDateTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return DATE_TIME_FORMATTER.format(parsed);
}

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return IDR_FORMATTER.format(safe);
}

export function formatCompactNumber(num: number): string {
  const safe = Number.isFinite(num) ? num : 0;
  return COMPACT_FORMATTER.format(safe);
}

const SATUAN = [
  "",
  "satu",
  "dua",
  "tiga",
  "empat",
  "lima",
  "enam",
  "tujuh",
  "delapan",
  "sembilan",
  "sepuluh",
  "sebelas",
];

function terbilangRec(n: number): string {
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${terbilangRec(n - 10)} belas`;
  if (n < 100) {
    const rest = n % 10;
    return `${terbilangRec(Math.floor(n / 10))} puluh${rest ? ` ${terbilangRec(rest)}` : ""}`;
  }
  if (n < 200) {
    const rest = n - 100;
    return `seratus${rest ? ` ${terbilangRec(rest)}` : ""}`;
  }
  if (n < 1000) {
    const rest = n % 100;
    return `${terbilangRec(Math.floor(n / 100))} ratus${rest ? ` ${terbilangRec(rest)}` : ""}`;
  }
  if (n < 2000) {
    const rest = n - 1000;
    return `seribu${rest ? ` ${terbilangRec(rest)}` : ""}`;
  }
  if (n < 1_000_000) {
    const rest = n % 1000;
    return `${terbilangRec(Math.floor(n / 1000))} ribu${rest ? ` ${terbilangRec(rest)}` : ""}`;
  }
  if (n < 1_000_000_000) {
    const rest = n % 1_000_000;
    return `${terbilangRec(Math.floor(n / 1_000_000))} juta${rest ? ` ${terbilangRec(rest)}` : ""}`;
  }
  if (n < 1_000_000_000_000) {
    const rest = n % 1_000_000_000;
    return `${terbilangRec(Math.floor(n / 1_000_000_000))} miliar${rest ? ` ${terbilangRec(rest)}` : ""}`;
  }
  if (n < 1_000_000_000_000_000) {
    const rest = n % 1_000_000_000_000;
    return `${terbilangRec(Math.floor(n / 1_000_000_000_000))} triliun${rest ? ` ${terbilangRec(rest)}` : ""}`;
  }
  return String(n);
}

export function terbilangIDR(amount: number): string {
  if (!Number.isFinite(amount)) return "Nol Rupiah";
  const safe = Math.max(0, Math.floor(amount));
  if (safe === 0) return "Nol Rupiah";
  const words = terbilangRec(safe).replace(/\s+/g, " ").trim();
  return `${words.charAt(0).toUpperCase()}${words.slice(1)} Rupiah`;
}
