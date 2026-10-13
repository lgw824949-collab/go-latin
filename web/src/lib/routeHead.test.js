import assert from "node:assert/strict";
import test from "node:test";
import { headAction } from "./routeHead.js";

const SEOUL = "https://go-latin.vercel.app/c/seoul";

test("the current city keeps its own canonical", () => {
  assert.equal(headAction("/c/seoul", SEOUL), "keep");
  assert.equal(headAction("/c/seoul/", `${SEOUL}/`), "keep");
});

test("another route clears the previous city canonical", () => {
  assert.equal(headAction("/c/hanoi", SEOUL), "clear");
  assert.equal(headAction("/", SEOUL), "clear");
  assert.equal(headAction("/tonight", SEOUL), "clear");
  assert.equal(headAction("/admin", SEOUL), "clear");
});

test("a city without a matching canonical does not keep another page's tags", () => {
  assert.equal(headAction("/c/seoul", ""), "clear");
  assert.equal(headAction("/c/hanoi", "https://go-latin.vercel.app/"), "clear");
});
