// Taiwan labels: quantities per fully mixed bag, not per litre or compartment.
const central = {
  minHours: 14,
  name: "SmofKabiven", route: "限中央靜脈", osmolarity: 1500, maxRate: 2, maxDaily: 35,
  license: "025203", url: "https://www.cth.org.tw/public/medi_news/baeedb1141036eef4c515db596e415ba.pdf",
};
const peripheral = {
  minHours: 14,
  name: "SmofKabiven Peripheral", route: "周邊或中央靜脈", osmolarity: 850, maxRate: 3, maxDaily: 40,
  license: "025150", url: "https://www.cth.org.tw/public/medi_news/cc6aed408dbc59845e1e702b2938fea8.pdf",
};

const dialysis = {
  ...central, license: "026388", minHours: null,
  url: "https://www2.vghks.gov.tw/DIWEB/dIDrug.do?hid=1A0&method=readFile&path=drugpdf%2F30059.pdf",
};
const n7 = {
  name: "Oliclinomel N7-1000E", route: "限中央靜脈", osmolarity: 1450, maxRate: 1.5, maxDaily: 33, minHours: 12,
  license: "024270", url: "https://www.nant.mohw.gov.tw/public/ufile/bd199a5184dc500c427d5153f41f40a2.pdf",
};
const bfluid = {
  name: "Bfluid", route: "周邊靜脈", osmolarity: null, maxRate: null, maxDaily: null, minHours: null,
  license: "025179", url: "https://www.pmda.go.jp/PmdaSearch/bookSearch/01/14987035185502",
};

export const pnProducts = [
  { label: dialysis, ml: 493, kcal: 550, aa: 25, glucose: 63, lipid: 19, ions: { Na: 20, K: 15, Mg: 2.5, Ca: 1.3, P: 6 } },
  { label: central, ml: 1477, kcal: 1600, aa: 75, glucose: 187, lipid: 56, ions: { Na: 60, K: 45, Mg: 7.5, Ca: 3.8, P: 19 } },
  { label: peripheral, ml: 1448, kcal: 1000, aa: 46, glucose: 103, lipid: 41, ions: { Na: 36, K: 28, Mg: 4.6, Ca: 2.3, P: 11.9 } },
  { label: bfluid, ml: 1000, kcal: 420, aa: 30, glucose: 75, lipid: 0, ions: { Na: 35, K: 20, Mg: 2.5, Ca: 2.5, P: 10 } },
  { label: n7, ml: 1000, kcal: 1200, aa: 40, glucose: 160, lipid: 40, ions: { Na: 32, K: 24, Mg: 2.2, Ca: 2, P: 10 } },
  { label: n7, ml: 1500, kcal: 1800, aa: 60, glucose: 240, lipid: 60, ions: { Na: 48, K: 36, Mg: 3.3, Ca: 3, P: 15 } },
  { label: n7, ml: 2000, kcal: 2400, aa: 80, glucose: 320, lipid: 80, ions: { Na: 64, K: 48, Mg: 4.4, Ca: 4, P: 20 } },
  { label: n7, ml: 2500, kcal: 3000, aa: 100, glucose: 400, lipid: 100, ions: { Na: 80, K: 60, Mg: 5.5, Ca: 5, P: 25 } },
  { label: central, ml: 986, kcal: 1100, aa: 50, glucose: 125, lipid: 38, ions: { Na: 40, K: 30, Mg: 5, Ca: 2.5, P: 12 } },
  { label: central, ml: 1970, kcal: 2200, aa: 100, glucose: 250, lipid: 75, ions: { Na: 80, K: 60, Mg: 10, Ca: 5, P: 25 } },
  { label: central, ml: 2463, kcal: 2700, aa: 125, glucose: 313, lipid: 94, ions: { Na: 100, K: 74, Mg: 12, Ca: 6.2, P: 31 } },
  { label: peripheral, ml: 1206, kcal: 800, aa: 38, glucose: 85, lipid: 34, ions: { Na: 30, K: 23, Mg: 3.8, Ca: 1.9, P: 9.9 } },
  { label: peripheral, ml: 1904, kcal: 1300, aa: 60, glucose: 135, lipid: 54, ions: { Na: 48, K: 36, Mg: 6, Ca: 3, P: 15.6 } },
].map(p => ({ ...p, id: p.label.license + "-" + p.ml }));

