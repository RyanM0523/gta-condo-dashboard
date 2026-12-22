// Made-up listings that copy the layout of real sites. Run with: npm test
import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULTS } from "../data/areas.js";
import { analyse } from "./finance.js";
import { asCondo, median, readListing, streetAddress } from "./listing.js";

test("labels on one line, numbers on the next", () => {
  const found = readListing(`$599,900
1204 - 10 CAPREOL COURT
Toronto (Waterfront Communities), Ontario M5V4B3
MLS® Number: C1234567
2 Bedrooms
1 Bathrooms
700 - 799 sqft
Maintenance Fees
$612.45 Monthly
Annual Property Taxes
$2,345.67 (CAD)
Estimated payment $3,100 / month`);
  assert.deepEqual(found, { name: "1204 - 10 CAPREOL COURT", price: "599900", rent: "", fee: "612.45", tax: "2345.67", size: "750", beds: "2" });
});

test("everything on one line", () => {
  const found = readListing("Listed for $480,000 | 55 Example Street West #803, Mississauga | 1+1 bed 1 bath | 612 sq. ft. | Maintenance fee: $540/month | Tax: $2,100 / 2026");
  assert.deepEqual(found, { name: "55 Example Street West", price: "480000", rent: "", fee: "540", tax: "2100", size: "612", beds: "1+1" });
});

test("a rental fills in rent, not price", () => {
  const found = readListing("$2,450/Monthly\n#905 - 20 Sample Ave\nBedrooms: 1");
  assert.equal(found.rent, "2450");
  assert.equal(found.price, "");
  assert.equal(found.beds, "1");
});

test("unrelated text fills in nothing", () => {
  assert.deepEqual(Object.values(readListing("Call us today about this lovely home")).join(""), "");
});

test("unit numbers are dropped for the map search", () => {
  assert.equal(streetAddress("1204 - 10 Capreol Court"), "10 Capreol Court");
  assert.equal(streetAddress("#905 - 20 Sample Ave"), "20 Sample Ave");
  assert.equal(streetAddress("10 Capreol Court"), "10 Capreol Court");
});

test("a listing's own tax is used, whatever the assessed share", () => {
  const listing = { name: "x", area: 8, price: 500000, rent: 2400, fee: 600, tax: 2400 };
  for (const assessed of [40, 70, 100]) {
    const settings = { ...DEFAULTS, assessed };
    assert.ok(Math.abs(analyse(asCondo(listing, settings), settings).tax - 200) < 1e-6);
  }
});

test("median", () => {
  assert.equal(median([]), null);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 2.5);
});
