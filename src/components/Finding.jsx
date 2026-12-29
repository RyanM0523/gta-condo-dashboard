import { useRef } from "react";
import { money } from "../lib/format.js";
import { calm, gsap, useGSAP } from "../lib/motion.js";

// The main finding, in words that light up as you scroll. Averages of the nine areas at the current settings.
export default function Finding({ results }) {
  const box = useRef(null);
  const average = (pick) => results.reduce((sum, { r }) => sum + pick(r), 0) / results.length;
  const gap = -average((r) => r.cashFlow);
  const text = [
    `Across these nine areas, a typical condo costs ${money(average((r) => r.totalCost))} a month to own. Rent brings in ${money(average((r) => r.rent))}.`,
    gap > 0.5 ? `The other ${money(gap)} comes from you.` : `That leaves you ${money(-gap)} ahead.`,
  ];

  useGSAP(() => {
    if (calm()) return;
    gsap.fromTo("span", { opacity: 0.16 }, {
      opacity: 1, stagger: 0.1, ease: "none",
      scrollTrigger: { trigger: box.current, start: "top 78%", end: "bottom 45%", scrub: 0.6 },
    });
  }, { scope: box, dependencies: [text.join(" ").split(" ").length] });

  return (
    <section className="finding">
      <p ref={box} className="in">
        {text.map((part, p) => part.split(" ").map((word, i) => <span key={`${p}-${i}`} className={p ? "yours" : ""}>{word} </span>))}
      </p>
    </section>
  );
}