export const aaProducts = [
  { name: "Aminopoly-H", ml: 500, percent: 7.115, url: "https://www.ccpp.com.tw/upfiles/ADUpload/tw_product328306207.pdf" },
  { name: "Nephrosteril", ml: 250, percent: 7, url: "https://k2c.ktgh.com.tw/Public/tbDrug/201804201615467055.pdf" },
];

export const pnDefaults = {
  product: "", ml: "", kcal: "", aa: "", glucose: "", lipid: "",
  mode: "bag", hours: "24", rate: "", dailyMl: "",
  oralKcal: "0", oralProtein: "0", otherDextrose: "0", extraLipidMl: "0",
  extraAa: "", extraAaMl: "0",
  goalKcal: "", goalProtein: "", stockAa: "", stockGlucose: "", fluidLimit: "", planHours: "24", planLipidMl: "",
  yesterdayKcal: "", yesterdayProtein: "",
};

export function pnNumber(value: string) {
  return /^\d+(\.\d*)?$|^\.\d+$/.test(value.trim()) && Number.isFinite(Number(value)) ? Number(value) : NaN;
}

// A change in delivery is not a prescribed daily increment.
export function supplyDifference(today: number, baseline: string) {
  const previous = pnNumber(baseline);
  if (!(previous >= 0) || !Number.isFinite(today)) return null;
  return Math.round((today - previous) * 10) / 10;
}

export const targetDefaults = {
  source: "weight", kcalPerKg: "", measured: "", percent: "",
  startKcalPerKg: "", startProteinPerKg: "",
  renal: "general", usualKg: "", proteinPerKg: "",
};

// The fraction of energy expenditure does not apply to the protein goal.
export function pnTargets(settings: typeof targetDefaults, kg: number, phase: "early" | "progressive" | "recovery") {
  const starting = settings.source === "start";
  const measured = settings.source === "measured";
  const factor = pnNumber(settings.kcalPerKg);
  const demand = starting ? NaN : measured ? pnNumber(settings.measured) : kg * factor;
  const percent = pnNumber(settings.percent);
  const proteinKg = settings.renal === "general" ? kg : pnNumber(settings.usualKg);
  const proteinFactor = pnNumber(starting ? settings.startProteinPerKg : settings.proteinPerKg);
  const proteinLimit = settings.renal === "continuous" ? 1.7 : settings.renal === "intermittent" ? 1.5 : 1.3;
  const firstWeekEstimate = !starting && !measured && phase !== "recovery";
  const errors: string[] = [];
  let kcal: number;
  if (starting) {
    const initial = pnNumber(settings.startKcalPerKg);
    if (phase !== "early" || settings.renal !== "general") errors.push("此起始範例限一般成人重症急性早期，其他情境請改用個別評估。");
    else {
      if (!(initial >= 5 && initial <= 10)) errors.push("請填入起始熱量 5–10 kcal/kg/day。");
      if (!(proteinFactor >= 0.2 && proteinFactor <= 0.6)) errors.push("請填入起始蛋白 0.2–0.6 g/kg/day。");
    }
    kcal = Math.round(kg * initial);
  } else {
    if (!measured && !(factor >= 20 && factor <= 25)) errors.push("一般體重估算請選 20–25 kcal/kg/day；特殊情況可直接填寫個別目標。");
    if (measured && !(demand > 0)) errors.push("請輸入有效的實測能量消耗。");
    if (!(percent > 0 && percent <= 100)) errors.push("請填入今天預計供應的百分比（大於 0，最多 100%）。");
    else if (firstWeekEstimate && percent >= 70) errors.push("第一週僅用公式估算時，ESPEN 建議低於 70%，請重新評估。");
    else if (phase === "early" && percent > 70) errors.push("急性早期不宜超過實測消耗的 70%。");
    if (!(proteinKg > 0)) errors.push("腎病情境請確認病前或平常體重。");
    if (!(proteinFactor > 0)) errors.push("請填入今天的蛋白係數。");
    else if (proteinFactor > proteinLimit) errors.push(`超出本情境試算參考值 ${proteinLimit} g/kg/day，並非絕對上限。請個別評估後再手填目標。`);
    kcal = Math.round(demand * percent / 100);
  }
  const protein = Math.round(proteinKg * proteinFactor * 10) / 10;
  if (![kg, kcal, protein].every(n => n > 0 && Number.isFinite(n)) && !errors.length)
    errors.push("請核對體重與今日營養目標。");
  return { demand, proteinKg, proteinLimit, firstWeekEstimate, errors,
    goalKcal: errors.length ? "" : String(kcal), goalProtein: errors.length ? "" : String(protein) };
}

