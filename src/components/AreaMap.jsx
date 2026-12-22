import { useEffect, useRef, useState } from "react";
import { LngLatBounds, Map as StreetMap, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import workerCode from "maplibre-gl/dist/maplibre-gl-worker.mjs?raw";
import "maplibre-gl/dist/maplibre-gl.css";
import { AREAS } from "../data/areas.js";
import { BUILDINGS } from "../data/buildings.js";
import { OUTLINES } from "../data/outlines.js";
import { money, percent } from "../lib/format.js";
import { closestArea, distance, googleEarth, realtorMap, streetView } from "../lib/places.js";
import BuildingCard from "./BuildingCard.jsx";
import GoogleView from "./GoogleView.jsx";
import PlaceSearch from "./PlaceSearch.jsx";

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

export default function AreaMap({ results, selected, settings, listings, onPick, onOpen, onListing, onAddHere }) {
  const box = useRef(null);
  const mapRef = useRef(null);
  const pins = useRef([]);
  const act = useRef(null);
  const [metric, setMetric] = useState(0);
  const [status, setStatus] = useState("loading");

  const [found, setFound] = useState(null); // the searched place, and the priced area it belongs to
  const [google, setGoogle] = useState(false);
  const [googleOpened, setGoogleOpened] = useState(false); // stays loaded once opened, as Google bills each load

  const fly = (at, zoom) => mapRef.current?.flyTo({ center: at, zoom, pitch: 58, bearing: -18, duration: 2600 });
  const visit = (i) => {
    setFound(null);
    onPick(i);
    fly(AREAS[i].at, 14.8);
  };
  const visitPlace = (place) => {
    const { index, km, nearest } = closestArea(place.at);
    if (index != null) onPick(index);
    // An address found by the search may be a building we have averages for.
    const building = place.building ?? (place.street ? undefined : BUILDINGS.find((b) => distance(b.at, place.at) < 0.04));
    setFound({ ...place, building, km, nearest, priced: index != null, area: index ?? selected });
    fly(place.at, place.street ? 15.5 : 16.3);
  };
  const visitListing = (l) => {
    if (!l.at) return onListing(l);
    onPick(l.area);
    setFound({ name: l.name, at: l.at, listing: l, area: l.area });
    fly(l.at, 16.3);
  };
  const actListing = useRef(null);
  actListing.current = visitListing;
  // Choosing another area elsewhere on the page leaves the searched place behind.
  const here = found?.area === selected ? found : null;
  const spot = here?.listing && !listings.includes(here.listing) ? null : here; // the listing may have been removed
  act.current = visit;
  const actBuilding = useRef(null);
  actBuilding.current = (b) => visitPlace({ name: b.name, at: b.at, building: b });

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
      BUILDINGS.forEach((b) => {
        const holder = document.createElement("div");
        const pin = document.createElement("button");
        const name = document.createElement("span");
        name.textContent = b.name;
        pin.className = "pin bottom own bldg";
        pin.append(name, `${money((b.price[0] + b.price[1]) / 2)}/sq ft`);
        pin.onclick = () => actBuilding.current(b);
        holder.append(pin);
        new Marker({ element: holder, anchor: "bottom" }).setLngLat(b.at).addTo(map);
        holder.setAttribute("role", "presentation");
      });
      // Buildings and saved listings only show once zoomed in, where they do not cover the area pins.
      map.on("zoom", () => box.current?.classList.toggle("near", map.getZoom() > 13));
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

  useEffect(() => {
    if (status !== "ready") return;
    const markers = listings.filter((l) => l.at).map((l) => {
      const holder = document.createElement("div");
      holder.style.zIndex = 3;
      const pin = document.createElement("button");
      pin.className = "pin bottom own";
      pin.textContent = `$${Math.round(l.price / 1000)}K`;
      pin.setAttribute("aria-label", `Your listing: ${l.name}, ${money(l.price)}`);
      pin.onclick = () => actListing.current(l);
      holder.append(pin);
      const marker = new Marker({ element: holder, anchor: "bottom" }).setLngLat(l.at).addTo(mapRef.current);
      holder.setAttribute("role", "presentation");
      return marker;
    });
    return () => markers.forEach((m) => m.remove());
  }, [listings, status]);
  useEffect(() => {
    if (!spot || spot.listing || spot.building || status !== "ready") return;
    const holder = document.createElement("div");
    holder.className = "spot";
    holder.textContent = spot.name;
    const marker = new Marker({ element: holder, anchor: "bottom", offset: [0, -8] }).setLngLat(spot.at).addTo(mapRef.current);
    return () => marker.remove();
  }, [spot, status]);

  const { area, r } = results[selected];
  const at = spot?.at ?? area.at;
  const [, show] = METRICS[metric];
  const googlePins = results.map((row, i) => ({ at: row.area.at, label: `${row.area.short} ${show(row)}`, onClick: () => act.current(i) }));
  for (const l of listings) if (l.at) googlePins.push({ at: l.at, label: `${l.name} ${money(l.price)}`, onClick: () => actListing.current(l) });
  if (spot && !spot.listing) googlePins.push({ at: spot.at, label: spot.name });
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
            <p className="mute">Search for a place, or select a pin to see its numbers. Right-click and drag, or use two fingers, to tilt and turn.</p>
          </div>
          <div className="seg" role="group" aria-label="Number shown on the pins">
            {METRICS.map(([label], i) => <button key={label} aria-pressed={i === metric} onClick={() => setMetric(i)}>{label}</button>)}
          </div>
        </div>
        <div className="tools">
          <PlaceSearch listings={listings} onListing={visitListing} onArea={visit} onPlace={visitPlace} />
          <div className="seg" role="group" aria-label="Map style">
            <button aria-pressed={!google} onClick={() => setGoogle(false)}>Street map</button>
            <button aria-pressed={google} onClick={() => { setGoogle(true); setGoogleOpened(true); }}>Google 3D</button>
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
            {googleOpened && <GoogleView at={at} pins={googlePins} hidden={!google} />}
            {status === "ready" && !google && <button className="btn all" onClick={() => mapRef.current.fitBounds(ALL, { ...overview(mapRef.current), duration: 1800 })}>Show all areas</button>}
          </div>
          <div className="card">
            {spot && (
              <div className="here">
                <h3>{spot.name}</h3>
                <p>
                  {spot.listing
                    ? `Your listing: ${money(spot.listing.price)}${spot.listing.fee != null ? `, ${money(spot.listing.fee)} condo fee` : ""}. The numbers below are typical for ${area.name}, for comparison.`
                    : spot.building
                    ? `${spot.building.address}, ${spot.km ? `about ${spot.km.toFixed(1)} km from the ${area.name} pin` : `in ${area.name}`}.`
                    : spot.priced
                    ? `${spot.km ? `About ${spot.km.toFixed(1)} km from the ${area.name} pin` : `In ${area.name}`}. The numbers below are typical for that area, not for this address.`
                    : `No price data here. The closest priced area is ${AREAS[spot.nearest].name}, about ${Math.round(spot.km)} km away. The numbers below are for ${area.name}.`}
                </p>
              </div>
            )}
            {spot?.building && <BuildingCard key={spot.building.name} building={spot.building} area={selected} settings={settings} onOpen={onListing} />}
            {spot?.building && <h3 className="cmp">Typical for the area</h3>}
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
            {spot?.listing
              ? <button className="btn" onClick={() => onListing(spot.listing)}>See this listing's breakdown</button>
              : <button className="btn" onClick={() => onOpen(selected)}>See the full breakdown</button>}
            {spot && !spot.listing && (
              <button className="btn" style={{ marginTop: 10 }} onClick={() => onAddHere({ name: spot.name, at: spot.at, area: spot.priced ? spot.area : "" })}>Add a listing here</button>
            )}
            <p className="small links">
              <b>{spot ? `Around ${spot.name}` : "Around this area"}</b>
              <a href={realtorMap(at, 2)} target="_blank" rel="noreferrer">Homes for sale (REALTOR.ca)</a>
              <a href={realtorMap(at, 3)} target="_blank" rel="noreferrer">Homes for rent (REALTOR.ca)</a>
              <a href="https://condos.ca" target="_blank" rel="noreferrer">Search Condos.ca</a>
              <a href={streetView(at)} target="_blank" rel="noreferrer">Google Street View</a>
              <a href={googleEarth(at)} target="_blank" rel="noreferrer">Google Earth in 3D</a>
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
