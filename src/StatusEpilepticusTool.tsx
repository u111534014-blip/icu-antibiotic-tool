import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";

type View = "path" | "notes";
type Stage = "initial" | "benzodiazepine" | "second" | "controlled" | "refractory";

const guideline = "https://www.neurocriticalcare.org/Portals/0/ENLS%205.0/ENLS%206.0/Protocol%20V6_0%20Status%20Epilepticus.pdf";
const pharmacotherapy = "https://www.neurocriticalcare.org/Portals/0/ENLS%205.0/ENLS%206.0/Protocol%20V6_0_Pharmacotherapy.pdf";
const aes = "https://www.acep.org/siteassets/uploads/uploaded-files/acep/clinical-and-practice-management/clinical-policies/aesconvulsivestatusepilepticus.pdf";
const nice = "https://www.nice.org.uk/guidance/ng217/chapter/treating-status-epilepticus-repeated-or-cluster-seizures-and-prolonged-seizures";
const esett = "https://www.nejm.org/doi/full/10.1056/NEJMoa1905795";
const review = "https://doi.org/10.1007/s00134-026-08550-y";
const cornwall = "https://doclibrary-rcht.cornwall.nhs.uk/DocumentsLibrary/RoyalCornwallHospitalsTrust/Clinical/Neurology/ManagementOfConvulsiveStatusEpilepticusInHospitalClinicalGuideline.pdf";
const scotland = "https://rightdecisions.scot.nhs.uk/media/2575/convulsive-status-epilepticus-1003.pdf";
const adultGuidance = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12062632/";

const dose = (weight: number | null, perKg: number, max?: number) => weight === null ? "請輸入體重" : `${Math.round(Math.min(weight * perKg, max ?? Infinity))} mg`;
const dailyRange = (weight: number | null, low: number, high: number, unit = "mg") => weight === null ? `${low}-${high} ${unit}/kg/day` : `${Math.round(weight * low)}-${Math.round(weight * high)} ${unit}/day`;

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section style={S.panel}><h2 style={S.panelTitle}>{title}</h2>{children}</section>;
}

function Table({ heads, rows, minWidth = 600 }: { heads: string[]; rows: ReactNode[][]; minWidth?: number }) {
  return <div style={S.tableWrap}><table style={{ ...S.table, minWidth }}><thead><tr>{heads.map(h => <th key={h} style={S.th}>{h}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} style={S.td}>{cell}</td>)}</tr>)}</tbody></table></div>;
}

function MaintenanceTiming() {
  return <div style={S.timing}><h4 style={S.timingTitle}>Loading 後，維持首劑何時開始？</h4><p>儘早排好後續給藥，不必等病人再次抽搐；但沒有適用所有藥、所有腎功能的單一時點。下表是兩份醫院流程的例子，不是同時都要照做：</p><Table heads={["藥物", "流程範例", "決定前先核對"]} rows={[
    ["Levetiracetam", "Cornwall：load 後 4-8 小時；Scotland：腎功能正常約 6 小時，腎功能下降可延後。", "腎功能、HD/CRRT、下一次排程與既有用藥。"],
    ["Valproate", "Cornwall / Scotland：約 4-8 小時。", "肝功能、血小板、ammonia、free level、交互作用及是否已在使用。"],
    ["(Fos)phenytoin", "Scotland 流程：phenytoin 約 12-24 小時；依抽血及排程決定。", "load 後濃度、free phenytoin、心電圖、給藥途徑及既有濃度。"],
  ]} /><p style={S.muted}>具體時間依院內流程與藥師/神經科調整；不要因「等維持首劑」而延誤仍在發作的升級處置。參考：<a href={cornwall} target="_blank" rel="noreferrer">Cornwall 2024</a>、<a href={scotland} target="_blank" rel="noreferrer">Scotland 流程</a>。</p></div>;
}

