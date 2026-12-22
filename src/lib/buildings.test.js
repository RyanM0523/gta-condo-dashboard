import assert from "node:assert/strict";
import test from "node:test";
import { BUILDINGS } from "../data/buildings.js";
import { addressInLink, estimate, matchingBuildings } from "./buildings.js";
import { LIMITS } from "./listing.js";
import { closestArea } from "./places.js";

const names = (text) => matchingBuildings(text).map((b) => b.name);

test("buildings are found by name, address or second address", () => {
  assert.deepEqual(names("ice"), ["Ice Condos"]);
  assert.deepEqual(names("12 York St"), ["Ice Condos"]);
  assert.deepEqual(names("14 york street, toronto"), ["Ice Condos"]);
  assert.deepEqual(names("60 Absolute Ave"), ["Absolute World IV"]);
  assert.deepEqual(names("Price Street"), []);
  assert.deepEqual(names("2 York Street"), []);
});

test("addresses are read from listing links", () => {
  const link = "https://condos.ca/toronto/the-residences-at-hazelton-lanes-18a-hazelton-ave-55a-avenue-rd/unit-603-C12431144";
  assert.equal(addressInLink(link), "18a hazelton ave");
  assert.deepEqual(names(addressInLink(link)), ["Hazelton Lanes"]);
  assert.equal(addressInLink("https://condos.ca/toronto/casa-33-charles-st-e"), "33 charles st e");
  assert.equal(addressInLink("https://condos.ca/"), "");
  assert.equal(addressInLink("Hazelton Lanes"), null);
});

test("every building has sane figures, sources and a priced area nearby", () => {
  for (const b of BUILDINGS) {
    assert.ok(b.price[0] <= b.price[1] && b.price[0] > 300 && b.price[1] < 2000, b.name);
    assert.ok(!b.fee || (b.fee[0] <= b.fee[1] && b.fee[0] > 0.4 && b.fee[1] < 2), b.name);
    assert.ok(b.sources.length && b.sources.every(([, url]) => url.startsWith("https://")), b.name);
    assert.notEqual(closestArea(b.at).index, null, b.name);
    assert.ok(estimate(b, 0, 1500).price <= LIMITS.price[1], b.name);
  }
});

test("an estimate multiplies the middle of the range by size", () => {
  const nexus = BUILDINGS.find((b) => b.name === "Absolute World IV");
  const unit = estimate(nexus, 8, 600);
  assert.equal(unit.price, 306000);
  assert.equal(unit.fee, 594);
});
