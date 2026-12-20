/** Store-wide settings, read from environment variables (see .env.example). */
export const STORE_NAME = process.env.STORE_NAME?.trim() || "Tweakr";
export const CURRENCY = (process.env.STORE_CURRENCY || "NPR").trim().toUpperCase();
/** Shown at checkout. Change it once you connect real payments (docs/05). */
export const PAYMENT_NOTE = process.env.PAYMENT_NOTE?.trim() || "Demo checkout: no payment is taken. Your downloads unlock right away.";
