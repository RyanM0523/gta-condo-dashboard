import { useRef } from "react";
import { money, percent } from "../lib/format.js";
import { calm, gsap, useGSAP } from "../lib/motion.js";
import { Ticker, Words } from "./Motion.jsx";

const TALLEST = 82; // the tallest tower fills this % of the chart height

// A far-off Toronto, for depth only.
const DISTANT = "M0 200V150H60V120H110V160H150V96H200V140H250V110H262V96H274V110H300V165H350V130H400V84H440V150H480V118H540V170H585V140H620V104H668V92H680V150H716L722 74H718V64H726L730 8L734 64H742V74H738L744 150H780V88H832V60H870V120H900V100H950V150H990V112H1040V78H1080V140H1130V124H1180V160H1230V106H1280V136H1330V92H1376V150H1420V128H1480V164H1530V118H1600V200Z";

function headline(covered, total) {
  if (covered === 0) return "Rent falls short of the monthly cost in all nine GTA condo markets";
  if (covered === total) return "At these settings, rent covers the cost in all nine GTA condo markets";
  return `At these settings, rent covers the cost in ${covered} of nine GTA condo markets`;
}

export default function Skyline({ results, rate, selected, onSelect }) {
  const top = useRef(null);
  const byCash = [...results].sort((a, b) => b.r.cashFlow - a.r.cashFlow);
  const best = byCash[0];
  const worst = byCash[byCash.length - 1];
  const topCap = [...results].sort((a, b) => b.r.capRate - a.r.capRate)[0];
  const coverage = results.reduce((sum, { r }) => sum + Math.min(1, r.rent / r.totalCost), 0) / results.length;
  const scale = TALLEST / Math.max(...results.map(({ r }) => r.totalCost));

  const figures = [
    ["Average share of cost covered by rent", "All nine areas", coverage, (v) => percent(v, 0)],
    ["Best monthly cash flow", best.area.name, best.r.cashFlow, money],
    ["Weakest monthly cash flow", worst.area.name, worst.r.cashFlow, money],
    ["Highest cap rate", `${topCap.area.name}, against a ${rate.toFixed(2)}% mortgage`, topCap.r.capRate, (v) => percent(v)],
  ];

  useGSAP((_, contextSafe) => {
    if (calm()) return;
    // On load: the headline slides in while the towers rise out of the ground.
    gsap.timeline({ defaults: { ease: "power4.out" } })
      .from("h1 .word > span", { yPercent: 115, duration: 1, stagger: 0.045 })
      .from(".lead p, .kf > div, .key", { y: 26, opacity: 0, duration: 0.8, stagger: 0.06, clearProps: "all" }, 0.35)
      .from(".bld", { yPercent: 104, duration: 1.5, ease: "expo.out", stagger: 0.07 }, 0.25)
      .from(".far", { opacity: 0, duration: 1.4, ease: "none" }, 0.3);
    // On scroll: day turns to dusk, the windows light up and the distance drifts.
    const scrollTrigger = { trigger: top.current, start: "top top", end: "bottom 40%", scrub: 0.5 };
    gsap.fromTo(top.current, { "--dusk": 0 }, { "--dusk": 1, ease: "none", scrollTrigger });
    gsap.to(".far", { y: 60, ease: "none", scrollTrigger });

    if (!matchMedia("(hover: hover)").matches) return;
    const drift = gsap.quickTo(".far path", "x", { duration: 1.2, ease: "power3" });
    const move = contextSafe((e) => drift((0.5 - e.clientX / innerWidth) * 40));
    const area = top.current;
    area.addEventListener("pointermove", move);
    return () => area.removeEventListener("pointermove", move);
  }, { scope: top });

  return (
    <header className="band top" id="skyline" ref={top}>
      <div className="far" aria-hidden="true"><svg viewBox="0 0 1600 200" preserveAspectRatio="xMidYMax slice"><path d={DISTANT} /></svg></div>
      <div className="in">
        <div className="lead">
          <div>
            <h1><Words>{headline(results.filter(({ r }) => r.cashFlow >= 0).length, results.length)}</Words></h1>
            <p>Each tower is what a typical condo costs to own per month. The dark floors are paid by rent, the pink floors come out of your pocket.</p>
          </div>
          <dl className="kf">
            {figures.map(([label, note, value, format]) => (
              <div key={label}><dt>{label}<span>{note}</span></dt><dd><Ticker value={value} format={format} /></dd></div>
            ))}
          </dl>
        </div>
        <div className="key">
          <span className="c" style={{ "--c": "var(--tower)" }}>Covered by rent</span>
          <span className="c" style={{ "--c": "var(--hot)" }}>Monthly shortfall</span>
          <span className="mute">Select a tower to open it below. <span className="swipe">Swipe sideways to see all nine. </span>Roof outlines, lit windows and the distant city are decoration, not dollars.</span>
        </div>
        <div className="scroll">
          <div className="sky">
            {results.map(({ area, r }, i) => {
              const gap = Math.max(0, -r.cashFlow);
              const positive = r.cashFlow >= 0;
              return (
                <button key={area.name} aria-pressed={i === selected} aria-label={`${area.name}: cash flow ${money(r.cashFlow)} a month, cost ${money(r.totalCost)} a month`} onClick={() => onSelect(i)}>
                  <span className="lot">
                    <span className="bld">
                      <span className={positive ? "val up" : "val"}>{positive && "+"}<Ticker value={r.cashFlow} format={money} /></span>
                      <svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d={area.roof} /></svg>
                      <i className="gap" style={{ height: `${gap * scale}%` }} />
                      <i className="paid" style={{ height: `${Math.max(0, r.totalCost - gap) * scale}%` }} />
                    </span>
                  </span>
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
