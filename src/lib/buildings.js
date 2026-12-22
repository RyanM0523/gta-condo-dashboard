import { AREAS } from "../data/areas.js";
import { BUILDINGS } from "../data/buildings.js";

const SHORT = { street: "st", avenue: "ave", road: "rd", drive: "dr", place: "pl", boulevard: "blvd", court: "crt", crescent: "cres", east: "e", west: "w", north: "n", south: "s" };
// One spelling for "12 York St." and "12 York Street".
export const plain = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").map((word) => SHORT[word] ?? word).join(" ");

const TYPES = "st|ave|rd|dr|pl|blvd|crt|court|cres|way|lane|mews|quay|gate|circle|sq|terrace|trail|pkwy|gdns|street|avenue|road|drive|place|boulevard|crescent";
// The street address written inside a listing link. The page itself is never opened.
export function addressInLink(text) {
  if (!/^(https?:\/\/|www\.)/i.test(text)) return null;
  const words = decodeURIComponent(text.replace(/%(?![0-9a-f]{2})/gi, "")).toLowerCase().replace(/[^a-z0-9]+/g, " ");
  const found = words.match(new RegExp(`\\b(\\d{1,5}[a-z]?) ((?:[a-z]+ ){1,3}?)(${TYPES})\\b( [ewns]\\b)?`));
  return found ? found[0] : "";
}

export function matchingBuildings(text) {
  const wanted = plain(text);
  if (wanted.length < 3) return [];
  return BUILDINGS.filter((b) => [b.name, b.address, b.also ?? ""].some((known) => ` ${plain(known)}`.includes(` ${wanted}`) || (known && ` ${wanted} `.includes(` ${plain(known)} `) && plain(known).length > 6)))
    .slice(0, 6);
}

const middle = ([low, high]) => (low + high) / 2;
export const range = ([low, high], show) => (low === high ? show(low) : `${show(low)} to ${show(high)}`);

// A made-up unit at the building's average rates. Rent, tax and any missing fee are the area's typical numbers.
export function estimate(building, area, size) {
  return {
    name: `${size} sq ft at ${building.name}`, estimate: true, area, at: building.at, size,
    price: Math.round((middle(building.price) * size) / 1000) * 1000,
    fee: building.fee ? Math.round(middle(building.fee) * size) : null, tax: null, rent: null,
    areaName: AREAS[area].name,
  };
}