function dailySources(form: typeof pnDefaults, propofolMl: number) {
  const oralKcal = pnNumber(form.oralKcal);
  const oralProtein = pnNumber(form.oralProtein);
  const otherDextrose = pnNumber(form.otherDextrose);
  const extraLipidMl = pnNumber(form.extraLipidMl);
  const aaProduct = aaProducts.find(p => p.name === form.extraAa);
  const extraAa = aaProduct ? pnNumber(form.extraAaMl) * aaProduct.percent / 100 : 0;
  if (![propofolMl, oralKcal, oralProtein, otherDextrose, extraLipidMl, extraAa].every(n => Number.isFinite(n) && n >= 0))
    return;
  return {
    extraAa, oralProtein, extraLipidMl,
    baseKcal: oralKcal + propofolMl * 1.1 + otherDextrose * 3.4 + extraAa * 4,
    propofolFat: propofolMl * 0.1,
  };
}

// Two-in-one PN with separate 20% lipid. Oral/EN kcal already include oral protein.
export function planPn(form: typeof pnDefaults, kg: number, propofolMl: number) {
  const sources = dailySources({ ...form, extraLipidMl: "0" }, propofolMl);
  if (!sources) return { error: "請核對其他來源的單位與用量，沒有供應時請填 0。" };
  const kcal = pnNumber(form.goalKcal);
  const protein = pnNumber(form.goalProtein);
  const hours = pnNumber(form.planHours);
  if (!(kg > 0 && Number.isFinite(kg) && kcal > 0 && protein > 0 && hours > 0 && hours <= 24))
    return { error: "請確認全天熱量與蛋白目標均大於 0，主袋輸注時間大於 0 且不超過 24 小時。" };
  if (pnNumber(form.oralKcal) < sources.oralProtein * 4)
    return { error: "口服與 EN 的總熱量應包含蛋白熱量，請核對輸入。" };
  const suppliedProtein = sources.oralProtein + sources.extraAa;
  const aa = Math.max(0, protein - suppliedProtein);
  const remaining = kcal - sources.baseKcal - aa * 4;
  if (remaining <= 0) return { error: "其他來源加上所需胺基酸已達或超過熱量目標。請重評目標及現有供應，不再分配糖或脂肪。" };
  const { propofolFat } = sources;
  function scenario(ml: number) {
    const glucoseKcal = remaining - ml * 2;
    const glucose = glucoseKcal / 3.4;
    const gir = glucose * 1000 / (kg * hours * 60);
    const fatPerKg = (propofolFat + ml * 0.2) / kg;
    return { ml, glucoseKcal, glucose, gir, fatPerKg };
  }
  const choices = [100, 250].map(scenario);
  const lipidMl = pnNumber(form.planLipidMl);
  const partial = { aa, suppliedProtein, baseKcal: sources.baseKcal, remaining, choices };
  if (!Number.isFinite(lipidMl)) return { result: { ...partial, selected: undefined } };
  const selected = scenario(lipidMl);
  const warnings: string[] = [];
  if (suppliedProtein >= protein) warnings.push("其他來源已達蛋白目標，計算不再分配主袋胺基酸，請重評是否需要 PN。");
  if (selected.glucoseKcal <= 0) warnings.push("脂肪乳已用完或超出剩餘熱量，無法反推含糖主袋。請重評脂肪量與目標。");
  if (selected.gir > 5) warnings.push("主袋 GIR 超過 5 mg/kg/min，請重評葡萄糖量與輸注時數。");
  if (selected.fatPerKg > 1.5) warnings.push("含 Propofol 的靜脈脂肪已超過 1.5 g/kg/day，請重評用量與 TG。");
  const stockAa = pnNumber(form.stockAa);
  const stockGlucose = pnNumber(form.stockGlucose);
  const fluidLimit = pnNumber(form.fluidLimit);
  const validStock = stockAa > 0 && stockAa <= 100 && stockGlucose > 0 && stockGlucose <= 100;
  const volumes = validStock && selected.glucoseKcal > 0 ? {
    aaMl: aa * 100 / stockAa, glucoseMl: selected.glucose * 100 / stockGlucose,
  } : undefined;
  const required = volumes && volumes.aaMl + volumes.glucoseMl + selected.ml;
  const space = required !== undefined && fluidLimit > 0 ? fluidLimit - required : undefined;
  return { result: { ...partial, selected, warnings, volumes, required, space } };
}

