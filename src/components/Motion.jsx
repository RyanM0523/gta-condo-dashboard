import { useLayoutEffect, useRef, useState } from "react";
import { calm, gsap } from "../lib/motion.js";

// A heading split into words, each in its own mask, so they can slide up into place.
export function Words({ children }) {
  return children.split(" ").map((word, i) => <span key={i} className="word"><span>{word}</span>{" "}</span>);
}

// A number that counts to its new value. It always lands on the exact figure.
export function Ticker({ value, format }) {
  const box = useRef(null);
  const shown = useRef(value);
  const first = useRef(format(value));
  const latest = useRef(format);
  latest.current = format;
  useLayoutEffect(() => {
    const write = () => { box.current.textContent = latest.current(shown.current); };
    if (calm() || !Number.isFinite(value) || !Number.isFinite(shown.current)) {
      shown.current = value;
      write();
      return;
    }
    const state = { v: shown.current };
    const tween = gsap.to(state, {
      v: value, duration: 0.7, ease: "power3.out",
      onUpdate: () => { shown.current = state.v; write(); },
      onComplete: () => { shown.current = value; write(); },
    });
    return () => tween.kill();
  }, [value]);
  return <span ref={box}>{first.current}</span>;
}

// Buttons in a row with a highlight that slides to the chosen one.
export function Segmented({ label, options, value, onChange }) {
  const row = useRef(null);
  const [thumb, setThumb] = useState(null);
  useLayoutEffect(() => {
    const place = () => {
      const button = row.current?.querySelectorAll("button")[value];
      if (button) setThumb({ width: button.offsetWidth, transform: `translateX(${button.offsetLeft}px)` });
    };
    place();
    const watch = new ResizeObserver(place);
    [row.current, ...row.current.children].forEach((element) => watch.observe(element));
    return () => watch.disconnect();
  }, [value]);
  return (
    <div className="seg" role="group" aria-label={label} ref={row}>
      <i style={thumb ?? { opacity: 0 }} aria-hidden="true" />
      {options.map((option, i) => <button key={option} aria-pressed={i === value} onClick={() => onChange(i)}>{option}</button>)}
    </div>
  );
}

// How far along a slider is, so its filled part can be drawn.
export const filled = (value, min, max) => ({ "--p": `${((value - min) / (max - min)) * 100}%` });
