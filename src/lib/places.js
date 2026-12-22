import { AREAS } from "../data/areas.js";
import { OUTLINES } from "../data/outlines.js";

const GTA = "-79.95,44.10,-78.95,43.40"; // west, north, east, south
const NEARBY_KM = 5; // beyond this, an area's typical prices say little about a place

export function distance([lng1, lat1], [lng2, lat2]) {
  const x = (lng2 - lng1) * 111.32 * Math.cos((lat1 * Math.PI) / 180);
  return Math.hypot(x, (lat2 - lat1) * 110.57);
}

function inside([x, y], ring) {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[j];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) odd = !odd;
  }
  return odd;
}

// Which priced area a place belongs to. index is null when none is close enough to be useful.
export function closestArea(at) {
  const within = AREAS.findIndex(({ short }) => OUTLINES[short] && inside(at, OUTLINES[short]));
  if (within >= 0) return { index: within, km: 0 };
  const byDistance = AREAS.map((area, index) => ({ index, km: distance(at, area.at) })).sort((a, b) => a.km - b.km)[0];
  return { ...byDistance, index: byDistance.km <= NEARBY_KM ? byDistance.index : null, nearest: byDistance.index };
}

export const matchingAreas = (text) => {
  const wanted = text.trim().toLowerCase();
  return AREAS.flatMap((area, index) => (area.name.toLowerCase().includes(wanted) ? [{ name: area.name, detail: "Priced area", area: index }] : []));
};

// Address search by Nominatim, on OpenStreetMap data. Its rules: at most one search a second, and never on each key press.
const remembered = new Map();
let lastSearch = 0;
export async function findPlaces(text) {
  const wanted = text.trim().toLowerCase();
  if (remembered.has(wanted)) return remembered.get(wanted);
  const wait = lastSearch + 1100 - Date.now();
  lastSearch = Math.max(Date.now(), lastSearch + 1100);
  if (wait > 0) await new Promise((done) => setTimeout(done, wait));

  const query = new URLSearchParams({ q: text, format: "jsonv2", addressdetails: 1, limit: 12, countrycodes: "ca", viewbox: GTA, bounded: 1, "accept-language": "en" });
  const reply = await fetch(`https://nominatim.openstreetmap.org/search?${query}`, { signal: AbortSignal.timeout(12000) });
  if (!reply.ok) throw new Error(`Search failed: ${reply.status}`);
  const seen = new Set();
  const places = [];
  for (const { name: known, category, lat, lon, address: a } of await reply.json()) {
    const address = [a.house_number, a.road].filter(Boolean).join(" ");
    const name = known || address || a.postcode;
    const district = a.neighbourhood || a.quarter || a.suburb;
    const parts = [address !== name && address, district, a.city || a.town || a.municipality || a.county];
    const detail = [...new Set(parts)].filter((part) => part && part !== name).join(", ");
    // Long streets come back as many short pieces with the same name.
    if (!name || seen.has(name + detail)) continue;
    seen.add(name + detail);
    places.push({ name, detail, at: [+lon, +lat], street: category === "highway" });
  }
  const best = places.slice(0, 6);
  remembered.set(wanted, best);
  return best;
}

// Opens REALTOR.ca's own map around a point. type: 2 = for sale, 3 = for rent.
export function realtorMap([lng, lat], type) {
  const view = {
    ZoomLevel: 15, Center: `${lat},${lng}`,
    LatitudeMax: (lat + 0.008).toFixed(5), LongitudeMax: (lng + 0.016).toFixed(5),
    LatitudeMin: (lat - 0.008).toFixed(5), LongitudeMin: (lng - 0.016).toFixed(5),
    PropertyTypeGroupID: 1, TransactionTypeId: type, PropertySearchTypeId: 1, Currency: "CAD",
  };
  return `https://www.realtor.ca/map#${new URLSearchParams(view)}`;
}

export const streetView = ([lng, lat]) => `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;
export const googleEarth = ([lng, lat]) => `https://earth.google.com/web/@${lat},${lng},100a,1100d,35y,-18h,60t,0r`;
