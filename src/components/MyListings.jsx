import { useEffect, useRef, useState } from "react";
import { AREAS } from "../data/areas.js";
import { analyse } from "../lib/finance.js";
import { money, percent } from "../lib/format.js";
import { Words } from "./Motion.jsx";
import { asCondo, LIMITS, median, readListing, streetAddress } from "../lib/listing.js";
import { closestArea, findPlaces } from "../lib/places.js";

const EMPTY = { name: "", area: "", price: "", rent: "", fee: "", tax: "", size: "", beds: "" };
const NUMBERS = [["price", "Price ($)"], ["fee", "Condo fee a month ($)"], ["tax", "Property tax a year ($)"], ["rent", "Rent a month ($)"], ["size", "Size (sq ft)"]];

export default function MyListings({ listings, settings, prefill, saved, onAdd, onRemove, onUse }) {
  const [form, setForm] = useState(EMPTY);
  const [spot, setSpot] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");
  const nameBox = useRef(null);

  // "Add a listing here" on the map starts the form with that place.
  useEffect(() => {
    if (!prefill) return;
    setForm({ ...EMPTY, name: prefill.name, area: String(prefill.area) });
    setSpot(prefill.at);
    setMessage("");
    nameBox.current.focus({ preventScroll: true });
  }, [prefill]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const read = (text) => {
    const found = readListing(text);
    const got = Object.keys(found).filter((key) => found[key]);
    if (!found.price && found.rent) {
      setForm((f) => ({ ...f, rent: found.rent, name: f.name || found.name }));
      setMessage(`Filled in the rent, ${money(+found.rent)}. This looks like a rental, so add the price of a similar condo for sale.`);
    } else if (got.length) {
      setForm((f) => ({ ...f, ...found, name: found.name || f.name, area: f.area }));
      setMessage("Filled in what I could find. Check every number against the listing before saving.");
    } else setMessage("No listing details found in that text. Type them in below.");
  };

  const save = async (e) => {
    e.preventDefault();
    const listing = { id: Date.now(), name: form.name.trim(), beds: form.beds.trim() };
    if (!listing.name) return setMessage("Add an address or building name.");
    for (const [key, label] of NUMBERS) {
      const [low, high] = LIMITS[key];
      if (form[key] === "" && key !== "price") { listing[key] = null; continue; }
      const value = +form[key];
      if (form[key] === "" || !(value >= low && value <= high)) return setMessage(`${label.replace(/ \(.*/, "")} must be between ${low.toLocaleString("en-CA")} and ${high.toLocaleString("en-CA")}.`);
      listing[key] = value;
    }
    let at = spot;
    let area = form.area === "" ? null : +form.area;
    if (!at && location.protocol !== "file:") {
      setBusy(true);
      setMessage("Finding the address…");
      at = await findPlaces(streetAddress(listing.name)).then((places) => places[0]?.at ?? null, () => null);
      setBusy(false);
    }
    if (area == null && at) area = closestArea(at).index;
    if (area == null) return setMessage("Choose the closest area. It could not be worked out from the address.");
    onAdd({ ...listing, area, at });
    setForm(EMPTY);
    setSpot(null);
    setMessage(at ? `Saved. ${listing.name} is on the map.` : "Saved, but the address was not found, so it has no pin.");
  };

  const rows = listings.map((l) => ({ l, r: analyse(asCondo(l, settings), settings) }));
  const fees = AREAS.map((area, i) => ({ area, fees: listings.filter((l) => l.area === i && l.fee != null).map((l) => l.fee) })).filter((x) => x.fees.length);

  const copy = async () => {
    const lines = [["Listing", "Area", "Beds", "Size (sq ft)", "Price", "Condo fee / mo", "Property tax / yr", "Rent / mo", "Cash flow / mo", "Cap rate"],
      ...rows.map(({ l, r }) => [l.name, AREAS[l.area].name, l.beds, l.size ?? "", l.price, l.fee ?? "", l.tax ?? "", l.rent ?? "", Math.round(r.cashFlow), `${(r.capRate * 100).toFixed(1)}%`])];
    // A leading apostrophe stops Excel from running a name as a formula.
    const safe = (cell) => (typeof cell === "string" ? cell.replace(/[\t\n]/g, " ").replace(/^[=+@-]/, "'$&") : cell);
    try {
      await navigator.clipboard.writeText(lines.map((line) => line.map(safe).join("\t")).join("\n"));
      setCopied("Copied. Paste it into a blank sheet.");
    } catch { setCopied("Copying was blocked by the browser."); }
  };

  return (
    <section className="band white" id="listings">
      <div className="in">
        <h2><Words>Test real listings</Words></h2>
        <p style={{ marginTop: 10 }}>Open a listing on any site, select all the text on the page and copy it, then paste it here. The app picks out the price, fee, tax and size, and works out the return for that condo.</p>
        <form className="add rise" onSubmit={save}>
          <label>Paste listing text
            <textarea rows="3" value="" placeholder="Paste here, or fill in the boxes yourself" onChange={(e) => read(e.target.value)} />
          </label>
          <div className="pick">
            <label>Address or building<input ref={nameBox} value={form.name} maxLength={80} onChange={(e) => { setForm({ ...form, name: e.target.value }); }} /></label>
            <label>Area
              <select value={form.area} onChange={set("area")}>
                <option value="">From the address</option>
                {AREAS.map((a, i) => <option key={a.name} value={i}>{a.name}</option>)}
              </select>
            </label>
            {NUMBERS.map(([key, label]) => (
              <label key={key}>{label}
                <input type="number" inputMode="decimal" min="0" step="any" value={form[key]} placeholder={key === "price" ? "Required" : key === "size" ? "Optional" : "Blank uses typical"} onChange={set(key)} />
              </label>
            ))}
            <label>Bedrooms<input value={form.beds} maxLength={5} placeholder="Optional" onChange={set("beds")} /></label>
          </div>
          <div className="row">
            <button className="btn" disabled={busy}>Save listing</button>
            <button className="btn" type="button" onClick={() => { setForm(EMPTY); setSpot(null); setMessage(""); }}>Clear</button>
            <span className="small" role="status">{message}</span>
          </div>
        </form>

        {rows.length > 0 && (
          <>
            <div className="scroll">
              <table className="mine">
                <thead><tr>{["Listing", "Price", "Price / sq ft", "Condo fee", "Rent", "Cash flow / mo", "Cap rate", ""].map((h, i) => <th key={i}>{h || <span className="sr">Actions</span>}</th>)}</tr></thead>
                <tbody>
                  {rows.map(({ l, r }) => (
                    <tr key={l.id}>
                      <td>{l.name}<span>{[AREAS[l.area].short, l.beds && `${l.beds} bed`, l.size && `${l.size} sq ft`].filter(Boolean).join(", ")}</span></td>
                      <td>{money(l.price)}</td>
                      <td>{l.size ? money(l.price / l.size) : "–"}</td>
                      <td>{money(l.fee ?? AREAS[l.area].fee)}{l.fee == null && <span>typical</span>}</td>
                      <td>{money(r.rent)}{l.rent == null && <span>typical</span>}</td>
                      <td className={r.cashFlow < 0 ? "worst" : "best"}>{money(r.cashFlow)}</td>
                      <td>{percent(r.capRate)}</td>
                      <td><button className="link" onClick={() => onUse(l)} aria-label={`Open ${l.name} in the full breakdown`}>Open</button> <button className="link" onClick={() => onRemove(l.id)} aria-label={`Remove ${l.name}`}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {fees.length > 0 && (
              <ul className="fees">
                {fees.map(({ area, fees: f }) => (
                  <li key={area.name}><strong>{area.name}:</strong> your {f.length === 1 ? "one listing has a fee" : `${f.length} listings have a median fee`} of {money(median(f))}. The app uses {money(area.fee)}.{f.length < 5 && " Collect at least 5 before relying on it."}</li>
                ))}
              </ul>
            )}
            <div className="row"><button className="btn" onClick={copy}>Copy listings for Excel</button><span className="small mute" role="status">{copied}</span></div>
          </>
        )}
        <p className="small mute" style={{ marginTop: 18 }}>
          {saved ? "Listings are saved only in this browser. Use the Excel copy as a backup." : "This browser is blocking storage, so listings will be lost when you close the page. Use the Excel copy to keep them."} Asking prices are not sold prices.
        </p>
      </div>
    </section>
  );
}
