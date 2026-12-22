import { useRef, useState } from "react";
import { addressInLink, matchingBuildings } from "../lib/buildings.js";
import { findPlaces, matchingAreas } from "../lib/places.js";

export default function PlaceSearch({ listings, onArea, onPlace, onListing }) {
  const [text, setText] = useState("");
  const [found, setFound] = useState([]);
  const [message, setMessage] = useState("");
  const latest = useRef(0);

  const search = async (e) => {
    e.preventDefault();
    const linked = addressInLink(text.trim());
    if (linked === "") {
      setFound([]);
      setMessage("There is no address in that link. Type the building name or street address instead.");
      return;
    }
    const wanted = linked ?? text.trim();
    if (wanted.length < 2) return;
    const turn = ++latest.current;
    const mine = listings.filter((l) => l.name.toLowerCase().includes(wanted.toLowerCase())).map((l) => ({ name: l.name, detail: "Your saved listing", listing: l }));
    const buildings = matchingBuildings(wanted).map((b) => ({ name: b.name, detail: `${b.address}, building averages`, at: b.at, building: b }));
    const areas = [...mine, ...buildings, ...matchingAreas(wanted)];
    setFound(areas);
    // The search service refuses pages opened straight from a file, because they do not say which site is asking.
    if (location.protocol === "file:") {
      setMessage(areas.length ? "" : "Street search needs the site opened with Start Website and Node.js. In this ready-made copy you can search the nine areas 19 condo buildings and your saved listings.");
      return;
    }
    setMessage("Searching…");
    try {
      const places = await findPlaces(wanted);
      if (turn !== latest.current) return;
      setFound([...areas, ...places]);
      setMessage(areas.length + places.length ? "" : "Nothing found in the GTA. Try the street name on its own, or add the city.");
    } catch {
      if (turn === latest.current) setMessage("The address search is busy or offline. Wait a few seconds and try again.");
    }
  };
  const choose = (item) => {
    latest.current++;
    setFound([]);
    setMessage("");
    setText(item.name);
    if (item.listing) onListing(item.listing);
    else if (item.area != null) onArea(item.area);
    else onPlace(item);
  };

  return (
    <div className="find">
      <form role="search" onSubmit={search}>
        <label className="sr" htmlFor="place">Search for a street, address, building or area</label>
        <input id="place" type="search" autoComplete="off" value={text} placeholder="Street, address, condo building or listing link"
          onChange={(e) => { setText(e.target.value); if (!e.target.value) { latest.current++; setFound([]); setMessage(""); } }}
          onKeyDown={(e) => { if (e.key === "Escape") { setFound([]); setMessage(""); } }} />
        <button className="btn">Search</button>
      </form>
      {found.length > 0 && (
        <ul aria-label="Search results">
          {found.map((item, i) => (
            <li key={i}><button onClick={() => choose(item)}>{item.name}<span>{item.detail}</span></button></li>
          ))}
        </ul>
      )}
      <p className="small mute" role="status">{message}</p>
    </div>
  );
}
