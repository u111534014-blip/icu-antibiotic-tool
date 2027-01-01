import assert from "node:assert/strict";
import test from "node:test";
import { calculatePn, planPn, pnDefaults, pnProducts, pnTargets, supplyDifference, targetDefaults } from "../src/parenteralNutrition.ts";

const exampleTargets = { ...targetDefaults, kcalPerKg: "25", percent: "100", proteinPerKg: "1.25" };

test("initial provision ignores previous energy percentages and maintenance protein", () => {
  const start = { ...exampleTargets, source: "start", startKcalPerKg: "8", startProteinPerKg: "0.4", percent: "60" };
  const r = pnTargets(start, 60, "early");
  assert.equal(r.goalKcal, "480");
  assert.equal(r.goalProtein, "24");
  assert.equal(pnTargets(start, 60, "progressive").goalKcal, "");
  for (const fields of [{ renal: "kidney" }, { renal: "continuous" }, { startKcalPerKg: "" },
    { startKcalPerKg: "20" }, { startProteinPerKg: "1.3" }, { startProteinPerKg: "0.1" }]) {
    assert.equal(pnTargets({ ...start, ...fields }, 60, "early").goalProtein, "");
  }
});

test("the same delivered energy can correspond to different percentages", () => {
  for (const [kcalPerKg, percent] of [["20", "50"], ["25", "40"]]) {
    assert.equal(pnTargets({ ...exampleTargets, kcalPerKg, percent }, 60, "early").goalKcal, "600");
  }
});

test("energy advancement does not scale protein", () => {
  const stable = pnTargets(exampleTargets, 60, "recovery");
  assert.equal(stable.goalKcal, "1500");
  assert.equal(stable.goalProtein, "75");
  const early = pnTargets({ ...exampleTargets, percent: "60" }, 60, "early");
  assert.equal(early.demand, 1500);
  assert.equal(early.goalKcal, "900");
  assert.equal(early.goalProtein, "75");
});

test("distinguish measured expenditure from predictions in the first week", () => {
  const at70 = { ...exampleTargets, percent: "70" };
  assert.equal(pnTargets(at70, 60, "progressive").goalKcal, "");
  const measured = { ...at70, source: "measured", measured: "1800" };
  assert.equal(pnTargets(measured, 60, "early").goalKcal, "1260");
  assert.equal(pnTargets({ ...measured, percent: "80" }, 60, "early").goalKcal, "");
  assert.equal(pnTargets({ ...measured, percent: "80" }, 60, "progressive").goalKcal, "1440");
  assert.equal(pnTargets({ ...measured, measured: "" }, 60, "early").goalKcal, "");
});

test("renal protein uses confirmed usual weight independently of energy", () => {
  const renal = { ...exampleTargets, renal: "continuous", proteinPerKg: "1.5" };
  assert.equal(pnTargets(renal, 60, "recovery").goalProtein, "");
  const r = pnTargets({ ...renal, usualKg: "55" }, 60, "recovery");
  assert.equal(r.goalKcal, "1500");
  assert.equal(r.goalProtein, "82.5");
});

const check = (fields, propofol = 0) =>
  calculatePn({ ...pnDefaults, product: "025203-986", ...fields }, 60, propofol);

test("compare yesterday and today's target separately, including partial bags and other sources", () => {
  const { result } = check({ product: "025150-1448", mode: "volume", dailyMl: "724", oralKcal: "100", oralProtein: "7" });
  assert.equal(supplyDifference(result.totalKcal, "480"), 120);
  assert.equal(supplyDifference(result.totalProtein, "24"), 6);
  assert.equal(supplyDifference(result.totalKcal, "650"), -50);
  assert.equal(supplyDifference(result.totalProtein, "30"), 0);
  assert.equal(supplyDifference(result.totalProtein, "0"), 30);
  for (const value of ["", "-1", "10 g"]) assert.equal(supplyDifference(result.totalProtein, value), null);
});

const goal = { ...pnDefaults, goalKcal: "1500", goalProtein: "75", stockAa: "10", stockGlucose: "50", planLipidMl: "250", fluidLimit: "1500" };

test("goal to ingredients: 60 kg worked example and fluid budget", () => {
  const r = planPn(goal, 60, 0).result;
  assert.equal(r.aa, 75);
  assert.equal(r.remaining, 1200);
  assert.equal(r.selected.glucoseKcal, 700);
  assert.equal(r.selected.gir.toFixed(2), "2.38");
  assert.equal(r.volumes.aaMl, 750);
  assert.equal(r.volumes.glucoseMl.toFixed(2), "411.76");
  assert.equal(r.space.toFixed(2), "88.24");
  assert.ok(planPn({ ...goal, fluidLimit: "1300" }, 60, 0).result.space < 0);
});

