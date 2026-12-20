import { CURRENCY } from "./store";

let fmt: Intl.NumberFormat;
try {
  fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: CURRENCY });
} catch {
  fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
}

export function money(cents: number): string {
  return fmt.format(cents / 100);
}

export function dateLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export function dateTimeLabel(d: Date): string {
  return d.toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** "Free" for 0, otherwise the formatted price. */
export function priceLabel(cents: number): string {
  return cents === 0 ? "Free" : money(cents);
}

export function fileSizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
