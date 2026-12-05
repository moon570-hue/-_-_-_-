import { useState } from 'react';
import type { NotationMode, VisualAnchorType } from '../types';
import { formatMathText } from '../utils/notation';

interface VisualAnchorGraphicProps {
  type: VisualAnchorType;
  notation: NotationMode;
}

const HAND_ANGLES = [
  { deg: '0°', rad: '0', below: 0, above: 4, sinVal: '0', cosVal: '1', tanVal: '0', fingerName: 'الخنصر' },
  { deg: '30°', rad: '{pi}/6', below: 1, above: 3, sinVal: '1/2', cosVal: '√3/2', tanVal: '1/√3', fingerName: 'البنصر' },
  { deg: '45°', rad: '{pi}/4', below: 2, above: 2, sinVal: '√2/2', cosVal: '√2/2', tanVal: '1', fingerName: 'الوسطى' },
  { deg: '60°', rad: '{pi}/3', below: 3, above: 1, sinVal: '√3/2', cosVal: '1/2', tanVal: '√3', fingerName: 'السبابة' },
  { deg: '90°', rad: '{pi}/2', below: 4, above: 0, sinVal: '1', cosVal: '0', tanVal: 'غير معرّف (÷ 0)', fingerName: 'الإبهام' },
];

function InteractiveHandTrig({ notation }: { notation: NotationMode }) {
  const [foldedIdx, setFoldedIdx] = useState(1); // Default 30°
  const active = HAND_ANGLES[foldedIdx];

  // Coordinates for 5 fingers (left hand palm facing user: pinky on left, thumb on right)
  const fingers = [
    { x: 48, yTop: 58, height: 68 },  // Pinky 0°
    { x: 86, yTop: 34, height: 92 },  // Ring 30°
    { x: 126, yTop: 24, height: 102 }, // Middle 45°
    { x: 166, yTop: 38, height: 88 }, // Index 60°
    { x: 212, yTop: 94, height: 56 }, // Thumb 90°
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-700">
          اضغط على أي إصبع (أو زاوية) لثنيه ومشاهدة النتيجة فوراً:
        </p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="اختر زاوية اليد">
          {HAND_ANGLES.map((item, idx) => (
            <button
              key={item.deg}
              type="button"
              onClick={() => setFoldedIdx(idx)}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                foldedIdx === idx
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {formatMathText(`${item.deg} (${item.rad})`, notation)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 items-center">
        <div className="md:col-span-6 flex justify-center rounded-xl border border-slate-200 bg-white p-4">
          <svg viewBox="0 0 260 220" className="w-full max-w-[260px]" aria-label="قاعدة اليد اليسرى للزوايا">
            {/* Palm */}
            <rect x="44" y="122" width="146" height="76" rx="28" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="2" />
            {fingers.map((f, idx) => {
              const isFolded = idx === foldedIdx;
              const isBelow = idx < foldedIdx;
              const fill = isFolded
                ? '#0F172A'
                : isBelow
                  ? '#1D4ED8'
                  : '#059669';
              const displayHeight = isFolded ? 24 : f.height;
              const displayY = isFolded ? 108 : f.yTop;
              return (
                <g
                  key={idx}
                  onClick={() => setFoldedIdx(idx)}
                  className="cursor-pointer"
                >
                  <rect
                    x={f.x - 13}
                    y={displayY}
                    width="26"
                    height={displayHeight}
                    rx="13"
                    fill={fill}
                    opacity={isFolded ? 0.92 : 0.88}
                  />
                  <text
                    x={f.x}
                    y={isFolded ? 100 : displayY - 7}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={isFolded ? '#0F172A' : '#334155'}
                  >
                    {formatMathText(HAND_ANGLES[idx].deg, notation)}
                  </text>
                </g>
              );
            })}
            <text x="120" y="164" textAnchor="middle" fontSize="11" fontWeight="600" fill="#475569">
              {formatMathText(`الإصبع المطوي: ${active.fingerName}`, notation)}
            </text>
          </svg>
        </div>

        <div className="md:col-span-6 space-y-2.5 text-sm">
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3">
            <div className="text-xs font-medium text-blue-800">
              {formatMathText(`الأصابع أسفل المطوي = ${active.below}`, notation)}
            </div>
            <div className="mt-1 font-math text-base font-bold text-blue-950" dir="ltr">
              {formatMathText(`{sin}(${active.deg}) = √${active.below} / 2 = ${active.sinVal}`, notation)}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
            <div className="text-xs font-medium text-emerald-800">
              {formatMathText(`الأصابع أعلى المطوي = ${active.above}`, notation)}
            </div>
            <div className="mt-1 font-math text-base font-bold text-emerald-950" dir="ltr">
              {formatMathText(`{cos}(${active.deg}) = √${active.above} / 2 = ${active.cosVal}`, notation)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-xs font-medium text-slate-600">
              {formatMathText('الظل = √(تحت) ÷ √(فوق)', notation)}
            </div>
            <div className="mt-1 font-math text-base font-bold text-slate-900" dir="ltr">
              {formatMathText(`{tan}(${active.deg}) = ${active.tanVal}`, notation)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function VisualAnchorGraphic({ type, notation }: VisualAnchorGraphicProps) {
  if (type === 'hand-trig') {
    return <InteractiveHandTrig notation={notation} />;
  }

  if (type === 'root-in-out') {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-5">
        <svg viewBox="0 0 320 120" className="w-full max-w-[320px]" aria-label="مرسخ الداخل على الخارج للجذور">
          <text x="80" y="68" textAnchor="middle" fontSize="28" fontWeight="700" fill="#0F172A">
            {formatMathText('³√({x}²)', notation)}
          </text>
          <path d="M 130 58 L 185 58" stroke="#1D4ED8" strokeWidth="3" markerEnd="url(#arrow)" />
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#1D4ED8" />
            </marker>
          </defs>
          <text x="242" y="68" textAnchor="middle" fontSize="28" fontWeight="700" fill="#1D4ED8">
            {formatMathText('{x}^(2/3)', notation)}
          </text>
          <text x="242" y="25" textAnchor="middle" fontSize="11" fontWeight="600" fill="#059669">
            {formatMathText('الداخل (2) في الأعلى', notation)}
          </text>
          <text x="242" y="104" textAnchor="middle" fontSize="11" fontWeight="600" fill="#D97706">
            {formatMathText('الخارج (3) في الأسفل', notation)}
          </text>
        </svg>
      </div>
    );
  }

  if (type === 'robot-180') {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-5">
        <svg viewBox="0 0 340 110" className="w-full max-w-[340px]" aria-label="مرسخ دوران الروبوت 180 درجة">
          <line x1="25" y1="75" x2="315" y2="75" stroke="#94A3B8" strokeWidth="2" />
          <circle cx="170" cy="75" r="5" fill="#0F172A" />
          <text x="170" y="96" textAnchor="middle" fontSize="12" fill="#475569">{formatMathText('0', notation)}</text>
          <path d="M 170 50 C 120 15, 75 25, 75 55" fill="none" stroke="#D97706" strokeWidth="2.5" strokeDasharray="4 3" />
          <path d="M 75 55 C 75 20, 265 20, 265 55" fill="none" stroke="#059669" strokeWidth="2.5" />
          <text x="90" y="22" textAnchor="middle" fontSize="11" fontWeight="700" fill="#D97706">
            {formatMathText('سالب أول (-180°)', notation)}
          </text>
          <text x="240" y="22" textAnchor="middle" fontSize="11" fontWeight="700" fill="#059669">
            {formatMathText('سالب ثانٍ (+360°)', notation)}
          </text>
        </svg>
      </div>
    );
  }

  if (type === 'area-2ab') {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-5">
        <svg viewBox="0 0 200 160" className="w-full max-w-[200px]" aria-label="مرسخ المستطيلين 2ab">
          <rect x="20" y="20" width="90" height="90" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.5" />
          <text x="65" y="70" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1E3A8A">
            {formatMathText('{a}²', notation)}
          </text>
          <rect x="110" y="20" width="50" height="90" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
          <text x="135" y="70" textAnchor="middle" fontSize="13" fontWeight="700" fill="#92400E">
            {formatMathText('{a}{b}', notation)}
          </text>
          <rect x="20" y="110" width="90" height="36" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
          <text x="65" y="132" textAnchor="middle" fontSize="13" fontWeight="700" fill="#92400E">
            {formatMathText('{a}{b}', notation)}
          </text>
          <rect x="110" y="110" width="50" height="36" fill="#D1FAE5" stroke="#059669" strokeWidth="1.5" />
          <text x="135" y="132" textAnchor="middle" fontSize="13" fontWeight="700" fill="#065F46">
            {formatMathText('{b}²', notation)}
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-5 text-center">
      <div className="font-math text-lg font-bold text-blue-800">
        {type === 'place-value-blocks' && formatMathText('ألوف (×1000) | مئات (×100) | عشرات (×10) | آحاد (×1)', notation)}
        {type === 'ops-pyramid' && formatMathText('١. الأقواس ()  ←  ٢. الضرب والقسمة (× ÷)  ←  ٣. الجمع والطرح (+ −)', notation)}
        {type === 'fraction-decimal-bridge' && formatMathText('الكسر {a}/{b} = ({a}×{n})/({b}×{n})  |  التحويل لعشري = {a} ÷ {b}', notation)}
        {type === 'ratio-scale' && formatMathText('النسبة {a}:{b}  |  معدل الوحدة = {a}÷{b}  |  المئوية = ({a}÷{b}) × 100%', notation)}
        {type === 'power-sci-anchor' && formatMathText('^{n}√({x}^{m}) = {x}^({m}/{n})  |  الكتابة العلمية: {a} × 10^{n}', notation)}
        {type === 'geometry-shapes' && formatMathText('{a}^2 + {b}^2 = {c}^2  |  محيط الدائرة = 2{pi}{r}  |  المساحة = {pi}{r}^2', notation)}
        {type === 'fraction-kcf' && formatMathText('({a}/{b}) ÷ ({c}/{d}) = ({a}/{b}) × ({d}/{c})', notation)}
        {type === 'balance-mirror' && formatMathText('الكفة اليمنى = الكفة اليسرى  |  المقام ≠ 0', notation)}
        {type === 'pattern-rule' && formatMathText('الحد الأول، الثاني، الثالث... ──► القاعدة العامة (مثل 2{n} + 1)', notation)}
        {type === 'variable-translation' && formatMathText('متغير ({x}) + عملية ──► تعبير جبري (مثال: ضعف عدد + 3 = 2{x} + 3)', notation)}
        {type === 'like-terms-combine' && formatMathText('{a}({x} + {b}) = {a}{x} + {a}{b}  |  تجمع الحدود المتشابهة فقط', notation)}
        {type === 'coord-ray' && formatMathText('النقطة ({x}, {y}) في المستوى الإحداثي  |  المتباينة ({x} > {a}) على خط الأعداد', notation)}
        {type === 'discriminant-sign' && formatMathText('Δ = {b}^2 - 4{a}{c}  |  Δ > 0 (جذران) · Δ = 0 (جذر واحد) · Δ < 0 (لا جذور حقيقية)', notation)}
        {type === 'rational-restriction' && formatMathText('القيمة الممنوعة تجعل المقام = 0  |  ({x}^2 - {a}^2)/({x} - {a}) = {x} + {a} ({x} ≠ {a})', notation)}
        {type === 'distance-ruler' && formatMathText('|{x} - المركز| ≤ المسافة', notation)}
        {type === 'machine-io' && formatMathText('مدخل ({x}) ──► [ آلة {f} ] ──► مخرج ({f}({x}))', notation)}
        {type === 'transform-shift' && formatMathText('{f}({x} - {h}) + {c}  |  -{h} (إزاحة أفقية) · +{c} (إزاحة رأسية)', notation)}
        {type === 'family-shapes' && formatMathText('{x}^2 (قطع مكافئ) · |{x}| (حرف V) · √{x} (نصف قوس) · 1/{x} (فرعان منفصلان)', notation)}
        {type === 'compose-chain' && formatMathText('({f}∘{g})({x}) = {f}({g}({x}))  |  {f}^(-1)({f}({x})) = {x}', notation)}
        {type === 'avg-rate-formula' && formatMathText('متوسط التغير = ({f}({b}) - {f}({a})) ÷ ({b} - {a})', notation)}
        {type === 'rise-run' && formatMathText('الميل {m} = Δ{y} ÷ Δ{x}  |  {y} = {m}{x} + {b}', notation)}
        {type === 'system-intersection' && formatMathText('نقطة التقاطع ({x}, {y}) تحقق المعادلتين معاً  |  التوازي: لا حل  |  التطابق: ∞ حل', notation)}
        {type === 'compound-interval' && formatMathText('(-{a}{x} > {b} ⇒ {x} < -{b}/{a})  |  و (تقاطع: {a} ≤ {x} < {b})  |  أو (اتحاد)', notation)}
        {type === 'poly-degree' && formatMathText('الدرجة = أعلى أس  |  ({x}+{a})({x}+{b}) = {x}^2 + ({a}+{b}){x} + {a}{b}', notation)}
        {type === 'parabola-vertex' && formatMathText('الرأس {x} = -{b}/(2{a})  |  {a} > 0 (للاعلى ∪)  |  {a} < 0 (للأسفل ∩)', notation)}
        {type === 'e-compound' && formatMathText('(1 + 1/{n})^{n} ──► {e} ≈ 2.718', notation)}
        {type === 'log-question' && formatMathText('{log}_{b}({a}) = {c}  ⇔  {b}^{c} = {a}', notation)}
        {type === 'radian-arc' && formatMathText('180° = {pi} rad  |  s = {r}θ', notation)}
        {type === 'limit-gap' && formatMathText('0/0 ──► حلّل واختصر ──► عوّض', notation)}
        {type === 'tangent-speed' && formatMathText('{d}/{d}{x}({x}^{n}) = {n}{x}^({n}-1)', notation)}
        {type === 'derivative-rules-card' && formatMathText("الضرب: {f}'{g}+{f}{g}'  |  السلسلة: {f}'({g})·{g}'  |  ({e}^{x})'={e}^{x}  |  ({ln} {x})'=1/{x}", notation)}
        {type === 'extrema-sign' && formatMathText("نقطة حرجة: {f}'({x})=0  |  {f}'>0 (تزايد)  |  {f}'<0 (تناقص)  |  التسارع = s''({t})", notation)}
        {type === 'riemann-area' && formatMathText('المساحة = ∑ {f}({x})·Δ{x} ──► ∫ {x}^{n} d{x} = {x}^({n}+1)/({n}+1) + C', notation)}
        {type === 'ftc-loop' && formatMathText('∫[{a}→{b}] {f}({x}) d{x} = F({b}) - F({a})  |  التفاضل والتكامل عمليتان متعاكستان', notation)}
      </div>
    </div>
  );
}
