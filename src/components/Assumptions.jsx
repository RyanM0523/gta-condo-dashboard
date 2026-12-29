import { DEFAULTS } from "../data/areas.js";
import { filled, Words } from "./Motion.jsx";

const GROUPS = [
  ["Financing", [
    { key: "rate", label: "Mortgage rate", min: 2, max: 8, step: 0.01, show: (v) => `${v.toFixed(2)}%` },
    { key: "down", label: "Down payment", min: 20, max: 100, step: 1, show: (v) => `${v}%` },
    { key: "amort", label: "Amortization", min: 15, max: 30, step: 5, show: (v) => `${v} years` },
  ]],
  ["Rent", [
    { key: "rentChange", label: "Rent change", min: -20, max: 30, step: 1, show: (v) => `${v > 0 ? "+" : ""}${v}%` },
    { key: "vacancy", label: "Vacancy", min: 0, max: 15, step: 1, show: (v) => `${v}%` },
  ]],
  ["Running costs", [
    { key: "management", label: "Property manager", min: 0, max: 12, step: 1, show: (v) => (v ? `${v}% of rent collected` : "None") },
    { key: "other", label: "Repairs and insurance", min: 0, max: 400, step: 5, show: (v) => `$${v}/mo` },
    { key: "assessed", label: "Assessed value for tax, share of price", min: 40, max: 100, step: 5, show: (v) => `${v}%` },
  ]],
];

export default function Assumptions({ settings, onChange }) {
  return (
    <section className="band white" id="assumptions">
      <div className="in">
        <div className="hd">
          <div>
            <h2><Words>Change the assumptions</Words></h2>
            <p className="mute">Everything on the page updates as you move these.</p>
          </div>
          <button className="btn" onClick={() => onChange(DEFAULTS)}>Reset assumptions</button>
        </div>
        <div className="ctl rise">
          {GROUPS.map(([title, sliders]) => (
            <fieldset key={title}>
              <legend>{title}</legend>
              {sliders.map(({ key, label, min, max, step, show }) => (
                <label key={key} htmlFor={key}>
                  {label} <output>{show(settings[key])}</output>
                  <input type="range" style={filled(settings[key], min, max)} id={key} min={min} max={max} step={step} value={settings[key]} aria-valuetext={show(settings[key])}
                    onChange={(e) => onChange({ ...settings, [key]: +e.target.value })} />
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      </div>
    </section>
  );
}
