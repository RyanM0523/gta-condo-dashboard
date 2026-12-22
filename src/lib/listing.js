import { AREAS } from "../data/areas.js";

export const LIMITS = { price: [50000, 2000000], rent: [0, 20000], fee: [0, 10000], tax: [0, 60000], size: [150, 10000] };
const STORE = "savedListings";

const number = (text) => (text ? +text.replace(/[^\d.]/g, "") : null);
// A label, then its number within a short distance. Listing sites put the number beside the label or on the next line.
const after = (text, label) => number(text.match(new RegExp(`(?:${label})[^\\d$]{0,40}\\$?\\s*(\\d[\\d,]*(?:\\.\\d+)?)`, "i"))?.[1]);
const within = (key, value) => (value != null && value >= LIMITS[key][0] && value <= LIMITS[key][1] ? String(value) : "");

const STREET = "street|st|avenue|ave|road|rd|drive|dr|court|crt|ct|boulevard|blvd|way|lane|quay|crescent|cres|place|pl|parkway|pkwy|terrace|terr|trail|circle|square|sq|gate|path|gardens|grove|mews|walk";

// Reads the text a person copied from a listing page. Anything it is unsure of is left blank for them to fill in.
export function readListing(text) {
  const flat = text.replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ");
  const amounts = [...flat.matchAll(/\$\s*(\d[\d,]*(?:\.\d+)?)\s*(\/?\s*(?:per |a )?mo(?:nth(?:ly)?)?\b)?/gi)].map((m) => ({ value: number(m[1]), monthly: Boolean(m[2]) }));
  const fee = after(flat, "(?:maintenance|condo|strata) fees?(?: amount)?|\\bmaintenance");
  const price = after(flat, "(?:asking|list(?:ed|ing)?) price|listed (?:for|at)") ?? amounts.find((a) => !a.monthly && a.value >= LIMITS.price[0])?.value;
  const rent = after(flat, "monthly rent|lease price|rent price") ?? (price ? null : amounts.find((a) => a.monthly && a.value >= 800 && a.value !== fee)?.value);
  const monthlyTax = after(flat, "monthly (?:property )?tax(?:es)?");
  const tax = after(flat, "(?:annual |yearly )?property tax(?:es)?|annual tax(?:es)?(?: amount)?|\\btax(?:es)?(?: amount)?") ?? null;
  const size = flat.match(/(\d[\d,]*)\s*(?:-|–|to)?\s*(\d[\d,]*)?\s*(?:sq\.?\s*ft\.?|sqft|square feet)/i);
  const address = flat.match(new RegExp(`(?:(?:unit|suite|apt|#)\\s*)?(?:[\\w]{1,6}\\s*[-–]\\s*)?\\b\\d{1,5}\\s+(?:[A-Za-z.'’]+\\s+){1,4}?(?:${STREET})\\b\\.?(?:\\s+(?:east|west|north|south|[ewns])\\b)?`, "i"));
  return {
    name: address ? address[0].trim().replace(/\s+/g, " ") : "",
    price: within("price", price),
    rent: within("rent", rent),
    fee: within("fee", fee),
    tax: within("tax", monthlyTax != null ? Math.round(monthlyTax * 12) : tax),
    // A range such as 700 - 799 is saved as its middle.
    size: within("size", size && (size[2] ? Math.round((number(size[1]) + number(size[2])) / 2) : number(size[1]))),
    beds: flat.match(/(\d(?:\s*\+\s*\d)?)\s*(?:bed(?:room)?s?|bd)\b/i)?.[1].replace(/\s/g, "") ?? flat.match(/\bbed(?:room)?s?\s*:?\s*(\d(?:\s*\+\s*\d)?)/i)?.[1].replace(/\s/g, "") ?? "",
  };
}

// The street part of an address, without a unit number, for the map search.
export const streetAddress = (name) => name.replace(/^(?:unit|suite|apt|#)\s*/i, "").replace(/^\w{1,6}\s*[-–]\s*(?=\d)/, "").replace(/^#?\w{1,6}\s+(?=\d+\s)/, "");

// A saved listing as a condo the finance formulas accept. Blank rent, fee or tax uses the area's typical number.
export function asCondo(listing, settings) {
  const area = AREAS[listing.area];
  return {
    ...area, price: listing.price, rent: listing.rent ?? area.rent, fee: listing.fee ?? area.fee,
    taxRate: listing.tax != null ? listing.tax / (listing.price * (settings.assessed / 100)) : area.taxRate,
  };
}

const usable = (l) => l && typeof l.name === "string" && AREAS[l.area] && l.price >= LIMITS.price[0] && l.price <= LIMITS.price[1]
  && ["rent", "fee", "tax", "size"].every((key) => l[key] == null || (l[key] >= LIMITS[key][0] && l[key] <= LIMITS[key][1]))
  && (l.at == null || (Array.isArray(l.at) && l.at.length === 2 && l.at.every(Number.isFinite)));

export function loadListings() {
  try { return JSON.parse(localStorage.getItem(STORE) || "[]").filter(usable); } catch { return []; }
}
export function saveListings(list) {
  try { localStorage.setItem(STORE, JSON.stringify(list)); return true; } catch { return false; }
}

export const median = (values) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