test("subtract external macronutrients exactly once, isolate review-mode lipid input", () => {
  const r = planPn({ ...goal, oralKcal: "200", oralProtein: "10", extraAa: "Nephrosteril",
    extraAaMl: "250", otherDextrose: "25", extraLipidMl: "100" }, 120, 120).result;
  assert.equal(r.aa, 47.5);
  assert.equal(r.baseKcal, 200 + 70 + 85 + 132);
  assert.equal(r.selected.glucoseKcal, 1500 - 487 - 47.5 * 4 - 500);
  assert.equal(r.selected.fatPerKg, 62 / 120);
});

test("do not generate volumes with missing stocks, inadequate energy or invalid inputs", () => {
  assert.equal(planPn({ ...goal, stockAa: "" }, 60, 0).result.volumes, undefined);
  assert.equal(planPn({ ...goal, planLipidMl: "" }, 60, 0).result.selected, undefined);
  assert.equal(planPn({ ...goal, goalKcal: "600" }, 60, 0).result.volumes, undefined);
  for (const fields of [{ goalKcal: "200" }, { oralProtein: "40" }, { planHours: "25" }, { goalProtein: "-1" }]) {
    assert.ok(planPn({ ...goal, ...fields }, 60, 0).error);
  }
});

test("commercial bags use labelled energy; partial infusions scale linearly", () => {
  for (const bag of pnProducts) {
    const { result } = check({ product: bag.id, mode: "volume", dailyMl: String(bag.ml / 2) });
    assert.equal(result.fraction, 0.5);
    assert.equal(result.totalKcal, bag.kcal / 2);
    assert.equal(result.totalProtein, bag.aa / 2);
  }
  assert.equal(check({}).result.totalKcal, 1100);
});

test("shorter infusions change GIR, not the dose in one bag", () => {
  const full = check({}).result;
  const short = check({ hours: "12" }).result;
  assert.equal(short.gir, 125000 / (60 * 720));
  assert.equal(short.gir, 2 * full.gir);
  assert.equal(full.totalKcal, short.totalKcal);
  assert.ok(short.warnings.some(w => w.includes("14–24")));
});

test("supplemental PN includes EN, propofol, separate dextrose and lipid once", () => {
  const { result } = check({
    mode: "rate", hours: "20", rate: "36.2", product: "025150-1448",
    oralKcal: "400", oralProtein: "20", otherDextrose: "25", extraLipidMl: "100",
  }, 120);
  assert.equal(result.dailyMl, 724);
  assert.equal(result.totalKcal, 500 + 400 + 132 + 85 + 200);
  assert.equal(result.totalProtein, 43);
  assert.equal(result.ivLipid, 20.5 + 12 + 20);
  assert.equal(result.gir, 51500 / (60 * 1200));
});

test("custom labels and compounded energy are not interchangeable", () => {
  const fields = { ml: "1000", aa: "50", glucose: "100", lipid: "20", kcal: "800" };
  assert.equal(check({ ...fields, product: "compound" }).result.totalKcal, 740);
  assert.equal(check({ ...fields, product: "custom" }).result.totalKcal, 800);
});

test("same volume does not conflate Bfluid with N7-1000E", () => {
  assert.equal(check({ product: "025179-1000" }).result.pnKcal, 420);
  assert.equal(check({ product: "024270-1000" }).result.pnKcal, 1200);
  const { warnings } = check({ product: "024270-1500", hours: "12" }).result;
  assert.ok(warnings.some(w => w.includes("流速超過")));
  assert.ok(warnings.some(w => w.includes("GIR")));
  assert.ok(!warnings.some(w => w.includes("短於")));
  assert.equal(check({ product: "026388-493", hours: "4" }).result.rate, 123.25);
});

test("separate amino acids are counted once and do not change the bag", () => {
  const { result } = check({ product: "025179-1000", extraAa: "Nephrosteril", extraAaMl: "250" });
  assert.equal(result.totalKcal, 490);
  assert.equal(result.totalProtein, 47.5);
  assert.equal(result.dailyAa, 30);
  assert.equal(check({ extraAa: "Aminopoly-H", extraAaMl: "500" }).result.extraAa, 35.575);
});

test("rate, daily volume, GIR, fat and multiple bags have separate warnings", () => {
  const { result } = check({ mode: "rate", rate: "150" });
  for (const term of ["流速超過", "每日輸注量", "超過一袋", "GIR", "靜脈脂肪"])
    assert.ok(result.warnings.some(w => w.includes(term)), term);
  assert.deepEqual(check({}).result.warnings, []);
});

test("invalid inputs never produce a dose summary", () => {
  for (const fields of [{ hours: "0" }, { hours: "25" }, { mode: "rate", rate: "50mL" },
    { oralKcal: "-1" }, { product: "custom" }, { mode: "volume", dailyMl: "" }]) {
    assert.equal(check(fields).result, undefined);
  }
});
