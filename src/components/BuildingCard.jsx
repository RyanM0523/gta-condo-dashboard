import { useState } from "react";
import { analyse } from "../lib/finance.js";
import { estimate, range } from "../lib/buildings.js";
import { money, percent } from "../lib/format.js";
import { filled, Ticker } from "./Motion.jsx";
import { asCondo } from "../lib/listing.js";

// The size range is narrow on purpose: rent stays at the area median, which would flatter a tiny unit and punish a large one.
export default function BuildingCard({ building, area, settings, onOpen }) {
  const [size, setSize] = useState(600);
  const unit = estimate(building, area, size);
  const r = analyse(asCondo(unit, settings), settings);
  const facts = [
    ["Average price per sq ft", range(building.price, money)],
    building.fee && ["Condo fee per sq ft a month", range(building.fee, (v) => `$${v.toFixed(2)}`)],
    building.built && ["Built", building.built],
    building.floors && ["Floors", building.floors],
    building.units && ["Units", building.units],
  ].filter(Boolean);

  return (
    <div className="bcard">
      <dl>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <label className="size">Estimate for a unit of <output>{size} sq ft</output>
        <input type="range" style={filled(size, 450, 900)} min="450" max="900" step="25" value={size} aria-valuetext={`${size} square feet`} onChange={(e) => setSize(+e.target.value)} />
      </label>
      <dl>
        <div><dt>Price</dt><dd><Ticker value={unit.price} format={money} /></dd></div>
        <div><dt>Condo fee a month{unit.fee == null && <span>Typical for the area</span>}</dt><dd><Ticker value={asCondo(unit, settings).fee} format={money} /></dd></div>
        <div><dt>Cash flow a month<span>With the area's typical rent, {money(r.rent)}, at any size, so this is rough</span></dt><dd className={r.cashFlow < 0 ? "neg" : ""}><Ticker value={r.cashFlow} format={money} /></dd></div>
        <div><dt>Cap rate</dt><dd><Ticker value={r.capRate} format={(v) => percent(v)} /></dd></div>
      </dl>
      <button className="btn" onClick={() => onOpen(unit)}>Open in the full breakdown</button>
      <p className="small mute">Building averages, not live listings. Sources, December 2026: {building.sources.map(([name, url], i) => <span key={url}>{i > 0 && ", "}<a href={url} target="_blank" rel="noreferrer">{name}</a></span>)}.</p>
    </div>
  );
}
