import { useEffect, useMemo, useRef, useState } from "react";
import { createScene } from "../lib/condoScene.js";
import { analyse } from "../lib/finance.js";
import { money, percent } from "../lib/format.js";
import { filled, Ticker, Words } from "./Motion.jsx";

const PARTS = {
  rent: ["Rent", "#e9f3f6", "What a tenant pays you each month."],
  interest: ["Mortgage interest", "#2f86a8", "The bank's charge for lending to you. You never get this back."],
  principal: ["Loan paydown", "#62b6cf", "This pays off the loan itself. It costs you cash now, but you own more of the condo."],
  fee: ["Condo fee", "#f2b84b", "Paid to the building for shared costs such as maintenance and its repair fund."],
  tax: ["Property tax", "#e08a4f", "Paid to the city. The app estimates it from the price and the local tax rate."],
  other: ["Repairs, insurance", "#c9b48f", "An allowance for fixing things inside the unit and insuring it."],
  vacancy: ["Empty time", "#a79bd0", "Rent you miss between tenants, spread over the year."],
  management: ["Manager", "#7fc6a4", "A company that finds tenants and handles calls, paid a share of the rent."],
};
const COSTS = ["interest", "principal", "fee", "tax", "other", "vacancy", "management"];

const CONTROLS = {
  rent: { label: "Rent a month", step: 25, show: money },
  rate: { label: "Mortgage rate", min: 0.5, max: 8, step: 0.01, show: (v) => `${v.toFixed(2)}%` },
  down: { label: "Down payment", min: 20, max: 100, step: 1, show: (v) => `${v}%` },
  other: { label: "Repairs and insurance", min: 0, max: 400, step: 5, show: (v) => `${money(v)} a month` },
  vacancy: { label: "Share of the year it sits empty", min: 0, max: 15, step: 1, show: (v) => `${v}%` },
};

// upTo: how many costs are standing. look: camera turn, height and distance.
const STEPS = [
  { name: "Rent", title: "A tenant pays you rent", active: ["rent"], upTo: 0, controls: ["rent"], look: [-0.5, 6, 17],
    text: ({ r }) => `This building is one month of rent, ${money(r.rent)}. Height is money here: taller means more dollars. Drag to look around it.` },
  { name: "Mortgage", title: "The bank gets paid first", active: ["interest", "principal"], upTo: 2, controls: ["rate", "down"], look: [0.35, 6.5, 18],
    text: ({ r, price, down }) => down === 100 ? "You paid the full price, so there is no loan and no mortgage payment." : `You borrowed ${money(price * (1 - down / 100))}. This month ${money(r.interest)} is interest, and ${money(r.principal)} pays down the loan.` },
  { name: "Condo fee", title: "Then the building charges its fee", active: ["fee"], upTo: 3, controls: [], look: [-0.15, 8, 18],
    text: ({ fee }) => `${money(fee)} a month goes to shared costs. You pay it whether or not the unit is rented, and you cannot shop around for a better one.` },
  { name: "Tax, repairs", title: "Add the city and repairs", active: ["tax", "other"], upTo: 5, controls: ["other"], look: [0.55, 9, 18.5],
    text: ({ r, other }) => `Property tax is about ${money(r.tax)} a month. The app also sets aside ${money(other)} for repairs and insurance.` },
  { name: "Empty time", title: "Some weeks nobody is paying", active: ["vacancy", "management"], upTo: 7, controls: ["vacancy"], look: [-0.45, 9.5, 18.5],
    text: ({ r, vacancy }) => `Tenants move out. Allowing for ${vacancy}% of the year empty costs ${money(r.vacancy)} a month on average.` },
  { name: "Run a month", title: "Now switch it on", active: [], upTo: 7, controls: [], look: [0.1, 7, 19.5], run: true,
    text: ({ r }) => r.cashFlow < 0 ? `The costs reach ${money(r.totalCost)}, higher than the rent. The pink part is ${money(-r.cashFlow)} that has to come from you.` : `The costs reach ${money(r.totalCost)}, and the rent covers all of it.` },
  { name: "Your turn", title: "Can you make it break even?", active: [], upTo: 7, controls: ["down", "rate", "rent"], look: [-0.2, 7.5, 19.5], run: true, game: true,
    text: () => "Move the sliders until the pink part is gone. There is more than one way to do it." },
];

