// Typical condo in each area. Edit these to update the calculations, then update the sources in Method.jsx.
// price = median sold price, rent = median monthly rent, fee = monthly condo fee.
const TORONTO_TAX = 0.00767311;
const MARKHAM_TAX = 0.00722889;
const MISSISSAUGA_TAX = 0.01087901;

// at = [longitude, latitude] of the map pin, side = the edge of the pin that touches it (keeps downtown pins apart).
// rentScope and feeScope mark numbers that cover a wider region than the area itself.
// roof is only the decorative outline drawn on top of each tower.
export const AREAS = [
  { short: "Waterfront", name: "Toronto Waterfront (C1)", price: 615000, rent: 2600, fee: 750, taxRate: TORONTO_TAX, toronto: true, at: [-79.385, 43.641], side: "top", feeScope: "Toronto", roof: "M22 24V12H78V24M50 12V0" },
  { short: "Bay Street", name: "Bay Street Corridor", price: 585000, rent: 2600, fee: 750, taxRate: TORONTO_TAX, toronto: true, at: [-79.3858, 43.6575], side: "right", feeScope: "Toronto", roof: "M0 24L100 6V24" },
  { short: "Church-Yonge", name: "Church-Yonge Corridor", price: 575000, rent: 2450, fee: 750, taxRate: TORONTO_TAX, toronto: true, at: [-79.379, 43.6596], side: "left", feeScope: "Toronto", roof: "M12 24V14H88V24M30 14V4H70V14" },
  { short: "Mount Pleasant", name: "Mount Pleasant West", price: 600000, rent: 2400, fee: 750, taxRate: TORONTO_TAX, toronto: true, at: [-79.3934, 43.7044], side: "bottom", feeScope: "Toronto", roof: "M0 24V16H34V8H100V24" },
  { short: "Mimico", name: "Mimico", price: 610000, rent: 2600, fee: 750, taxRate: TORONTO_TAX, toronto: true, at: [-79.5001, 43.6159], side: "top", feeScope: "Toronto", roof: "M30 24V6H70V24M30 15H70" },
  { short: "Willowdale", name: "Willowdale East", price: 570000, rent: 2500, fee: 750, taxRate: TORONTO_TAX, toronto: true, at: [-79.4015, 43.7706], side: "bottom", feeScope: "Toronto", roof: "M0 24Q50 -14 100 24" },
  { short: "Islington", name: "Islington-City Centre West", price: 512250, rent: 2400, fee: 750, taxRate: TORONTO_TAX, toronto: true, at: [-79.5433, 43.6335], side: "bottom", feeScope: "Toronto", roof: "M16 24V10H52V24M52 24V16H84V24M34 10V0" },
  { short: "Unionville", name: "Unionville, Markham", price: 538000, rent: 2400, fee: 582, taxRate: MARKHAM_TAX, toronto: false, at: [-79.3105, 43.861], side: "bottom", rentScope: "York Region", roof: "M0 24V6L100 20V24" },
  { short: "City Centre", name: "City Centre, Mississauga", price: 430000, rent: 2450, fee: 683, taxRate: MISSISSAUGA_TAX, toronto: false, at: [-79.6424, 43.5932], side: "bottom", rentScope: "Peel Region", roof: "M8 24V18H92V24M24 18V11H76V18M40 11V4H60V11" },
];

export const DEFAULTS = { rate: 5.27, down: 20, amort: 25, vacancy: 4, management: 0, other: 115, assessed: 70, rentChange: 0 };
