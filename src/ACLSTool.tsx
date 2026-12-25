import { useMemo, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

const ACCENT = "#0D9488";

type Tab = "flow" | "drugs" | "ecg" | "notes";
type Scenario = "arrest" | "tachy" | "brady" | "rosc";
type ArrestRhythm = "unknown" | "shockable" | "nonshockable";
type PulseTachy = "unstable" | "stable";
type QrsWidth = "narrow" | "wide";
type Regularity = "regular" | "irregular";
type BradyStatus = "unstable" | "stable";

type FlowStep = {
  title: string;
  badge?: string;
  tone?: "danger" | "warning" | "ok" | "neutral";
  body: string;
  bullets?: string[];
};

type DrugRow = {
  drug: string;
  use: string;
  dose: string;
  notes: string;
};

type EcgCard = {
  title: string;
  points?: string;
  path?: string;
  visual: string;
  rhythm: string;
  action: string;
};

function SelectPill<T extends string>({
  value,
  current,
  onClick,
  children,
}: {
  value: T;
  current: T;
  onClick: (value: T) => void;
  children: ReactNode;
}) {
  const active = value === current;
  return (
    <button onClick={() => onClick(value)} style={{ ...S.pillButton, ...(active ? S.pillButtonActive : {}) }}>
      {children}
    </button>
  );
}

function FlowCard({ step, index }: { step: FlowStep; index: number }) {
  const toneStyle =
    step.tone === "danger" ? S.flowDanger :
    step.tone === "warning" ? S.flowWarning :
    step.tone === "ok" ? S.flowOk :
    S.flowNeutral;

  return (
    <div>
      <div style={{ ...S.flowCard, ...toneStyle }}>
        <div style={S.flowTop}>
          <span style={S.stepNumber}>{index + 1}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={S.flowTitle}>{step.title}</div>
            {step.badge && <div style={S.badge}>{step.badge}</div>}
          </div>
        </div>
        <p style={S.flowBody}>{step.body}</p>
        {step.bullets && <Bullets items={step.bullets} />}
      </div>
      <div style={S.arrow}>↓</div>
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul style={S.bullets}>
      {items.map((item) => <li key={item} style={S.bullet}>{item}</li>)}
    </ul>
  );
}

function NoteCard({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} style={S.noteCard}>
      <summary style={S.noteSummary}>{title}</summary>
      <div style={S.noteBody}>{children}</div>
    </details>
  );
}

