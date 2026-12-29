import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "../lib/motion.js";

const LINKS = [["skyline", "Skyline"], ["build", "3D lesson"], ["map", "Map"], ["listings", "Listings"], ["assumptions", "Assumptions"], ["detail", "One condo"], ["stress-test", "Rate test"], ["compare", "Compare"], ["method", "Method"]];

export default function NavBar() {
  const nav = useRef(null);
  const [here, setHere] = useState("skyline");
  const [mark, setMark] = useState({ opacity: 0 });

  useEffect(() => {
    const triggers = LINKS.map(([id], i) => ScrollTrigger.create({
      trigger: `#${id}`, start: "top 45%", endTrigger: LINKS[i + 1] ? `#${LINKS[i + 1][0]}` : undefined, end: LINKS[i + 1] ? "top 45%" : "max",
      onToggle: (self) => self.isActive && setHere(id),
    }));
    return () => triggers.forEach((t) => t.kill());
  }, []);

  useEffect(() => {
    const place = () => {
      const link = nav.current?.querySelector(`[href="#${here}"]`);
      if (!link) return;
      setMark({ width: link.offsetWidth, transform: `translateX(${link.offsetLeft}px)` });
      // On a phone the menu scrolls sideways, so keep the current link in view.
      nav.current.scrollTo({ left: link.offsetLeft - nav.current.clientWidth / 2 + link.offsetWidth / 2, behavior: "smooth" });
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(nav.current);
    return () => watch.disconnect();
  }, [here]);

  return (
    <div className="bar">
      <b>GTA condo rental analysis</b>
      <nav aria-label="Sections" ref={nav}>
        <i style={mark} aria-hidden="true" />
        {LINKS.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={id === here ? "true" : undefined}>{label}</a>)}
      </nav>
    </div>
  );
}
