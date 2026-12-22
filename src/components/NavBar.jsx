const LINKS = [["skyline", "Skyline"], ["map", "Map"], ["listings", "Listings"], ["assumptions", "Assumptions"], ["detail", "One condo"], ["stress-test", "Rate test"], ["compare", "Compare"], ["method", "Method"]];

export default function NavBar() {
  return (
    <div className="bar">
      <div className="in">
        <b>GTA condo rental analysis</b>
        <nav aria-label="Sections">
          {LINKS.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
      </div>
    </div>
  );
}