function SmallTable({ columns, rows, compact = false }: { columns: string[]; rows: Array<Record<string, ReactNode>>; compact?: boolean }) {
  return (
    <div style={S.tableWrap}>
      <table style={compact ? S.compactTable : S.table}>
        {compact && <colgroup><col style={{ width: "clamp(102px, 15vw, 180px)" }} /><col /></colgroup>}
        <thead>
          <tr>{columns.map((col) => <th key={col} style={S.th}>{col}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {columns.map((col, colIndex) => (
                <td key={col} style={colIndex === 0 ? S.tdStrong : S.td}>{row[col]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const ahaAls = "https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-advanced-life-support/";
const afGuideline = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11104284/";
const herbesserLabel = "https://www1.ndmctsgh.edu.tw/pharm/pic/medinsert/005HER06.pdf";
const verapamilLabel = "https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=d7a749d0-4ab3-4fbb-8d7b-e09d68413c41&type=display";

function CordaroneGuide({ open = false }: { open?: boolean }) {
  return (
    <NoteCard title="Amiodarone（Cordarone）：急救劑量與 900 mg 分段輸注" open={open}>
      <div style={S.caution}>
        <strong>900 mg 是分段輸注總量，不是單次推注量。</strong>
        ROSC 後若無心律不整，不常規給藥預防。先核對當下心律、血壓、急救時已給的劑量與時間，不自動追加負荷劑量或接續輸注。
      </div>
      <h3 style={S.guideHeading}>依心律選擇成人給法</h3>
      <SmallTable compact columns={["情境", "劑量與處置"]} rows={[
        {
          情境: "無脈搏 VF / pVT",
          劑量與處置: <>多次電擊後仍為 VF/pVT：<strong style={S.slowIvDose}>300 mg IV/IO bolus；必要時第二劑 150 mg</strong>。持續 CPR 與去顫，不用於 PEA 或 asystole。</>,
        },
        {
          情境: "有脈搏、穩定單形性 VT",
          劑量與處置: <><strong style={S.slowIvDose}>150 mg IV，分 10 分鐘輸注</strong>。VT 復發時可依需要重複。若需持續輸注，見下表。</>,
        },
        { 情境: "有脈搏、不穩定 VT", 劑量與處置: "單形性 VT 造成不穩定時立即同步電復律；持續多形性 VT 立即非同步高能量電擊。不等待輸注生效。" },
        { 情境: "AF/AFL with RVR", 劑量與處置: "控速不直接套用 VT 輸注方案。重症且一般控速藥不適用時，見「其他靜脈控速藥」。預激性 AF/AFL 禁用 IV amiodarone。" },
      ]} />

      <h3 style={S.guideHeading}>900 mg 配製與 pump 流速範例</h3>
      <p style={{ margin: "0 0 8px" }}>
        Cordarone 150 mg/3 mL × 6 支（共 18 mL），以 D5W 配至<strong>最終總體積 500 mL（1.8 mg/mL）</strong>。
        以下流速只適用此濃度；若醫囑只寫 900 mg，先確認總體積、起始速率與調速時間。
      </p>
      <SmallTable compact columns={["輸注階段", "劑量與流速（1.8 mg/mL）"]} rows={[
        { 輸注階段: "前 6 小時", "劑量與流速（1.8 mg/mL）": <><strong style={S.slowIvDose}>1 mg/min ≈ 33.3 mL/hr</strong><br />本階段 360 mg（200 mL）。</> },
        { 輸注階段: "接續 18 小時", "劑量與流速（1.8 mg/mL）": <><strong style={S.slowIvDose}>0.5 mg/min ≈ 16.7 mL/hr</strong><br />第 6 小時調降流速，本階段 540 mg（300 mL）。</> },
        { 輸注階段: "兩段合計", "劑量與流速（1.8 mg/mL）": "24 小時共 900 mg，不含負荷劑量。若另給過一次 150 mg，兩者合計 1,050 mg。" },
        { 輸注階段: "24 小時後", "劑量與流速（1.8 mg/mL）": "重評是否續用。若續用 0.5 mg/min，相當於 720 mg/24 hr；換袋時重新核對濃度。" },
      ]} />
      <Bullets items={[
        "換算：mL/hr = mg/min × 60 ÷ 濃度（mg/mL）。若直接將 18 mL 加入未抽液的 500 mL 藥袋，最終濃度不同，不可直接套用表列流速。",
        "輸注超過 2 小時使用玻璃或聚烯烴（polyolefin）容器。監測 ECG、QT、心率與血壓，注意低血壓及心搏過慢。",
      ]} />
      <div style={S.references}>
        <a href="https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?audience=professional&setid=0c9ee15a-5741-4aaa-8d80-c7bd2e45822e" target="_blank" rel="noreferrer">DailyMed：Amiodarone 注射劑仿單</a>
        {" · "}<a href="https://cpr.heart.org/-/media/CPR-Files/CPR-Guidelines-Files/2025-Algorithms/Algorithm-ACLS-CA-Circular-250620.pdf?sc_lang=en" target="_blank" rel="noreferrer">AHA 2025 心跳停止</a>
        {" · "}<a href="https://cpr.heart.org/-/media/CPR-Files/CPR-Guidelines-Files/2025-Algorithms/Algorithm-ACLS-Tachycardia-250514.pdf" target="_blank" rel="noreferrer">AHA 2025 有脈搏心搏過速</a>
        {" · "}<a href="https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/post-resuscitation-care-guidelines" target="_blank" rel="noreferrer">RCUK 2025 ROSC 後照護</a>
      </div>
    </NoteCard>
  );
}

function CalciumBlockerGuide({ open = false }: { open?: boolean }) {
  return (
    <NoteCard title="有脈搏的心搏過速：Diltiazem（Herbesser）與 Verapamil" open={open}>
      <div style={S.caution}>
        <strong>OHCA 後先確認是否恢復自發循環（ROSC）。無脈搏時不給這兩藥。</strong>
        若心律不整造成休克、意識改變、缺血性胸痛或急性心衰竭，優先同步電復律，不等藥效。持續多形性 VT 則立即非同步電擊。
      </div>

      <h3 style={S.guideHeading}>成人劑量與給藥方式</h3>
      <p style={{ margin: "0 0 8px" }}><strong>Diltiazem 兩種方案擇一，不可疊加。</strong>兩者都沒有列出固定追加間隔或最多次數。無效時先重評心律、血壓與灌流，不自動再推 10 mg。</p>
      <SmallTable compact columns={["藥物", "成人首劑與緩慢靜注時間"]} rows={[
        {
          藥物: <>Diltiazem<br />Herbesser 合必爽<br /><a href={herbesserLabel} target="_blank" rel="noreferrer">台灣仿單</a></>,
          成人首劑與緩慢靜注時間: <><strong style={S.slowIvDose}>通常單次 10 mg IV，約 3 分鐘緩慢推注（slow IV push）</strong><br />用於終止 PSVT，或暫時減慢 AF/AFL with RVR 的心室速率。凍晶以至少 5 mL 生理食鹽水或葡萄糖注射液溶解。50 mg 是整瓶含量，非單次劑量；依實際濃度抽取。緊急性高血壓另採點滴輸注。</>,
        },
        {
          藥物: <>Diltiazem<br /><a href={ahaAls} target="_blank" rel="noreferrer">AHA ACLS 2025 表 2</a></>,
          成人首劑與緩慢靜注時間: <><strong style={S.slowIvDose}>0.25 mg/kg IV，分 2 分鐘給完</strong><br />用於 AF/AFL with RVR 急性控速。需持續控速時，常用輸注速率 5–10 mg/hr。此為輸注速率，不是第二次推注量。</>,
        },
        {
          藥物: <>Verapamil<br /><a href={verapamilLabel} target="_blank" rel="noreferrer">美國仿單</a></>,
          成人首劑與緩慢靜注時間: <><strong style={S.slowIvDose}>5–10 mg IV，至少 2 分鐘；高齡至少 3 分鐘</strong><br />首劑約 0.075–0.15 mg/kg。反應不足時，首劑後 30 分鐘重評血壓及心律，仍適合才再緩慢靜注 10 mg（約 0.15 mg/kg）。</>,
        },
      ]} />
      <h3 style={S.guideHeading}>給藥前核對與監測</h3>
      <SmallTable compact columns={["情境", "處置與注意事項"]} rows={[
        { 情境: "穩定 PSVT", 處置與注意事項: "規則窄 QRS，經迷走神經刺激、adenosine 後仍持續或很快復發：確認為依賴房室結的迴路後，可擇一終止發作。" },
        { 情境: "穩定 AF/AFL with RVR", 處置與注意事項: "心房顫動或心房撲動合併快速心室反應：無預激、LVEF >40% 且無其他禁忌時，可擇一作初始控速。目標是減慢心室速率，不一定轉回竇性心律。" },
        { 情境: "寬 QRS 或預激", 處置與注意事項: "寬 QRS 心搏過速、疑似 VT 或預激性 AF/AFL（如 WPW）時不給。預激時阻斷房室結可能使更多訊號經旁路傳至心室，引發 VF。" },
        { 情境: "血壓與心功能", 處置與注意事項: "低血壓、心因性休克、疑似收縮功能不全、失代償心衰竭、嚴重心肌病或急性冠心症時避免使用。排除病竇症候群及二、三度 AV block。" },
        { 情境: "併用藥物", 處置與注意事項: "Diltiazem 與 verapamil 擇一。先核對近期 β 阻斷劑用藥，避免與 IV β 阻斷劑同時或短時間內接續使用，以免嚴重心搏過慢、傳導阻斷或心肌收縮力下降。" },
        { 情境: "Herbesser 額外禁忌", 處置與注意事項: "台灣仿單另列：懷孕或可能懷孕、併用 ivabradine、asunaprevir 或 lomitapide。" },
        { 情境: "推注與監測", 處置與注意事項: "不可像 adenosine 快推。備妥急救設備，給藥中及給藥後持續監測 ECG、心率與血壓。出現低血壓、明顯心搏過慢或新發傳導阻斷時，停藥並立即評估處置。" },
      ]} />
      <div style={S.references}>
        <a href={ahaAls} target="_blank" rel="noreferrer">AHA 2025 成人 ALS：窄 QRS 與 AF/AFL with RVR（表 2）</a>
        {" · "}<a href={afGuideline} target="_blank" rel="noreferrer">ACC/AHA 2023 AF 指引：急性控速與預激</a>
      </div>
    </NoteCard>
  );
}

function AfRateNotes() {
  return (
    <NoteCard title="AF/AFL with RVR：控速與轉復心律有什麼不同？" open>
      <div style={S.notice}>
        <strong>AF/AFL 說的是心房怎麼跳，RVR 說的是心室跳得多快。</strong><br />
        AF/AFL with RVR 指心房顫動或心房撲動，合併快速心室反應。只寫 AF 或 AFL，還不知道心室速率。
      </div>
      <SmallTable compact columns={["縮寫", "心電圖怎麼看"]} rows={[
        { 縮寫: <>AF<br />心房顫動</>, 心電圖怎麼看: <><strong>Atrial fibrillation</strong><br />心房電氣活動紊亂，看不到一致的 P 波，R-R 間距通常完全不規則。</> },
        { 縮寫: <>AFL<br />心房撲動</>, 心電圖怎麼看: <><strong>Atrial flutter</strong><br />心房快速而規律地去極化，典型可見鋸齒狀撲動波。房室傳導比例固定時，心室節律也可以很規則。</> },
        { 縮寫: <>RVR<br />快速心室反應</>, 心電圖怎麼看: <><strong>Rapid ventricular response</strong><br />看每分鐘的 QRS 數，不是心房波數。成人靜息時常以超過 100 次／分描述，並非一超過就要給藥。</> },
      ]} />
      <h3 style={S.guideHeading}>為什麼有 AF 或 AFL，不一定有 RVR？</h3>
      房室結（AV node）只讓部分心房訊號傳到心室。以 AFL 心房每分鐘發出 300 次訊號為例：
      <Bullets items={[
        "2:1 傳導：每 2 次傳下去 1 次，心室每分鐘跳 150 次，屬於 AFL with RVR。",
        "4:1 傳導：每 4 次傳下去 1 次，心室每分鐘跳 75 次，仍是 AFL，但沒有 RVR。",
      ]} />
      <h3 style={S.guideHeading}>同樣從 AF 150 次／分降到 85 次／分，差在哪裡？</h3>
      <SmallTable compact columns={["治療目標", "處置與心電圖舉例"]} rows={[
        {
          治療目標: <>Rate control<br />控制心室速率</>,
          處置與心電圖舉例: <><strong style={S.slowIvDose}>AF 150 → AF 85</strong><br />適合使用 diltiazem（Herbesser）時，藥物可減慢房室結傳導。心室慢下來，但 ECG 仍是 AF，代表控速有效，沒有轉回竇性心律。</>,
        },
        {
          治療目標: <>Rhythm control<br />恢復或維持竇性心律</>,
          處置與心電圖舉例: <><strong style={S.slowIvDose}>AF 150 → 竇性心律 85</strong><br />例如同步電復律後，ECG 確認恢復竇性心律。也可依病況選擇抗心律不整藥物，或評估導管消融以減少復發。</>,
        },
      ]} />
      <p>兩種策略可以先後使用。評估是否已轉復要看 ECG，不能只看心率。即使恢復竇性心律，仍要評估中風風險與抗凝血需求。</p>
      <div style={S.caution}>
        <strong>有脈搏，但 AF/AFL with RVR 造成血流動力學不穩定：</strong>立即同步電復律，不等控速藥生效。懷疑預激性 AF/AFL 時，禁用房室結阻斷劑（包括 diltiazem）及 IV amiodarone。
      </div>
      <div style={S.references}>
        <a href={ahaAls} target="_blank" rel="noreferrer">AHA 2025 成人 ALS §18</a>
        {" · "}<a href={afGuideline} target="_blank" rel="noreferrer">ACC/AHA 2023 AF 指引 §7–8</a>
        {" · "}<a href="https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrial-flutter" target="_blank" rel="noreferrer">MSD：AFL 與房室傳導</a>
        {" · "}<a href="https://my.clevelandclinic.org/health/diseases/24578-atrial-fibrillation-with-rvr" target="_blank" rel="noreferrer">Cleveland Clinic：AF with RVR</a>
      </div>
    </NoteCard>
  );
}

function EcgStrip({ points, path }: { points?: string; path?: string }) {
  return (
    <svg viewBox="0 0 500 120" style={S.ecgSvg} aria-hidden="true">
      <defs>
        {/* 真實 ECG 紙：細格 1mm、粗格每 5 格，粉紅色 */}
        <pattern id="ecg-fine" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" fill="none" stroke="#F6C9D2" strokeWidth="0.6" />
        </pattern>
        <pattern id="ecg-bold" width="50" height="50" patternUnits="userSpaceOnUse">
          <rect width="50" height="50" fill="url(#ecg-fine)" />
          <path d="M50 0H0V50" fill="none" stroke="#E39AA8" strokeWidth="1.3" />
        </pattern>
      </defs>
      <rect width="500" height="120" fill="#FFF6F7" />
      <rect width="500" height="120" fill="url(#ecg-bold)" />
      {path ? (
        <path d={path} fill="none" stroke="#111827" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      ) : (
        <polyline points={points} fill="none" stroke="#111827" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  );
}

function buildFlow({
  scenario,
  arrestRhythm,
  tachyStatus,
  qrsWidth,
  regularity,
  bradyStatus,
}: {
  scenario: Scenario;
  arrestRhythm: ArrestRhythm;
  tachyStatus: PulseTachy;
  qrsWidth: QrsWidth;
  regularity: Regularity;
  bradyStatus: BradyStatus;
}): FlowStep[] {
  if (scenario === "arrest") {
    const first: FlowStep[] = [
      {
        title: "確認 cardiac arrest 並啟動急救",
        badge: "No pulse / gasping / unresponsive",
        tone: "danger",
        body: "叫人、啟動 code、拿 defibrillator，立刻開始高品質 CPR。不要等完整心電圖才壓胸。",
        bullets: [
          "Compression rate 100-120/min，深度 5-6 cm，完全回彈。",
          "每 2 min 換手；盡量讓 interruption <10 sec。",
          "接 monitor/defib、建立 IV/IO、給氧，準備 airway。",
        ],
      },
      {
        title: "判斷 rhythm",
        badge: "每 2 min rhythm check",
        tone: "warning",
        body: "只分成 shockable 或 non-shockable。不要在 pulse check 花太久；不確定有沒有 pulse 時，先壓胸。",
      },
    ];

    if (arrestRhythm === "unknown") {
      return [
        ...first,
        {
          title: "尚未判讀 rhythm",
          tone: "neutral",
          body: "先持續 CPR，盡快貼 pad、看 monitor、確認是否可電擊。",
          bullets: [
            "VF/pulseless VT：走 shockable pathway。",
            "Asystole/PEA：走 non-shockable pathway。",
            "若 monitor artifact 或 lead 脫落，快速排除設備問題。",
          ],
        },
      ];
    }

    if (arrestRhythm === "shockable") {
      return [
        ...first,
        {
          title: "Shockable rhythm：VF / pulseless VT",
          badge: "Defibrillation",
          tone: "danger",
          body: "立即 defibrillation，使用 biphasic 能量依機器建議；未知時常用 200 J，後續可 escalate。",
          bullets: [
            "電完立刻 CPR 2 min，不要停下來看 rhythm。",
            "每 2 min rhythm check；仍 VF/pVT 就再 shock。",
          ],
        },
        {
          title: "Epinephrine",
          badge: "1 mg IV/IO q3-5 min",
          tone: "warning",
          body: "Shockable arrest 通常在初始 defibrillation/CPR 後仍未 ROSC 時給 epinephrine，之後每 3-5 min 重複。",
          bullets: [
            "給藥不要中斷 CPR。",
            "每次 rhythm check 後立刻回到壓胸。",
          ],
        },
        {
          title: "Refractory VF/pVT：抗心律不整藥",
          badge: "Amiodarone 或 lidocaine",
          tone: "warning",
          body: "多次 shock 後仍 VF/pVT，可給 amiodarone 或 lidocaine；同時積極找 Hs & Ts。",
          bullets: [
            "Amiodarone（Cordarone）：300 mg IV/IO bolus，必要時第二劑 150 mg。",
            "Lidocaine：1-1.5 mg/kg IV/IO，之後 0.5-0.75 mg/kg，可重複至 max 3 mg/kg。",
            "Torsades / hypomagnesemia：MgSO4 1-2 g IV/IO。",
          ],
        },
        {
          title: "持續循環",
          tone: "neutral",
          body: "CPR 2 min → rhythm check → shock if indicated → drug → Hs/Ts。ROSC 後立刻轉 post-ROSC care。",
          bullets: [
            "若有 advanced airway：continuous compression，ventilation 10 breaths/min。",
            "ETCO2 持續很低要檢查 CPR 品質；ETCO2 突然上升可提示 ROSC。",
          ],
        },
      ];
    }

    return [
      ...first,
      {
        title: "Non-shockable rhythm：PEA / asystole",
        badge: "No shock",
        tone: "danger",
        body: "不要電擊。重點是高品質 CPR、盡早 epinephrine、找可逆原因。",
        bullets: [
          "Epinephrine 1 mg IV/IO ASAP，之後 q3-5 min。",
          "每 2 min rhythm check；若轉成 VF/pVT，改走 shockable pathway。",
        ],
      },
      {
        title: "找 Hs & Ts",
        tone: "warning",
        body: "Non-shockable arrest 的關鍵常是 reversible cause。請邊 CPR 邊分工處理。",
        bullets: [
          "Hs：Hypovolemia、Hypoxia、Hydrogen ion/acidosis、Hypo-/hyperkalemia、Hypothermia。",
          "Ts：Tension pneumothorax、Tamponade、Toxins、Thrombosis pulmonary、Thrombosis coronary。",
          "POCUS 可以幫忙，但不可造成長時間 pause。",
        ],
      },
      {
        title: "持續 CPR 與重新評估",
        tone: "neutral",
        body: "每 2 min reassess rhythm/pulse，持續給 epinephrine q3-5 min，確認 airway、ETCO2、IV/IO、可逆原因處置。",
      },
    ];
  }

  if (scenario === "tachy") {
    const base: FlowStep[] = [
      {
        title: "確認 tachycardia with pulse",
        badge: "通常 HR >=150/min 較可能造成不穩",
        tone: "warning",
        body: "先確認有 pulse，接 monitor、量 BP、給氧、建立 IV、做 12-lead ECG，但不穩定時不要被 12-lead 卡住。",
      },
    ];

    if (tachyStatus === "unstable") {
      return [
        ...base,
        {
          title: "心律不整造成不穩定：立即電復律",
          badge: "持續多形性 VT 改用非同步電擊",
          tone: "danger",
          body: "若 tachycardia 造成 hypotension、shock、altered mental status、ischemic chest discomfort、acute HF，優先 synchronized cardioversion。",
          bullets: [
            "可清醒且時間允許時先鎮靜，但不要因鎮靜延誤電復律。",
            "AF/AFL with RVR（含預激性 AF）：同步 200 J；其他窄 QRS 心搏過速或單形性 VT：同步 100 J。每次電擊前確認同步標記。",
            "持續多形性 VT：立即高能量非同步電擊。若病況危急且無法及時同步，不延誤電擊。",
          ],
        },
      ];
    }

    if (qrsWidth === "narrow" && regularity === "regular") {
      return [
        ...base,
        {
          title: "穩定 narrow regular tachycardia",
          tone: "ok",
          body: "先排除代償性竇性心搏過速，處理缺氧、低血容量等原因。疑似 PSVT 時先做迷走神經刺激，無效再給 adenosine。",
          bullets: [
            "Adenosine 6 mg rapid IV push，立即以 NS 沖管；必要時第二劑 12 mg。",
            "PSVT 持續或很快復發：重新判讀 ECG；確認適用後可選 diltiazem（Herbesser）或 verapamil 緩慢靜注。藥物無效或不適用時考慮同步電復律。",
            "若短暫減速後看見撲動波，重新評估 AFL，不要反覆快推 adenosine。",
          ],
        },
      ];
    }

    if (qrsWidth === "narrow" && regularity === "irregular") {
      return [
        ...base,
        {
          title: "穩定 narrow irregular tachycardia",
          tone: "neutral",
          body: "常見於 AF 或房室傳導比例不固定的 AFL。若心室速率也過快，稱為 AF/AFL with RVR。先評估症狀、血壓、心衰竭、預激、發作時間與抗凝血狀態。",
          bullets: [
            "穩定 AF/AFL with RVR、無預激：可選 β 阻斷劑，或在 LVEF >40% 且無禁忌時選 diltiazem（Herbesser）或 verapamil。低血壓或急性失代償心衰竭時避免這些靜脈控速藥。",
            "懷疑預激性 AF/AFL：禁用房室結阻斷劑及 IV amiodarone，立即會診心臟科。",
            "不穩定仍回到 synchronized cardioversion。",
          ],
        },
      ];
    }

    if (qrsWidth === "wide" && regularity === "regular") {
      return [
        ...base,
        {
          title: "穩定 wide regular tachycardia",
          tone: "warning",
          body: "先當 VT 處理，不給 diltiazem 或 verapamil。僅穩定、規則且單形，懷疑 SVT 併差異傳導時可考慮 adenosine。以下抗心律不整藥擇一，備妥電復律。",
          bullets: [
            "Procainamide 20-50 mg/min until suppressed、hypotension、QRS 增寬 >50% 或 max 17 mg/kg；避免 prolonged QT 或 HF。",
            "Amiodarone（Cordarone）150 mg IV over 10 min；VT 復發時可依需要重複。若需持續輸注：1 mg/min × 6 hr，再 0.5 mg/min × 18 hr。",
            "Sotalol 100 mg over 5 min；避免 prolonged QT。",
          ],
        },
      ];
    }

    return [
      ...base,
      {
        title: "穩定 wide irregular tachycardia",
        tone: "danger",
        body: "立即辨別多形性 VT 與 AF 併差異傳導或預激。未排除預激性 AF 前，不給 adenosine、diltiazem、verapamil、β 阻斷劑、digoxin 或 IV amiodarone。",
        bullets: [
          "持續多形性 VT：立即高能量非同步電擊。反覆尖端扭轉型 VT 合併 QT 延長時可加 MgSO4，矯正 K/Mg；不要等給藥才電擊。",
          "若為 AF 造成血流動力學不穩定，立即同步電復律。",
          "早期找心臟科/急重症支援。",
        ],
      },
    ];
  }

  if (scenario === "brady") {
    const base: FlowStep[] = [
      {
        title: "確認 bradycardia",
        badge: "HR <50/min 且症狀相關",
        tone: "warning",
        body: "先看病人是不是因為慢而不穩。接 monitor、BP、SpO2、IV access、12-lead ECG，尋找可逆原因。",
      },
    ];

    if (bradyStatus === "stable") {
      return [
        ...base,
        {
          title: "穩定或症狀不明顯",
          tone: "ok",
          body: "持續監測並找原因，不一定需要立刻給 atropine。",
          bullets: [
            "找藥物：beta-blocker、CCB、digoxin、amiodarone、opioid/sedative。",
            "找代謝：高血鉀、低溫、缺氧、酸中毒、MI/ischemia。",
            "若 high-grade AV block 或可能惡化，先準備 pacing。",
          ],
        },
      ];
    }

    return [
      ...base,
      {
        title: "不穩定 bradycardia",
        badge: "Hypotension / AMS / shock / ischemia / acute HF",
        tone: "danger",
        body: "Atropine 是第一線，但不要因為等 atropine 反應而延誤 pacing 或 infusion。",
        bullets: [
          "Atropine 1 mg IV bolus，q3-5 min，max 3 mg。",
          "若 atropine 無效：transcutaneous pacing，或 dopamine/epinephrine infusion。",
        ],
      },
      {
        title: "Pacing / infusion",
        tone: "warning",
        body: "準備 transcutaneous pacing；同時處理可逆原因並考慮 transvenous pacing。",
        bullets: [
          "Epinephrine infusion：2-10 mcg/min。",
          "Dopamine infusion：5-20 mcg/kg/min。",
          "Mobitz II、high-grade AV block、complete heart block 通常較需要 pacing。",
        ],
      },
    ];
  }

  return [
    {
      title: "ROSC 後先穩住 ABC",
      badge: "Post-cardiac arrest care",
      tone: "ok",
      body: "確認 airway、oxygenation、ventilation、blood pressure。避免低氧，也避免長時間高氧。",
      bullets: [
        "SpO2 目標常抓 92-98%。",
        "有 advanced airway 時，避免過度換氣；常以 ETCO2/ABG 調整。",
        "Treat hypotension：fluid/vasopressor/inotrope，維持 organ perfusion。",
        "ROSC 後心跳快，先確認灌流、缺氧與心律。代償性竇性心搏過速應處理原因；Herbesser 不是心跳停止或 ROSC 後的常規用藥。",
        "若無心律不整，不常規使用 Cordarone 預防。若再發心律不整，先核對脈搏、心律及急救期間已給的劑量。",
      ],
    },
    {
      title: "找 arrest 原因",
      tone: "warning",
      body: "做 12-lead ECG、抽血、ABG/VBG、電解質、血糖、lactate，依情境安排 cath lab、CT、echo 或感染/source control。",
      bullets: [
        "STEMI 或高度懷疑 coronary thrombosis：早期討論 PCI。",
        "懷疑 PE、tamponade、tension pneumothorax、toxins 時按原因處置。",
      ],
    },
    {
      title: "腦保護與 ICU care",
      tone: "neutral",
      body: "昏迷病人需避免發燒、處理 seizure、維持血糖與血壓，後續神經預後評估要延後且多模式判斷。",
      bullets: [
        "Temperature management：避免 fever；是否低溫治療依院內 protocol。",
        "避免 hypoglycemia；也避免嚴重 hyperglycemia。",
        "和家屬溝通時避免太早下神經預後結論。",
      ],
    },
  ];
}

const arrestDrugs: DrugRow[] = [
  { drug: "Epinephrine", use: "Cardiac arrest", dose: "1 mg IV/IO q3-5 min", notes: "VF/pVT 在初始 shock/CPR 後仍未 ROSC 時給；PEA/asystole 盡早給。不要中斷 CPR。" },
  { drug: "Amiodarone（Cordarone）", use: "Refractory VF/pVT", dose: "300 mg IV/IO bolus；必要時第二劑 150 mg", notes: "用於多次電擊後仍 VF/pVT。ROSC 後無心律不整時不常規接續輸注。" },
  { drug: "Lidocaine", use: "Amiodarone 替代", dose: "1-1.5 mg/kg IV/IO；再 0.5-0.75 mg/kg，max 3 mg/kg", notes: "可作 VF/pVT 替代 antiarrhythmic；肝功能差、老年、低心輸出需小心累積。" },
  { drug: "MgSO4", use: "Torsades / hypomagnesemia", dose: "1-2 g IV/IO", notes: "Cardiac arrest 可 bolus；有 pulse 的 torsades 通常較慢給並監測 BP。" },
  { drug: "NaHCO3", use: "特定原因", dose: "50 mEq IV 可考慮", notes: "不 routine。高血鉀、TCA/Na-channel blocker overdose、嚴重代謝性酸中毒等特定情境才想。" },
];

const bradyTachyDrugs: DrugRow[] = [
  { drug: "Atropine", use: "Symptomatic bradycardia", dose: "1 mg IV q3-5 min；max 3 mg", notes: "High-grade AV block 常效果差，不要延誤 pacing。小於 0.5 mg 的舊式低劑量不建議。" },
  { drug: "Epinephrine infusion", use: "Bradycardia / shock support", dose: "2-10 mcg/min", notes: "作為 atropine 無效或等待 pacing/TVP 時的 bridge；監測 HR、BP、arrhythmia。" },
  { drug: "Dopamine infusion", use: "Bradycardia / shock support", dose: "5-20 mcg/kg/min", notes: "可替代 epinephrine infusion；tachyarrhythmia 風險需注意。" },
  { drug: "Adenosine", use: "Stable narrow regular SVT", dose: "6 mg rapid IV push + NS flush；必要時第二劑 12 mg", notes: "需近端 IV、快速 flush。避免用於 irregular wide complex tachycardia 或疑似 pre-excited AF。" },
  { drug: "Procainamide", use: "Stable regular wide-complex tachycardia", dose: "20-50 mg/min；max 17 mg/kg，之後 1-4 mg/min", notes: "若 hypotension、QRS 增寬 >50%、arrhythmia suppressed 即停。避免 prolonged QT 或 HF。" },
  { drug: "Amiodarone（Cordarone）", use: "有脈搏、穩定單形性 VT", dose: "150 mg IV over 10 min；VT 復發時可依需要重複", notes: "若需持續輸注，見下方 900 mg 分段輸注表。注意低血壓、QT、肝功能與交互作用。" },
  { drug: "Sotalol", use: "Stable regular wide-complex tachycardia", dose: "100 mg or 1.5 mg/kg IV over 5 min", notes: "避免 prolonged QT、低 K/Mg、腎功能差或 torsades 風險高者。" },
];

const hAndTs = [
  { cause: "Hypovolemia", clue: "出血、脫水、sepsis vasodilation、IVC small/collapsible", action: "輸液、止血、血品、source control" },
  { cause: "Hypoxia", clue: "低氧、airway problem、ETT/circuit 問題", action: "確認 airway、給氧、通氣、修正 tube/circuit" },
  { cause: "Hydrogen ion / acidosis", clue: "嚴重代謝性酸中毒、DKA、renal failure、shock", action: "改善 perfusion/ventilation，依原因治療；特定時考慮 NaHCO3" },
  { cause: "Hypo-/hyperkalemia", clue: "ESRD、DKA、K 異常、ECG peaked T/wide QRS", action: "高 K：calcium、insulin/glucose、beta agonist、dialysis；低 K/Mg 則補正" },
  { cause: "Hypothermia", clue: "低體溫、暴露、溺水", action: "復溫；低溫 arrest 藥物/電擊反應差，依 protocol" },
  { cause: "Tension pneumothorax", clue: "單側呼吸音低、氣壓高、低血壓、JVD", action: "needle decompression / chest tube" },
  { cause: "Tamponade", clue: "JVD、低血壓、心音低、POCUS pericardial effusion", action: "pericardiocentesis / surgical drainage" },
  { cause: "Toxins", clue: "藥物過量、QT/QRS 變化、低血壓", action: "特異解毒劑、NaHCO3 for TCA/Na-channel blockade、脂肪乳等依毒物中心" },
  { cause: "Thrombosis pulmonary", clue: "PE 風險、RV strain、低氧、PEA", action: "thrombolysis / thrombectomy 依情境" },
  { cause: "Thrombosis coronary", clue: "ACS/STEMI、VF/pVT、胸痛病史", action: "PCI/cath lab、ACS care" },
];

// ── 心電圖波形產生器（畫成接近真實 ECG 的描記）──────────────────
// 座標系：viewBox 500 × 120，y 越小越上面。
// organized 節律 baseline≈76；VF/torsades 以中線≈58 上下擺盪。
const EW = 500;

function toPath(pts: number[][]): string {
  return pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
}

// 半弦波隆起（P、T 波用）
function bump(pts: number[][], x0: number, w: number, amp: number, bl: number, steps = 8) {
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    pts.push([x0 + w * t, bl - amp * Math.sin(Math.PI * t)]);
  }
}

// 比例尺：10 px = 1 小格 = 0.04 s（25 mm/s）。所以 PR>5 小格=>50px、QRS≥3 小格=≥30px。
const BOX = 10;
type Beat = { bl?: number; pAmp?: number; pw?: number; pr?: number; qrsW?: number; r?: number; q?: number; s?: number; tAmp?: number; tw?: number; st?: number; hasP?: boolean; drop?: boolean; dropTail?: number };

// 推入一個 P-QRS-T 心跳。pr = 完整 PR interval（P 起點 → QRS 起點），回傳結束 x
function beat(pts: number[][], x: number, o: Beat = {}): number {
  const bl = o.bl ?? 76;
  const pw = o.pw ?? 16, pr = o.pr ?? 42, qw = o.qrsW ?? 20;
  let cx = x;
  pts.push([cx, bl]);
  if (o.hasP !== false) {
    bump(pts, cx, pw, o.pAmp ?? 8, bl); pts.push([cx + pw, bl]);
    cx += pr; pts.push([cx, bl]);       // 前進到 QRS 起點（PR 由 P 起點算）
  }
  if (o.drop) return cx + (o.dropTail ?? 10);   // P 沒接 QRS
  pts.push([cx + qw * 0.15, bl + (o.q ?? 5)]);   // Q
  pts.push([cx + qw * 0.42, bl - (o.r ?? 46)]);  // R
  pts.push([cx + qw * 0.72, bl + (o.s ?? 13)]);  // S
  pts.push([cx + qw, bl]);                        // J point
  cx += qw;
  cx += o.st ?? 16; pts.push([cx, bl]);           // ST 段
  bump(pts, cx, o.tw ?? 40, o.tAmp ?? 13, bl); cx += o.tw ?? 40;
  pts.push([cx, bl]);
  return cx;
}

// 規則節律：以固定 R-R 間距鋪滿整條
function tile(o: Beat & { rr?: number; start?: number } = {}): string {
  const pts: number[][] = []; const bl = o.bl ?? 76; const rr = o.rr ?? 155;
  let x = o.start ?? 10; pts.push([x, bl]);
  while (x < EW - 60) { beat(pts, x, o); x += rr; if (x < EW) pts.push([x, bl]); }
  pts.push([EW, bl]);
  return toPath(pts);
}

// VF：完全混亂、無週期性 —— 用不可通約的多個正弦相加，避免規律的 waxing/waning
const gVF = (): string => {
  const pts: number[][] = []; const c = 58;
  for (let x = 4; x <= EW - 2; x += 2.5) {
    const raw =
      20 * Math.sin(x * 0.160) +
      12 * Math.sin(x * 0.104 + 1.3) +
      8 * Math.sin(x * 0.223 + 0.7) +
      6 * Math.sin(x * 0.061 + 2.1) +
      5 * Math.sin(x * 0.345 + 0.4);
    const wander = 0.7 + 0.42 * Math.sin(x * 0.019 + 0.5);   // 輕微振幅漂移（非規律紡錘）
    pts.push([x, c - raw * wander]);
  }
  return toPath(pts);
};

// Pulseless VT：規則、快、單型的「寬」QRS；轉折鈍一點、避免看起來像另一個小 QRS
const gVT = (): string => {
  const pts: number[][] = []; const bl = 72; const rr = 68; let x = 8; pts.push([x, bl]);
  while (x < EW - rr) {
    pts.push([x + 6, bl + 6]);    // QRS 起點
    pts.push([x + 16, bl - 30]);  // 緩升
    pts.push([x + 26, bl - 40]);  // 圓鈍的 R 頂
    pts.push([x + 42, bl + 28]);  // 寬 S（QRS 寬 ~36px）
    pts.push([x + 54, bl + 6]);   // 平緩回到 baseline（不做尖折）
    pts.push([x + rr, bl]);
    x += rr;
  }
  pts.push([EW, bl]);
  return toPath(pts);
};

// Torsades：紡錘狀 envelope + 相位漂移（扭轉）+ 額外不規則 → 更 polymorphic、避免太整齊
const gTorsades = (): string => {
  const pts: number[][] = []; const c = 58;
  for (let x = 4; x <= EW - 2; x += 2.5) {
    const env = 6 + 32 * Math.abs(Math.sin(x * 0.018)) + 6 * Math.sin(x * 0.11 + 0.5);   // 振幅不均
    const phase = x * 0.29 + 1.1 * Math.sin(x * 0.021) + 0.35 * Math.sin(x * 0.075);     // 週期/極性不均
    pts.push([x, c - env * Math.sin(phase)]);
  }
  return toPath(pts);
};

const gAsystole = (): string => {
  const pts: number[][] = []; const bl = 62;
  for (let x = 2; x <= EW; x += 8) pts.push([x, bl + 1.3 * Math.sin(x * 0.045) + 0.8 * Math.sin(x * 0.5)]);
  return toPath(pts);
};

// AF：R-R 明顯 irregularly irregular（間距 34→92→40→120→54→38→78），只有 fibrillatory 波、無一致 P
const gAF = (): string => {
  const bl = 72; const rs = [30, 64, 156, 196, 316, 370, 408, 486];
  const near = (x: number) => rs.some((r) => x >= r - 6 && x <= r + 10);
  const pts: number[][] = [];
  for (let x = 2; x <= EW; x += 4) {
    if (near(x)) continue;
    const f = 3 * Math.sin(x * 0.55) + 2 * Math.sin(x * 0.9 + 1) + 1.4 * Math.sin(x * 1.4);
    pts.push([x, bl - f]);
  }
  for (const r of rs) pts.push([r - 6, bl], [r - 1, bl + 5], [r + 2, bl - 40], [r + 5, bl + 9], [r + 10, bl]);
  pts.sort((a, b) => a[0] - b[0]);
  return toPath(pts);
};

// Regular narrow-complex tachycardia：窄 QRS（<3 小格）、R-R 極規則、baseline 乾淨、P 藏起來
const gPSVT = (): string => {
  const pts: number[][] = []; const bl = 74; const rr = 44; let x = 10; pts.push([x, bl]);
  while (x < EW - rr) {
    pts.push([x + 4, bl + 4], [x + 10, bl - 42], [x + 16, bl + 8], [x + 20, bl]);  // 窄 QRS ~16px
    bump(pts, x + 24, 14, 8, bl);                                                   // 小 T
    pts.push([x + rr, bl]);
    x += rr;
  }
  pts.push([EW, bl]);
  return toPath(pts);
};

// WPW：短 PR（<3 小格）+ 明顯 delta（QRS 起點就開始鈍鈍斜上）+ 寬 QRS（≥3 小格）
const gWPW = (): string => {
  const pts: number[][] = []; const bl = 76; const rr = 158; let x = 12; pts.push([x, bl]);
  while (x < EW - rr + 40) {
    bump(pts, x, 14, 8, bl); pts.push([x + 14, bl]);   // P（起點 x）
    const q = x + 24; pts.push([q, bl]);                // 短 PR：P 起點→QRS 起點 24px (<3 小格)
    // delta wave：QRS 一開始就是一段鈍鈍、漸升的 slur（多點漸升），再接陡峭 R
    pts.push([q + 8, bl - 9], [q + 18, bl - 22], [q + 30, bl - 48]);   // slurred upstroke → R
    pts.push([q + 48, bl + 16]);                        // S（QRS 寬 ~54px ≥3 小格，含 delta）
    pts.push([q + 56, bl]);
    bump(pts, q + 70, 34, 11, bl); pts.push([q + 104, bl]);   // T
    x += rr;
  }
  pts.push([EW, bl]);
  return toPath(pts);
};

// 1° AVB：每個 P 都傳導，但 PR 固定 >5 小格（80px = 8 小格 ≈ 0.32 s）
const g1AVB = (): string => tile({ pr: 80, rr: 190, r: 44, tw: 38 });

// Mobitz I / Wenckebach：P-P 固定（P 走自己的節奏），PR 逐拍延長（4→5→6 小格）→ 一個 P 不接 QRS → reset
const gMobitz1 = (): string => {
  const pts: number[][] = []; const bl = 76; const PP = 116;   // 固定 P-P
  const cycle: (number | null)[] = [40, 56, 72, null];         // PR 依序 4→5.6→7.2 小格；null = P 無 QRS
  pts.push([4, bl]);
  let px = 16;
  for (let i = 0; px < EW - 30; i++) {
    const pr = cycle[i % cycle.length];
    bump(pts, px, 16, 10, bl); pts.push([px + 16, bl]);          // P（固定位置）
    if (pr !== null) {
      const q = px + pr; pts.push([q, bl]);                      // QRS 逐拍延後
      pts.push([q + 3, bl + 5], [q + 9, bl - 44], [q + 15, bl + 12], [q + 18, bl]);   // 窄 QRS
      bump(pts, q + 24, 18, 10, bl); pts.push([q + 42, bl]);     // 小 T
    }
    pts.push([px + PP - 2, bl]);                                 // baseline 到下一個 P（維持 P-P 固定）
    px += PP;
  }
  pts.push([EW, bl]);
  return toPath(pts);
};

// Mobitz II：conducted beats 的 PR 完全固定；中間出現一個明顯的 P without QRS（停一拍）
const gMobitz2 = (): string => {
  const pts: number[][] = []; const bl = 76; const PP = 120, PR = 40; const dropIdx = 2; let x0 = 14;
  pts.push([8, bl]);
  for (let i = 0; i < 4; i++) {
    const px = x0 + i * PP;
    bump(pts, px, 16, i === dropIdx ? 11 : 8, bl); pts.push([px + 16, bl]);   // P（掉的那個畫高一點）
    if (i !== dropIdx) {
      const q = px + PR; pts.push([q, bl]);
      pts.push([q + 3, bl + 5], [q + 9, bl - 44], [q + 15, bl + 12], [q + 20, bl]);   // 窄 QRS
      bump(pts, q + 26, 34, 13, bl); pts.push([q + 60, bl]);
    } else {
      pts.push([px + PP - 10, bl]);   // 沒有 QRS → 停一拍
    }
  }
  pts.push([EW, bl]);
  return toPath(pts);
};

// 3° AVB：atrial rate（P-P≈52）明顯 > ventricular escape（R-R≈150），兩者完全獨立；
// P 因此有時在 QRS 前、有時後、有時落在 T 上 → 一眼看出 AV dissociation
const g3AVB = (): string => {
  const bl = 80; const pts: number[][] = []; const qw = 40;
  const rs = [64, 214, 364];                         // 只有 3 個慢、寬的 escape（R-R≈150）
  const inQRS = (x: number) => rs.some((r) => x >= r - 8 && x <= r + qw + 8);
  const PP = 52, pOff = 14, pAmp = 11;               // 快、規則、獨立行進的 P（與 R-R 不通約）
  for (let x = 2; x <= EW; x += 2.5) {
    if (inQRS(x)) continue;
    const k = Math.round((x - pOff) / PP);
    const d = x - (pOff + k * PP);
    const y = Math.abs(d) < 8 ? bl - pAmp * Math.cos((d / 8) * (Math.PI / 2)) : bl;
    pts.push([x, y]);
  }
  for (const r of rs) pts.push([r - 8, bl], [r, bl + 8], [r + 14, bl - 42], [r + 34, bl + 30], [r + qw, bl - 8], [r + qw + 8, bl]);
  pts.sort((a, b) => a[0] - b[0]);
  return toPath(pts);
};

const gPacer = (): string => {
  const pts: number[][] = []; const bl = 76; const per = 112; let x = 16; pts.push([x, bl]);
  while (x < EW - per + 24) {
    pts.push([x, bl], [x, bl - 52], [x, bl]);                        // pacing spike（細高垂直）
    pts.push([x + 6, bl + 6], [x + 16, bl - 30], [x + 30, bl + 34], [x + 48, bl - 6], [x + 60, bl]); // captured 寬 QRS
    x += per; pts.push([x, bl]);
  }
  pts.push([EW, bl]);
  return toPath(pts);
};

const ecgCards: EcgCard[] = [
  {
    title: "VF",
    path: gVF(),
    visual: "完全混亂；無可辨識的 P、QRS、T，振幅與週期都不規則。",
    rhythm: "Chaotic; no identifiable QRS; amplitude & cycle length irregular. No pulse.",
    action: "Shockable：defibrillation + CPR。",
  },
  {
    title: "Pulseless VT",
    path: gVT(),
    visual: "規則、快速的 wide-complex tachycardia；QRS ≥3 小格（≥0.12 s）、形態大致一致。",
    rhythm: "Regular wide-complex tachycardia（VT 是 ECG dx）；pulseless 是 clinical dx，必須靠 pulse check 判斷。",
    action: "Shockable：defibrillation + CPR。",
  },
  {
    title: "PEA",
    path: tile({ rr: 150 }),
    visual: "示意：organized electrical activity（PEA 沒有固定波形，可長得像 sinus/junctional/wide-complex 等；重點是臨床、摸不到 pulse）。",
    rhythm: "Organized rhythm on monitor, but no palpable pulse.",
    action: "Non-shockable：CPR + epinephrine + Hs/Ts。",
  },
  {
    title: "Asystole",
    path: gAsystole(),
    visual: "幾乎平線；先確認 lead、gain、另一個導程。",
    rhythm: "Flat or near-flat line. Confirm leads/gain and another lead.",
    action: "Non-shockable：CPR + epinephrine + Hs/Ts。",
  },
  {
    title: "Regular narrow-complex tachycardia (SVT)",
    path: gPSVT(),
    visual: "窄、快、非常規則；P wave 常看不清楚或藏在 QRS/T 裡。",
    rhythm: "Regular narrow-complex tachycardia（AVNRT / AVRT / atrial tachycardia 等，機轉不一）。",
    action: "Stable：vagal maneuver → adenosine。Unstable：sync cardioversion。",
  },
  {
    title: "Torsades",
    path: gTorsades(),
    visual: "Polymorphic VT；QRS 振幅與極性繞著 baseline 逐漸扭轉（紡錘狀）。",
    rhythm: "Polymorphic VT with twisting axis; often QT-related.",
    action: "持續性 TdP/多形性 VT：立即 unsynchronized shock（defib，無法可靠同步）。反覆 TdP 且 long QT：MgSO₄ + 矯正 K/Mg + 停用延長 QT 藥物。",
  },
  {
    title: "Atrial fibrillation（AF，心房顫動）",
    path: gAF(),
    visual: "Irregularly irregular；無一致、可辨識的 P wave；R-R interval irregularly irregular。",
    rhythm: "Narrow irregular rhythm without consistent P waves.",
    action: "先看心室速率是否過快（AF with RVR）。若快速心律造成血流動力學不穩定，立即同步電復律；穩定時評估控速、恢復竇性心律與血栓栓塞風險。",
  },
  {
    title: "WPW pattern",
    path: gWPW(),
    visual: "短 PR（<3 小格）+ delta wave（QRS 起始 slurred upstroke）+ 寬 QRS。",
    rhythm: "Pre-excitation pattern; accessory pathway bypasses AV node.",
    action: "Pre-excited AF：禁用 AV nodal blockers（adenosine、β-blocker、diltiazem/verapamil、digoxin）及 IV amiodarone；不穩定 → synchronized cardioversion，並早期找心臟科。",
  },
  {
    title: "1st-degree AV block",
    path: g1AVB(),
    visual: "每個 P 都有 QRS，但 PR interval 固定延長（>5 小格，>0.20 s）。",
    rhythm: "AV conduction delay with 1:1 conduction.",
    action: "通常觀察與找原因；若合併症狀或其他 conduction disease，再依 bradycardia pathway。",
  },
  {
    title: "2nd-degree AV block Mobitz I",
    path: gMobitz1(),
    visual: "PR 越來越長，最後一個 P 沒有接 QRS，然後循環重來。",
    rhythm: "Wenckebach: progressive PR prolongation followed by dropped beat.",
    action: "常在 AV node；若有症狀走 bradycardia pathway，先找可逆原因。",
  },
  {
    title: "2nd-degree AV block Mobitz II",
    path: gMobitz2(),
    visual: "conducted beats 的 PR 完全固定；預期的 P 落點突然沒有 QRS（比 Mobitz I 更危險）。",
    rhythm: "Intermittent nonconducted P waves without progressive PR prolongation.",
    action: "常提示 His-Purkinje disease；若造成 symptomatic bradycardia/hemodynamic compromise → bradycardia pathway，早期準備 pacing，考慮 expert consultation / TVP。",
  },
  {
    title: "3rd-degree AV block",
    path: g3AVB(),
    visual: "P wave 和 QRS 各走各的，沒有固定關係；escape rhythm 通常慢。",
    rhythm: "Complete AV dissociation.",
    action: "若症狀或不穩定，準備 transcutaneous pacing 與 transvenous pacing。",
  },
  {
    title: "Ventricular-paced rhythm",
    path: gPacer(),
    visual: "細高 pacing spike 後接寬 QRS，代表 ventricular pacing / capture。",
    rhythm: "Pacemaker spike with captured wide QRS (ventricular pacing).",
    action: "若 pacing failure 且有 symptomatic bradycardia/compromise：依 bradycardia pathway 處置，確認 electrical/mechanical capture，並評估 pacing system（failure to capture/pace、under/oversensing）。",
  },
];

export default function ACLSTool() {
  const [tab, setTab] = useState<Tab>("flow");
  const [scenario, setScenario] = useState<Scenario>("arrest");
  const [arrestRhythm, setArrestRhythm] = useState<ArrestRhythm>("unknown");
  const [tachyStatus, setTachyStatus] = useState<PulseTachy>("unstable");
  const [qrsWidth, setQrsWidth] = useState<QrsWidth>("narrow");
  const [regularity, setRegularity] = useState<Regularity>("regular");
  const [bradyStatus, setBradyStatus] = useState<BradyStatus>("unstable");

  const steps = useMemo(() => buildFlow({ scenario, arrestRhythm, tachyStatus, qrsWidth, regularity, bradyStatus }), [scenario, arrestRhythm, tachyStatus, qrsWidth, regularity, bradyStatus]);

  return (
    <div>
      <header style={S.header}>
        <div style={S.kicker}>ACLS</div>
        <h1 style={S.title}>成人 ACLS 急救流程與讀書筆記</h1>
        <p style={S.subtitle}>互動式流程用來快速整理方向；實際急救仍以現場 code leader、院內 protocol 與最新 AHA/ILCOR 指引為準。</p>
      </header>

      <section style={S.notice}>
        <strong>值班先記：</strong>ACLS 不是背藥物順序而已。先確認有沒有 pulse、rhythm 是否 shockable、病人是否 unstable，再把 CPR 品質、defibrillation、epinephrine、可逆原因與 post-ROSC care 串起來。
      </section>

      <div style={S.tabBar}>
        {([
          ["flow", "互動流程"],
          ["drugs", "藥物/電擊"],
          ["ecg", "心電圖判讀"],
          ["notes", "讀書筆記"],
        ] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{ ...S.tabButton, ...(tab === id ? S.tabButtonActive : {}) }}>{label}</button>
        ))}
      </div>

      {tab === "flow" && (
        <section style={S.section}>
          <div style={S.sectionTitle}>互動式 ACLS 流程</div>
          <div style={S.choiceBlock}>
            <div style={S.choiceLabel}>先選情境</div>
            <div style={S.pillRow}>
              <SelectPill value="arrest" current={scenario} onClick={setScenario}>Cardiac arrest</SelectPill>
              <SelectPill value="tachy" current={scenario} onClick={setScenario}>Tachycardia</SelectPill>
              <SelectPill value="brady" current={scenario} onClick={setScenario}>Bradycardia</SelectPill>
              <SelectPill value="rosc" current={scenario} onClick={setScenario}>Post-ROSC</SelectPill>
            </div>
          </div>

          {scenario === "arrest" && (
            <div style={S.choiceBlock}>
              <div style={S.choiceLabel}>Rhythm</div>
              <div style={S.pillRow}>
                <SelectPill value="unknown" current={arrestRhythm} onClick={setArrestRhythm}>還沒判讀</SelectPill>
                <SelectPill value="shockable" current={arrestRhythm} onClick={setArrestRhythm}>VF / pVT</SelectPill>
                <SelectPill value="nonshockable" current={arrestRhythm} onClick={setArrestRhythm}>PEA / asystole</SelectPill>
              </div>
            </div>
          )}

          {scenario === "tachy" && (
            <>
              <div style={S.choiceBlock}>
                <div style={S.choiceLabel}>Hemodynamic status</div>
                <div style={S.pillRow}>
                  <SelectPill value="unstable" current={tachyStatus} onClick={setTachyStatus}>不穩定</SelectPill>
                  <SelectPill value="stable" current={tachyStatus} onClick={setTachyStatus}>穩定</SelectPill>
                </div>
              </div>
              {tachyStatus === "stable" && (
                <>
                  <div style={S.choiceBlock}>
                    <div style={S.choiceLabel}>QRS width</div>
                    <div style={S.pillRow}>
                      <SelectPill value="narrow" current={qrsWidth} onClick={setQrsWidth}>Narrow</SelectPill>
                      <SelectPill value="wide" current={qrsWidth} onClick={setQrsWidth}>Wide</SelectPill>
                    </div>
                  </div>
                  <div style={S.choiceBlock}>
                    <div style={S.choiceLabel}>Regularity</div>
                    <div style={S.pillRow}>
                      <SelectPill value="regular" current={regularity} onClick={setRegularity}>Regular</SelectPill>
                      <SelectPill value="irregular" current={regularity} onClick={setRegularity}>Irregular</SelectPill>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {scenario === "brady" && (
            <div style={S.choiceBlock}>
              <div style={S.choiceLabel}>症狀/灌流</div>
              <div style={S.pillRow}>
                <SelectPill value="unstable" current={bradyStatus} onClick={setBradyStatus}>不穩定或症狀明顯</SelectPill>
                <SelectPill value="stable" current={bradyStatus} onClick={setBradyStatus}>穩定</SelectPill>
              </div>
            </div>
          )}

          <div style={S.flowList}>
            {steps.map((step, index) => (
              <FlowCard key={`${step.title}-${index}`} step={step} index={index} />
            ))}
            <div style={S.endCard}>流程終點：ROSC、轉換 rhythm pathway、或交由 code leader 依現場狀況調整。</div>
          </div>
          {scenario === "tachy" && tachyStatus === "stable" && qrsWidth === "narrow" && <CalciumBlockerGuide />}
          {(scenario === "rosc" || (scenario === "tachy" && tachyStatus === "stable" && qrsWidth === "wide" && regularity === "regular")) && <CordaroneGuide />}
        </section>
      )}

      {tab === "drugs" && (
        <section style={S.section}>
          <div style={S.sectionTitle}>藥物 / 電擊速查</div>
          <NoteCard title="Cardiac arrest 常用藥" open>
            <SmallTable
              columns={["藥物", "用途", "成人劑量", "備註"]}
              rows={arrestDrugs.map((row) => ({ 藥物: row.drug, 用途: row.use, 成人劑量: row.dose, 備註: row.notes }))}
            />
          </NoteCard>
          <NoteCard title="Bradycardia / Tachycardia 常用藥" open>
            <SmallTable
              columns={["藥物", "用途", "成人劑量", "備註"]}
              rows={bradyTachyDrugs.map((row) => ({ 藥物: row.drug, 用途: row.use, 成人劑量: row.dose, 備註: row.notes }))}
            />
          </NoteCard>
          <CordaroneGuide open />
          <CalciumBlockerGuide open />
          <NoteCard title="AF/AFL with RVR：其他靜脈控速藥">
            <div style={S.caution}>以下限有脈搏、無預激的成人。若心律不整造成不穩定，先同步電復律。避免 IV β 阻斷劑與 IV diltiazem 或 verapamil 在數小時內接續使用。</div>
            <p>β 阻斷劑也可作為初始控速選項。低血壓、急性失代償心衰竭、嚴重支氣管痙攣或高度 AV block 時避免使用。</p>
            <SmallTable columns={["藥物", "成人起始劑量", "後續與注意事項"]} rows={[
              { 藥物: "Metoprolol tartrate", 成人起始劑量: "2.5–5 mg IV，分 2 分鐘給完", 後續與注意事項: "每劑後重評血壓、心率與傳導，最多共 3 劑。" },
              { 藥物: "Esmolol", 成人起始劑量: "可先給 500 mcg/kg IV，分 1 分鐘輸注", 後續與注意事項: "接 50 mcg/kg/min，至少每隔 4 分鐘才調速。此處採美國仿單的心搏過速上限 200 mcg/kg/min。" },
              { 藥物: "Propranolol", 成人起始劑量: "1 mg IV，分 1 分鐘給完", 後續與注意事項: "重評後必要時再給，最多共 3 劑。非選擇性 β 阻斷劑，氣喘患者避免。" },
              { 藥物: "Digoxin", 成人起始劑量: "0.25 mg IV，至少 5 分鐘，起效較慢", 後續與注意事項: "其他控速藥不適用或效果不足時評估。AHA 表列 24 小時累計上限 1.5 mg，非目標量；先查既有用量、腎功能、K/Mg 與交互作用。" },
              { 藥物: "Amiodarone", 成人起始劑量: "300 mg IV，分 1 小時輸注，不可快推", 後續與注意事項: "重症且一般控速藥不適用時可考慮。AHA 範例接 10–50 mg/hr，持續 24 小時。可能轉復心律，先評估血栓風險；不同於無脈搏 VF/pVT 給法。" },
            ]} />
            <div style={S.references}>
              <a href={ahaAls} target="_blank" rel="noreferrer">AHA 2025 成人 ALS 表 2</a>
              {" · "}<a href={afGuideline} target="_blank" rel="noreferrer">ACC/AHA 2023 AF 指引</a>
              {" · "}<a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=01ad7942-99c3-40ee-9cfb-272fb6c44e2b" target="_blank" rel="noreferrer">Esmolol 仿單</a>
              {" · "}<a href="https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=98d2ad5b-9ffa-4456-9a01-567636c3a4d2" target="_blank" rel="noreferrer">Digoxin 仿單</a>
            </div>
          </NoteCard>
          <NoteCard title="電擊能量怎麼記？">
            <SmallTable
              columns={["情境", "方式", "常用起始能量"]}
              rows={[
                { 情境: "VF / pulseless VT", 方式: "Defibrillation", 常用起始能量: "Biphasic 依機器建議；未知常用 200 J，後續 escalate" },
                { 情境: "有脈搏，AF/AFL with RVR 造成不穩定", 方式: "Synchronized cardioversion", 常用起始能量: "200 J biphasic" },
                { 情境: "有脈搏、不穩定的其他窄 QRS 心搏過速或單形性 VT", 方式: "Synchronized cardioversion", 常用起始能量: "100 J biphasic" },
                { 情境: "持續多形性 VT", 方式: "Defibrillation", 常用起始能量: "立即非同步高能量電擊（機器最大能量）" },
              ]}
            />
            <div style={S.references}><a href="https://cpr.heart.org/-/media/CPR-Files/CPR-Guidelines-Files/2025-Algorithms/Algorithm-ACLS-Electrical-Cardioversion-250514.pdf?sc_lang=en" target="_blank" rel="noreferrer">AHA 2025 電復律流程</a></div>
          </NoteCard>
          <NoteCard title="輸注與禁忌提醒">
            <Bullets items={[
              "Adenosine：一定要 rapid push + flush；會短暫 AV block，先告知病人胸悶/瀕死感可能很短暫。避免用在 irregular wide complex tachycardia。",
              "Procainamide：避免 prolonged QT、HF、hypotension；輸注中若 QRS 增寬 >50% 要停。",
              "Diltiazem/verapamil：緩慢靜注。寬 QRS 心搏過速、預激性 AF/AFL、低血壓或疑似收縮功能不全時不給。",
              "Beta-blocker：低血壓、shock、急性失代償 HF、嚴重 bronchospasm、high-grade AV block 需小心。",
              "NaHCO3：不是 cardiac arrest routine drug；高 K、TCA/Na-channel blocker overdose、嚴重酸中毒才比較有角色。",
            ]} />
          </NoteCard>
        </section>
      )}

      {tab === "ecg" && (
        <section style={S.section}>
          <div style={S.sectionTitle}>ACLS 心電圖判讀</div>
          <div style={S.ecgScale}>
            <div>示意圖以標準紙速 25 mm/s 繪製：1 小格 = 0.04 s，1 大格（5 小格）= 0.20 s。振幅未嚴格按 10 mm/mV，僅供 rhythm recognition。</div>
            <div style={S.ecgScaleLegend}>{"對照　·　QRS ≥3 小格 = ≥0.12 s（wide）　·　WPW PR <3 小格　·　1° AV block PR >5 小格"}</div>
          </div>
          <div style={S.ecgGrid}>
            {ecgCards.map((card) => (
              <div key={card.title} style={S.ecgCard}>
                <div style={S.ecgTitle}>{card.title}</div>
                <EcgStrip points={card.points} path={card.path} />
                <div style={S.ecgVisual}>視覺重點：{card.visual}</div>
                <div style={S.ecgText}>{card.rhythm}</div>
                <div style={S.ecgAction}>{card.action}</div>
              </div>
            ))}
          </div>
          <NoteCard title="判讀順序">
            <Bullets items={[
              "這裡的圖是教學示意，不是診斷級 ECG。真正判讀要看 12-lead、clinical context、pulse 與 hemodynamics。",
              "先問：有 pulse 嗎？沒有 pulse 時，ECG 只需要分 shockable vs non-shockable。",
              "有脈搏且心律不整造成不穩定：同步電復律；持續多形性 VT 則立即非同步電擊。",
              "穩定 tachycardia：看 QRS narrow/wide，再看 regular/irregular。",
              "窄 QRS 且不規則：常見於 AF 或傳導比例不固定的 AFL。心室速率過快才稱 AF/AFL with RVR；若有預激，禁用房室結阻斷劑。",
              "Wide irregular 或 polymorphic rhythm 不要亂給 adenosine 或 AV nodal blocker。",
              "AV block 要分：一度通常只是 PR 長；Mobitz I 是 PR 越來越長後掉 beat；Mobitz II 是 PR 固定但突然掉 QRS；三度是 P 與 QRS 分離。",
              "Bradycardia：不是 HR 慢就一定要 atropine，要看 hypotension、AMS、shock、ischemia、acute HF 是否和 brady 相關；Mobitz II/high-grade/complete AV block 要早點準備 pacing。",
            ]} />
          </NoteCard>
        </section>
      )}

      {tab === "notes" && (
        <section style={S.section}>
          <div style={S.sectionTitle}>讀書筆記</div>
          <NoteCard title="ACLS 的主軸" open>
            <Bullets items={[
              "Cardiac arrest：高品質 CPR + 早期 defibrillation 是 VF/pVT 的核心；PEA/asystole 則是 CPR + epinephrine + 找原因。",
              "Tachycardia：先看有沒有 pulse，再看是否 unstable。不穩定時，電比藥重要。",
              "Bradycardia：先判斷症狀是否由 brady 造成。Atropine 只是第一步，pacing/infusion 常常要同步準備。",
              "Post-ROSC：不要只開心 ROSC，要立刻處理氧合、通氣、血壓、ECG/cath lab、腦保護與 arrest 原因。",
            ]} />
          </NoteCard>
          <AfRateNotes />
          <NoteCard title="Hs & Ts 可逆原因" open>
            <SmallTable
              columns={["原因", "線索", "處置方向"]}
              rows={hAndTs.map((row) => ({ 原因: row.cause, 線索: row.clue, 處置方向: row.action }))}
            />
          </NoteCard>
          <NoteCard title="CPR 品質與監測">
            <Bullets items={[
              "Compression rate 100-120/min、depth 5-6 cm、完整回彈、避免過度換氣。",
              "每 2 min 換手與 rhythm check；shock 後立刻恢復 CPR。",
              "有 advanced airway 後：continuous compression，ventilation 約 10 breaths/min。",
              "ETCO2 可反映 CPR 品質與 ROSC 線索；突然上升常提示 ROSC，持續很低要檢查 CPR 品質、tube/circuit、可逆原因。",
            ]} />
          </NoteCard>
          <NoteCard title="Post-ROSC care">
            <Bullets items={[
              "Oxygen：避免低氧，ROSC 後可 titrate FiO2，常抓 SpO2 92-98%。",
              "Ventilation：避免過度換氣；用 ETCO2/ABG 調整，目標 normocapnia 依情境。",
              "Blood pressure：低血壓會傷腦與心，需 fluid、vasopressor、inotrope，找 shock 原因。",
              "ECG/PCI：做 12-lead；STEMI 或高度懷疑 coronary occlusion 要討論 cath lab。",
              "Temperature：昏迷病人至少避免發燒；是否 TTM 依院內 protocol。",
              "Neurologic prognostication：不要太早判定預後，需延後且多模式評估。",
            ]} />
          </NoteCard>
          <NoteCard title="來源與版本">
            <p>主要依 2025 AHA Guidelines for CPR and ECC、AHA Adult Advanced Life Support algorithms、ILCOR CoSTR 與 AHA ACLS 教材常用成人劑量整理。院內急救時請以 code leader、院內 protocol、除顫器型號與藥品濃度為準。</p>
          </NoteCard>
        </section>
      )}
    </div>
  );
}

const S: Record<string, CSSProperties> = {
  header: { textAlign: "center", padding: "16px 0 24px" },
  kicker: { color: ACCENT, fontSize: 12, fontWeight: 900, letterSpacing: 1, textTransform: "uppercase" },
  title: { margin: "6px 0", fontSize: 26, color: "#0F172A", fontWeight: 900, letterSpacing: 0 },
  subtitle: { margin: "0 auto", maxWidth: 760, color: "#64748B", fontSize: 14, lineHeight: 1.6 },
  notice: { background: "#F0FDFA", border: "1px solid #99F6E4", borderRadius: 12, padding: 14, color: "#115E59", fontSize: 14, lineHeight: 1.7, marginBottom: 16 },
  tabBar: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, marginBottom: 16 },
  tabButton: { border: "1.5px solid #E2E8F0", background: "#FFFFFF", color: "#64748B", borderRadius: 10, padding: "13px 10px", fontSize: 15, fontWeight: 800, lineHeight: 1.3, cursor: "pointer" },
  tabButtonActive: { borderColor: ACCENT, background: "#ECFDF5", color: ACCENT },
  section: { background: "#FFFFFF", borderRadius: 12, padding: 16, marginBottom: 16, boxShadow: "0 1px 3px rgba(15,23,42,0.06)", overflow: "hidden", boxSizing: "border-box" },
  sectionTitle: { fontSize: 13, color: "#94A3B8", fontWeight: 900, letterSpacing: 0, marginBottom: 14 },
  choiceBlock: { marginBottom: 14 },
  choiceLabel: { fontSize: 13, fontWeight: 900, color: "#475569", marginBottom: 8 },
  pillRow: { display: "flex", flexWrap: "wrap", gap: 8 },
  pillButton: { border: "1.5px solid #E2E8F0", background: "#FFFFFF", color: "#475569", borderRadius: 999, padding: "8px 11px", fontSize: 13, fontWeight: 800, cursor: "pointer" },
  pillButtonActive: { borderColor: ACCENT, background: "#ECFDF5", color: ACCENT },
  flowList: { marginTop: 8 },
  flowCard: { border: "1px solid #E2E8F0", borderRadius: 10, padding: 14, background: "#FFFFFF" },
  flowDanger: { borderColor: "#FCA5A5", background: "#FEF2F2" },
  flowWarning: { borderColor: "#FCD34D", background: "#FFFBEB" },
  flowOk: { borderColor: "#86EFAC", background: "#F0FDF4" },
  flowNeutral: { borderColor: "#E2E8F0", background: "#FFFFFF" },
  flowTop: { display: "flex", alignItems: "flex-start", gap: 10 },
  stepNumber: { width: 24, height: 24, borderRadius: 999, background: ACCENT, color: "#FFFFFF", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 900, flexShrink: 0 },
  flowTitle: { color: "#0F172A", fontSize: 16, fontWeight: 900, lineHeight: 1.35 },
  badge: { display: "inline-flex", marginTop: 5, color: "#64748B", fontSize: 12, fontWeight: 800 },
  flowBody: { margin: "10px 0 0", color: "#334155", fontSize: 14, lineHeight: 1.7 },
  arrow: { textAlign: "center", color: "#CBD5E1", fontSize: 22, lineHeight: "28px" },
  endCard: { border: "1px dashed #CBD5E1", borderRadius: 10, padding: 12, color: "#64748B", fontSize: 13, textAlign: "center", background: "#F8FAFC" },
  bullets: { margin: "10px 0 0", paddingLeft: 20 },
  bullet: { marginBottom: 6, color: "#334155", fontSize: 13.5, lineHeight: 1.65 },
  noteCard: { border: "1px solid #E2E8F0", borderRadius: 10, padding: "10px 12px", marginBottom: 10, background: "#FFFFFF" },
  noteSummary: { cursor: "pointer", fontSize: 15, fontWeight: 900, color: "#0F172A" },
  noteBody: { color: "#334155", fontSize: 14, lineHeight: 1.75, marginTop: 10 },
  caution: { color: "#92400E", background: "#FFFBEB", borderLeft: "3px solid #F59E0B", padding: "8px 12px" },
  guideHeading: { margin: "14px 0 6px", color: "#334155", fontSize: 14 },
  compactTable: { width: "100%", borderCollapse: "collapse", tableLayout: "fixed", overflowWrap: "anywhere" },
  slowIvDose: { color: "#0F766E", fontWeight: 800 },
  references: { fontSize: 13, marginTop: 10 },
  tableWrap: { overflowX: "auto", border: "1px solid #E2E8F0", borderRadius: 10, WebkitTextSizeAdjust: "100%", textSizeAdjust: "100%" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 820 },
  th: { textAlign: "left", background: "#F8FAFC", color: "#475569", padding: "10px 12px", borderBottom: "1px solid #E2E8F0", fontSize: 13 },
  td: { verticalAlign: "top", padding: "11px 12px", borderBottom: "1px solid #E2E8F0", color: "#334155", fontSize: 13, lineHeight: 1.6 },
  tdStrong: { verticalAlign: "top", padding: "11px 12px", borderBottom: "1px solid #E2E8F0", color: "#0F172A", fontSize: 13, fontWeight: 900, lineHeight: 1.6 },
  ecgGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 },
  ecgCard: { border: "1px solid #E2E8F0", borderRadius: 10, padding: 12, background: "#FFFFFF" },
  ecgTitle: { fontSize: 15, fontWeight: 900, color: "#0F172A", marginBottom: 8 },
  ecgSvg: { width: "100%", height: "auto", aspectRatio: "500 / 120", borderRadius: 8, border: "1px solid #E2E8F0", background: "#FFFFFF", display: "block" },
  ecgScale: { color: "#64748B", fontSize: 12, lineHeight: 1.5, marginBottom: 12, marginTop: -4 },
  ecgScaleLegend: { marginTop: 4, color: "#475569", fontWeight: 700 },
  ecgVisual: { color: "#475569", fontSize: 13, fontWeight: 800, lineHeight: 1.55, marginTop: 8 },
  ecgText: { color: "#334155", fontSize: 13, lineHeight: 1.55, marginTop: 8 },
  ecgAction: { color: "#0F766E", fontSize: 13, fontWeight: 900, lineHeight: 1.55, marginTop: 4 },
};