const drugProfiles: Record<string, { role: string; detail: ReactNode }> = {
  Brivaracetam: { role: "SV2A；IV/PO 1:1；後續加藥", detail: <>與 levetiracetam 同靶點，通常不把兩者當作互補機轉；若 LEV 出現神經精神副作用可考慮轉換。<strong>Briviact 針劑與口服使用相同劑量及頻率（1:1），單純換途徑不需重新 loading。</strong>肝功能不佳需降量；常規 TDM 不必然有益。<a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3cf2f439-0e97-443e-8e33-25ecef616f6c" target="_blank" rel="noreferrer">仿單</a></> },
  Cannabidiol: { role: "特殊難治個案輔助", detail: "不是常規急性第二線；沒有確立的 SE loading。病例曾以 5-10 mg/kg/day 起始，數週內調整。須監測肝功能，並注意與 valproate、clobazam 的交互作用。" },
  Carbamazepine: { role: "既有治療常需續用", detail: "口服吸收、窄治療窗與 autoinduction 使 ICU 新起始困難。CYP 誘導造成許多交互作用；停藥後重新開始需留意濃度上升，監測 total level（參考 4-12 mcg/mL）。" },
  Cenobamate: { role: "長期滴定；非標準急救", detail: "常規從 12.5 mg/day 緩慢上調，主要因 DRESS 風險；ICU 病例快速加量不等於已證實安全。注意 CYP 交互作用。" },
  Clobazam: { role: "口服 benzodiazepine 輔助", detail: "不能取代急救 IV/IM benzodiazepine。活性代謝物 norclobazam 半衰期長，快速加量可能延遲嗜睡；注意 CYP2C19 與 cannabidiol 交互作用。" },
  Lacosamide: { role: "IV 後續加藥", detail: "不是 ESETT 三藥之一；注意 PR prolongation、AV block，合併影響傳導的藥物時核對 ECG。" },
  Lamotrigine: { role: "既有治療續用；不急救 loading", detail: "必須慢速滴定以降低嚴重皮疹/SJS 風險；與 valproate 併用須降低起始量。中斷多日後可能需重新起始，不可照原維持量直接重開。" },
  Levetiracetam: { role: "常用第二線 IV 藥", detail: "交互作用少；維持量須考慮 AKI、ARC、HD/CRRT，抽搐控制後安排後續劑量與 EEG。" },
  Oxcarbazepine: { role: "腸道給藥；急性證據有限", detail: "監測 Na：可能造成低血鈉；活性代謝物與肝酵素交互作用要核對。並無標準 IV 急救角色。" },
  Perampanel: { role: "AMPA antagonist；難治病例輔助", detail: "證據以小型系列為主；半衰期長，與酵素誘導藥有交互作用，可能出現行為/精神症狀。不能代替立即生效的 IV 起始治療。" },
  Phenobarbital: { role: "後續選項；鎮靜風險", detail: "長半衰期；留意呼吸抑制、低血壓與蓄積，可用 trough 與臨床反應調整。" },
  "(Fos)phenytoin": { role: "常用第二線 IV 藥", detail: "Fosphenytoin 以 mg PE 開立；監測 ECG/BP。低白蛋白、尿毒或重症優先測 free phenytoin，並核對 CYP 交互作用。" },
  Topiramate: { role: "腸道給藥的後續選項", detail: "需確認腸胃吸收；留意代謝性酸中毒、腎結石與認知副作用。腎功能不佳或 CRRT 時再評估維持量。" },
  Valproate: { role: "常用第二線 IV 藥；維持 IV/PO 約 1:1", detail: <>非長效口服製劑轉 IV 維持時，可先用<strong>相同每日總量與頻率（1:1）</strong>；這不是 SE loading 劑量的轉換。等效資料主要來自 q6h 給法；IV BID/TID 須注意 trough，並追蹤臨床與必要時 free level。換成 ER/緩釋口服製劑時，不要直接套用所有劑型 1:1。<a href="https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=c572ece7-03d3-4c2a-aeb5-61f2023b28ea&type=display" target="_blank" rel="noreferrer">IV 仿單</a>、<a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b12b76a0-4b6e-4cd4-9508-10a2c84d8beb" target="_blank" rel="noreferrer">ER 仿單</a>。</> },
  Zonisamide: { role: "腸道給藥；急性證據有限", detail: <>300 mg loading 來自 34 人的多中心回溯性資料，並非已驗證的標準 loading；這項研究的 loading 中位數為 100 mg。半衰期長，起效及滴定不如 IV 選項直接。留意代謝性酸中毒、腎功能與皮疹；不列入常規第二線。<a href="https://pubmed.ncbi.nlm.nih.gov/32417381/" target="_blank" rel="noreferrer">原研究</a>。</> },
};

function DrugIdentity({ name }: { name: string }) {
  const profile = drugProfiles[name];
  return <div style={S.drugIdentity}><strong>{name}</strong><span style={S.drugRole}>{profile.role}</span><details style={S.drugDetails}><summary>臨床提醒</summary><div style={S.drugDetail}>{profile.detail}</div></details></div>;
}

export default function StatusEpilepticusTool() {
  const [view, setView] = useState<View>("path");
  const [stage, setStage] = useState<Stage>("initial");
  const [weightText, setWeightText] = useState("");
  const [heightText, setHeightText] = useState("");
  const parsed = Number(weightText);
  const weight = weightText.trim() && Number.isFinite(parsed) && parsed > 0 && parsed <= 300 ? parsed : null;
  const parsedHeight = Number(heightText);
  const height = heightText.trim() && Number.isFinite(parsedHeight) && parsedHeight >= 100 && parsedHeight <= 230 ? parsedHeight : null;
  const bmi = weight !== null && height !== null ? weight / (height / 100) ** 2 : null;

  return <main style={S.root}>
    <header style={S.header}><div style={S.kicker}>Neurologic emergency</div><h1 style={S.title}>癲癇重積狀態</h1><p style={S.subtitle}>成人 convulsive status epilepticus 處置路徑與 ICU 抗癲癇藥物筆記</p></header>
    <div style={S.alert}><strong>持續抽搐 ≥5 分鐘，或反覆發作且未恢復意識：</strong>依重積狀態立即處理；同步通知急救、神經科與 ICU。</div>
    <div style={S.tabs} role="tablist" aria-label="癲癇重積頁面">
      <button type="button" style={{ ...S.tab, ...(view === "path" ? S.active : {}) }} onClick={() => setView("path")}>處置路徑</button>
      <button type="button" style={{ ...S.tab, ...(view === "notes" ? S.active : {}) }} onClick={() => setView("notes")}>讀書筆記</button>
    </div>

    {view === "path" ? <>
      <Panel title="病人資料"><div style={S.patientGrid}><label style={S.label}>體重（kg）<input style={S.input} inputMode="decimal" value={weightText} onChange={e => setWeightText(e.target.value)} placeholder="例：70" /></label><label style={S.label}>身高（cm）<input style={S.input} inputMode="decimal" value={heightText} onChange={e => setHeightText(e.target.value)} placeholder="例：170" /></label></div>{bmi !== null && <p style={S.bmi}>BMI {bmi.toFixed(1)} kg/m²{bmi >= 30 ? " · 肥胖：loading 使用哪種體重須逐藥核對" : bmi >= 25 ? " · 過重" : ""}</p>}<p style={S.muted}>下方以輸入體重粗估 loading 與部分維持劑量；BMI 只作辨識，不會自動切換 ideal/adjusted body weight。腎肝功能、透析與藥物濃度會影響維持方案。</p></Panel>
      <Panel title="一步一步判斷">
        <div style={S.steps}>
          {([ ["initial", "抽搐 ≥5 分鐘 / 未恢復意識"], ["benzodiazepine", "已給第一線 benzodiazepine"], ["second", "已給第二線 loading"], ["controlled", "停止抽搐 / 恢復意識"], ["refractory", "仍發作：refractory SE"] ] as [Stage, string][]).map(([id, label]) => <button key={id} type="button" onClick={() => setStage(id)} style={{ ...S.step, ...(stage === id ? S.stepActive : {}) }}>{label}</button>)}
        </div>
        {stage === "initial" && <div style={S.stage}><h3>0-5 分鐘：ABC + 尋找可逆原因</h3><p>側躺保護、氧氣、抽痰與氣道評估；監測 SpO2、ECG、血壓，建立 IV/IO。立即驗指尖血糖，低血糖即給 IV dextrose；抽 CBC、電解質（Na/Ca/Mg）、腎肝功能、血氣、藥物濃度，視情境驗毒物、妊娠、感染與腦影像。檢查與治療並行，不要等待報告才給藥。</p><button style={S.next} onClick={() => setStage("benzodiazepine")}>持續抽搐：給 benzodiazepine →</button></div>}
        {stage === "benzodiazepine" && <div style={S.stage}><h3>第一線：足量 benzodiazepine</h3><p><strong>有 IV：</strong>lorazepam 0.1 mg/kg（每次最多 4 mg）IV 約 2 分鐘；未止可於 3-5 分鐘後重複一次。{weight !== null && `目前體重：每次 ${dose(weight, 0.1, 4)}。`}</p><p><strong>無 IV：</strong>midazolam 10 mg IM（成人）；不要為等 IV 延誤。替代：diazepam 0.15 mg/kg IV，最多 10 mg。給藥後留意呼吸與血壓，備妥氣道處置。</p><div style={S.actions}><button style={S.next} onClick={() => setStage("second")}>仍抽搐 → 第二線 loading</button><button style={S.secondary} onClick={() => setStage("controlled")}>已停止 / 開始清醒</button></div></div>}
        {stage === "second" && <div style={S.stage}><h3>10-20 分鐘：選一種第二線 IV 藥</h3><Table heads={["藥物", "成人 loading dose", "後續維持與監測"]} rows={[
          ["Levetiracetam", `60 mg/kg IV，max 4.5 g${weight !== null ? ` → ${dose(weight, 60, 4500)}` : ""}`, "ENLS：1-3 g/day，分 q12h；2026 ICU 回顧的 SE 範圍可達 1-6 g/day。依腎功能、ARC、CRRT 調整。"],
          ["Valproate", `40 mg/kg IV，max 3 g；約 10 分鐘${weight !== null ? ` → ${dose(weight, 40, 3000)}` : ""}`, `ENLS 起始維持 10-15 mg/kg/day（${dailyRange(weight, 10, 15)}），分 2-4 次；2026 ICU 回顧 SE 範圍 20-60 mg/kg/day。肝病、血小板低、高氨血症與 carbapenem 交互作用須核對。`],
          ["Fosphenytoin", `20 mg PE/kg IV；本頁依 ENLS 6.0 處置流程 max 1.5 g PE、≤150 mg PE/min${weight !== null ? ` → ${dose(weight, 20, 1500)} PE` : ""}`, `維持 4-6 mg PE/kg/day（${dailyRange(weight, 4, 6, "mg PE")}），分 2-3 次。監測 ECG/BP 與 free phenytoin；PE = phenytoin equivalent。`],
          ["Phenytoin（替代）", `20 mg/kg IV；本頁依 ENLS 6.0 處置流程 max 1.5 g、≤50 mg/min${weight !== null ? ` → ${dose(weight, 20, 1500)}` : ""}`, `維持 4-6 mg/kg/day（${dailyRange(weight, 4, 6)}），分 2-3 次。與 fosphenytoin 二選一；監測 ECG/BP 與 free level。`],
        ]} /><MaintenanceTiming /><p style={S.muted}>ENLS 6.0「處置流程」將 (fos)phenytoin loading 上限寫為 1.5 g，但同版「藥物附表」寫 2 g；本頁計算採較低的處置流程上限，請核對院內方案。</p><p style={S.muted}>ESETT 試驗中 levetiracetam、fosphenytoin、valproate 三者約有近半數達到 60 分鐘主要終點，沒有證實某一種明顯較優；依禁忌、交互作用及院內供藥選擇。</p><div style={S.actions}><button style={S.next} onClick={() => setStage("refractory")}>仍抽搐 / EEG 仍發作 →</button><button style={S.secondary} onClick={() => setStage("controlled")}>已控制 →</button></div></div>}
        {stage === "controlled" && <div style={S.stage}><h3>抽搐停了，不等於重積已結束</h3><p>若未回到原本意識狀態，儘速做 EEG 排除 non-convulsive SE；鎮靜或肌鬆也可能掩蓋抽搐。核對既有抗癲癇藥及漏藥史，安排較長效 ASM 的維持治療。Benzodiazepine 的急救 bolus 不等於後續 maintenance。</p><Table heads={["已 load 的藥", "成人維持參考（ENLS 6.0）", "調整關鍵"]} rows={[
          ["Levetiracetam", "1-3 g/day，分 q12h", "AKI、ARC、HD/CRRT 會改變清除率；2026 ICU 回顧 SE 範圍較寬。"],
          ["Valproate", `10-15 mg/kg/day，分 2-4 次${weight !== null ? ` → ${dailyRange(weight, 10, 15)}` : ""}`, "與 2026 ICU 回顧 SE 20-60 mg/kg/day 不同；依 EEG、free VPA、肝功能/血小板調整。"],
          ["Fosphenytoin / phenytoin", `4-6 mg PE/kg/day，分 2-3 次${weight !== null ? ` → ${dailyRange(weight, 4, 6, "mg PE")}` : ""}`, "ECG/BP、albumin、腎功能、free phenytoin 與交互作用。"],
        ]} /><p style={S.muted}>這是每日總量範圍，不是每次劑量。</p><MaintenanceTiming /><button style={S.secondary} onClick={() => setStage("refractory")}>EEG 顯示持續發作 →</button></div>}
        {stage === "refractory" && <div style={S.stage}><h3>Refractory SE：氣道、麻醉輸注、continuous EEG</h3><p>足量 benzodiazepine 加一種第二線藥仍失敗時，立即神經重症/ICU 會診，準備插管與 cEEG。<strong>Propofol 會用，但屬難治階段的麻醉輸注，不是與 LEV/VPA/fosphenytoin 並列的第二線長效 ASM。</strong></p><Table heads={["麻醉藥", "起始 bolus", "初始輸注 → 維持範圍"]} rows={[
          ["Midazolam", `0.2 mg/kg IV，可每 5 分鐘重複至控制，累積 loading max 2 mg/kg${weight !== null ? `；單次約 ${dose(weight, 0.2)}` : ""}`, "0.1 mg/kg/hr → 0.05-2 mg/kg/hr，依 EEG 滴定；留意低血壓、蓄積與撤藥反彈。"],
          ["Propofol", `1-2 mg/kg IV，可每 3-5 分鐘重複，累積 loading max 10 mg/kg${weight !== null ? `；單次約 ${dose(weight, 1)}-${dose(weight, 2)}` : ""}`, "20 mcg/kg/min → 30-200 mcg/kg/min，依 EEG 滴定；留意低血壓、高 TG、酸中毒、CK/乳酸與 PRIS。"],
        ]} /><p><strong>麻醉輸注不是單用：</strong>繼續已 load 的較長效 ASM 並排定維持劑量；依 cEEG、病因與交互作用，可評估再加另一種不同機轉 ASM。輸注主要負責快速抑制放電，長效 ASM 則支撐麻醉藥減量後的控制。</p><p><strong>如何減少反彈：</strong>先確認 cEEG 已控制約 24-48 小時、可逆病因已處理、維持 ASM 已給且暴露足夠，再在持續 cEEG 下逐步降低麻醉輸注；沒有證實適用所有病人的固定每小時減速。若 EEG 再發作，停止減量、依團隊方案回到有效輸注強度，並重新評估 ASM、濃度與病因。不可突然停 pump；若無 cEEG，與具備設備的中心討論轉送。</p></div>}
      </Panel>
      <Panel title="全程不可漏掉"><ul style={S.list}><li>矯正低血糖、嚴重 Na/Ca/Mg 異常，處理感染、中風、毒物、戒斷與停藥。</li><li>懷疑 eclampsia、isoniazid 中毒等特殊病因時需同步給病因特異治療，不能只加抗癲癇藥。</li><li>肌鬆劑只能停止動作，不能停止大腦癲癇放電；未清醒者需 EEG。</li></ul></Panel>
    </> : <>
      <Panel title="為什麼是 5 分鐘？"><p>持續全身性抽搐到 5 分鐘，自行停止機率下降，應視為 convulsive SE。反覆發作而中間沒有恢復意識也算。流程中的時間是盡快升級的提示，不是要求等到特定分鐘才進下一步；檢查與給藥要並行。</p></Panel>
      <Panel title="第一線、第二線根據什麼？"><p>本頁分段採 <a href={guideline} target="_blank" rel="noreferrer">Neurocritical Care Society ENLS 6.0（2024）</a> 成人 convulsive SE 處置流程；<a href={nice} target="_blank" rel="noreferrer">NICE NG217</a> 與 <a href={aes} target="_blank" rel="noreferrer">AES 指引</a>也採「benzodiazepine → 較長效 IV ASM → refractory 麻醉治療」架構。<a href={esett} target="_blank" rel="noreferrer">ESETT</a> 是三種常用第二線藥的比較試驗，不是所有 ASM 的排名。附檔 <a href={review} target="_blank" rel="noreferrer">2026 ICU 藥物回顧</a>提供維持、TDM 與器官支持資訊；它列出 15 種 ASM，不代表 15 種都適合急救第二線。</p><Table heads={["階段", "核心", "為什麼"]} rows={[
        ["第一線：立即", "足量 IV lorazepam；沒有 IV 可 IM midazolam", "快速終止目前抽搐；不要因等待 IV 或檢查而延誤，也避免一再給不足量。"],
        ["第二線：仍抽搐", "Levetiracetam、valproate、fosphenytoin（或 phenytoin）擇一 loading", "較長效 ASM 幫助持續控制；ESETT 三藥效果近似，選擇看病人風險。"],
        ["難治：兩階段失敗", "插管評估 + midazolam 或 propofol 輸注 + cEEG", "Propofol 能迅速抑制 EEG 發作，但有呼吸/循環抑制，停藥後也可能復發；仍須維持長效 ASM。"],
      ]} /></Panel>
      <Panel title="急性常用 IV 藥物：loading 後怎麼接"><Table heads={["藥物", "較適合 / 避開情境", "維持與監測"]} rows={[
        ["Levetiracetam", "交互作用少；AKI/CRRT/augmented renal clearance (ARC) 時調整 maintenance。", "ENLS：1-3 g/day 分 q12h；2026 回顧 Table 3 的 SE 範圍為 1-6 g/day，預防欄為 1-3 g/day。腎功能與透析速率個別化；濃度範圍非已驗證 SE 目標。"],
        ["Valproate", "避免嚴重肝病；注意高氨血症、血小板低、胰臟炎、線粒體病與重大交互作用。", "2026 回顧：SE 維持 20-60 mg/kg/day 分 2-4 次；低白蛋白時總濃度易誤導，優先測 free VPA（參考 5-15 mcg/mL，非 SE 已驗證目標）。"],
        ["(Fos)phenytoin", "ECG 傳導異常、低血壓、重大 CYP 交互作用須慎重；fosphenytoin 以 PE 開立。", "維持常約 5-7 mg/kg/day 分 2-3 次，依濃度與反應調整；低白蛋白、尿毒或重症優先測 free phenytoin（參考 1-2 mcg/mL）。"],
        ["Lacosamide", "不是 ESETT 三藥之一；可考慮後續加藥，注意 PR prolongation、AV block。", "Load 200-400 mg IV；ENLS 維持 200 mg q12h。2026 回顧列 SE 範圍 200-600 mg/day；依 ECG、腎肝功能調整。"],
        ["Phenobarbital", "可作後續選項；長半衰期、呼吸抑制、鎮靜與低血壓須特別注意。", "Load 20 mg/kg IV；維持 1-3 mg/kg/day，分 1-3 次（ENLS）；可測 trough，參考 total 10-40 mcg/mL。"],
      ]} /><p style={S.muted}>VPA 維持範圍有來源差異：ENLS 6.0 提供 10-15 mg/kg/day 起始維持，Webb 2026 回顧在 SE 欄列 20-60 mg/kg/day；不是固定從低端一路加到高端，須依 EEG、free level、器官功能與毒性決定。Fosphenytoin 開立與計算使用 mg PE（phenytoin equivalent）；phenytoin 製劑則以 mg 標示。</p></Panel>
      <Panel title="2026 回顧：15 種藥物劑量與半衰期"><p>LD = loading dose；MD = 每日 maintenance dose；h = 小時。</p><Table minWidth={950} heads={["藥物", "SE：LD", "SE：MD", "初級/次級預防：MD", "半衰期"]} rows={[
        ["Brivaracetam", "100-400 mg", "200-400 mg/day，BID", "100-200 mg/day，BID", "9 h"],
        ["Cannabidiol", "未確立", "5-50 mg/kg/day，BID", "5-25 mg/kg/day，BID", "56-61 h"],
        ["Carbamazepine", "8-10 mg/kg，口服", "200-1200 mg/day，BID", "200-1200 mg/day，BID", "初始 25-65 h；autoinduction 後 12-17 h"],
        ["Cenobamate", "100-400 mg；僅病例", "50-400 mg/day，QD，須慢速滴定", "50-400 mg/day，QD，須慢速滴定", "約 30-76 h，隨劑量變動"],
        ["Clobazam", "1 mg/kg；僅少量報告", "5-40 mg/day，BID", "5-40 mg/day，BID", "母藥 36-42 h；活性 norclobazam 71-82 h"],
        ["Lacosamide", "200-400 mg", "200-600 mg/day，BID", "100-400 mg/day，BID", "13 h"],
        ["Lamotrigine", "不建議 loading", "25-400 mg/day，QD/BID，須慢速滴定", "25-400 mg/day，QD/BID，須慢速滴定", "約 30 h，受併用藥影響"],
        ["Levetiracetam", "60 mg/kg；max 4500 mg", "1000-6000 mg/day，BID", "1000-3000 mg/day，BID", "8 h；ARC 可縮短"],
        ["Oxcarbazepine", "10-30 mg/kg；僅少量報告", "300-2400 mg/day，BID", "300-2400 mg/day，BID", "8-10 h（活性代謝物）"],
        ["Perampanel", "0.25-0.5 mg/kg；max 36 mg", "4-32 mg/day，QD", "2-8 mg/day，QD", "105 h"],
        ["Phenobarbital", "20 mg/kg", "1-3 mg/kg/day，BID", "1-2 mg/kg/day，BID", "53-118 h"],
        ["(Fos)phenytoin", "15-20 mg/kg（fosphenytoin 用 mg PE）", "5-7 mg/kg/day，分 2-3 次", "5-7 mg/kg/day，分 2-3 次", "約 10-42 h；非線性清除"],
        ["Topiramate", "200-400 mg", "100-400 mg/day，BID", "100-400 mg/day，BID", "20-30 h"],
        ["Valproate", "40 mg/kg；max 3000 mg", "20-60 mg/kg/day，分 2-4 次", "10-30 mg/kg/day，分 2-4 次", "9-19 h"],
        ["Zonisamide", "最高曾用 300 mg；34 人回溯性資料", "100-400 mg/day，BID", "100-400 mg/day，BID", "50-68 h"],
      ].map(([name, ...values]) => [<DrugIdentity name={name} />, ...values])} /><p style={S.muted}>預防欄不是建議對所有 ICU 病人常規預防性用藥。劑量為 Webb 等人 Table 3 的文獻範圍，不是每種藥都適合急性 IV 救援；標示「僅病例」者證據特別有限。部分藥需慢速滴定。半衰期是 Table 2 的概略值，重症、器官功能與交互作用可使其改變；不能只用半衰期推算維持首劑。ENLS 藥物附表與回顧的部分維持範圍不同，請看上方急性藥物說明。</p></Panel>
      <Panel title="抗癲癇藥：肝腎功能與透析調整"><p>以下以成人<strong>維持治療</strong>為主；仿單的癲癇劑量上限不等於重積狀態已驗證的劑量上限。急救 loading 通常不按維持劑量比例自動減量，AKI、ARC、CRRT、HD 與藥物濃度仍需個別評估。CrCl 單位為 mL/min；標有 /1.73 m² 者為體表面積校正值。</p><Table minWidth={940} heads={["藥物", "腎功能 / HD", "肝功能", "依據"]} rows={[
        ["Brivaracetam", "非透析腎損傷通常不調；ESRD/HD 缺資料，仿單不建議使用。", "各程度肝損：起始 25 mg BID，維持上限 75 mg BID。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3cf2f439-0e97-443e-8e33-25ecef616f6c" target="_blank" rel="noreferrer">仿單</a>],
        ["Cannabidiol", "通常不需因腎功能減量；HD 資料不足。", "需依適應症、Child-Pugh 分級減量；以 LGS/DS 為例，B 維持 5-10、C 維持 2-4 mg/kg/day。這不是 SE 的已驗證方案。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8bf27097-4870-43fb-94f0-f3d0871d1eec" target="_blank" rel="noreferrer">Epidiolex 仿單</a>],
        ["Carbamazepine", "沒有可靠的固定 CrCl 減量表；追蹤濃度、毒性與 Na。", "肝代謝且有 autoinduction；肝病時無通用百分比，監測 LFT、濃度與交互作用，嚴重肝病需評估替代藥。", <a href={review} target="_blank" rel="noreferrer">2026 回顧</a>],
        ["Cenobamate", "輕中度腎損審慎調整；CrCl <15 且透析者不建議使用。", "Child-Pugh A/B 維持上限 200 mg/day；C 不建議使用。仍須慢速滴定。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=565c2126-57ae-4e29-b443-723bbe7e2072" target="_blank" rel="noreferrer">Xcopri 仿單</a>],
        ["Clobazam", "輕中度腎損通常不調；重度腎損/HD 缺資料。", "輕中度肝損從 5 mg/day 起始，緩慢滴定；重度肝損缺資料。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e28491e5-188e-40c7-9f38-35e87693eedb" target="_blank" rel="noreferrer">仿單</a>],
        ["Lacosamide", "CrCl <30 或 ESRD：維持最高劑量降低 25%；HD 4 小時後可考慮補充至該次劑量的 50%。", "輕中度肝損：維持最高劑量降低 25%；重度不建議使用。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e265fd09-8149-4423-a317-5760d34b8e9b" target="_blank" rel="noreferrer">仿單</a>],
        ["Lamotrigine", "嚴重腎損可能需降低維持量，無固定百分比；慢速滴定。", "中重度肝損無腹水：起始、遞增與維持量約減 25%；重度合併腹水約減 50%。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b829f9b2-f0ac-408a-a6f4-18b72150227d" target="_blank" rel="noreferrer">仿單</a>],
        ["Levetiracetam", "CrCl /1.73 m²：50-80 → 500-1000 mg q12h；30-50 → 250-750 mg q12h；<30 → 250-500 mg q12h；HD → 500-1000 mg q24h，透析後補 250-500 mg。", "通常不需調整；嚴重肝病合併腎損仍要依腎功能計算。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=100d7618-b8e6-43f5-a4e2-6fd728de9d3f" target="_blank" rel="noreferrer">IR 仿單</a>],
        ["Oxcarbazepine", "CrCl <30：從一般起始量的一半開始（IR 約 300 mg/day 分 BID），慢慢加量；追蹤 Na。", "輕中度肝損通常不需調；重度缺資料。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c42b2cb2-8b45-488b-bf63-81909a1f06cb" target="_blank" rel="noreferrer">IR 仿單</a>],
        ["Perampanel", "重度腎損或 HD 不建議使用；中度腎損審慎、慢速滴定。", "輕度上限 6 mg/day；中度上限 4 mg/day；重度不建議使用。SE 文獻高劑量超出仿單範圍。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5fc14d5a-d0c2-4417-860d-e382c2d38e26" target="_blank" rel="noreferrer">仿單</a>],
        ["Phenobarbital", "eGFR <10：回顧建議先用一般維持量的約 50-66%，再依濃度調整；HD 清除變動大。", "Child-Pugh B/C：回顧建議從一般維持量約 50% 起，依濃度、呼吸與鎮靜程度調整。", <a href={review} target="_blank" rel="noreferrer">2026 回顧</a>],
        ["(Fos)phenytoin", "無固定 CrCl 減量比例；尿毒/低白蛋白時優先測 free phenytoin，再小幅調維持量。", "肝病清除降低、free fraction 改變；無通用百分比，依 free level、ECG/BP 與毒性調整。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6922f32f-8bed-4c09-8103-27987bcbd104" target="_blank" rel="noreferrer">Phenytoin 仿單</a>],
        ["Topiramate", "CrCl <70 /1.73 m²：一般成人維持量約減半；HD 可能需補劑，依透析條件調整。", "通常無固定減量表；肝損時清除可能下降，緩慢調整並監測。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=546103e1-ea6e-466b-b0de-b1ff8c494512" target="_blank" rel="noreferrer">仿單</a>],
        ["Valproate", "通常不依 CrCl 固定減量；尿毒/低白蛋白時 total level 會誤導，優先測 free VPA。", "已知肝病或顯著肝功能障礙禁用；不是單純降低劑量即可。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4b619f73-44e5-4a99-b425-a96cb2228c87" target="_blank" rel="noreferrer">仿單</a>],
        ["Zonisamide", "附檔無固定減量；但美國仿單建議 eGFR <50 不使用（劑量與毒性資料不足）。", "肝損資料不足；若使用須慢速滴定、監測毒性。", <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=061fdccc-d08e-4e42-8a32-54afb6c89701" target="_blank" rel="noreferrer">仿單</a>],
      ]} /><p style={S.muted}>表中數值主要是各製劑仿單的癲癇維持劑量調整，不代表 SE 的高劑量文獻已在肝腎衰竭驗證。HD 補劑亦不可直接套用到 CRRT；濾出液流速與殘餘腎功能需另評估。</p></Panel>
      <Panel title="Keppra 換 Briviact：何時需要重新 loading？"><p><strong>已控制、只是換維持藥：</strong>常見做法是停 levetiracetam（Keppra），下一次原定給藥時直接接 brivaracetam（Briviact），通常<strong>不另給 loading</strong>，也不例行長期併用兩種 SV2A 藥。觀察性研究常用 LEV:BRV 每日總量約 10:1 至 15:1 作起點，例如 LEV 1000 mg/day 約對應 BRV 67-100 mg/day，仍需依肝功能、反應及耐受性決定；這不是經驗證的等效換算。<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8640256/" target="_blank" rel="noreferrer">直接切換研究</a>、<a href={review} target="_blank" rel="noreferrer">2026 回顧</a>。</p><p><strong>仍在發作或疑似 SE：</strong>不能把「直接換維持藥」當作急救 loading。依 SE 流程重新評估 EEG、既有 loading 是否足量、病因與下一個不同機轉藥；若專科選擇 IV brivaracetam loading，屬個別化、證據有限的急性處置。<strong>最常考慮換藥的理由</strong>是 LEV 控制尚可但出現易怒、激躁等神經精神副作用；若單純療效不足，換成同靶點藥不一定比增加不同機轉 ASM 合適。一般成人 BRV 仿單上限 100 mg BID，肝損上限 75 mg BID；上表的 SE 200-400 mg/day 是超出部分仿單範圍的文獻用法。<a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3cf2f439-0e97-443e-8e33-25ecef616f6c" target="_blank" rel="noreferrer">Briviact 仿單</a>。</p></Panel>
      <Panel title="麻醉輸注與 super-refractory SE"><p>Propofol、midazolam 是 <strong>refractory SE</strong> 的連續輸注選項，意義是用鎮靜/麻醉快速抑制持續放電，<strong>不是單用來取代長效 ASM</strong>。ENLS 6.0 明確要求繼續第二線 ASM，並可依 cEEG 考慮再加其他 ASM；務必在準備減麻醉藥前確保維持劑量、濃度與病因處理都已到位。ENLS 6.0 藥物附表也列 ketamine（bolus 0.5-4.5 mg/kg，輸注 0.5-10 mg/kg/hr）與 pentobarbital（bolus 10-15 mg/kg，輸注 0.5-5 mg/kg/hr）供難治個案專科評估；這些不屬 ESETT 第二線。</p><p><strong>減量順序：</strong>先在 cEEG 確認持續控制，常維持至少約 24 小時（部分指引建議 24-48 小時）；接著在維持 ASM 覆蓋下逐步減少麻醉輸注，同時持續 cEEG。沒有高品質證據支持統一的每小時遞減幅度；若 EEG 或臨床再發作，停止減量、依團隊方案恢復有效輸注，重新檢視藥物暴露與可逆病因，必要時加藥後再嘗試更慢減量。<a href={adultGuidance} target="_blank" rel="noreferrer">成人 SE 處置指引</a>特別將維持 ASM 不足與麻醉藥減太快列為治療失敗原因。</p><p>Propofol 留意低血壓、PRIS（酸中毒、橫紋肌溶解、高 TG、心血管衰竭）；midazolam 可能蓄積、產生耐受及撤藥反彈。麻醉藥降低可見抽搐，不等於 EEG 已無癲癇。<strong>Super-refractory</strong> 常指麻醉治療超過 24 小時仍發作，或減量時再發作；需重查病因、自體免疫/感染/毒物等。</p></Panel>
      <Panel title="病因與檢查：不要只加藥"><Table heads={["同步追查", "提示與下一步"]} rows={[
        ["代謝/藥物", "床邊血糖、Na/Ca/Mg、血氣、腎肝功能；詢問漏藥、戒斷與毒物（如 INH、theophylline、TCA）。可逆病因應同步矯正。"],
        ["感染/腦病變", "發熱、免疫抑制或腦膜刺激徵象時評估 CNS 感染；依情境安排 CT/MRI、腰椎穿刺與經驗性治療。"],
        ["特殊情境", "妊娠/產後須想到 eclampsia；INH 中毒需 pyridoxine；自體免疫性腦炎或新發 refractory SE 需專科評估。"],
        ["EEG", "抽搐止住但未清醒，需排除 NCSE；麻醉或肌鬆後更依賴 cEEG。"],
      ]} /></Panel>
      <Panel title="2026 ICU 回顧：TDM 與器官支持"><ul style={S.list}><li>Loading 是為了迅速達標，maintenance 才更需要依 AKI、ARC、HD/CRRT、ECMO 與併用藥修正；不能把一般腎功能調整機械地套在急救 loading。</li><li>低白蛋白使 valproate、phenytoin 的 free fraction 增高；只看 total level 可能低估毒性。free level 直接測量通常優於公式推算；濃度仍須配合 EEG 與臨床。</li><li>CRRT 清除量取決於 effluent rate；LEV 與 lacosamide 可被清除，不能單看 serum creatinine 決定維持量。ECMO/PLEX 亦可能改變暴露，證據較有限。</li><li>腸道灌流差與管灌可能影響吸收（尤其 phenytoin）；急性 loading 優先 IV，病情穩定後再評估 enteral。</li></ul></Panel>
      <Panel title="NCSE 與後續評估"><p>抽搐停止但意識持續不清，可能是 postictal、鎮靜作用、代謝腦病，也可能仍有 non-convulsive status epilepticus；不能靠肉眼判定。儘速 EEG，難治個案以 continuous EEG 指導治療。NCSE 治療強度應結合病因、EEG 模式與臨床情境，避免把每種週期性放電都當作需要麻醉昏迷的癲癇。</p></Panel>
    </>}
    <footer style={S.sources}>來源：<a href={guideline} target="_blank" rel="noreferrer">ENLS 6.0 SE</a> · <a href={pharmacotherapy} target="_blank" rel="noreferrer">ENLS 6.0 藥物附表</a> · <a href={aes} target="_blank" rel="noreferrer">AES convulsive SE</a> · <a href={nice} target="_blank" rel="noreferrer">NICE NG217</a> · <a href={esett} target="_blank" rel="noreferrer">ESETT</a> · <a href={review} target="_blank" rel="noreferrer">Webb et al., Intensive Care Med 2026（附檔）</a> · <a href={cornwall} target="_blank" rel="noreferrer">Cornwall 首劑時間</a> · <a href={scotland} target="_blank" rel="noreferrer">Scotland 首劑時間</a> · <a href={adultGuidance} target="_blank" rel="noreferrer">成人 refractory SE 處置</a></footer>
  </main>;
}

const S: Record<string, CSSProperties> = {
  root: { maxWidth: 1180, margin: "0 auto", padding: "18px 16px 80px", color: "#172235", fontSize: 16, lineHeight: 1.65 },
  header: { marginBottom: 20, textAlign: "center" }, kicker: { color: "#0d9488", fontWeight: 700, fontSize: 13 }, title: { fontSize: 34, margin: "4px 0" }, subtitle: { color: "#62748b", margin: 0 },
  alert: { background: "#fff7e8", borderLeft: "4px solid #d97706", padding: "13px 16px", borderRadius: 4, marginBottom: 20 },
  tabs: { display: "flex", gap: 8, marginBottom: 18 }, tab: { flex: 1, padding: "10px 16px", background: "white", border: "1px solid #cbd5e1", borderRadius: 6, fontSize: 16, fontWeight: 700, cursor: "pointer" }, active: { borderColor: "#0d9488", background: "#e6f6f2", color: "#087e73" },
  panel: { background: "white", border: "1px solid #dce5eb", borderRadius: 7, padding: "18px 20px", marginBottom: 16 }, panelTitle: { margin: "0 0 12px", fontSize: 21 },
  patientGrid: { display: "flex", flexWrap: "wrap", gap: 16 }, bmi: { fontWeight: 700, color: "#087e73", margin: "12px 0 0" },
  label: { display: "grid", gap: 5, maxWidth: 240, fontWeight: 700 }, input: { border: "1px solid #cbd5e1", borderRadius: 5, padding: "10px 12px", fontSize: 16, width: "100%", boxSizing: "border-box" }, muted: { color: "#64748b", fontSize: 14, margin: "10px 0 0" },
  steps: { display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 14 }, step: { padding: "8px 11px", background: "#f4f7f9", border: "1px solid #dce5eb", borderRadius: 5, fontSize: 14, cursor: "pointer", color: "#344458" }, stepActive: { background: "#e6f6f2", borderColor: "#0d9488", color: "#087e73", fontWeight: 700 },
  stage: { borderTop: "1px solid #e2e8f0", paddingTop: 12 }, actions: { display: "flex", flexWrap: "wrap", gap: 8 }, next: { background: "#0d9488", color: "white", border: 0, padding: "10px 14px", borderRadius: 5, fontSize: 15, cursor: "pointer" }, secondary: { background: "white", border: "1px solid #0d9488", color: "#087e73", padding: "9px 13px", borderRadius: 5, fontSize: 15, cursor: "pointer" },
  tableWrap: { maxWidth: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }, table: { width: "100%", borderCollapse: "collapse", minWidth: 600, fontSize: 14, WebkitTextSizeAdjust: "100%" }, th: { textAlign: "left", background: "#f1f5f9", padding: 10, borderBottom: "1px solid #cbd5e1", fontSize: 14 }, td: { verticalAlign: "top", padding: 10, borderBottom: "1px solid #e2e8f0", fontSize: 14 }, list: { paddingLeft: 22, margin: "8px 0" }, sources: { fontSize: 13, color: "#64748b", lineHeight: 2 },
  drugIdentity: { minWidth: 160 }, drugRole: { color: "#64748b", display: "block", fontSize: 13, lineHeight: 1.4 }, drugDetails: { marginTop: 4, color: "#087e73", fontSize: 13, cursor: "pointer" }, drugDetail: { color: "#344458", margin: "5px 0 0", minWidth: 220, maxWidth: 300, lineHeight: 1.55 },
  timing: { background: "#f4f8f8", border: "1px solid #d7e6e4", borderRadius: 5, padding: "12px 14px", marginTop: 14 }, timingTitle: { margin: "0 0 4px", fontSize: 16 },
};
