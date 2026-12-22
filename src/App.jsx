import { useMemo, useState } from "react";
import { AREAS, DEFAULTS } from "./data/areas.js";
import { analyse } from "./lib/finance.js";
import NavBar from "./components/NavBar.jsx";
import Skyline from "./components/Skyline.jsx";
import AreaMap from "./components/AreaMap.jsx";
import Assumptions from "./components/Assumptions.jsx";
import CondoDetail from "./components/CondoDetail.jsx";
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

  const results = useMemo(() => AREAS.map((area) => ({ area, r: analyse(area, settings) })), [settings]);

  // The selected area, with any numbers typed over it. Blank or out-of-range boxes fall back to typical.
  const condo = { ...AREAS[selected] };
  for (const key of Object.keys(MINIMUM)) {
    if (typed[key] !== "" && +typed[key] >= MINIMUM[key] && +typed[key] <= MAXIMUM[key]) condo[key] = +typed[key];
  }

  const pick = (i) => {
    setSelected(i);
    setTyped(typical(i));
  };
  const openArea = (i) => {
    pick(i);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("area").focus({ preventScroll: true });
    document.getElementById("detail").scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  };

  return (
    <>
      <NavBar />
      <main>
        <Skyline results={results} rate={settings.rate} selected={selected} onSelect={openArea} />
        <AreaMap results={results} selected={selected} onPick={pick} onOpen={openArea} />
        <Assumptions settings={settings} onChange={setSettings} />
        <CondoDetail condo={condo} settings={settings} selected={selected} typed={typed} onPick={pick} onType={setTyped} />
        <RateChart condo={condo} selected={selected} settings={settings} />
        <CompareTable results={results} rate={settings.rate} />
        <Method />
      </main>
    </>
  );
}
