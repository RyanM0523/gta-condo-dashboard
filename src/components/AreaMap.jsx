import { useEffect, useRef, useState } from "react";
import { LngLatBounds, Map as StreetMap, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import workerCode from "maplibre-gl/dist/maplibre-gl-worker.mjs?raw";
import "maplibre-gl/dist/maplibre-gl.css";
import { AREAS } from "../data/areas.js";
import { OUTLINES } from "../data/outlines.js";
import { money, percent } from "../lib/format.js";

// The worker is packed into the page so the single-file copy in dist still works with a double-click.
setWorkerUrl(URL.createObjectURL(new Blob([workerCode], { type: "text/javascript" })));

const STYLE = "https://tiles.openfreemap.org/styles/liberty";
const METRICS = [
  ["Price", ({ area }) => money(area.price)],
  ["Rent", ({ area }) => money(area.rent)],
  ["Condo fee", ({ area }) => money(area.fee)],
  ["Cash flow", ({ r }) => money(r.cashFlow)],
  ["Cap rate", ({ r }) => percent(r.capRate)],
];

const ALL = AREAS.reduce((box, { at }) => box.extend(at), new LngLatBounds());
const overview = (map) => {
  const small = map.getContainer().clientWidth < 600;
  return { padding: small ? { top: 125, bottom: 70, left: 48, right: 48 } : { top: 80, bottom: 60, left: 80, right: 80 }, pitch: 0, bearing: 0 };
};

const outlines = {
  type: "FeatureCollection",
  features: AREAS.flatMap(({ short }, i) =>
    OUTLINES[short] ? [{ type: "Feature", id: i, properties: {}, geometry: { type: "Polygon", coordinates: [OUTLINES[short]] } }] : []),
};

// Opens REALTOR.ca's own map around the pin. type: 2 = for sale, 3 = for rent.
function listings([lng, lat], type) {
  const view = {
    ZoomLevel: 14, Center: `${lat},${lng}`,
    LatitudeMax: (lat + 0.015).toFixed(5), LongitudeMax: (lng + 0.03).toFixed(5),
    LatitudeMin: (lat - 0.015).toFixed(5), LongitudeMin: (lng - 0.03).toFixed(5),
    PropertyTypeGroupID: 1, TransactionTypeId: type, PropertySearchTypeId: 1, Currency: "CAD",
  };
  return `https://www.realtor.ca/map#${new URLSearchParams(view)}`;
}

export default function AreaMap({ results, selected, onPick, onOpen }) {
  const box = useRef(null);
  const mapRef = useRef(null);
  const pins = useRef([]);
  const act = useRef(null);
  const [metric, setMetric] = useState(0);
  const [status, setStatus] = useState("loading");

  const visit = (i) => {
    onPick(i);
    mapRef.current?.flyTo({ center: AREAS[i].at, zoom: 14.8, pitch: 58, bearing: -18, duration: 2600 });
  };
  act.current = visit;

  // Start the map once it is close to the screen.
  useEffect(() => {
    let map;
    const start = () => {
      try {
        map = new StreetMap({
          container: box.current, style: STYLE, bounds: ALL, minZoom: 8, maxZoom: 18, maxPitch: 70,
          cooperativeGestures: true, attributionControl: { compact: true },
        });
      } catch {
        setStatus("failed");
        return;
      }
      mapRef.current = map;
      map.fitBounds(ALL, { ...overview(map), duration: 0 });
      map.addControl(new NavigationControl({ visualizePitch: true, showCompass: box.current.clientWidth >= 600 }), "top-right");
      pins.current = AREAS.map(({ at, side }, i) => {
        const holder = document.createElement("div");
        const pin = document.createElement("button");
        pin.className = `pin ${side}`;
        pin.onclick = () => act.current(i);
        holder.append(pin);
        new Marker({ element: holder, anchor: side }).setLngLat(at).addTo(map);
        holder.setAttribute("role", "presentation");
        return pin;
      });
      let loaded = false;
      // One missing tile is fine. Failing before the first load means there is no map to show.
      map.on("error", () => { if (!loaded && !map.isStyleLoaded()) setStatus("failed"); });
      map.on("load", () => {
        loaded = true;
        const firstLabel = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
        const chosen = ["boolean", ["feature-state", "chosen"], false];
        map.addSource("areas", { type: "geojson", data: outlines });
        map.addLayer({ id: "area-fill", type: "fill", source: "areas", paint: { "fill-color": "#ff2e7e", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 12, ["case", chosen, 0.34, 0.16], 14.5, 0.05] } }, firstLabel);
        map.addLayer({ id: "area-line", type: "line", source: "areas", paint: { "line-color": "#c4004f", "line-width": ["case", chosen, 3, 1.5] } }, firstLabel);
        map.on("click", "area-fill", (e) => act.current(e.features[0].id));
        map.on("mouseenter", "area-fill", () => { map.getCanvas().style.cursor = "pointer"; });
        map.on("mouseleave", "area-fill", () => { map.getCanvas().style.cursor = ""; });
        // Warmer low-rises, glassier towers and calmer water than the stock style.
        if (map.getLayer("building-3d")) {
          map.setPaintProperty("building-3d", "fill-extrusion-color", ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 5], 0, "#e3d8ca", 25, "#d6cfc6", 70, "#b4c3cd", 200, "#86a5b8"]);
          map.setPaintProperty("building-3d", "fill-extrusion-opacity", 0.95);
        }
        if (map.getLayer("water")) map.setPaintProperty("water", "fill-color", "#9fc6d9");
        setStatus("ready");
      });
    };
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      start();
    }, { rootMargin: "500px" });
    watcher.observe(box.current);
    return () => { watcher.disconnect(); map?.remove(); mapRef.current = null; pins.current = []; };
  }, []);

  // Keep the pins in step with the page.
  useEffect(() => {
    const [label, show] = METRICS[metric];
    pins.current.forEach((pin, i) => {
      const name = document.createElement("span");
      name.textContent = AREAS[i].short;
      pin.replaceChildren(name, show(results[i]));
      pin.setAttribute("aria-label", `${AREAS[i].name}, ${label.toLowerCase()} ${show(results[i])}`);
      pin.setAttribute("aria-pressed", i === selected);
      pin.parentElement.style.zIndex = i === selected ? 2 : 1;
    });
  });
  useEffect(() => {
    if (status !== "ready") return;
    AREAS.forEach((_, id) => mapRef.current.setFeatureState({ source: "areas", id }, { chosen: id === selected }));
  }, [selected, status]);

  const { area, r } = results[selected];
  const facts = [
    ["Median sold price", money(area.price)],
    ["Median rent a month", money(area.rent), area.rentScope && `${area.rentScope} median`],
    ["Median condo fee a month", money(area.fee), area.feeScope && `${area.feeScope} median, not local`],
    ["Property tax a month", money(r.tax), "Estimate"],
    ["Cash flow a month", money(r.cashFlow), null, r.cashFlow < 0],
    ["Cap rate", percent(r.capRate)],
    ["Cash to close", money(r.cashToClose)],
    ["Rent needed to break even", money(r.needRent)],
  ];

  return (
    <section className="band" id="map">
      <div className="in">
        <div className="hd">
          <div>
            <h2>Explore the areas on a map</h2>
            <p className="mute">Select a pin to fly in and see its numbers. Right-click and drag, or use two fingers, to tilt and turn.</p>
          </div>
          <div className="seg" role="group" aria-label="Number shown on the pins">
            {METRICS.map(([label], i) => <button key={label} aria-pressed={i === metric} onClick={() => setMetric(i)}>{label}</button>)}
          </div>
        </div>
        <div className="mapbox">
          <div className="mapwrap">
            <div ref={box} className="map" />
            {status !== "ready" && (
              <p className="mapnote" role="status">
                {status === "loading" ? "Loading the map…" : "The map could not load. Check your internet connection and refresh the page. The numbers beside it still work."}
              </p>
            )}
            {status === "ready" && <button className="btn all" onClick={() => mapRef.current.fitBounds(ALL, { ...overview(mapRef.current), duration: 1800 })}>Show all areas</button>}
          </div>
          <div className="card">
            <label className="small mute">Area
              <select value={selected} onChange={(e) => visit(+e.target.value)}>
                {AREAS.map((a, i) => <option key={a.name} value={i}>{a.name}</option>)}
              </select>
            </label>
            <dl>
              {facts.map(([label, value, note, bad]) => (
                <div key={label}><dt>{label}{note && <span>{note}</span>}</dt><dd className={bad ? "neg" : ""}>{value}</dd></div>
              ))}
            </dl>
            <button className="btn" onClick={() => onOpen(selected)}>See the full breakdown</button>
            <p className="small">
              Live listings on REALTOR.ca: <a href={listings(area.at, 2)} target="_blank" rel="noreferrer">for sale</a> or <a href={listings(area.at, 3)} target="_blank" rel="noreferrer">for rent</a>
            </p>
          </div>
        </div>
        <p className="small mute" style={{ marginTop: 12 }}>
          Cash flow, cap rate, tax and break-even use the assumptions below. Pins mark a central point, not one building. Shaded outlines are the closest City of Toronto neighbourhoods.
        </p>
      </div>
    </section>
  );
}
