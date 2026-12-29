import { useEffect, useMemo, useRef, useState } from "react";
import { AREAS, DEFAULTS } from "./data/areas.js";
import { analyse } from "./lib/finance.js";
import { asCondo, loadListings, saveListings } from "./lib/listing.js";
import { calm, gsap, ScrollTrigger, scrollToId, startSmoothScroll, useGSAP } from "./lib/motion.js";
import Finding from "./components/Finding.jsx";
import NavBar from "./components/NavBar.jsx";
import Skyline from "./components/Skyline.jsx";
import AreaMap from "./components/AreaMap.jsx";
import Assumptions from "./components/Assumptions.jsx";
import CondoDetail from "./components/CondoDetail.jsx";
import Lesson from "./components/Lesson.jsx";
import MyListings from "./components/MyListings.jsx";
import RateChart from "./components/RateChart.jsx";
import CompareTable from "./components/CompareTable.jsx";
import Method from "./components/Method.jsx";

const typical = (i) => ({ price: String(AREAS[i].price), rent: String(AREAS[i].rent), fee: String(AREAS[i].fee) });
const MINIMUM = { price: 50000, rent: 0, fee: 0 };
const MAXIMUM = { price: 2000000, rent: 20000, fee: 10000 };

export default function App() {
  const [settings, setSettings] = useState(DEFAULTS);
  const [selected, setSelected] = useState(AREAS.length - 1);
  const [typed, setTyped] = useState(() => typical(AREAS.length - 1));

  const [listings, setListings] = useState(loadListings);
  const [saved, setSaved] = useState(true);
  const [listing, setListing] = useState(null); // the saved listing open in the breakdown, if any
  const [prefill, setPrefill] = useState(null);

  const results = useMemo(() => AREAS.map((area) => ({ area, r: analyse(area, settings) })), [settings]);

  // The selected area, with any numbers typed over it. Blank or out-of-range boxes fall back to typical.
  const condo = { ...(listing ? asCondo(listing, settings) : AREAS[selected]), price: AREAS[selected].price, rent: AREAS[selected].rent, fee: AREAS[selected].fee };
  for (const key of Object.keys(MINIMUM)) {
    if (typed[key] !== "" && +typed[key] >= MINIMUM[key] && +typed[key] <= MAXIMUM[key]) condo[key] = +typed[key];
  }

  const pick = (i) => {
    setSelected(i);
    setTyped(typical(i));
    setListing(null);
  };
  const showDetail = () => {
    document.getElementById("area").focus({ preventScroll: true });
    scrollToId("detail");
  };
  const openArea = (i) => {
    pick(i);
    showDetail();
  };
  const openListing = (l) => {
    setSelected(l.area);
    setTyped({ price: String(l.price), rent: String(l.rent ?? AREAS[l.area].rent), fee: String(l.fee ?? AREAS[l.area].fee) });
    setListing(l);
    showDetail();
  };
  const keep = (list) => {
    setListings(list);
    setSaved(saveListings(list));
  };
  const removeListing = (id) => {
    keep(listings.filter((l) => l.id !== id));
    if (listing?.id === id) pick(listing.area);
  };
  const applyLesson = ({ rent, ...rest }) => {
    setSettings({ ...settings, ...rest, rate: Math.min(8, Math.max(2, rest.rate)) });
    setTyped({ ...typed, rent: String(Math.round(rent / (1 + settings.rentChange / 100))) });
    scrollToId("detail");
  };
  const addHere = (place) => {
    setPrefill(place);
    scrollToId("listings");
  };

  const page = useRef(null);
  useEffect(startSmoothScroll, []);
  useGSAP(() => {
    // The page grows when a listing is saved or the map panel changes, so measure again.
    let wait;
    const watch = new ResizeObserver(() => {
      clearTimeout(wait);
      wait = setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    watch.observe(page.current);
    if (!calm()) {
      gsap.utils.toArray(".band:not(.top) h2").forEach((h) => gsap.from(h.querySelectorAll(".word > span"), {
        yPercent: 115, duration: 0.9, ease: "power4.out", stagger: 0.05, scrollTrigger: { trigger: h, start: "top 88%", once: true },
      }));
      gsap.utils.toArray(".rise").forEach((block) => gsap.from(block, {
        y: 44, opacity: 0, duration: 0.9, ease: "power3.out", clearProps: "all", scrollTrigger: { trigger: block, start: "top 90%", once: true },
      }));
    }
    return () => { clearTimeout(wait); watch.disconnect(); };
  }, { scope: page });

  return (
    <>
      <NavBar />
      <main ref={page}>
        <Skyline results={results} rate={settings.rate} selected={selected} onSelect={openArea} />
        <Finding results={results} />
        <Lesson condo={condo} settings={settings} onApply={applyLesson} />
        <AreaMap results={results} selected={selected} settings={settings} onPick={pick} onOpen={openArea} listings={listings} onListing={openListing} onAddHere={addHere} />
        <MyListings listings={listings} settings={settings} prefill={prefill} saved={saved} onAdd={(l) => keep([...listings, l])} onRemove={removeListing} onUse={openListing} />
        <Assumptions settings={settings} onChange={setSettings} />
        <CondoDetail condo={condo} settings={settings} selected={selected} typed={typed} listing={listing} onPick={pick} onType={setTyped} />
        <RateChart condo={condo} selected={selected} settings={settings} />
        <CompareTable results={results} rate={settings.rate} />
        <Method />
      </main>
    </>
  );
}
