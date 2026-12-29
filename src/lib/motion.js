import { useEffect, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);
export { gsap, ScrollTrigger, useGSAP };

// People who ask their device for less motion get the finished page with no movement.
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis;
export function startSmoothScroll() {
  if (calm()) return () => {};
  lenis = new Lenis({ lerp: 0.12, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time) => lenis?.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
    lenis = undefined;
  };
}

export function scrollToId(id) {
  const element = document.getElementById(id);
  if (lenis) lenis.scrollTo(element, { duration: 1.3 });
  else element.scrollIntoView();
}

// Glides a list of numbers to their new values, for charts.
export function useFlow(target) {
  const [now, setNow] = useState(target);
  const current = useRef(target);
  const key = target.join();
  useEffect(() => {
    const from = current.current;
    const show = (list) => { current.current = list; setNow(list); };
    if (calm() || from.length !== target.length) return show(target);
    if (from.join() === key) return;
    const step = gsap.utils.interpolate(from, target);
    const state = { t: 0 };
    // interpolate reuses one array, so copy it for React.
    const tween = gsap.to(state, { t: 1, duration: 0.6, ease: "power3.out", onUpdate: () => show([...step(state.t)]) });
    return () => tween.kill();
  }, [key]);
  return now.length === target.length ? now : target;
}
