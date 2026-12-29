import { useLayoutEffect, useRef, useState } from "react";
import { money, percent } from "../lib/format.js";
import { calm, gsap } from "../lib/motion.js";
import { Words } from "./Motion.jsx";

// good: which end of the column is better for an investor
const COLUMNS = [
  { label: "Area", value: ({ area }) => area.name, show: (v) => v },
  { label: "Price", value: ({ area }) => area.price, show: money },
  { label: "Rent", value: ({ r }) => r.rent, show: money },
  { label: "Gross yield", value: ({ r }) => r.grossYield, show: (v) => percent(v), good: "high" },
  { label: "Cap rate", value: ({ r }) => r.capRate, show: (v) => percent(v), good: "high" },
  { label: "Cash flow / mo", value: ({ r }) => r.cashFlow, show: money, good: "high" },
  { label: "Cash-on-cash", value: ({ r }) => r.cashOnCash, show: (v) => percent(v), good: "high" },
  { label: "Break-even down", value: ({ r }) => r.needDown ?? 9, show: (v) => (v === 9 ? "None" : percent(v, 0)), good: "low" },
  { label: "Cash to close", value: ({ r }) => r.cashToClose, show: money, good: "low" },
];

function mark(column, row, rows) {
  if (!column.good) return "";
  const all = rows.map(column.value);
  const high = Math.max(...all);
  const low = Math.min(...all);
  const v = column.value(row);
  if (high === low) return "";
  if (v === (column.good === "high" ? high : low)) return "best";
  return v === (column.good === "high" ? low : high) ? "worst" : "";
}

export default function CompareTable({ results, rate }) {
  const [sort, setSort] = useState({ column: 5, direction: -1 });
  const [status, setStatus] = useState("");

  const key = COLUMNS[sort.column].value;
  const rows = [...results].sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : 0) * sort.direction);
  // Rows slide to their new places when the order changes.
  const body = useRef(null);
  const before = useRef(new Map());
  const order = rows.map((row) => row.area.name).join();
  useLayoutEffect(() => {
    const lines = [...body.current.children];
    gsap.killTweensOf(lines);
    gsap.set(lines, { clearProps: "transform" });
    lines.forEach((line) => {
      const was = before.current.get(line.dataset.area);
      if (!calm() && was != null && was !== line.offsetTop) gsap.from(line, { y: was - line.offsetTop, duration: 0.7, ease: "power3.inOut", clearProps: "transform" });
    });
    before.current = new Map(lines.map((line) => [line.dataset.area, line.offsetTop]));
  }, [order]);

  const byCap = [...results].sort((a, b) => b.r.capRate - a.r.capRate);
  const top = byCap[0];
  const last = byCap[byCap.length - 1];

  const sortBy = (column) =>
    setSort((s) => ({ column, direction: s.column === column ? -s.direction : column ? -1 : 1 }));

  const copy = async () => {
    const lines = [COLUMNS.map((c) => c.label), ...rows.map((row) => COLUMNS.map((c) => c.show(c.value(row)).replace("−", "-")))];
    try {
      await navigator.clipboard.writeText(lines.map((l) => l.join("\t")).join("\n"));
      setStatus("Copied. Paste it into a blank sheet.");
    } catch {
      setStatus("Copying was blocked by the browser.");
    }
  };

  return (
    <section className="band" id="compare">
      <div className="in">
        <h2><Words>All nine areas compared</Words></h2>
        <p style={{ marginTop: 10 }}>
          {top.area.name} has the highest cap rate at {percent(top.r.capRate)}, and {last.area.name} the lowest at {percent(last.r.capRate)}. The mortgage rate is {rate.toFixed(2)}%
          {top.r.capRate * 100 < rate ? ", higher than the rental return on any of these condos before price growth." : "."}
        </p>
        <div className="tk"><span className="best">Best in column</span><span className="worst">Worst in column</span></div>
        <div className="scroll">
          <table className="compare">
            <thead>
              <tr>
                {COLUMNS.map((c, i) => (
                  <th key={c.label} aria-sort={i === sort.column ? (sort.direction < 0 ? "descending" : "ascending") : undefined}>
                    <button onClick={() => sortBy(i)}>{c.label}</button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody ref={body}>
              {rows.map((row) => (
                <tr key={row.area.name} data-area={row.area.name}>
                  {COLUMNS.map((c) => {
                    const m = mark(c, row, rows);
                    return <td key={c.label} className={m}>{c.show(c.value(row))}{m && <span className="sr"> {m} in column</span>}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="row"><button className="btn" onClick={copy}>Copy table for Excel</button><span className="small mute" role="status">{status}</span></div>
      </div>
    </section>
  );
}
