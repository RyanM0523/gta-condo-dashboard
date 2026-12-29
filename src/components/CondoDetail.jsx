import { AREAS } from "../data/areas.js";
import { analyse } from "../lib/finance.js";
import { money, percent } from "../lib/format.js";
import { Ticker, Words } from "./Motion.jsx";

const BOXES = [["price", "Price ($)", 50000, 1000], ["rent", "Monthly rent ($)", 0, 25], ["fee", "Condo fee ($)", 0, 10]];

function rateNeeded(r, down) {
  if (down === 100) return "No mortgage";
  if (r.needRate == null) return "Below 0%";
  return r.needRate >= 39 ? "Over 39%" : `${r.needRate.toFixed(2)}%`;
}

export default function CondoDetail({ condo, settings, selected, typed, listing, onPick, onType }) {
  const r = analyse(condo, settings);
  const short = r.cashFlow < 0;

  const figures = [
    ["Cash flow a month", r.cashFlow, money, short],
    ["Cap rate", r.capRate, (v) => percent(v), r.capRate < 0],
    ["Cash-on-cash return", r.cashOnCash, (v) => percent(v), r.cashOnCash < 0],
    ["Cash to close", r.cashToClose, money, false],
  ];
  const costs = [
    ["Mortgage interest", r.interest], ["Mortgage principal", r.principal], ["Condo fee", condo.fee], ["Property tax", r.tax],
    ["Repairs, insurance", settings.other], ["Vacancy", r.vacancy], ["Manager", r.management],
  ].filter(([, value]) => value > 0.5);
  const bars = [["Rent coming in", r.rent], ...costs, [short ? "You add" : "Left over", Math.abs(r.cashFlow), short]];
  const longest = Math.max(1, ...bars.map(([, value]) => value));
  const breakEven = [
    ["Rent needed at this price", money(r.needRent)],
    ["Price needed at this rent", r.needPrice > 0 ? money(r.needPrice) : "None works"],
    ["Down payment needed", r.needDown == null ? "None works" : percent(r.needDown, 0)],
    ["Mortgage rate needed", rateNeeded(r, settings.down)],
    ["Yearly price growth needed over 5 years", r.needGrowth == null ? "None" : percent(r.needGrowth)],
  ];

  return (
    <section className="band" id="detail">
      <div className="in">
        <h2><Words>Look at one condo</Words></h2>
        {listing && (
          <p style={{ marginTop: 10 }}>
            {listing.estimate ? "Showing a building estimate, not a real listing" : "Showing your listing"}: <strong>{listing.name}</strong>. {listing.tax != null ? "It uses the listing's own property tax." : "Property tax is estimated from the area rate."}{listing.rent == null && " Rent is typical for the area."}{listing.fee == null && " The condo fee is typical for the area."} Pick an area to go back to typical numbers.
          </p>
        )}
        <div className="pick">
          <label>Area
            <select id="area" value={selected} onChange={(e) => onPick(+e.target.value)}>
              {AREAS.map((a, i) => <option key={a.name} value={i}>{a.name}</option>)}
            </select>
          </label>
          {BOXES.map(([key, label, min, step]) => (
            <label key={key}>{label}
              <input id={key} type="number" inputMode="numeric" min={min} step={step} value={typed[key]} placeholder={AREAS[selected][key]}
                onChange={(e) => onType({ ...typed, [key]: e.target.value })} />
            </label>
          ))}
        </div>
        <p className="small mute" style={{ marginTop: 8 }}>
          Type over these to test a real listing. Picking an area puts its typical numbers back. Blank boxes, or numbers outside a normal range (price $50,000 to $2 million, rent up to $20,000, fee up to $10,000), use the typical number.
        </p>
        <div className="figs rise">
          {figures.map(([label, value, format, negative]) => (
            <div key={label}><div className={negative ? "num neg" : "num"}><Ticker value={value} format={format} /></div><span>{label}</span></div>
          ))}
        </div>
        <div className="two rise">
          <div>
            <h3>Where the money goes each month</h3>
            <div className="bars">
              {bars.map(([label, value, hot]) => (
                <div key={label}>
                  <span>{label}</span>
                  <span><b className={hot ? "h" : ""} style={{ width: `${(value / longest) * 100}%` }} /></span>
                  <span><Ticker value={value} format={money} /></span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3>What it would take to break even</h3>
            <ul className="be">
              {breakEven.map(([label, value]) => <li key={label}><span>{label}</span><strong>{value}</strong></li>)}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