const start = (condo, settings) => ({ rent: Math.round(condo.rent * (1 + settings.rentChange / 100)), rate: settings.rate, down: settings.down, other: settings.other, vacancy: settings.vacancy });

export default function Lesson({ condo, settings, onApply }) {
  const [step, setStep] = useState(0);
  const [mine, setMine] = useState(() => start(condo, settings));
  const [picked, setPicked] = useState(null);
  const [month, setMonth] = useState(null);
  const [hint, setHint] = useState(-1);
  const [failed, setFailed] = useState(false);
  const host = useRef(null);
  const scene = useRef(null);
  const labels = useRef({});

  // The lesson keeps its own numbers, so playing with it does not change the rest of the page.
  const source = JSON.stringify([condo.name, condo.price, condo.fee, condo.taxRate, condo.rent, settings]);
  const [from, setFrom] = useState(source);
  if (from !== source) {
    setFrom(source);
    setMine(start(condo, settings));
    setMonth(null);
  }

  const deal = { ...settings, ...mine, rentChange: 0 };
  const r = analyse({ ...condo, rent: mine.rent }, deal);
  const now = STEPS[step];
  const values = { rent: r.rent, interest: r.interest, principal: r.principal, fee: condo.fee, tax: r.tax, other: mine.other, vacancy: r.vacancy, management: r.management };
  const changed = JSON.stringify(mine) !== JSON.stringify(start(condo, settings));
  const works = r.cashFlow >= -0.5;
  const told = { r, price: condo.price, fee: condo.fee, ...mine };

  const model = useMemo(() => ({
    rent: r.rent, total: r.totalCost, showGap: Boolean(now.run),
    costs: COSTS.map((id, i) => ({ id, color: PARTS[id][1], value: Math.max(0, values[id]), shown: i < now.upTo })),
    active: picked ? [picked] : now.active,
  }), [step, picked, source, JSON.stringify(mine)]);
  const latest = useRef(model);
  latest.current = model;

  useEffect(() => {
    const begin = () => {
      try {
        scene.current = createScene(host.current, { onPick: (id) => setPicked((old) => (old === id ? null : id)), label: (id) => labels.current[id] });
        scene.current.update(latest.current);
        scene.current.look(...STEPS[0].look);
      } catch { setFailed(true); }
    };
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      begin();
    }, { rootMargin: "400px" });
    watch.observe(host.current);
    return () => { watch.disconnect(); scene.current?.destroy(); scene.current = null; };
  }, []);
  useEffect(() => { scene.current?.update(model); }, [model]);

  const go = (i) => {
    setStep(i);
    setPicked(null);
    setMonth(null);
    setHint(-1);
    scene.current?.look(...STEPS[i].look);
  };
  const change = (key, value) => { setMine({ ...mine, [key]: value }); setMonth(null); };
  const range = (key) => key === "rent" ? { min: Math.max(0, Math.round((condo.rent * 0.5) / 25) * 25), max: Math.max(100, Math.round((condo.rent * 2) / 25) * 25) } : CONTROLS[key];
  const hints = [
    r.needDown != null && r.needDown <= 1 && `With this rent and rate, ${percent(r.needDown, 0)} down would do it.`,
    `With this loan, the rent would need to be ${money(r.needRent)}.`,
    r.needRate != null && r.needRate >= 0.5 && r.needRate < 39 && `With this rent and down payment, the rate would need to be ${r.needRate.toFixed(2)}%.`,
  ].filter(Boolean);
  const part = picked && PARTS[picked];

  return (
    <section className="band lesson" id="build">
      <div className="in">
        <h2><Words>Take a condo apart</Words></h2>
        <p className="intro">Build one month of owning {condo.name}, one cost at a time. Then switch it on and see where the money goes.</p>
        <ol className="steps" aria-label="Lesson steps">
          {STEPS.map((s, i) => <li key={s.name}><button aria-current={i === step ? "step" : undefined} className={i < step ? "done" : ""} onClick={() => go(i)}><i>{i + 1}</i>{s.name}</button></li>)}
        </ol>
        <div className="bench rise">
          <div className="stage" ref={host}>
            {Object.keys(PARTS).filter((id) => id !== "rent").map((id) => (
              <button key={id} ref={(e) => { labels.current[id] = e; }} className={`tag${picked === id ? " on" : ""}`} style={{ "--c": PARTS[id][1], visibility: "hidden" }} onClick={() => setPicked(picked === id ? null : id)}>
                {PARTS[id][0]} <b>{money(values[id])}</b>
              </button>
            ))}
            <button ref={(e) => { labels.current.rent = e; }} className="tag mid" style={{ "--c": PARTS.rent[1], visibility: "hidden" }} onClick={() => setPicked(picked === "rent" ? null : "rent")}>Rent <b>{money(r.rent)}</b></button>
            <span ref={(e) => { labels.current.you = e; }} className="tag mid you" style={{ "--c": "#ff2e7e", visibility: "hidden" }}>You</span>
            {failed && <p className="mapnote">Your browser could not show the 3D model. The steps and numbers beside it still work.</p>}
            {month && (
              <p className="meter" role="status">
                {month.done
                  ? (month.kept > 0.5 ? `Month over. ${money(month.kept)} is left for you.` : month.youPaid > 0.5 ? `Month over. You paid ${money(month.youPaid)} yourself.` : "Month over. Rent covered everything.")
                  : <>Rent left <b>{money(Math.max(0, month.rentLeft))}</b>{month.youPaid > 0 && <> You have added <b>{money(month.youPaid)}</b></>}</>}
              </p>
            )}
          </div>
          <div className="guide">
            <span className="count">Step {step + 1} of {STEPS.length}</span>
            <h3>{part ? part[0] : now.title}</h3>
            <p>{part ? <>{part[2]} Here it is <strong>{money(values[picked])}</strong> a month.</> : now.text(told)}</p>
            {part && <button className="link" onClick={() => setPicked(null)}>Back to the step</button>}

            {!part && now.controls.map((key) => {
              const { label, step: by, show } = CONTROLS[key];
              const { min, max } = range(key);
              return (
                <label key={key} className="dial">{label} <output>{show(mine[key])}</output>
                  <input type="range" min={min} max={max} step={by} value={mine[key]} style={filled(Math.min(max, Math.max(min, mine[key])), min, max)} aria-valuetext={show(mine[key])} onChange={(e) => change(key, +e.target.value)} />
                </label>
              );
            })}

            {now.run && !part && (
              <>
                <div className={works ? "result good" : "result"}>
                  <Ticker value={r.cashFlow} format={money} />
                  <span>{works ? (now.game ? "You did it. Rent covers every cost." : "left over each month") : "short every month"}</span>
                </div>
                <button className="btn hotbtn" onClick={() => scene.current?.run(setMonth)} disabled={failed}>{month && !month.done ? "Start the month again" : "Run a month"}</button>
                {month && <p className="small mute">Each coin is up to {money(month.worth)}. Gold comes from rent, pink comes from you.</p>}
              </>
            )}
            {now.game && !part && (
              <>
                {hint >= 0 && !works && <p className="small" role="status">{hints[hint % hints.length]}</p>}
                <div className="row">
                  {!works && <button className="btn" onClick={() => setHint(hint + 1)}>{hint < 0 ? "Give me a hint" : "Another hint"}</button>}
                  {changed && <button className="btn" onClick={() => onApply(mine)}>Use these numbers on the page</button>}
                </div>
              </>
            )}
            <div className="row turn">
              <button className="btn" onClick={() => go(step - 1)} disabled={step === 0}>Back</button>
              {step < STEPS.length - 1 ? <button className="btn hotbtn" onClick={() => go(step + 1)}>Next: {STEPS[step + 1].name}</button> : <button className="btn" onClick={() => { setMine(start(condo, settings)); go(0); }}>Start over</button>}
            </div>
          </div>
        </div>
        <p className="small mute" style={{ marginTop: 14 }}>Drag to turn the model, and select any floor to learn what it is. Both buildings share one scale, so their heights compare fairly. The trees and small buildings are decoration.</p>
      </div>
    </section>
  );
}
