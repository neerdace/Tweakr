export const ORDER_STATUSES = ["completed", "refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const SORTS = [
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "name", label: "Name A to Z" },
] as const;

export const PAGE_SIZE = 12;
export const FORMATS_HINT = "ZIP, 7Z, RAR, CUBE, MP4, MOV, WAV, MP3, PSD, MOGRT, XMP, DNG, TTF, OTF, PDF";
