import { useEffect, useRef, useState } from "react";
import { googleEarth } from "../lib/places.js";

const STORE = "googleMapsKey";
// The key stays in this browser. Never write it in the code: the repository and dist are public.
const readKey = () => { try { return localStorage.getItem(STORE) || ""; } catch { return ""; } };

let loading;
function loadGoogle(key) {
  loading ??= new Promise((resolve, reject) => {
    window.googleMapsReady = resolve;
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({ key, v: "weekly", loading: "async", callback: "googleMapsReady" })}`;
    script.onerror = () => { loading = undefined; script.remove(); reject(new Error("offline")); };
    document.head.append(script);
  });
  return loading;
}

const camera = ([lng, lat]) => ({ center: { lat, lng, altitude: 130 }, range: 1000, tilt: 63, heading: -18 });

export default function GoogleView({ at, pins, hidden }) {
  const box = useRef(null);
  const view = useRef(null);
  const [key, setKey] = useState(readKey);
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState("");
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false); // Google shows its own vague error for a bad key, so explain if the view never settles

  useEffect(() => {
    if (!key) return;
    let live = true;
    let map;
    let timer;
    const fail = (text) => live && setProblem(text);
    const refused = () => fail("Google refused this key. Check that the Maps JavaScript API is on, billing is set up, and this site's address is allowed.");
    window.gm_authFailure = refused;
    loadGoogle(key)
      .then(() => window.google.maps.importLibrary("maps3d"))
      .then((lib) => {
        if (!live) return;
        map = new lib.Map3DElement({ ...camera(at), mode: "HYBRID", gestureHandling: "COOPERATIVE", description: "Realistic 3D map" });
        map.addEventListener("gmp-error", refused);
        timer = setTimeout(() => setSlow(true), 12000);
        map.addEventListener("gmp-steadychange", (e) => { if (e.isSteady) { clearTimeout(timer); setSlow(false); } });
        box.current.replaceChildren(map);
        view.current = { map, lib };
        setReady(true);
      })
      .catch(() => fail("Google Maps could not load. Check your internet connection and try again."));
    return () => { live = false; clearTimeout(timer); map?.remove(); view.current = null; setReady(false); };
  }, [key]);

  const [lng, lat] = at;
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (ready) view.current.map.flyCameraTo({ endCamera: camera([lng, lat]), durationMillis: calm ? 0 : 2600 });
  }, [ready, lng, lat]);

  const signature = pins.map((p) => p.label + p.at).join("|");
  useEffect(() => {
    if (!ready) return;
    const { map, lib } = view.current;
    const markers = pins.map((p) => {
      const marker = new lib.Marker3DInteractiveElement({
        position: { lat: p.at[1], lng: p.at[0], altitude: 60 }, altitudeMode: "RELATIVE_TO_MESH", extruded: true, sizePreserved: true, label: p.label,
      });
      if (p.onClick) marker.addEventListener("gmp-click", p.onClick);
      map.append(marker);
      return marker;
    });
    return () => markers.forEach((m) => m.remove());
  }, [ready, signature]);

  const save = (e) => {
    e.preventDefault();
    const value = draft.trim();
    if (!value) return;
    try { localStorage.setItem(STORE, value); } catch { /* still works until the page closes */ }
    setDraft("");
    setKey(value);
  };
  const forget = () => {
    try { localStorage.removeItem(STORE); } catch { /* nothing was saved */ }
    // Google's script can only be loaded once per page, so a new key needs a fresh page.
    location.hash = "map";
    location.reload();
  };

  return (
    <div className="google" hidden={hidden}>
      <div ref={box} className="gbox" />
      {!key && (
        <div className="gnote">
          <h3>Realistic 3D from Google</h3>
          <p>This view needs a Google Maps key. <a href="https://console.cloud.google.com/google/maps-apis/" target="_blank" rel="noreferrer">Create one with Google</a>, turn on the Maps JavaScript API, then paste it here. Google asks for a billing account and may charge after a monthly free allowance.</p>
          <form onSubmit={save}>
            <label className="sr" htmlFor="gkey">Google Maps key</label>
            <input id="gkey" type="password" autoComplete="off" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Paste your key" />
            <button className="btn">Use this key</button>
          </form>
          <p>The key is saved only in this browser. No key? <a href={googleEarth(at)} target="_blank" rel="noreferrer">Open this spot in Google Earth</a> for free.</p>
        </div>
      )}
      {key && problem && (
        <div className="gnote" role="alert">
          <p>{problem}</p>
          <button className="btn" onClick={forget}>Remove this key</button>
          <p><a href={googleEarth(at)} target="_blank" rel="noreferrer">Open this spot in Google Earth instead</a></p>
        </div>
      )}
      {key && !problem && slow && (
        <p className="gslow" role="status">Still loading, or not showing? Check that the key is correct, the Maps JavaScript API is on, billing is set up, and this site's address is allowed. You can also <a href={googleEarth(at)} target="_blank" rel="noreferrer">open this spot in Google Earth</a>.</p>
      )}
      {key && !problem && ready && <button className="forget" onClick={forget}>Remove Google key</button>}
    </div>
  );
}
