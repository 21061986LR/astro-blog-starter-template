import { DIRECTIONS_URL, WRITE_REVIEW_URL } from "./site";

export const googleLinks = [
  { label: "Leave a Google review", href: WRITE_REVIEW_URL },
  { label: "Directions on Google Maps", href: DIRECTIONS_URL },
  { label: "View my Google profile", href: "https://www.google.com/search?q=Forever+Young+Beauty+By+Layla+Abshot+Country+Club+Fareham" },
] as const;
