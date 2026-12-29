import { useEffect, useRef, useState } from "react";
import { AREAS } from "../data/areas.js";
import { analyse } from "../lib/finance.js";
import { money } from "../lib/format.js";
import { calm, gsap, useFlow, useGSAP } from "../lib/motion.js";
import { Words } from "./Motion.jsx";

const HEIGHT = 360;
const PAD = { left: 62, right: 14, top: 14, bottom: 44 };
const RATES = Array.from({ length: 25 }, (_, i) => 2 + i * 0.25);
const STEPS = [100, 250, 500, 1000, 2500, 5000, 10000, 50000];

function summary(condo, settings) {
  if (settings.down === 100) return "With no mortgage, rates make no difference.";
  const now = analyse(condo, settings);
  const extra = now.cashFlow - analyse(condo, { ...settings, rate: settings.rate + 1 }).cashFlow;
  let even = "";
  if (now.needRate == null) even = "No positive rate makes it break even. ";
  else if (now.needRate < 39) even = `It breaks even at ${now.needRate.toFixed(2)}%. `;
  return `For ${condo.name}, one extra point on the rate costs ${money(extra)} a month. ${even}Grey lines are the other eight areas.`;
}

export default function RateChart({ condo, selected, settings }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(900);
  useEffect(() => {
    const observer = new ResizeObserver(() => ref.current && setWidth(ref.current.clientWidth));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const lineFor = (c) => RATES.map((rate) => analyse(c, { ...settings, rate }).cashFlow);
  const others = AREAS.filter((_, i) => i !== selected).map(lineFor);
  const main = lineFor(condo);

  const values = [0, ...others.flat(), ...main];
  const span = Math.max(...values) - Math.min(...values);
  const step = STEPS.find((n) => span / n <= 7) ?? 100000;
  const low = Math.floor(Math.min(...values) / step) * step;
  const high = Math.max(low + step, Math.ceil(Math.max(...values) / step) * step);
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => low + i * step);

  // The scale and the pink line glide to new values. Labels always show the true figures.
  const flow = useFlow([low, high, settings.rate, analyse(condo, settings).cashFlow, ...main]);
  const [flowLow, flowHigh, flowRate, flowCash] = flow;
  const flowMain = flow.slice(4);

  const right = width - PAD.right;
  const bottom = HEIGHT - PAD.bottom;
  const x = (rate) => PAD.left + ((rate - 2) / 6) * (right - PAD.left);
  const y = (value) => PAD.top + ((flowHigh - value) / (flowHigh - flowLow)) * (bottom - PAD.top);
  const points = (line) => line.map((v, i) => `${x(RATES[i])},${y(v)}`).join(" ");

  // Point at the chart to read any rate.
  const [probe, setProbe] = useState(null);
  const look = (e) => {
    const across = (e.clientX - ref.current.getBoundingClientRect().left - PAD.left) / (right - PAD.left);
    setProbe(across < 0 || across > 1 ? null : Math.round((2 + across * 6) * 20) / 20);
  };
  const probeCash = probe != null ? analyse(condo, { ...settings, rate: probe }).cashFlow : 0;

  useGSAP(() => {
    if (calm()) return;
    gsap.from(".mainline", { strokeDasharray: "0 1", duration: 1.6, ease: "power2.inOut", clearProps: "strokeDasharray", scrollTrigger: { trigger: ref.current, start: "top 75%", once: true } });
  }, { scope: ref });

  return (
    <section className="band white" id="stress-test">
      <div className="in">
        <h2><Words>Mortgage rate stress test</Words></h2>
        <p style={{ marginTop: 10 }}>{summary(condo, settings)}</p>
        <svg ref={ref} className="chart" role="img" onPointerMove={look} onPointerLeave={() => setProbe(null)} aria-label="Monthly cash flow at mortgage rates from 2 to 8 percent, with the selected condo in pink and the other areas in the background">
          {ticks.map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={right} y1={y(v)} y2={y(v)} stroke={v ? "var(--soft)" : "var(--ink)"} strokeWidth={v ? 1 : 2} />
              <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end">{money(v)}</text>
            </g>
          ))}
          {[2, 3, 4, 5, 6, 7, 8].map((rate) => <text key={rate} x={x(rate)} y={HEIGHT - 22} textAnchor="middle">{rate}%</text>)}
          <text x={(PAD.left + right) / 2} y={HEIGHT - 3} textAnchor="middle">Mortgage rate</text>
          {others.map((line, i) => <polyline key={i} fill="none" stroke="var(--mute)" strokeOpacity=".45" strokeWidth="1.5" points={points(line)} />)}
          <polyline fill="none" stroke="var(--hot)" strokeWidth="4" pathLength="1" className="mainline" points={points(flowMain)} />
          <line x1={x(flowRate)} x2={x(flowRate)} y1={PAD.top} y2={bottom} stroke="var(--ink)" strokeDasharray="4 4" />
          <circle cx={x(flowRate)} cy={y(flowCash)} r="7" fill="var(--hot)" stroke="var(--panel)" strokeWidth="2" />
          {probe != null && (
            <g className="probe">
              <line x1={x(probe)} x2={x(probe)} y1={PAD.top} y2={bottom} />
              <circle cx={x(probe)} cy={y(probeCash)} r="6" />
              <text x={x(probe) + (probe > 6 ? -12 : 12)} y={Math.max(PAD.top + 14, y(probeCash) - 14)} textAnchor={probe > 6 ? "end" : "start"}>{probe.toFixed(2)}%: {money(probeCash)} a month</text>
            </g>
          )}
        </svg>
      </div>
    </section>
  );
}