export function calculatePn(form: typeof pnDefaults, kg: number, propofolMl: number) {
  const preset = pnProducts.find(p => p.id === form.product);
  const aa = pnNumber(form.aa);
  const glucose = pnNumber(form.glucose);
  const lipid = pnNumber(form.lipid);
  const bag = preset ?? {
    ml: pnNumber(form.ml), aa, glucose, lipid,
    kcal: form.product === "compound" ? aa * 4 + glucose * 3.4 + lipid * 10 : pnNumber(form.kcal),
  };
  const hours = pnNumber(form.hours);
  const dailyMl = form.mode === "bag" ? bag.ml : form.mode === "rate" ? pnNumber(form.rate) * hours : pnNumber(form.dailyMl);
  const sources = dailySources(form, propofolMl);
  if (!form.product) return { error: "請選擇商業配方或自訂配方。" };
  if (![kg, bag.ml, bag.kcal, bag.aa + bag.glucose + bag.lipid].every(n => Number.isFinite(n) && n > 0))
    return { error: "請確認計算體重、最終體積及整袋成分。沒有的成分請填 0，總熱量及體積須大於 0。" };
  if (!(hours > 0 && hours <= 24 && dailyMl > 0 && Number.isFinite(dailyMl)))
    return { error: "請填入正數流速或總量，輸注時數須大於 0 且不超過 24 小時。" };
  if (!sources) return { error: "請核對其他來源，沒有供應的項目請填 0。" };
  const { extraAa, oralProtein, extraLipidMl } = sources;

  const fraction = dailyMl / bag.ml;
  const rate = dailyMl / hours;
  const pnKcal = bag.kcal * fraction;
  const dailyAa = bag.aa * fraction;
  const dailyGlucose = bag.glucose * fraction;
  const dailyLipid = bag.lipid * fraction;
  // Use the infusion interval, not an assumed 24-hour average, for GIR.
  const gir = dailyGlucose * 1000 / (kg * hours * 60);
  const ivLipid = dailyLipid + sources.propofolFat + extraLipidMl * 0.2;
  const otherKcal = sources.baseKcal + extraLipidMl * 2;
  const warnings: string[] = [];
  if (preset) {
    const { maxRate, maxDaily, minHours } = preset.label;
    if (maxRate && rate > maxRate * kg) warnings.push("流速超過此產品的成人仿單上限。");
    if (maxDaily && dailyMl > maxDaily * kg) warnings.push("每日輸注量超過此產品的成人仿單建議上限。");
    if (minHours && hours < minHours) warnings.push(`輸注時間短於仿單建議的 ${minHours}–24 小時。`);
    if (preset.label === bfluid && dailyMl > 2500) warnings.push("超過 Bfluid 日本仿單成人每日上限 2,500 mL。");
  }
  if (fraction > 1) warnings.push("超過一袋，總量假設有同配方續袋。若只給一袋，請改用整袋模式。");
  if (gir > 5) warnings.push("僅 PN 的 GIR 已超過 5 mg/kg/min，另核對同時輸注的葡萄糖。");
  if (ivLipid > 1.5 * kg) warnings.push("合計靜脈脂肪超過 1.5 g/kg/day，請重評脂肪來源與 TG。");
  return { result: {
    bag, rate, dailyMl, fraction, pnKcal, dailyAa, dailyGlucose, dailyLipid, gir, ivLipid,
    extraAa, otherKcal, totalKcal: pnKcal + otherKcal, totalProtein: dailyAa + oralProtein + extraAa, warnings,
  } };
}
