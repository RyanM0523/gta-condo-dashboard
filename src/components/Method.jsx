import { Words } from "./Motion.jsx";

export default function Method() {
  return (
<section className="band white src" id="method"><div className="in two">
<div><h2><Words>How the numbers work</Words></h2><ul>
<li><strong>Net operating income</strong> is rent minus vacancy, condo fee, property tax, management, repairs and insurance.</li>
<li><strong>Cap rate</strong> is yearly net operating income divided by price. It ignores the mortgage.</li>
<li><strong>Cash flow</strong> is net operating income minus the mortgage payment.</li>
<li><strong>Mortgage payments</strong> are monthly, with interest compounded semi-annually, as is standard for Canadian fixed mortgages.</li>
<li><strong>Cash to close</strong> is the down payment plus Ontario land transfer tax, Toronto's own transfer tax for Toronto addresses, and $2,500 for legal costs.</li>
<li><strong>Yearly price growth needed over 5 years</strong> is the yearly price growth that returns your cash to close plus any monthly shortfalls (less any surplus) with zero profit, after paying off the mortgage and 5% selling costs, with rent and expenses held flat.</li>
<li><strong>Not included:</strong> income tax, HST on new builds, special assessments and rent control.</li>
</ul></div>
<div><h2><Words>Data and its limits</Words></h2><ul>
<li><strong>Toronto prices:</strong> median closed condo price, December 2025 to December 2026, <a href="https://allowayproperty.com/average-toronto-condo-price/" target="_blank" rel="noreferrer">Alloway Property Group</a>. Prices fell over that year, so these may sit slightly above today's.</li>
<li><strong>Unionville and City Centre prices and fees:</strong> median sold September to November 2026, and median fee on current listings, from Valery (<a href="https://valery.ca/market/markham/unionville/" target="_blank" rel="noreferrer">Unionville</a>, <a href="https://valery.ca/market/mississauga/city-centre/" target="_blank" rel="noreferrer">City Centre</a>). TRREB's July to September median for City Centre was higher, <a href="https://precondo.ca/new-condos-square-one/" target="_blank" rel="noreferrer">about $461,000</a>, which would widen its shortfall to roughly $940 a month.</li>
<li><strong>Rents:</strong> median signed rent, September to November 2026, <a href="https://valery.ca/research/gta-rental-market-report-december-2026/" target="_blank" rel="noreferrer">Valery</a>. Unionville uses the York Region median and City Centre the Peel median.</li>
<li><strong>Toronto condo fees:</strong> one city-wide median of $750 from the same report, because no fee by area was available.</li>
<li><strong>Mortgage rate:</strong> 5.27%, the average advertised uninsurable five-year fixed rate at five big banks on December 21, 2026, <a href="https://wowa.ca/best-mortgage-rates/5-year/fixed" target="_blank" rel="noreferrer">WOWA</a>.</li>
<li><strong>Property tax:</strong> <a href="https://valery.ca/property-tax-calculator/" target="_blank" rel="noreferrer">2026 residential rates</a>. Ontario still taxes 2016 values, so the 70% share of price is an assumption.</li>
<li><strong>Map:</strong> streets and buildings from <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> and OpenStreetMap. Shaded areas are the City of Toronto's older 140 neighbourhood outlines, the closest match to the areas priced here, simplified from a <a href="https://github.com/jasonicarter/toronto-geojson" target="_blank" rel="noreferrer">public copy</a>. Contains information licensed under the <a href="https://www.toronto.ca/city-government/data-research-maps/open-data/open-data-licence/" target="_blank" rel="noreferrer">Open Government Licence - Toronto</a>. Unionville and City Centre have approximate pins only.</li>
<li><strong>Place search:</strong> <a href="https://nominatim.org" target="_blank" rel="noreferrer">Nominatim</a>, on OpenStreetMap data. It finds locations, not prices. A searched place shows the typical numbers of the area it is in, or of the closest pin within 5 km.</li>
<li><strong>Buildings:</strong> averages for 19 well-known condos, taken by hand from search results for <a href="https://strata.ca" target="_blank" rel="noreferrer">Strata.ca</a> and <a href="https://precondo.ca" target="_blank" rel="noreferrer">Precondo</a> on December 22, 2026. The two sites often disagree, so both ends are shown, and facts that conflict badly are left out. The dates behind their averages are not always clear. Unit estimates use the middle of the range.</li>
<li><strong>Your listings</strong> are details you paste or type in. They are saved in your browser, never sent anywhere except the address search, and do not change the area numbers.</li>
<li><strong>REALTOR.ca, Condos.ca and Google links</strong> open those sites. None of their data is used in the numbers here.</li>
<li><strong>Also assumed:</strong> 4% vacancy and $115 a month for repairs and insurance.</li>
<li><strong>Biggest weakness:</strong> the typical condo sold and the typical condo rented are not the same unit. Sold units may be larger, which would make returns look worse than they are.</li>
</ul></div></div>
<div className="in"><p className="small mute" style={{ marginTop: 28 }}>Data gathered December 22, 2026. A simplified model for learning, not investment advice.</p></div>
</section>
  );
}
