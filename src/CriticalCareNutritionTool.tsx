import { useMemo, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { aaProducts, calculatePn, planPn, pnDefaults, pnNumber, pnProducts, pnTargets, supplyDifference, targetDefaults } from "./parenteralNutrition";
import "./CriticalCareNutritionTool.css";

type Tab = "calculator" | "pn" | "refeeding" | "notes";
type Phase = "early" | "progressive" | "recovery";
type WeightBasis = "actual" | "adjusted" | "ideal";
type Perfusion = "unknown" | "stable" | "borderline" | "unstable";
const ACCENT = "#0D9488";

const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d;
const num = (v: string) => Number.parseFloat(v) || 0;

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) { return <label style={S.field}><span style={S.label}>{label}</span>{children}{hint && <span style={S.hint}>{hint}</span>}</label>; }
function NoteCard({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) { return <details open={open} style={S.noteCard}><summary style={S.noteSummary}>{title}</summary><div style={S.noteBody}>{children}</div></details>; }
function Table({ columns, rows }: { columns: string[]; rows: string[][] }) {
  return <div style={S.tableWrap}>
    <table className="nutrition-reference">
      <thead><tr>{columns.map(c => <th key={c} style={S.th} scope="col">{c}</th>)}</tr></thead>
      <tbody>{rows.map(([title, ...cells]) => <tr key={title}>
        <th scope="row" style={{ ...S.tdStrong, textAlign: "left" }}>{title}</th>
        {cells.map((v, i) => <td key={columns[i+1]} style={S.td}>
          {cells.length > 1 && <strong aria-hidden="true">{columns[i+1]}：</strong>}{v}
        </td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}
function Metric({ label, value, sub }: { label: string; value: string; sub: string }) { return <div style={S.metric}><div style={S.metricLabel}>{label}</div><div style={S.metricValue}>{value}</div><div style={S.metricSub}>{sub}</div></div>; }

export default function CriticalCareNutritionTool() {
  const [tab, setTab] = useState<Tab>("pn");
  const [pn, setPn] = useState(pnDefaults);
  const [planning, setPlanning] = useState(false);
  const [goals, setGoals] = useState(targetDefaults);
  const [weight, setWeight] = useState("60");
  const [height, setHeight] = useState("165");
  const [sex, setSex] = useState<"F"|"M">("F");
  const [phase, setPhase] = useState<Phase>("early");
  const [weightBasis, setWeightBasis] = useState<WeightBasis>("actual");
  const [formulaDensity, setFormulaDensity] = useState("1.2");
  const [feedingHours, setFeedingHours] = useState("24");
  const [propofolRate, setPropofolRate] = useState("0");
  const [propofolHours, setPropofolHours] = useState("24");
  const [refeedingChecks, setRefeedingChecks] = useState<Record<string, boolean>>({});
  const [perfusion, setPerfusion] = useState<Perfusion>("unknown");
  const [feedingBarriers, setFeedingBarriers] = useState<Record<string, boolean>>({});

  const calc = useMemo(() => {
    const w = num(weight); const h = num(height); const inchesOver5ft = Math.max(0, h / 2.54 - 60);
    const ibw = sex === "M" ? 50 + 2.3 * inchesOver5ft : 45.5 + 2.3 * inchesOver5ft;
    const bmi = w && h ? w / ((h / 100) ** 2) : 0;
    const adj = ibw + 0.4 * (w - ibw);
    const basis = weightBasis === "ideal" ? ibw : weightBasis === "adjusted" ? adj : w;
    const phaseTarget = phase === "early" ? [15, 20] : phase === "progressive" ? [20, 25] : [25, 30];
    const energyLow = round(basis * phaseTarget[0]); const energyHigh = round(basis * phaseTarget[1]);
    const proteinLow = round(basis * 1.2, 1); const proteinHigh = round(basis * 1.3, 1);
    const propofol = round(num(propofolRate) * num(propofolHours) * 1.1);
    const nonPropofolLow = Math.max(0, energyLow - propofol); const nonPropofolHigh = Math.max(0, energyHigh - propofol);
    const density = num(formulaDensity); const hours = num(feedingHours) || 24;
    const volumeLow = density ? round(nonPropofolLow / density) : 0; const volumeHigh = density ? round(nonPropofolHigh / density) : 0;
    const rateLow = round(volumeLow / hours, 1); const rateHigh = round(volumeHigh / hours, 1);
    const riskCount = Object.values(refeedingChecks).filter(Boolean).length;
    return { ibw: round(ibw,1), adj: round(adj,1), bmi: round(bmi,1), basis, energyLow, energyHigh, proteinLow, proteinHigh, propofol, nonPropofolLow, nonPropofolHigh, volumeLow, volumeHigh, rateLow, rateHigh, riskCount };
  }, [weight,height,sex,phase,weightBasis,formulaDensity,feedingHours,propofolRate,propofolHours,refeedingChecks]);

  const toggleRisk = (key: string) => setRefeedingChecks(v => ({ ...v, [key]: !v[key] }));
  const toggleBarrier = (key: string) => setFeedingBarriers(v => ({ ...v, [key]: !v[key] }));
  const hasBarrier = Object.values(feedingBarriers).some(Boolean);
  const feedingStatus = perfusion === "unknown" ? "unknown" : hasBarrier || perfusion === "unstable" ? "hold" : perfusion === "borderline" ? "trophic" : "start";

  const validPatient = pnNumber(weight) > 0 && pnNumber(height) > 0 && calc.basis > 0 && Number.isFinite(calc.basis);
  const validPropofol = pnNumber(propofolRate) >= 0 && pnNumber(propofolHours) > 0 && pnNumber(propofolHours) <= 24;
  return <div style={{ WebkitTextSizeAdjust: "100%", textSizeAdjust: "100%", fontSize: 14, lineHeight: 1.6 }}>
    <header style={S.header}><div style={S.kicker}>ICU nutrition</div><h1 style={S.title}>重症營養工具</h1><p style={S.subtitle}>成人靜脈營養配方核對、腸道灌食與再餵食風險</p></header>
    <div style={S.tabs}>{([['pn','TPN / 商業配方'],['calculator','EN / 灌食'],['refeeding','再餵食風險'],['notes','讀書筆記']] as const).map(([id,label])=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(id)} style={{...S.tab,...(tab===id?S.tabActive:{})}}>{label}</button>)}</div>

    {tab === "calculator" && <>
      <section style={S.notice}><strong>先看病人能不能餵，再算多少。</strong>休克未控制、升壓劑快速增加、腸缺血或腹腔 compartment syndrome 時，不應硬推 full feeding。穩定後優先 EN，早期逐步增加。</section>
      <section style={S.section}>
        <div style={S.sectionTitle}>第 1 步：現在能不能開始 EN？</div>
        <div style={S.label}>血流動力學與組織灌流趨勢</div>
        <div style={S.choiceGrid}>{([
          ["stable","穩定或改善","復甦大致完成；升壓劑穩定/下降；lactate、尿量與末梢灌流未惡化"],
          ["borderline","邊緣但未惡化","仍需穩定劑量升壓劑，或有較高 intolerance 風險；可考慮低量試餵"],
          ["unstable","不穩定或惡化","shock 未控制、升壓劑快速增加，或 lactate/酸中毒/末梢灌流惡化"],
        ] as const).map(([id,title,desc])=><button type="button" key={id} onClick={()=>setPerfusion(id)} style={{...S.choice,...(perfusion===id?S.choiceActive:{})}}><strong>{title}</strong><span>{desc}</span></button>)}</div>
        <div style={{...S.label,marginTop:14}}>目前是否有下列任一情況？</div>
        <div style={S.barrierGrid}>{[
          ["ischemia","明確或高度懷疑 bowel ischemia"],
          ["obstruction","Bowel obstruction / ileus 合併明顯 distension"],
          ["acs","Abdominal compartment syndrome"],
          ["bleeding","Active upper GI bleeding 尚未控制"],
          ["respiratory","危及生命且未控制的 hypoxemia、hypercapnia 或 acidosis"],
          ["fistula","High-output fistula 且無法建立 distal feeding access"],
          ["grv","GRV >500 mL/6 hr"],
        ].map(([key,label])=><label key={key} style={{...S.check,...(feedingBarriers[key]?S.checkActive:{})}}><input type="checkbox" checked={!!feedingBarriers[key]} onChange={()=>toggleBarrier(key)}/>{label}</label>)}</div>
        <div style={{...S.feedingDecision,...(feedingStatus === "hold" ? S.decisionHold : feedingStatus === "trophic" ? S.decisionTrophic : feedingStatus === "start" ? S.decisionStart : S.decisionUnknown)}}>
          <strong>{feedingStatus === "hold" ? "先暫緩 EN" : feedingStatus === "trophic" ? "可考慮低量試餵" : feedingStatus === "start" ? "可以開始 EN" : "請先選擇灌流狀態"}</strong>
          <span>{feedingStatus === "hold" ? "先處理病因並重新評估。下方仍可計算未來營養目標，但不可直接把結果當成目前灌食速度。" : feedingStatus === "trophic" ? "可依院內流程考慮 continuous trophic EN 10-20 mL/hr，暫不追 full target；密切追蹤灌流與腹部耐受。" : feedingStatus === "start" ? "可進入下方計算；通常由低速 continuous EN 起始，再依耐受、病程與再餵食風險推進。" : "完成這一步後，工具才會告訴你下方數字是起始處方、低量試餵，還是僅供後續規劃。"}</span>
        </div>
      </section>
    </>}
    {tab === "pn" && <section style={S.section}>
      <div style={{ ...S.pair, marginBottom: 12 }}>
        <button style={{ ...S.tab, ...(planning ? S.tabActive : {}) }} aria-pressed={planning}
          onClick={() => setPlanning(true)}>自配 TPN 試算</button>
        <button style={{ ...S.tab, ...(!planning ? S.tabActive : {}) }} aria-pressed={!planning}
          onClick={() => setPlanning(false)}>現有配方核對</button>
      </div>
      {planning ? <p style={S.body}>從全天熱量、蛋白目標反推主袋的胺基酸與葡萄糖，20% 脂肪乳另瓶計算。這是營養量試算，不是可直接調製的處方。</p> : <Field label="靜脈營養配方與混合後容量">
        <select aria-label="品項與混合後容量" style={S.input} value={pn.product}
          onChange={e => setPn({ ...pn, product: e.target.value, ml: "", kcal: "", aa: "", glucose: "", lipid: "" })}>
          <option value="">選擇商業袋或自訂配方</option>
          <optgroup label="院內常用">
            <option value="026388-493">493 mL 透析 · SmofKabiven 中央</option>
            <option value="025203-1477">1477 mL 紅 · SmofKabiven 中央</option>
            <option value="025150-1448">1448 mL 周邊 · SmofKabiven</option>
            <option value="025179-1000">Bfluid 1000 mL</option>
          </optgroup>
          <optgroup label="Oliclinomel：先確認為 N7-1000E">
            {pnProducts.filter(p => p.label.license === "024270").map(p => <option key={p.id} value={p.id}>N7-1000E · {p.ml} mL</option>)}
          </optgroup>
          <option value="compound">已知克數的自配袋（核對）</option>
          <option value="custom">其他商業袋（依標示填寫）</option>
          <optgroup label="其他規格（非院內清單）">
            {pnProducts.filter(p => ![493,1477,1448,1000].includes(p.ml) && p.label.license !== "024270").map(p => <option key={p.id} value={p.id}>{p.ml} mL · {p.label.name}</option>)}
          </optgroup>
        </select>
      </Field>}
    </section>}
    {(tab === "pn" || tab === "calculator") && <>
      <section style={S.section}><div style={S.sectionTitle}>病人與病程</div><div style={S.patientGrid}>
        <div style={S.pair}>
        <Field label="實際體重" hint="kg"><input value={weight} onChange={e=>setWeight(e.target.value)} inputMode="decimal" style={S.input}/></Field>
        <Field label="身高" hint="cm"><input value={height} onChange={e=>setHeight(e.target.value)} inputMode="decimal" style={S.input}/></Field>
        </div>
        <div style={S.pair}>
        <Field label="生理性別" hint="用於 IBW 估算"><select value={sex} onChange={e=>setSex(e.target.value as "F"|"M")} style={S.input}><option value="F">Female</option><option value="M">Male</option></select></Field>
        <Field label="計算體重"><select value={weightBasis} onChange={e=>setWeightBasis(e.target.value as WeightBasis)} style={S.input}><option value="actual">實際體重</option><option value="adjusted">AdjBW</option><option value="ideal">IBW</option></select></Field>
        </div>
        <div style={S.pair}>
        <Field label="病程階段"><select aria-label="病程階段" value={phase} onChange={e=>{setPhase(e.target.value as Phase);setGoals({...goals, percent:""});}} style={S.input}><option value="early">急性早期</option><option value="progressive">逐步推進</option><option value="recovery">恢復期</option></select><span style={S.hint}>{tab === "pn" ? (phase === "early" ? "前 3 天或仍在急性早期" : phase === "progressive" ? "第 4–7 天且已穩定" : "第一週後且穩定") : (phase === "early" ? "Day 1–2" : phase === "progressive" ? "Day 3–7" : "病況穩定")}</span></Field>
        {validPatient && <div style={S.smallInfo}>BMI {calc.bmi} kg/m²<br/>IBW {calc.ibw} kg · AdjBW {calc.adj} kg<br/><strong>目前採 {round(calc.basis,1)} kg 計算</strong></div>}
        </div>
        <div style={S.pair}>
        <Field label="Propofol 流速" hint="mL/hr；沒有填 0"><input value={propofolRate} onChange={e=>setPropofolRate(e.target.value)} inputMode="decimal" style={S.input}/></Field>
        <Field label="Propofol 輸注時數" hint="hr/day"><input value={propofolHours} onChange={e=>setPropofolHours(e.target.value)} inputMode="decimal" style={S.input}/></Field>
        </div>
      </div></section>
      {!validPatient || !validPropofol ? <section role="alert" style={S.notice}>請確認體重與身高為正數、Propofol 流速不小於 0，輸注時數大於 0 且不超過 24。</section> : <>
      {tab === "pn" ? <p style={S.body}>Propofol 已計入 {calc.propofol} kcal/day，{planning ? "會從今天的總目標扣除。" : "已包含在全天合計內。"}</p> :
      <section style={S.metricGrid}><Metric label="熱量區間" value={`${calc.energyLow}-${calc.energyHigh} kcal/day`} sub={phase === "early" ? "粗估 15-20 kcal/kg；避免早期 overfeeding" : phase === "progressive" ? "粗估 20-25 kcal/kg，依耐受逐步接近目標" : "粗估 25-30 kcal/kg，仍以 indirect calorimetry 優先"}/><Metric label="蛋白目標" value={`${calc.proteinLow}-${calc.proteinHigh} g/day`} sub="一般 ICU 粗估 1.2-1.3 g/kg/day，逐步達標"/><Metric label="Propofol 熱量" value={`${calc.propofol} kcal/day`} sub={`${num(propofolRate)} mL/hr × ${propofolHours} hr × 1.1 kcal/mL`}/></section>}
      {weightBasis !== "actual" && calc.bmi < 30 && <div style={S.caution}><strong>目前 BMI {calc.bmi}，通常不需要自行改用 IBW/AdjBW。</strong>一般非肥胖 ICU 成人的 kcal/kg 與 protein/kg 多以 actual body weight 粗估；特殊體型與水腫請由營養師個別決定計算體重。</div>}
      </>}
    </>}
    {tab === "pn" && !planning && !pn.product && <PnNotes />}
    {tab === "pn" && (planning || pn.product) && <>
      {(calc.riskCount > 0 || perfusion === "unstable") && <section style={S.notice}>已勾選再餵食風險因子或灌流不穩定。先評估復甦、血糖、磷、鉀、鎂與 thiamine，勿直接補足熱量差額。</section>}
      <PnReview planning={planning} form={pn} setForm={setPn} targets={calc} basis={weightBasis}
        goals={goals} setGoals={setGoals} phase={phase} highRisk={calc.riskCount > 0 || perfusion === "unstable"}
        propofolMl={num(propofolRate) * num(propofolHours)} valid={validPatient && validPropofol} />
    </>}
    {tab === "calculator" && validPatient && validPropofol && <>
      <section style={S.section}><div style={S.sectionTitle}>{feedingStatus === "hold" ? "Enteral nutrition 未來目標（目前先暫緩）" : feedingStatus === "trophic" ? "Enteral nutrition 目標（目前先低量試餵）" : "Enteral nutrition 處方草稿"}</div><div style={S.grid3}>
        <Field label="配方熱量密度" hint="kcal/mL"><input value={formulaDensity} onChange={e=>setFormulaDensity(e.target.value)} inputMode="decimal" style={S.input}/></Field>
        <Field label="每日實際灌食時數" hint="hr/day；預留停餵時間"><input value={feedingHours} onChange={e=>setFeedingHours(e.target.value)} inputMode="decimal" style={S.input}/></Field>
      </div>
      <div style={S.prescription}><div><span style={S.prescriptionLabel}>扣除 propofol 後，配方需提供</span><strong>{calc.nonPropofolLow}-{calc.nonPropofolHigh} kcal/day</strong></div><div><span style={S.prescriptionLabel}>每日配方量</span><strong>{calc.volumeLow}-{calc.volumeHigh} mL/day</strong></div><div><span style={S.prescriptionLabel}>若連續灌 {num(feedingHours)||24} 小時</span><strong>{calc.rateLow}-{calc.rateHigh} mL/hr</strong></div></div>
      <div style={S.caution}><strong>{feedingStatus === "hold" ? "目前先不要依這個 rate 開始 EN。" : feedingStatus === "trophic" ? "目前建議只把完整 rate 當作後續目標。" : "不是直接從完整目標 rate 開始。"}</strong>{feedingStatus === "hold" ? "待 shock、灌流或腸道禁忌改善後重新評估；必要時依病程與營養風險評估 PN。" : "可依院內 protocol 以 10-20 mL/hr trophic EN 起始，每 4-12 小時增加 10-25 mL/hr；再餵食高風險需更慢，並先補 thiamine / 電解質。"}</div></section>
      <section style={S.section}><div style={S.sectionTitle}>結果怎麼使用</div><Table columns={["問題","bedside 做法"]} rows={[["有 indirect calorimetry（代謝車實測）？","它利用氧氣消耗量與二氧化碳產生量，測出目前 energy expenditure；優先用實測值。急性早期先給約 70%，day 3 後逐步接近 80-100%，避免 overfeeding。"],["沒有 IC？","用 kcal/kg 只是起始粗估；看病程、營養前史、肥胖、活動、體溫與治療反應調整。"],["蛋白怎麼給？","與非蛋白熱量分開思考；逐步推向約 1.3 g/kg/day。CRRT、大傷口、燒傷可能需求更高，需營養師個別化。"],["胃殘餘量？","不建議因單一低度 GRV 自動停餵；若持續嘔吐、腹脹、疼痛、灌食不耐或 GRV >500 mL/6 h，重評促動劑、幽門後餵食與腹部病因。"]]} /></section>
    </>}

    {tab === "refeeding" && <>
      <section style={S.section}><div style={S.sectionTitle}>快速風險盤點</div><p style={S.body}>下列不是完整 ASPEN 分級，但可用來提醒你停下來做正式評估。勾選越多，越不適合直接 full feeding。</p><div style={S.checkGrid}>{[
        ["littleIntake","幾乎沒吃 >5-7 天，或長期攝取明顯不足"],["weightLoss","近期顯著非預期體重下降 / 明顯 muscle or fat loss"],["lowElectrolytes","開始前 K、Mg 或 phosphate 低，或需大量補充"],["alcohol","Alcohol use disorder"],["malabsorption","Malabsorption、prolonged vomiting/diarrhea、short bowel、bariatric surgery"],["highRiskDisease","癌症、重度感染、神經性厭食、長期利尿劑/制酸劑、化療等高風險情境"],
      ].map(([key,label])=><label key={key} style={S.check}><input type="checkbox" checked={!!refeedingChecks[key]} onChange={()=>toggleRisk(key)}/>{label}</label>)}</div></section>
      <section style={{...S.resultBox, ...(calc.riskCount>=2?S.resultHigh:S.resultLow)}}><div style={S.resultCount}>{calc.riskCount}</div><div><strong>{calc.riskCount>=2?"有多項風險訊號：先按再餵食高風險處理":"仍需看完整病史、營養檢查與電解質"}</strong><div style={S.body}>風險不是靠單一 phosphate 判斷；正常的 baseline 值也不能排除餵食後快速下降。</div></div></section>
      <section style={S.sequence}><div style={S.sectionTitle}>高風險起始路徑</div>{[
        ["餵食前","抽 K/Mg/P/glucose；缺乏先補。Thiamine 100 mg 在 dextrose/feeding 前給，之後 100 mg/day 5-7 天或更久（嚴重缺乏依院內 protocol 使用更高劑量）。"],
        ["Day 1","ASPEN：10-20 kcal/kg（或 100-150 g dextrose）/ first 24 h；極高風險可更保守並由營養團隊個別化。所有 IV dextrose 也要算。"],
        ["推進","每 1-2 天增加約目標的 33%；若電解質難以矯正或快速下降，減少 calories/dextrose 約 50%，暫緩推進。"],
        ["監測","高風險前 3 天 K/Mg/P 可 q12h；另看 glucose、fluid balance、體重、edema、HR、呼吸與神經症狀。"],
      ].map(([t,b],i)=><div key={t} style={S.step}><span style={S.stepNo}>{i+1}</span><div><div style={S.stepTitle}>{t}</div><div style={S.body}>{b}</div></div></div>)}</section>
      <NoteCard title="什麼才算 refeeding syndrome？" open><p style={S.body}>ASPEN 定義是在重新引入 calories 後 5 天內，P、K、Mg 任一下降：10-20% 為 mild、20-30% 為 moderate、&gt;30% 或伴器官功能障礙 / thiamine deficiency 為 severe。它不只是低磷；水鈉滯留、心衰、呼吸衰竭、arrhythmia、delirium 都可能出現。</p></NoteCard>
    </>}

    {tab === "notes" && <>
      <NoteCard title="營養處置的思考順序" open><div style={S.flow}>{[
        ["血流動力學穩定嗎？","先看 shock、升壓劑與組織灌流趨勢。"],
        ["腸道現在能使用嗎？","排除腸缺血、阻塞、腹腔 compartment syndrome 等暫緩 EN 的情況。"],
        ["有再餵食風險嗎？","決定起始 calories、thiamine 與 K/Mg/P 監測強度。"],
        ["病程在哪個階段？","急性早期先避免 overfeeding，穩定後再逐步接近目標。"],
        ["計算營養目標","整合 energy、protein 與 propofol、dextrose 等 non-nutrition calories。"],
        ["開始、推進、每天重評","比較處方量與實際收到量，依耐受、灌流與病程調整。"],
      ].map(([title,desc],i)=><div key={title} style={S.flowRow}><div style={S.flowRail}><span style={S.flowNo}>{i+1}</span>{i<5&&<span style={S.flowLine}/>}</div><div style={S.flowContent}><strong>{title}</strong><span>{desc}</span></div></div>)}</div></NoteCard>
      <PnNotes />
      <NoteCard title="怎麼判斷病人能不能餵？" open>
        <p style={S.body}><strong>這裡的「餵」主要指 enteral nutrition（EN）。</strong>不要只問「有沒有用升壓劑」或「有沒有腸音」，而要依序確認：灌流是否穩定、腸道有沒有結構性或缺血性危險、開始後是否耐受。</p>
        <Table columns={["判斷","bedside 線索","怎麼做"]} rows={[
          ["可以開始 EN","復甦完成或正在改善；MAP/升壓劑大致穩定或下降；lactate、尿量、末梢灌流沒有持續惡化；無腸缺血、阻塞或腹腔 compartment syndrome。","優先由胃開始 continuous EN；一般可先 10-20 mL/hr，再依耐受、病程與再餵食風險逐步增加。"],
          ["先低量試餵並密切看","仍使用穩定劑量 vasopressor、治療性低溫、intra-abdominal hypertension 但尚未達 compartment syndrome，或其他較高 intolerance 風險。","使用 trophic/low-dose EN，不急著餵滿；同時追灌流、腹部症狀、胃殘餘與升壓劑趨勢。"],
          ["先暫緩 EN","未控制 shock、升壓劑快速增加或組織低灌流持續；明確/高度懷疑 bowel ischemia；bowel obstruction；abdominal compartment syndrome；active upper GI bleeding 尚未控制；危及生命且未控制的 hypoxemia、hypercapnia 或 acidosis；high-output fistula 且無法在遠端建立餵食通路；GRV >500 mL/6 hr。","先處理病因與復甦。狀況控制後重新評估，不是永久禁食；若 EN 確實不可行，再依營養風險與病程評估 PN。"],
        ]}/>
        <div style={S.caution}><strong>沒有公認的單一 vasopressor 劑量切點。</strong>比起某一個 norepinephrine 數字，更重要的是需求正在上升、持平或下降，以及 lactate、末梢灌流、腹壓與器官功能的整體趨勢。</div>
      </NoteCard>
      <NoteCard title="開始餵以後，什麼情況要停下來重評？">
        <Table columns={["警訊","要想什麼"]} rows={[
          ["新出現或加劇的腹痛、腹脹、腹膜刺激徵象","feeding intolerance、ileus、obstruction、bowel ischemia 或 abdominal compartment syndrome。鎮靜病人不一定能說痛，要合併理學檢查與灌流判斷。"],
          ["升壓劑需求上升、lactate 持續上升、末梢灌流或代謝性酸中毒惡化","先停推進甚至暫停 EN，重新確認 shock 與腸道灌流；不要在低灌流時硬追 calories。"],
          ["反覆 vomiting、明顯 regurgitation/aspiration，或 GRV >500 mL/6 hr","重評藥物與腹部病因；可考慮 prokinetic、降低 rate、continuous feeding 或 post-pyloric access。"],
          ["腹瀉","通常不是單獨停 EN 的理由；先找感染、藥物、sorbitol、抗生素、滲透壓與糞便阻塞溢流，必要時調整配方或速度。"],
        ]}/>
        <p style={S.body}><strong>腸音消失本身也不是 EN 的絕對禁忌。</strong>腸音不能可靠代表小腸吸收與灌流；真正要排除的是 obstruction、ischemia、嚴重 distension、compartment syndrome 與持續低灌流。</p>
      </NoteCard>
      <NoteCard title="EN、PN 到底怎麼選？"><Table columns={["情境","原則"]} rows={[["能使用腸道","優先 early EN，通常 ICU admission 後 48 h 內；不需要一開始就 full target。"],["EN 有禁忌","未控制 shock/嚴重低灌流、腸缺血、active GI bleeding 未控制、abdominal compartment syndrome、high-output fistula 無 distal access 等先暫緩。"],["EN 不足","低營養風險者可觀察，通常 3-7 天內依缺口與病程考慮 supplemental PN；嚴重 malnutrition 且 EN 不可行可更早考慮，但仍須防 refeeding。"],["升壓劑中","不是絕對禁忌；若 dose 穩定/下降且 perfusion 改善，可低量 EN 嚴密觀察。dose 快速上升、lactate/灌流惡化則暫緩。"]]} /></NoteCard>
      <NoteCard title="熱量：為什麼不能第一天就餵滿？"><p style={S.body}>急性早期身體會自行產生內源性 glucose，外加 calories 無法把這部分關掉；直接餵滿容易 overfeeding，增加 hyperglycemia、CO₂ production、脂肪肝與 feeding intolerance。ESPEN 偏向早期 hypocaloric，逐步在 day 3 後接近 measured expenditure。</p></NoteCard>
      <NoteCard title="Indirect calorimetry 是什麼？">
        <p style={S.body}><strong>它是用呼吸氣體「實測」病人當下的能量消耗。</strong>儀器測量 oxygen consumption（VO₂）與 carbon dioxide production（VCO₂），再用 Weir equation 換算 resting energy expenditure（REE，kcal/day）。因此叫 indirect：不是直接量熱，而是由氣體交換推算產熱。</p>
        <Table columns={["問題","重點"]} rows={[
          ["怎麼測？","插管病人可把 metabolic cart 接在呼吸器迴路；可自行呼吸者可使用透明罩 canopy。通常需在相對安靜、設定穩定時連續測量一段時間。"],
          ["比 kcal/kg 好在哪？","kcal/kg 與預測公式只根據族群平均值粗估；IC 能反映 fever、sedation、ventilator、sepsis、肥胖與不同病程造成的個別差異。"],
          ["結果怎麼看？","儀器常回報 REE，例如 1,650 kcal/day。這是估計能量消耗，不代表急性第一天就要立刻灌滿 1,650 kcal。仍須依病程逐步給予。"],
          ["什麼時候不可靠？","氣漏、胸管大量漏氣、很高 FiO₂、ECMO、氣體交換快速變動、病人躁動或儀器校正不良時可能失真；需看設備限制與測量品質。"],
          ["它會算蛋白嗎？","不會。IC 主要協助設定 energy；protein 仍要依體重、病程、腎臟替代治療、傷口與營養狀態另外規劃。"],
        ]}/>
      </NoteCard>
      <NoteCard title="蛋白：不是熱量附屬品"><ul style={S.list}><li>一般 critically ill adult 常以約 1.3 g/kg/day progressively delivered 為方向。</li><li>不要因為早期 calories 較低，就完全不思考 protein；但也不需第一天暴衝到高蛋白。</li><li>AKI 未透析不代表一律限蛋白；CRRT 會增加 amino acid loss，常需更高蛋白並追 nitrogen balance/urea tolerance。</li><li>嚴重肥胖病人需另依 obesity-specific protocol 用 IBW/actual weight 設定 hypocaloric high-protein strategy，不直接套一般 actual-weight kcal。</li></ul></NoteCard>
      <NoteCard title="常被忘記的 non-nutrition calories"><Table columns={["來源","怎麼算 / 注意"]} rows={[["Propofol","約 1.1 kcal/mL；高流速可貢獻數百 kcal/day，也帶 lipid load。"],["Dextrose infusion","Dextrose 約 3.4 kcal/g；D5W 1 L 約 170 kcal。"],["Citrate CRRT","依 citrate solution 與代謝量可提供 calories，需看機型/處方。"],["口服藥糖漿 / lipid carrier","量通常較小，但大量或長期仍可能影響總量與 glucose。"]]} /></NoteCard>
      <NoteCard title="每天 rounds 要問什麼？"><ul style={S.list}><li>實際收到多少 kcal/protein？停餵原因與小時數？</li><li>腹脹、疼痛、vomiting、stool、GRV、腹壓、lactate/perfusion 有沒有變化？</li><li>K/Mg/P、glucose、TG、urea、LFT、fluid balance、體重與 edema。</li><li>Propofol/dextrose calories、CRRT、傷口/引流、fever、steroid 是否改變需求。</li><li>今天可否增加？若沒達標，真正障礙是 intolerance、流程中斷，還是處方 rate 太低？</li></ul></NoteCard>
      <div style={S.sources}>主要依據：ESPEN Practical and Partially Revised Guideline: Clinical Nutrition in the ICU (2023)；ASPEN Adult Critical Care Guideline (2021)；ASPEN Consensus Recommendations for Refeeding Syndrome (2020)。計算為 bedside 粗估，indirect calorimetry 與營養師評估優先。</div>
    </>}
  </div>;
}

function differenceText(today: number, baseline: string, unit: string) {
  const delta = supplyDifference(today, baseline);
  if (delta === null) return "請確認數值";
  if (!delta) return "相同";
  return `${delta > 0 ? "多" : "少"} ${Math.abs(delta)} ${unit}`;
}

type PnForm = typeof pnDefaults;
type Targets = { bmi: number; basis: number };

function NutritionExamples() {
  return <>
    <NoteCard title="第一天怎麼決定起始量？">
      <p style={S.body}>以初次接受營養支持、灌流穩定、無實測消耗的一般重症成人為例。若有再餵食高風險、肥胖、明顯水腫、腎病或透析，需個別評估。</p>
      <p style={S.body}><strong>ESPEN 速查表：</strong>起始總熱量 5–10 kcal/kg/day、蛋白 0.2–0.6 g/kg/day。以下三列只是試算範例，並非指引分級。熱量和蛋白分開評估，不必固定配對。</p>
      <Table columns={["情境舉例", "熱量試算（kcal/kg/day）", "蛋白試算（g/kg/day）"]} rows={[
        ["復甦完成、灌流已穩定，尚不清楚營養耐受性", "5", "0.2–0.3"],
        ["病況穩定，仍在觀察代謝耐受性", "7–8", "0.3–0.4"],
        ["灌流、代謝穩定且耐受良好", "10", "0.5–0.6"],
      ]} />
      <p style={S.body}>「第一天」指開始營養支持，不是第一次開 PN。若已經進食或灌食，應先算全天總攝取量，不能把這些數字當成額外的 PN 劑量。</p>
    <p style={S.body}><a href="https://www.espen.org/images/files/ESPEN-Fact-Sheets/ESPEN-Fact-Sheet-Nutrition-in-ICU.pdf" target="_blank" rel="noreferrer">ESPEN ICU 速查表：起始熱量與蛋白</a></p>
    </NoteCard>
    <NoteCard title="第二天要加多少？（60 kg 算例）">
      <p style={S.body}>即使病況穩定，ESPEN 也沒有指定第二天一律增加的量。先看昨天實際攝取及耐受，再把今天考慮的配方和昨天比較。起始範圍不是第二天的上限。</p>
      <Table columns={["項目", "第一天實際", "第二天試算", "差額"]} rows={[
        ["熱量係數（kcal/kg/day）", "8", "10", "+2"],
        ["總熱量（kcal/day）", "60 × 8 = 480", "60 × 10 = 600", "+120"],
        ["蛋白係數（g/kg/day）", "0.4", "0.5", "+0.1"],
        ["總蛋白（g/day）", "60 × 0.4 = 24", "60 × 0.5 = 30", "+6"],
      ]} />
      <p style={S.body}><strong>多出的 120 kcal 和 6 g 蛋白是兩天的差額，不是每天固定加量。</strong>總熱量已含蛋白熱量，不要重複加計。</p>
      <p style={S.body}><strong>先算昨天實際收到多少。</strong>加總口服、EN、PN、Propofol 與其他靜脈葡萄糖。昨天總熱量 ÷ 全天需求 × 100% 是已達比例，不能只看原醫囑。</p>
      <p style={S.body}><strong>可以考慮逐步增加：</strong>灌流穩定或改善，血糖、三酸甘油酯、磷、鉀、鎂和液體平衡可接受，且目前餵食耐受。蛋白另看實際攝取、尿素趨勢、腎功能與透析。沒有每天固定加幾成或幾克的通則。</p>
      <p style={S.body}><strong>先別往上加：</strong>若昨天因檢查中斷，先確認恢復後的供應量，不用加速補回。若升壓劑需求上升、灌流變差、電解質明顯下降或血糖難控制，先重評病因及是否需減量或暫停。</p>
    </NoteCard>
  </>;
}

function GoalGuide({ settings, update, kg, phase, today, highRisk }: {
  settings: typeof targetDefaults; update: (next: typeof targetDefaults) => void;
  kg: number; phase: Phase; today: ReturnType<typeof pnTargets>; highRisk: boolean;
}) {
  const measured = settings.source === "measured";
  const starting = settings.source === "start";
  const field = (key: keyof typeof targetDefaults, label: string, hint: string) =>
    <Field label={label} hint={hint}>
      <input inputMode="decimal" aria-label={label} style={S.input} value={settings[key]}
        onChange={e => update({ ...settings, [key]: e.target.value })}/>
    </Field>;
  const renal = settings.renal;
  const proteinFrom = renal === "kidney" ? 1 : renal === "intermittent" ? 1.3 : renal === "continuous" ? 1.5 : null;
  const showDemand = measured ? today.demand > 0 : Number(settings.kcalPerKg) >= 20 && Number(settings.kcalPerKg) <= 25;
  const proteinGuide = renal === "general" ? "一般成人重症：初次供應可參考 0.2–0.6 g/kg/day，再視耐受逐步朝 1.3 g/kg/day 前進。沒有固定的每日增量。"
    : renal === "kidney" ? "重症合併 AKI 或 CKD、未透析：可從 1.0 g/kg/day 起，若耐受再逐步至 1.3。"
    : renal === "intermittent" ? "重症合併腎衰竭、間歇性透析：參考 1.3–1.5 g/kg/day。"
    : "重症合併腎衰竭、連續或延長間歇透析：參考 1.5–1.7 g/kg/day。";
  return <>
    {starting ? <>
      <p style={S.body}><strong>剛開始供應營養，不用先猜幾成。</strong>限一般非肥胖、無明顯水腫的重症成人，已確認灌流穩定、無再餵食高風險且沒有實測消耗。若已在吃或灌食，今天才加 PN，請按全天缺口估算，不要重新從第一天算。</p>
      {!highRisk && renal === "general" && phase === "early" && <>
      <p style={S.body}>以 {round(kg, 1)} kg 計，起始總熱量約 <strong>{round(kg * 5)}–{round(kg * 10)} kcal/day</strong>，蛋白約 <strong>{round(kg * 0.2, 1)}–{round(kg * 0.6, 1)} g/day</strong>。這是所有途徑的合計，熱量已含蛋白，不再乘供應比例。</p>
      <p style={S.body}><strong>穩定就選上限嗎？</strong>不一定。5 和 10、0.2 和 0.6 是範圍兩端，不是兩組綁定的劑量。剛開始、耐受尚不明時可先討論低端；灌流與代謝穩定、無特殊風險時可評估較高端。這是臨床思考方向，非指引分級。</p>
      <div style={S.pnGrid}>
        {field("startKcalPerKg", "起始熱量", "5–10 kcal/kg/day")}
        {field("startProteinPerKg", "起始蛋白", "0.2–0.6 g/kg/day")}
      </div>
      </>}
    </> : <>
    <p style={S.body}><strong>熱量：先估消耗。</strong>{measured
      ? "代謝車（間接熱量測定）已測得全天消耗，不再乘體重。"
      : `一般非肥胖、無明顯水腫的成人，無實測資料時，20 和 25 kcal/kg/day 是估計範圍兩端，沒有依診斷二選一的規則。以 ${round(kg, 1)} kg 算，完整需求約 ${round(kg * 20)}–${round(kg * 25)} kcal/day。`}</p>
    {!measured && <p style={S.body}>若還不確定，可先比較兩端：同樣給 {round(kg * 10)} kcal/day，按 20 算是 50%，按 25 算是 40%。實際給的量相同。不要為了讓百分比較低就改選 25；若兩者差距會影響決策，優先確認實測消耗。</p>}
    <p style={S.body}><strong>今天給幾成？</strong>{today.firstWeekEstimate
      ? "用公式估算時，ESPEN 建議 ICU 第一週低於估計需求的 70%。剛開始供應可選上方「初次供應」，不需先選百分比。"
      : phase === "early" ? "急性早期不超過實測消耗的 70%，這是上限，不是最低量。"
      : measured ? "已過第 3 天且脫離急性早期、病況穩定時，才逐步朝實測值的 80–100% 推進。"
      : "第一週後且穩定時，依昨天的供應量與耐受逐步接近需求，仍要重新確認估值。"}</p>
    <div style={S.pnGrid}>
      {measured ? field("measured", "實測能量消耗", "kcal/day") : field("kcalPerKg", "熱量估算係數", "20–25 kcal/kg/day")}
      {field("percent", "今日供應比例", "填百分數，例：40 代表 40%")}
    </div>
    {!highRisk && showDemand && Number.isFinite(today.demand) && <p style={S.body}>
      全天消耗{measured ? "實測" : "估計"}：{round(today.demand)} kcal/day。
      {(today.firstWeekEstimate || phase === "early") && <strong>
        {today.firstWeekEstimate ? "第一週宜低於" : "急性早期不超過"} {round(today.demand * 0.7, 1)} kcal/day（70%）。
      </strong>}
    </p>}
    <p style={S.body}><strong>蛋白：另外選係數，不乘熱量百分比。</strong>依病況、腎臟替代治療和耐受調整。代謝車不會量出蛋白需求。</p>
    </>}
    <Field label="腎臟與透析情境">
      <select style={S.input} value={renal} onChange={e => update({ ...settings, renal: e.target.value, proteinPerKg: "", startProteinPerKg: "" })}>
        <option value="general">一般重症成人</option>
        <option value="kidney">AKI / CKD，未透析</option>
        <option value="intermittent">間歇性透析（IHD）</option>
        <option value="continuous">CRRT / 延長間歇透析</option>
      </select>
    </Field>
    {!starting && <>
    <p style={S.body}>{proteinGuide}</p>
    <div style={S.pnGrid}>
      {renal !== "general" && field("usualKg", "病前或平常體重", "kg，僅用於蛋白估算，避免用水腫後的體重")}
      {field("proteinPerKg", "今日蛋白係數", "g/kg/day，可依耐受逐步調整")}
    </div>
    {!highRisk && today.proteinKg > 0 && <p style={S.body}>
      以 {round(today.proteinKg, 1)} kg 計，{renal === "general" ? "逐步達到約 " : renal === "kidney" ? "從 " : "參考範圍 "}
      {proteinFrom && `${round(today.proteinKg * proteinFrom, 1)}${renal === "kidney" ? " g/day 逐步到 " : "–"}`}
      {round(today.proteinKg * today.proteinLimit, 1)} g/day。
    </p>}
    </>}
    {highRisk ? <div role="alert" style={S.caution}>目前有再餵食風險因子或灌流不穩，暫停一般公式反推。請先評估復甦與再餵食風險，再依個別計畫訂目標。</div>
      : today.errors.length ? <div style={S.smallInfo}>{today.errors.map(e => <div key={e}>{e}</div>)}</div>
      : <div style={{ ...S.notice, marginTop: 10 }} aria-live="polite">
        <strong>今日試算（自動帶入下方）</strong><br />
        熱量：{starting ? `${round(kg, 1)} kg × ${settings.startKcalPerKg}` : `${round(today.demand, 1)} × ${settings.percent}%`} ≈ <strong>{today.goalKcal} kcal/day</strong><br />
        蛋白：{round(today.proteinKg, 1)} kg × {starting ? settings.startProteinPerKg : settings.proteinPerKg} ≈ <strong>{today.goalProtein} g/day</strong>
      </div>}
    <p style={S.body}><a href="https://www.espen.org/files/ESPEN-Guidelines/ESPEN_practical_and_partially_revised_guideline_Clinical_nutrition_in_the_intensive_care_unit.pdf#page=9" target="_blank" rel="noreferrer">ESPEN ICU 2023，第 20–25 項</a> · <a href="https://www.espen.org/files/ESPEN-Guidelines/ESPEN_practical_guideline_on_clinical_nutrition_in_hospitalized_patients_with_acute_or_chronic_kidney_disease-text.pdf#page=10" target="_blank" rel="noreferrer">ESPEN 腎病營養 2024</a></p>
  </>;
}

function PnReview({ planning, form, setForm, targets, basis, propofolMl, valid, goals, setGoals, phase, highRisk }: {
  goals: typeof targetDefaults; setGoals: (next: typeof targetDefaults) => void; phase: Phase; highRisk: boolean;
  planning: boolean;
  form: PnForm; setForm: (next: PnForm) => void; targets: Targets;
  basis: WeightBasis; propofolMl: number; valid: boolean;
}) {
  const preset = pnProducts.find(p => p.id === form.product);
  const extra = aaProducts.find(p => p.name === form.extraAa);
  const label = preset?.label;
  const kg = targets.basis;
  const today = pnTargets(goals, kg, phase);
  const manual = goals.source === "manual";
  const unsuitableStart = goals.source === "start" && (targets.bmi >= 30 || basis !== "actual");
  const plannedForm = manual ? form : { ...form, goalKcal: today.goalKcal, goalProtein: today.goalProtein };
  const canUseGoals = valid && (manual || (!unsuitableStart && !highRisk && !today.errors.length));
  const kcal = pnNumber(plannedForm.goalKcal);
  const protein = pnNumber(plannedForm.goalProtein);
  const hasGoals = canUseGoals && kcal > 0 && protein > 0;
  const { error, result: r } = planning ? {} : calculatePn(form, kg, propofolMl);
  const input = (key: keyof PnForm, name: string, unit: string) => (
    <Field label={name} hint={unit}><input aria-label={name} style={S.input} inputMode="decimal"
      value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} /></Field>
  );
  const goalFields = <>
        <p style={S.body}>先分清楚是剛開始供應營養，還是已經在餵、要調整今天的量。可用腸道時優先 EN，開始營養不代表要立即開 TPN。</p>
        <NutritionExamples />
        <Field label="熱量依據">
          <select style={S.input} value={goals.source} onChange={e => setGoals({ ...goals, source: e.target.value, percent: "" })}>
            <option value="weight">無代謝車：用體重估算</option>
            <option value="start">初次供應：無實測</option>
            <option value="measured">有代謝車：用實測消耗</option>
            <option value="manual">已有個別目標：直接填寫</option>
          </select>
        </Field>
        {manual ? <div style={S.pnGrid}>
          {input("goalKcal", "全天總熱量目標", "kcal/day，含蛋白")}
          {input("goalProtein", "全天蛋白目標", "g/day")}
        </div> : valid && (unsuitableStart
          ? <div style={S.caution}>一般起始範例不適用於 BMI ≥30 或使用校正、理想體重的情境，請個別評估目標。</div>
          : <GoalGuide settings={goals} update={setGoals} kg={kg} phase={phase} today={today} highRisk={highRisk} />)}
        {manual && <p style={S.body}>手填值不隨體重或病程改變。變更病況後請重新核對。</p>}
  </>;
  const dayComparison = (todayKcal: number, todayProtein: number) => <NoteCard title="和昨天實際攝取量比較">
    <p style={S.body}>填昨天 24 小時所有來源的實際合計，含口服、EN、PN、Propofol 和糖水。不確定可留白。這裡只比較差額，不會自動加量。</p>
    <div style={S.pnGrid}>
      {input("yesterdayKcal", "昨天總熱量", "kcal/day，含蛋白熱量")}
      {input("yesterdayProtein", "昨天蛋白", "g/day，含靜脈胺基酸")}
    </div>
    {(form.yesterdayKcal || form.yesterdayProtein) && <div style={S.smallInfo} aria-live="polite">
      {planning ? "今日目標" : "今日預計供應"}與昨天實際攝取相比：
      {form.yesterdayKcal && <div>熱量：{differenceText(todayKcal, form.yesterdayKcal, "kcal")}</div>}
      {form.yesterdayProtein && <div>蛋白：{differenceText(todayProtein, form.yesterdayProtein, "g")}</div>}
    </div>}
  </NoteCard>;
  return <>
    {planning ? <>
      <section style={S.section}>
        <div style={S.sectionTitle}>1. 怎麼訂今天的營養目標？</div>
        {goalFields}
        {hasGoals && dayComparison(kcal, protein)}
        {input("planHours", "主袋輸注時數", "hr/day，固定流速")}
      </section>
      <NoteCard title="60 kg 教學範例：1,500 kcal 和 75 g 怎麼來？">
        <p style={S.body}>假設已過 ICU 第一週、病況穩定且耐受良好，無肥胖、明顯水腫、特殊腎病或再餵食風險。若仍在急性期，不能照這個例子給足。</p>
        <p style={S.body}><strong>熱量：</strong>無實測值，以 60 kg × 25 kcal/kg 估算完整需求為 1,500 kcal/day。這裡示範已逐步達到 100%。若是第一週只試算 60%，同樣的體重則是 900 kcal/day。</p>
        <p style={S.body}><strong>蛋白：</strong>60 kg × 1.25 g/kg = 75 g/day。1.25 是為了示範而選的係數，不是指引指定值。若逐步到 1.3 g/kg，則是 78 g/day。</p>
        <p style={S.body}>以下假設沒有其他熱量來源，另給 20% 脂肪乳 250 mL。</p>
        <ol style={S.list}>
          <li><strong>胺基酸：</strong>75 g × 4 = 300 kcal。因為總熱量已包含蛋白，留給糖和脂肪的是 1,500 − 300 = 1,200 kcal。</li>
          <li><strong>脂肪乳：</strong>250 mL × 2 = 500 kcal，含脂肪 50 g。剩下 700 kcal 由葡萄糖提供。</li>
          <li><strong>含水葡萄糖：</strong>700 ÷ 3.4 ≈ 205.88 g。若主袋輸注 24 小時，GIR ≈ 2.38 mg/kg/min。</li>
          <li><strong>原液體積：</strong>假設胺基酸 10%（0.1 g/mL），75 ÷ 0.1 = 750 mL；含水葡萄糖 50%（0.5 g/mL），約需 411.76 mL。</li>
        </ol>
        <p style={S.body}>主袋兩種原液加另瓶脂肪乳，共約 1,411.76 mL。如果留給這三項及添加物的容量是 1,500 mL，剩下約 88.24 mL，不代表要加這麼多水。</p>
      </NoteCard>
    </> : <section style={S.section}>
      <div style={S.sectionTitle}>配方成分與輸注方式</div>
      {preset && <div style={{ ...S.smallInfo, marginTop: 10, fontSize: 14 }}>
        <strong>{preset.label.name} {preset.ml} mL · {preset.label.route}</strong>{preset.label.osmolarity && <> · 約 {preset.label.osmolarity} mOsm/L</>}<br />
        每袋約 {preset.kcal} kcal，胺基酸 {preset.aa} g、葡萄糖 {preset.glucose} g、脂肪 {preset.lipid} g。
        <a href={preset.label.url} target="_blank" rel="noreferrer">{preset.label.name === "Bfluid" ? "日本 PMDA 仿單" : "台灣仿單（" + preset.label.license + "）"}</a>
      </div>}
      {!preset && <>
        <p style={S.body}>填入混合後整袋的總量，不是每公升含量。沒有的成分填 0。另瓶輸注的脂肪乳填在下方。</p>
        <div style={S.pnGrid}>
          {input("ml", "最終總體積", "mL/袋")}
          {input("aa", "胺基酸", "g/袋")}
          {input("glucose", form.product === "compound" ? "含水葡萄糖" : "葡萄糖", "g/袋")}
          {input("lipid", form.product === "compound" ? "20% 脂肪乳中的脂肪" : "脂肪", "g/袋")}
          {form.product === "custom" && input("kcal", "標示總熱量", "kcal/袋，含胺基酸")}
        </div>
        {form.product === "compound" && <p style={S.body}>每克胺基酸 4 kcal、含水葡萄糖 3.4 kcal；限 20% 脂肪乳（2 kcal/mL，100 mL 含脂肪 20 g）。不同規格請依標示填總熱量。</p>}
      </>}
        <div style={{ ...S.pnGrid, marginTop: 14 }}>
          <Field label="輸注方式">
            <select style={S.input} value={form.mode} onChange={e => setForm({ ...form, mode: e.target.value })}>
              <option value="bag">每天一整袋</option><option value="rate">依流速算總量</option><option value="volume">依總量算流速</option>
            </select>
          </Field>
          {form.mode === "rate" && input("rate", "PN 流速", "mL/hr")}
          {form.mode === "volume" && input("dailyMl", "PN 每日輸注量", "mL/day")}
          {input("hours", "PN 輸注時數", "hr/day，固定流速")}
        </div>
        {label?.maxRate && <p style={S.body}>{label.minHours && <>成人建議輸注 {label.minHours}–24 小時。</>}流速上限 {label.maxRate} mL/kg/hr，每日建議上限 {label.maxDaily} mL/kg。</p>}
        {label?.name.startsWith("SmofKabiven") && <p style={basis === "adjusted" || (basis !== "ideal" && targets.bmi >= 27) ? S.caution : S.body}>SmofKabiven 仿單：肥胖者應選理想體重（IBW）核對劑量。</p>}
        {preset?.ml === 493 && <p style={S.caution}>「透析」為院內標記，非透析專用配方。此袋仍含鉀、磷與水分；請核對實際時數，不能假設整袋可在單次透析內輸完。</p>}
        {label?.license === "024270" && <p style={S.caution}>僅適用含電解質的 N7-1000E。請核對完整品名與實際袋量，不能只憑「N7」套用。</p>}
        {label?.name === "Bfluid" && <p style={S.body}>Bfluid 不含脂肪，非完整 TPN。成分與每日上限參照日本仿單；請核對<a href="https://www.otsuka.com.tw/tw/product/infusion/detail/14" target="_blank" rel="noreferrer">台灣大塚產品資料</a>。未設定固定流速上限。</p>}
    </section>}
    <section style={S.section}>
      <div style={S.sectionTitle}>{planning ? "2. 已經從別處得到多少？" : "同一天的其他來源（不含上方 PN 和 Propofol）"}</div>
      {planning && <p style={S.body}>Propofol 已自動計入。另瓶 20% 脂肪乳在下一步計算。</p>}
      <div style={S.pnGrid}>
        {input("oralKcal", "口服與 EN 總熱量", "kcal/day，已含蛋白熱量")}
        {input("oralProtein", "口服與 EN 蛋白", "g/day")}
        {input("otherDextrose", "另給含水葡萄糖", "g/day，如 D5W 500 mL = 25 g")}
        {!planning && input("extraLipidMl", "另給 SMOFlipid 20%", "mL/day；小瓶 100、大瓶 250 mL")}
        <Field label="另給胺基酸">
          <select style={S.input} value={form.extraAa} onChange={e => setForm({ ...form, extraAa: e.target.value, extraAaMl: "0" })}>
            <option value="">無</option>
            {aaProducts.map(p => <option key={p.name} value={p.name}>{p.name} {p.ml} mL</option>)}
          </select>
        </Field>
        {extra && input("extraAaMl", "另給胺基酸用量", "mL/day，不含稀釋液")}
      </div>
      {extra && <p style={S.body}><a href={extra.url} target="_blank" rel="noreferrer">{extra.name} 仿單</a>：{extra.percent}%，每瓶 {extra.ml} mL 含胺基酸 {round(extra.ml * extra.percent / 100, 3)} g，按 4 kcal/g 估算。另給的糖水須另計。</p>}
      {extra?.name === "Aminopoly-H" && <div style={S.caution}>Aminopoly-H 仿單提醒不可與必須脂肪酸共用，請核對含脂肪的配方與併用限制。</div>}
      <p style={S.body}>此處合計全天攝取，不代表可同袋混合或共用管路。已計入主袋的成分勿重複填寫。</p>
    </section>
    {planning && canUseGoals &&
      <PnPlan form={plannedForm} setLipid={planLipidMl => setForm({ ...form, planLipidMl })} kg={kg} propofolMl={propofolMl} input={input}/>}
    {valid && error && <section style={S.notice} role="alert">{error}</section>}
    {valid && r && <>
      <section style={S.section}>
        <div style={S.sectionTitle}>輸注核對 · {round(kg, 1)} kg</div>
        <div style={S.pnGrid}>
          <div><span style={S.label}>PN 流速</span><strong>{round(r.rate, 2)} mL/hr</strong>{label?.maxRate && <div style={S.body}>上限 {round(label.maxRate * kg, 2)} mL/hr</div>}</div>
          <div><span style={S.label}>每日 PN 主袋量</span><strong>{round(r.dailyMl, 1)} mL（{round(r.fraction, 3)} 袋）</strong>{label && <div style={S.body}>建議上限 {label.maxDaily ? round(label.maxDaily * kg, 1) : 2500} mL/day</div>}</div>
          <div><span style={S.label}>PN 葡萄糖輸注速率（GIR）</span><strong>{round(r.gir, 2)} mg/kg/min</strong><div style={S.body}>僅計 PN，未含其他糖水</div></div>
          <div><span style={S.label}>靜脈脂肪合計</span><strong>{round(r.ivLipid / kg, 2)} g/kg/day</strong><div style={S.body}>{round(r.ivLipid, 1)} g，含另給脂肪乳與 Propofol</div></div>
        </div>
        {r.warnings.length > 0 && <div style={S.caution} role="alert">{r.warnings.map(w => <div key={w}>{w}</div>)}</div>}
        <div style={{ ...S.notice, margin: "14px 0 0" }}>
          <strong>全天合計（含其他來源）</strong>
          <div style={{ ...S.pnGrid, marginTop: 8 }}>
            <div><strong>{round(r.totalKcal, 1)} kcal/day</strong> · {round(r.totalKcal / kg, 1)} kcal/kg<br />
              PN {round(r.pnKcal, 1)} + 其他 {round(r.otherKcal, 1)} kcal<br />
              {hasGoals && <strong>比今日目標 {kcal} kcal {differenceText(r.totalKcal, plannedForm.goalKcal, "kcal")}</strong>}</div>
            <div><strong>{round(r.totalProtein, 1)} g/day</strong> · {round(r.totalProtein / kg, 2)} g/kg<br />
              主袋 {round(r.dailyAa, 1)} + 另給胺基酸 {round(r.extraAa, 1)} + 口服與 EN 蛋白 {form.oralProtein} g<br />
              {hasGoals && <strong>比今日目標 {protein} g {differenceText(r.totalProtein, plannedForm.goalProtein, "g")}</strong>}</div>
          </div>
        </div>
        <NoteCard title="設定今日目標（與自配 TPN 共用）">
          {goalFields}
          {manual && !hasGoals && <p style={S.body}>熱量與蛋白目標均需大於 0 才能比較。</p>}
        </NoteCard>
        {dayComparison(r.totalKcal, r.totalProtein)}
        <p style={S.body}>差額不代表應補足的劑量。商業袋增加輸注量時，熱量、胺基酸、水分和電解質會一起增加。請核對灌流、代謝耐受與再餵食風險。</p>
      </section>
      <section style={S.section}>
        <div style={S.sectionTitle}>PN 成分核對（不含其他來源）</div>
        <table style={S.pnTable}>
          <thead><tr>{["成分", "每袋", "每日輸入"].map(c => <th style={S.th} key={c}>{c}</th>)}</tr></thead>
          <tbody>{Object.entries({
            "熱量 kcal": r.bag.kcal, "胺基酸 g": r.bag.aa, "葡萄糖 g": r.bag.glucose, "脂肪 g": r.bag.lipid,
            ...preset?.ions,
          }).map(([name, amount]) => <tr key={name}>
            <th scope="row" style={{ ...S.tdStrong, textAlign: "left" }}>{name}</th>
            <td style={S.td}>{round(amount, 2)}</td><td style={S.td}>{round(amount * r.fraction, 2)}</td>
          </tr>)}</tbody>
        </table>
        <p style={S.body}>{preset ? "電解質單位均為 mmol，P 表示磷酸鹽。僅計原袋含量，不含添加物。" : "自訂配方未檢核電解質、輸注途徑及產品上限。"} 另核對維生素、微量元素、鈣磷相容性與每日限水量。</p>
      </section>
    </>}
    <PnNotes />
  </>;
}

function PnPlan({ form, setLipid, kg, propofolMl, input }: {
  form: PnForm; setLipid: (ml: string) => void; kg: number; propofolMl: number;
  input: (key: keyof PnForm, name: string, unit: string) => ReactNode;
}) {
  const { result: plan, error } = planPn(form, kg, propofolMl);
  const chosen = plan?.selected;
  return <>
    <section style={S.section}>
      <div style={S.sectionTitle}>3. 先留胺基酸的熱量，再分配脂肪與糖</div>
      <p style={S.body}>每克胺基酸提供 4 kcal。剩下的非蛋白熱量，可由脂肪乳和含水葡萄糖提供。分配沒有固定比例，需一起看血糖、三酸甘油酯（TG）、Propofol 和限水量。</p>
      {plan && <div style={{ ...S.smallInfo, marginBlock: 12, fontSize: 14 }}>
        <strong>主袋胺基酸：{round(plan.aa, 2)} g</strong><br />
        蛋白目標 {form.goalProtein} − 其他蛋白與胺基酸 {round(plan.suppliedProtein, 2)} g，缺口最低為 0。<br />
        <strong>可分給脂肪與糖：{round(plan.remaining, 1)} kcal</strong><br />
        總目標 {form.goalKcal} − 已有熱量 {round(plan.baseKcal, 1)} − 胺基酸 {round(plan.aa * 4, 1)} kcal。
      </div>}
      <Field label="另瓶 SMOFlipid 20%（全天合計 mL）" hint="包含已安排的脂肪乳，不含 Propofol。填 0 表示試算不另給脂肪乳。">
        <input style={S.input} aria-label="另瓶 SMOFlipid 20%" inputMode="decimal" value={form.planLipidMl}
          onChange={e => setLipid(e.target.value)}/>
      </Field>
      <div style={{ ...S.choiceGrid, marginTop: 12 }}>
        {plan?.choices.map(c => <button key={c.ml} style={{ ...S.choice, ...(chosen?.ml === c.ml ? S.choiceActive : {}) }}
          aria-pressed={chosen?.ml === c.ml} onClick={() => setLipid(String(c.ml))}>
          <strong>試算 {c.ml} mL · {c.ml * 2} kcal</strong>
          <span>{c.glucoseKcal > 0 ? `葡萄糖 ${round(c.glucose, 1)} g · GIR ${round(c.gir, 2)} mg/kg/min` : "剩餘熱量不足以分配葡萄糖"}</span>
          <span>含 Propofol 脂肪 {round(c.fatPerKg, 2)} g/kg/day</span>
        </button>)}
      </div>
      {error && (form.goalKcal || form.goalProtein) && <p style={S.caution} role="alert">{error}</p>}
      {plan && !chosen && <p style={S.body}>請選擇試算量，或填入大於等於 0 的全天脂肪乳量。兩種瓶裝只供比較，不是建議劑量。</p>}
      {plan && chosen && <>
        <p style={S.body}>另瓶脂肪乳 {chosen.ml} mL × 2 = {round(chosen.ml * 2, 1)} kcal（脂肪 {round(chosen.ml * 0.2, 1)} g）。</p>
        {chosen.glucoseKcal > 0 && <div style={{ ...S.notice, margin: "10px 0 0" }}>
          <strong>主袋含水葡萄糖：{round(chosen.glucose, 2)} g</strong><br />
          （{round(plan.remaining, 1)} − {round(chosen.ml * 2, 1)}）÷ 3.4 kcal/g<br />
          主袋 GIR {round(chosen.gir, 2)} mg/kg/min · 合計靜脈脂肪 {round(chosen.fatPerKg, 2)} g/kg/day
        </div>}
        {plan.warnings.length > 0 && <div style={S.caution} role="alert">{plan.warnings.map(w => <div key={w}>{w}</div>)}</div>}
      </>}
    </section>
    {plan && chosen && chosen.glucoseKcal > 0 && <section style={S.section}>
      <div style={S.sectionTitle}>4. 從克數換算原液體積</div>
      <p style={S.body}>濃度 10% 表示每 100 mL 有 10 g，所以需要的 mL = 克數 × 100 ÷ 濃度百分數。請核對原液品名及標示，特殊胺基酸液不一定適合當主袋原料。</p>
      <div style={S.pnGrid}>
        {input("stockAa", "胺基酸原液濃度", "% w/v，例如 10% 填 10")}
        {input("stockGlucose", "含水葡萄糖原液濃度", "% w/v，例如 D50 填 50")}
        {input("fluidLimit", "主袋與另瓶脂肪乳合計限量", "選填 mL/day，已扣除其餘輸液和灌食")}
      </div>
      {plan.volumes && plan.required !== undefined ? <>
        <table style={{ ...S.pnTable, marginTop: 12 }}>
          <thead><tr>{["全天原料", "克數", "原液 mL"].map(c => <th key={c} style={S.th}>{c}</th>)}</tr></thead>
          <tbody>{[
            ["胺基酸", plan.aa, plan.volumes.aaMl],
            ["含水葡萄糖", chosen.glucose, plan.volumes.glucoseMl],
            ["脂肪乳（另瓶）", chosen.ml * 0.2, chosen.ml],
          ].map(([name, grams, ml]) => <tr key={name}>
            <td style={S.tdStrong}>{name}</td><td style={S.td}>{round(Number(grams), 2)}</td><td style={S.td}>{round(Number(ml), 2)}</td>
          </tr>)}</tbody>
        </table>
        <p style={S.body}>主袋兩種原液 {round(plan.volumes.aaMl + plan.volumes.glucoseMl, 2)} mL，加上另瓶脂肪乳，<strong>至少需要 {round(plan.required, 2)} mL/day</strong>，尚未計入添加物和稀釋液。</p>
        {plan.space !== undefined && <div style={plan.space < 0 ? S.caution : S.smallInfo}>
          {plan.space < 0 ? `原液已超出限量 ${round(-plan.space, 2)} mL，無法在此容量內配製。請重新評估目標與原液規格。` :
            `尚餘 ${round(plan.space, 2)} mL 可用容量，不等於應加的水量，仍須核對所有添加物體積。`}
        </div>}
      </> : <p style={S.body}>兩種原液濃度都需大於 0 且不超過 100%。未確認前只顯示克數。</p>}
      {form.fluidLimit && !(pnNumber(form.fluidLimit) > 0) && <div style={S.caution}>限量須為正數，或留白不比較。</div>}
      <p style={S.caution}>這是每日營養量，不是混合順序或最終輸注流速。配製前須由藥局核對輸注途徑、最終滲透壓、電解質與鈣磷相容性、維生素、微量元素、安定性及無菌調製流程。GIR 另須加上同時輸注的糖水。</p>
    </section>}
    <div style={S.body}><a href="https://uat.nutritioncare.org/wp-content/uploads/2025/04/Back-to-Basics_Parenteral-Nutrition-101_Glanz.pdf" target="_blank" rel="noreferrer">ASPEN：PN 熱量換算</a> · <a href="https://nutritioncare.org/wp-content/uploads/2024/12/Appropriate-Dosing-for-PN.pdf" target="_blank" rel="noreferrer">ASPEN：PN 成分與核對</a></div>
  </>;
}

function PnNotes() {
  return <NoteCard title="藥師核對 PN：商業袋、TPN 與補充性 PN">
    <div style={S.body}>
      <strong>TPN 是全部營養由靜脈提供，商業袋是配方的包裝方式。</strong>同一款商業袋也可補充口服或 EN 的缺口（supplemental PN）。周邊或中央靜脈則是輸注途徑，須依產品及混合後滲透壓確認。
      <p><strong>院內其他品項：</strong><a href="https://www.otsuka.com.tw/tw/product/infusion/detail/2" target="_blank" rel="noreferrer">Taita No.1 500 mL</a> 是含糖電解質液，須另核對糖量與電解質；VitaCAL 20 mL 不以瓶容量推算元素鈣。Cerebrolysin 不作營養用胺基酸計入。</p>
      <p><strong><a href="https://www.csh.org.tw/into/pharm/DESC/DIPE.pdf" target="_blank" rel="noreferrer">Dipeptiven 20 g/100 mL</a></strong> 是含 glutamine 的雙胜肽濃縮液，未自動納入一般胺基酸補充。ESPEN 第 33 項：病況不穩定且複雜的 ICU 病人，尤其肝、腎衰竭者，不應給予靜脈 glutamine 雙胜肽。</p>
      <p><strong>先看時機。</strong>能使用腸道時優先 EN。口服與 EN 均有禁忌時，ESPEN 建議在 3–7 天內評估並開始 PN；嚴重營養不良且不能 EN 者可考慮較早低量起始。已有部分 EN 時，補充 PN 的時機要個別評估。</p>
      <p><strong>商業袋的熱量和胺基酸比例固定。</strong>例如中心型 986 mL 整袋約 1,100 kcal、胺基酸 50 g。增加每日輸注量會同時增加糖、脂肪、電解質及水分，不能只為補蛋白就加量。</p>
      <p><strong>換算方式。</strong>每日供應量 = 每袋含量 × 每日輸注量 ÷ 混合後袋容量。商業袋採標示總熱量，不再加計胺基酸。自配時，濃度 10% 的胺基酸液 500 mL 含 50 g 胺基酸。</p>
      <p><strong>GIR</strong> = PN 葡萄糖克數 × 1,000 ÷ 計算體重 ÷ 實際輸注分鐘數。分段變速時應另算最高流速，並加總同時給的葡萄糖。ESPEN：葡萄糖不超過 5 mg/kg/min，靜脈脂肪含非營養來源不超過 1.5 g/kg/day，仍須依耐受及較嚴格的產品上限調整。</p>
      <p><strong>每日監測。</strong>核對血糖、TG、K、Mg、磷、肝腎功能、出入量與導管狀況。Propofol 以每 mL 1.1 kcal、脂肪 0.1 g 計算。另有 citrate、其他脂肪或糖來源時須另外核算。</p>
      <a href="https://www.espen.org/files/ESPEN-Guidelines/ESPEN_practical_and_partially_revised_guideline_Clinical_nutrition_in_the_intensive_care_unit.pdf" target="_blank" rel="noreferrer">ESPEN ICU 2023</a>
      {" · "}<a href="https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=28d7ba00-f824-4e55-139a-03f509c099db" target="_blank" rel="noreferrer">Propofol</a>
      {" · "}<a href="https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=dccff103-8695-400c-a15d-cc2fd078760a&type=display" target="_blank" rel="noreferrer">CLINIMIX</a>
      {" · "}<a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e0e9d917-ff6f-488e-a6a8-0ad59dd17d80" target="_blank" rel="noreferrer">SMOFlipid 20%</a>
    </div>
  </NoteCard>;
}

const S: Record<string, CSSProperties> = {
  patientGrid:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,370px),1fr))",gap:12},
  pair:{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:10,alignItems:"start"},
  pnGrid:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,190px),1fr))",gap:12,fontSize:14,overflowWrap:"anywhere"},
  pnTable:{width:"100%",borderCollapse:"collapse",fontSize:14,WebkitTextSizeAdjust:"100%",textSizeAdjust:"100%"},
  header:{textAlign:"center",padding:"16px 42px 22px"},kicker:{color:ACCENT,fontWeight:800,fontSize:14,textTransform:"uppercase",letterSpacing:1},title:{margin:"5px 0",fontSize:30,color:"#0F172A",letterSpacing:0},subtitle:{margin:0,color:"#64748B",fontSize:14},
  notice:{background:"#F0FDFA",border:"1px solid #99F6E4",color:"#115E59",padding:14,borderRadius:8,lineHeight:1.65,marginBottom:14},caution:{background:"#FFFBEB",border:"1px solid #FDE68A",color:"#92400E",padding:12,borderRadius:8,lineHeight:1.6,marginTop:14,fontSize:14},
  tabs:{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,124px),1fr))",gap:8,marginBottom:16},tab:{fontSize:14,fontFamily:"inherit",padding:"11px 6px",border:"1.5px solid #CBD5E1",borderRadius:8,background:"#fff",color:"#64748B",fontWeight:700,cursor:"pointer"},tabActive:{borderColor:ACCENT,color:ACCENT,background:"#F0FDFA"},
  section:{background:"#fff",border:"1px solid #E2E8F0",borderRadius:8,padding:16,marginBottom:14},sectionTitle:{fontSize:14,fontWeight:800,color:"#334155",marginBottom:14},grid3:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(190px, 1fr))",gap:12},field:{minWidth:0},label:{display:"block",fontSize:14,fontWeight:700,color:"#475569",marginBottom:6},hint:{display:"block",fontSize:13,color:"#64748B",marginTop:4},input:{fontFamily:"inherit",width:"100%",boxSizing:"border-box",padding:"10px 12px",border:"1.5px solid #DCE4EE",borderRadius:8,background:"#fff",color:"#0F172A",fontSize:16},smallInfo:{overflowWrap:"anywhere",background:"#F8FAFC",borderRadius:8,padding:12,color:"#64748B",fontSize:14,lineHeight:1.65},
  choiceGrid:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(210px, 1fr))",gap:8},choice:{fontSize:14,fontFamily:"inherit",display:"flex",flexDirection:"column",gap:5,textAlign:"left",padding:12,border:"1.5px solid #DCE4EE",borderRadius:8,background:"#fff",color:"#334155",cursor:"pointer",lineHeight:1.45},choiceActive:{borderColor:ACCENT,background:"#F0FDFA",color:"#0F766E"},barrierGrid:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(min(100%,250px),1fr))",gap:8},checkActive:{borderColor:"#F59E0B",background:"#FFFBEB"},feedingDecision:{display:"flex",flexDirection:"column",gap:5,padding:14,borderRadius:8,marginTop:14,lineHeight:1.55,fontSize:14},decisionStart:{background:"#ECFDF5",border:"1px solid #6EE7B7",color:"#065F46"},decisionTrophic:{background:"#FFFBEB",border:"1px solid #FDE68A",color:"#92400E"},decisionHold:{background:"#FEF2F2",border:"1px solid #FCA5A5",color:"#991B1B"},decisionUnknown:{background:"#F8FAFC",border:"1px solid #CBD5E1",color:"#475569"},
  metricGrid:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(210px, 1fr))",gap:10,marginBottom:14},metric:{background:"#fff",border:"1px solid #E2E8F0",borderRadius:8,padding:14},metricLabel:{fontSize:14,fontWeight:800,color:"#64748B"},metricValue:{fontSize:19,fontWeight:900,color:"#0F766E",margin:"6px 0"},metricSub:{fontSize:13,color:"#64748B",lineHeight:1.5},prescription:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(190px,1fr))",gap:8,marginTop:14},prescriptionLabel:{display:"block",fontSize:14,color:"#64748B",marginBottom:5},
  checkGrid:{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(min(100%,280px),1fr))",gap:8},check:{display:"flex",alignItems:"flex-start",gap:8,padding:10,border:"1px solid #E2E8F0",borderRadius:8,color:"#334155",fontSize:14,lineHeight:1.5},resultBox:{display:"grid",gridTemplateColumns:"60px 1fr",gap:12,alignItems:"center",padding:14,borderRadius:8,marginBottom:14},resultHigh:{background:"#FFF7ED",border:"1px solid #FDBA74",color:"#9A3412"},resultLow:{background:"#F0FDFA",border:"1px solid #99F6E4",color:"#0F766E"},resultCount:{fontSize:34,fontWeight:900,textAlign:"center"},
  sequence:{background:"#fff",border:"1px solid #E2E8F0",borderRadius:8,padding:16,marginBottom:14},step:{display:"grid",gridTemplateColumns:"32px 1fr",gap:10,marginBottom:12},stepNo:{display:"grid",placeItems:"center",width:28,height:28,borderRadius:"50%",background:ACCENT,color:"#fff",fontWeight:800},stepTitle:{fontWeight:800,color:"#0F172A",marginTop:4},body:{margin:"4px 0",fontSize:14,color:"#475569",lineHeight:1.7},
  noteCard:{background:"#fff",border:"1px solid #E2E8F0",borderRadius:8,marginBottom:12,overflow:"hidden"},noteSummary:{fontSize:16,padding:14,fontWeight:800,color:"#334155",cursor:"pointer"},noteBody:{padding:"0 14px 14px"},tableWrap:{WebkitTextSizeAdjust:"100%",textSizeAdjust:"100%",overflowX:"auto",WebkitOverflowScrolling:"touch"},table:{width:"100%",borderCollapse:"collapse",minWidth:600,fontSize:14},th:{fontSize:14,textAlign:"left",padding:10,background:"#F8FAFC",color:"#64748B",borderBottom:"1px solid #E2E8F0"},td:{fontSize:14,padding:10,color:"#475569",lineHeight:1.55,borderBottom:"1px solid #EEF2F7",verticalAlign:"top"},tdStrong:{fontSize:14,padding:10,color:"#0F172A",fontWeight:800,borderBottom:"1px solid #EEF2F7",verticalAlign:"top"},
  flow:{display:"grid",gap:0,maxWidth:760},flowRow:{display:"grid",gridTemplateColumns:"38px minmax(0,1fr)",gap:10,minHeight:64},flowRail:{display:"flex",flexDirection:"column",alignItems:"center"},flowNo:{display:"grid",placeItems:"center",width:30,height:30,borderRadius:"50%",background:ACCENT,color:"#fff",fontWeight:800,fontSize:14,flexShrink:0},flowLine:{width:2,background:"#99F6E4",flex:1,minHeight:24,margin:"4px 0"},flowContent:{display:"flex",flexDirection:"column",gap:3,padding:"4px 0 14px",color:"#475569",fontSize:14,lineHeight:1.55},list:{margin:"4px 0",paddingLeft:20,color:"#475569",fontSize:14,lineHeight:1.75},sources:{color:"#64748B",fontSize:14,lineHeight:1.6,padding:"8px 4px 20px"},
};
