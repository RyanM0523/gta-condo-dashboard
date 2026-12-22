import { money, percent } from "../lib/format.js";

const TALLEST = 70; // the tallest tower fills this % of the chart height

function headline(covered, total) {
  if (covered === 0) return "Rent falls short of the monthly cost in all nine GTA condo markets";
  if (covered === total) return "At these settings, rent covers the cost in all nine GTA condo markets";
  return `At these settings, rent covers the cost in ${covered} of nine GTA condo markets`;
}

export default function Skyline({ results, rate, selected, onSelect }) {
  const byCash = [...results].sort((a, b) => b.r.cashFlow - a.r.cashFlow);
  const best = byCash[0];
  const worst = byCash[byCash.length - 1];
  const topCap = [...results].sort((a, b) => b.r.capRate - a.r.capRate)[0];
  const coverage = results.reduce((sum, { r }) => sum + Math.min(1, r.rent / r.totalCost), 0) / results.length;
  const scale = TALLEST / Math.max(...results.map(({ r }) => r.totalCost));

  const figures = [
    ["Average share of cost covered by rent", "All nine areas", percent(coverage, 0)],
    ["Best monthly cash flow", best.area.name, money(best.r.cashFlow)],
    ["Weakest monthly cash flow", worst.area.name, money(worst.r.cashFlow)],
    ["Highest cap rate", `${topCap.area.name}, against a ${rate.toFixed(2)}% mortgage`, percent(topCap.r.capRate)],
  ];

  return (
    <header className="band top" id="skyline">
      <div className="in">
        <div className="lead">
          <div>
            <h1>{headline(results.filter(({ r }) => r.cashFlow >= 0).length, results.length)}</h1>
            <p>Each tower is what a typical condo costs to own per month. The dark floors are paid by rent, the pink floors come out of your pocket.</p>
          </div>
          <dl className="kf">
            {figures.map(([label, note, value]) => (
              <div key={label}><dt>{label}<span>{note}</span></dt><dd>{value}</dd></div>
            ))}
          </dl>
        </div>
        <div className="key">
          <span className="c" style={{ "--c": "var(--tower)" }}>Covered by rent</span>
          <span className="c" style={{ "--c": "var(--hot)" }}>Monthly shortfall</span>
          <span className="mute">Select a tower to open it below. On a phone, swipe sideways to see all nine. Roof outlines are decoration, not dollars.</span>
        </div>
        <div className="scroll">
          <div className="sky">
            {results.map(({ area, r }, i) => {
              const gap = Math.max(0, -r.cashFlow);
              const positive = r.cashFlow >= 0;
              return (
                <button key={area.name} aria-pressed={i === selected} aria-label={`${area.name}: cash flow ${money(r.cashFlow)} a month, cost ${money(r.totalCost)} a month`} onClick={() => onSelect(i)}>
                  <span className={positive ? "val up" : "val"}>{positive && "+"}{money(r.cashFlow)}</span>
                  <svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d={area.roof} /></svg>
                  <i className="gap" style={{ height: `${gap * scale}%` }} />
                  <i className="paid" style={{ height: `${Math.max(0, r.totalCost - gap) * scale}%` }} />
                  <span className="nm">{area.short}<span>{money(r.totalCost)} cost</span></span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
