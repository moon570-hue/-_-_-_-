import { useState } from 'react';
import type { NotationMode, SimulationId } from '../types';
import { formatMathText } from '../utils/notation';

interface InteractiveSimulationProps {
  simulationId: SimulationId;
  notation: NotationMode;
}

export function InteractiveSimulation({ simulationId, notation }: InteractiveSimulationProps) {
  switch (simulationId) {
    case 'robot-flip':
      return <RobotFlipSim notation={notation} />;
    case 'fraction-flip':
      return <FractionFlipSim notation={notation} />;
    case 'root-squares':
      return <RootSquaresSim notation={notation} />;
    case 'balance-scale':
      return <BalanceScaleSim notation={notation} />;
    case 'binomial-area':
      return <BinomialAreaSim notation={notation} />;
    case 'distance-inequality':
      return <DistanceInequalitySim notation={notation} />;
    case 'function-machine':
      return <FunctionMachineSim notation={notation} />;
    case 'slope-explorer':
      return <SlopeExplorerSim notation={notation} />;
    case 'euler-growth':
      return <EulerGrowthSim notation={notation} />;
    case 'log-binary':
      return <LogBinarySim notation={notation} />;
    case 'radian-unroll':
      return <RadianUnrollSim notation={notation} />;
    case 'trig-wave':
      return <TrigWaveSim notation={notation} />;
    case 'limit-zoom':
      return <LimitZoomSim notation={notation} />;
    case 'derivative-car':
      return <DerivativeCarSim notation={notation} />;
  }
}

function RobotFlipSim({ notation }: { notation: NotationMode }) {
  const [step, setStep] = useState(3);
  const [flips, setFlips] = useState(2);
  const sign = flips % 2 === 0 ? 1 : -1;
  const pos = step * sign;
  const xCoord = 180 + pos * 24;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4">
        <svg viewBox="0 0 360 150" className="w-full" aria-label="محاكاة دوران الروبوت على خط الأعداد">
          <line x1="20" y1="95" x2="340" y2="95" stroke="#94A3B8" strokeWidth="2" />
          {[-6, -4, -2, 0, 2, 4, 6].map((tick) => {
            const tx = 180 + tick * 24;
            return (
              <g key={tick}>
                <line x1={tx} y1="90" x2={tx} y2="100" stroke="#64748B" strokeWidth="1.5" />
                <text x={tx} y="116" textAnchor="middle" fontSize="11" fill="#475569">
                  {formatMathText(String(tick), notation)}
                </text>
              </g>
            );
          })}
          <circle cx="180" cy="95" r="4" fill="#0F172A" />
          {/* Robot */}
          <g transform={`translate(${xCoord}, 62)`}>
            <rect x="-16" y="-18" width="32" height="28" rx="6" fill={sign > 0 ? '#1D4ED8' : '#D97706'} />
            {/* Eye arrow showing direction */}
            <polygon
              points={sign > 0 ? '4,-8 13,-3 4,2' : '-4,-8 -13,-3 -4,2'}
              fill="#FFFFFF"
            />
            <text x="0" y="24" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">
              {formatMathText(pos > 0 ? `+${pos}` : String(pos), notation)}
            </text>
          </g>
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="robot-step">حجم الخطوة</label>
            <span className="font-math tabular-nums font-bold text-slate-900">
              {formatMathText(String(step), notation)}
            </span>
          </div>
          <input
            id="robot-step"
            type="range"
            min={1}
            max={5}
            value={step}
            onChange={(e) => setStep(Number(e.target.value))}
            className="math-slider w-full"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="robot-flips">عدد الانعكاسات السالبة (-1)</label>
            <span className="font-math tabular-nums font-bold text-slate-900">
              {formatMathText(String(flips), notation)}
            </span>
          </div>
          <input
            id="robot-flips"
            type="range"
            min={0}
            max={4}
            value={flips}
            onChange={(e) => setFlips(Number(e.target.value))}
            className="math-slider w-full"
          />
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
          <div className="font-math font-bold text-slate-900" dir="ltr">
            {formatMathText(`${step} × (-1)^${flips} = ${pos > 0 ? `+${pos}` : pos}`, notation)}
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {sign > 0
              ? 'الاتجاه: يمين (موجب) — عدد الانعكاسات زوجي فدار دورة كاملة.'
              : 'الاتجاه: يسار (سالب) — عدد الانعكاسات فردي فبقي متجهاً للخلف.'}
          </p>
        </div>
      </div>
    </div>
  );
}

function FractionFlipSim({ notation }: { notation: NotationMode }) {
  const [whole, setWhole] = useState(2);
  const [denom, setDenom] = useState(3);
  const totalPieces = whole * denom;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="text-xs font-medium text-slate-600">
          {formatMathText(`كل وحدة مقسمة إلى أجزاء بحجم 1/${denom}:`, notation)}
        </div>
        <div className="space-y-2">
          {Array.from({ length: whole }).map((_, wIdx) => (
            <div key={wIdx} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${denom}, minmax(0, 1fr))` }}>
              {Array.from({ length: denom }).map((__, pIdx) => (
                <div
                  key={pIdx}
                  className="flex h-10 items-center justify-center rounded border border-blue-300 bg-blue-100/80 font-math text-xs font-semibold text-blue-900"
                >
                  {formatMathText(`1/${denom}`, notation)}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="frac-whole">العدد الكلي</label>
            <span className="font-math tabular-nums font-bold">{formatMathText(String(whole), notation)}</span>
          </div>
          <input
            id="frac-whole"
            type="range"
            min={1}
            max={4}
            value={whole}
            onChange={(e) => setWhole(Number(e.target.value))}
            className="math-slider w-full"
          />
        </div>
        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="frac-denom">مقام الكسر المقسوم عليه (1 / المقام)</label>
            <span className="font-math tabular-nums font-bold">{formatMathText(String(denom), notation)}</span>
          </div>
          <input
            id="frac-denom"
            type="range"
            min={2}
            max={6}
            value={denom}
            onChange={(e) => setDenom(Number(e.target.value))}
            className="math-slider w-full"
          />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
          <div className="font-math font-bold text-blue-800" dir="ltr">
            {formatMathText(`${whole} ÷ (1/${denom}) = ${whole} × ${denom} = ${totalPieces} قطعة`, notation)}
          </div>
          <p className="mt-1 text-xs text-slate-600">
            كلما صغر حجم القطعة، زاد عدد القطع التي تتسع داخل الكل!
          </p>
        </div>
      </div>
    </div>
  );
}

function RootSquaresSim({ notation }: { notation: NotationMode }) {
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);
  const fusedArea = a * a + b * b;
  const fusedSide = Math.sqrt(fusedArea);
  const wrongSide = a + b;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4">
        <svg viewBox="0 0 360 175" className="w-full" aria-label="انصهار مربعين لكشف خطأ توزيع الجذر">
          {/* Square A */}
          <rect x="20" y={130 - a * 18} width={a * 18} height={a * 18} fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2" />
          <text x={20 + (a * 18) / 2} y={134 - (a * 18) / 2} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1E3A8A">
            {formatMathText(`${a * a}`, notation)}
          </text>
          <text x={20 + (a * 18) / 2} y="150" textAnchor="middle" fontSize="11" fill="#475569">
            {formatMathText(`ضلع ${a}`, notation)}
          </text>

          <text x="115" y="105" textAnchor="middle" fontSize="18" fontWeight="700" fill="#475569">+</text>

          {/* Square B */}
          <rect x="130" y={130 - b * 18} width={b * 18} height={b * 18} fill="#D1FAE5" stroke="#059669" strokeWidth="2" />
          <text x={130 + (b * 18) / 2} y={134 - (b * 18) / 2} textAnchor="middle" fontSize="11" fontWeight="700" fill="#065F46">
            {formatMathText(`${b * b}`, notation)}
          </text>
          <text x={130 + (b * 18) / 2} y="150" textAnchor="middle" fontSize="11" fill="#475569">
            {formatMathText(`ضلع ${b}`, notation)}
          </text>

          <text x="228" y="105" textAnchor="middle" fontSize="18" fontWeight="700" fill="#475569">=</text>

          {/* Fused Square */}
          <rect
            x="245"
            y={130 - Math.min(fusedSide * 15, 110)}
            width={Math.min(fusedSide * 15, 110)}
            height={Math.min(fusedSide * 15, 110)}
            fill="#FEF3C7"
            stroke="#D97706"
            strokeWidth="2"
          />
          <text
            x={245 + Math.min(fusedSide * 15, 110) / 2}
            y={134 - Math.min(fusedSide * 15, 110) / 2}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="#92400E"
          >
            {formatMathText(`مساحة ${fusedArea}`, notation)}
          </text>
          <text x={245 + Math.min(fusedSide * 15, 110) / 2} y="150" textAnchor="middle" fontSize="11" fontWeight="700" fill="#B45309">
            {formatMathText(`ضلع ${fusedSide.toFixed(2).replace(/\.00$/, '')}`, notation)}
          </text>
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="root-a">ضلع المربع الأول</label>
            <span className="font-math tabular-nums font-bold">{formatMathText(String(a), notation)}</span>
          </div>
          <input id="root-a" type="range" min={1} max={4} value={a} onChange={(e) => setA(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="root-b">ضلع المربع الثاني</label>
            <span className="font-math tabular-nums font-bold">{formatMathText(String(b), notation)}</span>
          </div>
          <input id="root-b" type="range" min={1} max={4} value={b} onChange={(e) => setB(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm space-y-1">
          <div className="font-math font-bold text-emerald-700" dir="ltr">
            {formatMathText(`√(${a * a} + ${b * b}) = √${fusedArea} ≈ ${fusedSide.toFixed(2).replace(/\.00$/, '')}`, notation)}
          </div>
          <div className="font-math text-xs text-rose-700" dir="ltr">
            {formatMathText(`وليس ${a} + ${b} = ${wrongSide} (مساحته ستكون ${wrongSide * wrongSide}!)`, notation)}
          </div>
        </div>
      </div>
    </div>
  );
}

function BalanceScaleSim({ notation }: { notation: NotationMode }) {
  const [step, setStep] = useState(0); // 0: 2x+4=10, 1: 2x=6, 2: x=3

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-5 text-center space-y-4">
        <div className="inline-flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3">
          <div className="rounded-lg bg-blue-50 px-3 py-2 font-math text-base font-bold text-blue-900">
            {step === 0 && formatMathText('2{x} + 4', notation)}
            {step === 1 && formatMathText('2{x}', notation)}
            {step === 2 && formatMathText('{x}', notation)}
          </div>
          <span className="text-xl font-bold text-slate-500">=</span>
          <div className="rounded-lg bg-emerald-50 px-3 py-2 font-math text-base font-bold text-emerald-900">
            {step === 0 && formatMathText('10', notation)}
            {step === 1 && formatMathText('6', notation)}
            {step === 2 && formatMathText('3', notation)}
          </div>
        </div>
        <div className="mx-auto h-2 w-52 rounded-full bg-slate-800" />
        <div className="mx-auto -mt-4 h-6 w-6 rotate-45 bg-slate-400" />
        <p className="text-xs font-medium text-slate-600">
          {step === 0 && formatMathText('الكفتان متزنتان: نحتاج التخلص من +4 أولاً من الطرفين.', notation)}
          {step === 1 && formatMathText('طرحنا 4 من الكفتين! بقي 2{x} = 6، الآن نقسم الكفتين على 2.', notation)}
          {step === 2 && formatMathText('المجهول {x} معزول تماماً في كفته: {x} = 3!', notation)}
        </p>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="balance-step">خطوة عزل المجهول</label>
          <span className="font-math tabular-nums font-bold">{formatMathText(`${step} / 2`, notation)}</span>
        </div>
        <input
          id="balance-step"
          type="range"
          min={0}
          max={2}
          value={step}
          onChange={(e) => setStep(Number(e.target.value))}
          className="math-slider w-full"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setStep(0)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            البداية
          </button>
          <button
            type="button"
            onClick={() => setStep(1)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {formatMathText('اطرح 4', notation)}
          </button>
          <button
            type="button"
            onClick={() => setStep(2)}
            className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            {formatMathText('اقسم على 2', notation)}
          </button>
        </div>
      </div>
    </div>
  );
}

function BinomialAreaSim({ notation }: { notation: NotationMode }) {
  const [a, setA] = useState(5);
  const [b, setB] = useState(2);
  const scale = 20;
  const wa = a * scale;
  const wb = b * scale;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 210 210" className="w-full max-w-[210px]" aria-label="تقسيم مساحة المربع الكامل">
          <rect x="20" y="20" width={wa} height={wa} fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.5" />
          <text x={20 + wa / 2} y={24 + wa / 2} textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E3A8A">
            {formatMathText(`${a * a}`, notation)}
          </text>

          <rect x={20 + wa} y="20" width={wb} height={wa} fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
          <text x={20 + wa + wb / 2} y={24 + wa / 2} textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">
            {formatMathText(`${a * b}`, notation)}
          </text>

          <rect x="20" y={20 + wa} width={wa} height={wb} fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
          <text x={20 + wa / 2} y={24 + wa + wb / 2} textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">
            {formatMathText(`${a * b}`, notation)}
          </text>

          <rect x={20 + wa} y={20 + wa} width={wb} height={wb} fill="#D1FAE5" stroke="#059669" strokeWidth="1.5" />
          <text x={20 + wa + wb / 2} y={24 + wa + wb / 2} textAnchor="middle" fontSize="11" fontWeight="700" fill="#065F46">
            {formatMathText(`${b * b}`, notation)}
          </text>
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="bin-a">{formatMathText('القيمة {a}', notation)}</label>
            <span className="font-math tabular-nums font-bold">{formatMathText(String(a), notation)}</span>
          </div>
          <input id="bin-a" type="range" min={3} max={6} value={a} onChange={(e) => setA(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="bin-b">{formatMathText('الزيادة {b}', notation)}</label>
            <span className="font-math tabular-nums font-bold">{formatMathText(String(b), notation)}</span>
          </div>
          <input id="bin-b" type="range" min={1} max={3} value={b} onChange={(e) => setB(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
          <div className="font-math font-bold text-slate-900" dir="ltr">
            {formatMathText(`(${a}+${b})² = ${a * a} + 2(${a * b}) + ${b * b} = ${(a + b) * (a + b)}`, notation)}
          </div>
          <p className="mt-1 text-xs text-amber-800">
            {formatMathText(`لاحظ المستطيلين الذهبيين (2 × ${a * b}) اللذين ينساهما الطلاب!`, notation)}
          </p>
        </div>
      </div>
    </div>
  );
}

function DistanceInequalitySim({ notation }: { notation: NotationMode }) {
  const [center, setCenter] = useState(4);
  const [radius, setRadius] = useState(2);
  const minVal = center - radius;
  const maxVal = center + radius;
  const toX = (v: number) => 180 + v * 15;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4">
        <svg viewBox="0 0 360 120" className="w-full" aria-label="مسطرة القيمة المطلقة">
          <line x1="20" y1="65" x2="340" y2="65" stroke="#CBD5E1" strokeWidth="3" />
          <line x1={toX(minVal)} y1="65" x2={toX(maxVal)} y2="65" stroke="#1D4ED8" strokeWidth="7" strokeLinecap="round" />
          <circle cx={toX(center)} cy="65" r="5" fill="#D97706" />
          <circle cx={toX(minVal)} cy="65" r="5" fill="#1D4ED8" />
          <circle cx={toX(maxVal)} cy="65" r="5" fill="#1D4ED8" />
          <text x={toX(minVal)} y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1E3A8A">
            {formatMathText(String(minVal), notation)}
          </text>
          <text x={toX(center)} y="45" textAnchor="middle" fontSize="11" fontWeight="700" fill="#B45309">
            {formatMathText(`المركز ${center}`, notation)}
          </text>
          <text x={toX(maxVal)} y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1E3A8A">
            {formatMathText(String(maxVal), notation)}
          </text>
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="dist-c">نقطة المركز</label>
            <span className="font-math tabular-nums font-bold">{formatMathText(String(center), notation)}</span>
          </div>
          <input id="dist-c" type="range" min={-3} max={5} value={center} onChange={(e) => setCenter(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="dist-r">مسافة الأمان</label>
            <span className="font-math tabular-nums font-bold">{formatMathText(String(radius), notation)}</span>
          </div>
          <input id="dist-r" type="range" min={1} max={4} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
          <div className="font-math font-bold text-blue-900" dir="ltr">
            {formatMathText(`|{x} - (${center})| ≤ ${radius}  ⇒  ${minVal} ≤ {x} ≤ ${maxVal}`, notation)}
          </div>
        </div>
      </div>
    </div>
  );
}

function FunctionMachineSim({ notation }: { notation: NotationMode }) {
  const [inputVal, setInputVal] = useState(6);
  const inside = inputVal - 2;
  const isError = inside <= 0;
  const output = isError ? null : (1 / Math.sqrt(inside)).toFixed(2);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-5 flex flex-col items-center gap-3">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-math text-sm font-bold text-slate-900">
            {formatMathText(`مدخل {x} = ${inputVal}`, notation)}
          </div>
          <span className="text-slate-400">←</span>
          <div
            className={`rounded-xl border px-5 py-3 text-center font-math text-sm font-bold ${
              isError ? 'border-rose-300 bg-rose-50 text-rose-900' : 'border-blue-300 bg-blue-50 text-blue-950'
            }`}
          >
            {formatMathText('1 / √({x} - 2)', notation)}
          </div>
          <span className="text-slate-400">←</span>
          <div
            className={`rounded-lg border px-4 py-2 font-math text-sm font-bold ${
              isError ? 'border-rose-300 bg-rose-100 text-rose-800' : 'border-emerald-300 bg-emerald-50 text-emerald-900'
            }`}
          >
            {isError
              ? inside === 0
                ? formatMathText('عطل: قسمة على 0!', notation)
                : 'عطل: جذر لعدد سالب!'
              : formatMathText(`مخرج = ${output}`, notation)}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="func-x">{formatMathText('غيّر قيمة المدخل {x}', notation)}</label>
          <span className="font-math tabular-nums font-bold">{formatMathText(String(inputVal), notation)}</span>
        </div>
        <input id="func-x" type="range" min={0} max={11} value={inputVal} onChange={(e) => setInputVal(Number(e.target.value))} className="math-slider w-full" />
        <p className="text-xs text-slate-600">
          {formatMathText('المجال المسموح هنا هو {x} > 2 فقط لتجنب أعطال الآلة.', notation)}
        </p>
      </div>
    </div>
  );
}

function SlopeExplorerSim({ notation }: { notation: NotationMode }) {
  const [m, setM] = useState(1);
  const [b, setB] = useState(1);
  // Map x in [-4, 4] and y in [-4, 4] to 220x220 SVG
  const toSvgX = (x: number) => 110 + x * 22;
  const toSvgY = (y: number) => 110 - y * 22;
  const x1 = -4;
  const y1 = m * x1 + b;
  const x2 = 4;
  const y2 = m * x2 + b;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 220 220" className="w-full max-w-[220px]" aria-label="مستكشف ميل الخط المستقيم">
          <line x1="10" y1="110" x2="210" y2="110" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="110" y1="10" x2="110" y2="210" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1={toSvgX(x1)} y1={toSvgY(y1)} x2={toSvgX(x2)} y2={toSvgY(y2)} stroke="#1D4ED8" strokeWidth="3" />
          <circle cx={toSvgX(0)} cy={toSvgY(b)} r="5" fill="#D97706" />
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="slope-m">{formatMathText('الميل ({m})', notation)}</label>
            <span className="font-math tabular-nums font-bold">{formatMathText(String(m), notation)}</span>
          </div>
          <input id="slope-m" type="range" min={-3} max={3} step={0.5} value={m} onChange={(e) => setM(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
            <label htmlFor="slope-b">{formatMathText('نقطة البداية ({b})', notation)}</label>
            <span className="font-math tabular-nums font-bold">{formatMathText(String(b), notation)}</span>
          </div>
          <input id="slope-b" type="range" min={-3} max={3} value={b} onChange={(e) => setB(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 font-math text-sm font-bold text-slate-900" dir="ltr">
          {formatMathText(`{y} = ${m}{x} ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}`, notation)}
        </div>
      </div>
    </div>
  );
}

function EulerGrowthSim({ notation }: { notation: NotationMode }) {
  const steps = [1, 2, 4, 12, 52, 365, 10000];
  const [idx, setIdx] = useState(2);
  const n = steps[idx];
  const val = Math.pow(1 + 1 / n, n);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-end justify-between text-xs text-slate-600">
          <span>{formatMathText('2.00', notation)}</span>
          <span className="font-bold text-emerald-700">{formatMathText('سقف الطبيعة {e} ≈ 2.71828', notation)}</span>
        </div>
        <div className="h-6 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full bg-blue-700 transition-all duration-200"
            style={{ width: `${Math.min(100, ((val - 1.5) / (2.75 - 1.5)) * 100)}%` }}
          />
        </div>
        <div className="font-math text-xl font-bold text-slate-900 tabular-nums" dir="ltr">
          {formatMathText(`(1 + 1/${n})^${n} = ${val.toFixed(5)}`, notation)}
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="euler-n">{formatMathText('عدد مرات التقسيم ({n})', notation)}</label>
          <span className="font-math tabular-nums font-bold">{formatMathText(String(n), notation)}</span>
        </div>
        <input id="euler-n" type="range" min={0} max={steps.length - 1} value={idx} onChange={(e) => setIdx(Number(e.target.value))} className="math-slider w-full" />
        <p className="text-xs text-slate-600">
          {formatMathText('راقب أنه مهما رفعت {n} لـ 10,000 فلن تتجاوز السقف 2.71828!', notation)}
        </p>
      </div>
    </div>
  );
}

function LogBinarySim({ notation }: { notation: NotationMode }) {
  const sizes = [8, 16, 64, 256, 1024, 32768, 1048576];
  const [idx, setIdx] = useState(4);
  const n = sizes[idx];
  const steps = Math.round(Math.log2(n));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs text-slate-500">البحث العادي (عنصر بعنصر)</div>
            <div className="mt-1 font-math text-lg font-bold text-rose-700 tabular-nums">
              {formatMathText(`${n.toLocaleString('en-US')} خطوة`, notation)}
            </div>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
            <div className="text-xs text-emerald-800">البحث الثنائي باللوغاريتم</div>
            <div className="mt-1 font-math text-lg font-bold text-emerald-900 tabular-nums">
              {formatMathText(`${steps} خطوة فقط`, notation)}
            </div>
          </div>
        </div>
        <div className="font-math text-center text-sm font-bold text-blue-900" dir="ltr">
          {formatMathText(`{log}_2(${n}) = ${steps}`, notation)}
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="log-n">حجم قاعدة البيانات</label>
          <span className="font-math tabular-nums font-bold">{formatMathText(String(n), notation)}</span>
        </div>
        <input id="log-n" type="range" min={0} max={sizes.length - 1} value={idx} onChange={(e) => setIdx(Number(e.target.value))} className="math-slider w-full" />
        <p className="text-xs text-slate-600">
          {formatMathText('اللوغاريتم يضغط مليون عنصر إلى 20 سؤال "أكبر أم أصغر" فقط!', notation)}
        </p>
      </div>
    </div>
  );
}

function RadianUnrollSim({ notation }: { notation: NotationMode }) {
  const [deg, setDeg] = useState(180);
  const rad = (deg * Math.PI) / 180;
  const cx = 100;
  const cy = 100;
  const r = 68;
  const endX = cx + r * Math.cos(-rad);
  const endY = cy + r * Math.sin(-rad);
  const largeArc = deg > 180 ? 1 : 0;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 200 200" className="w-full max-w-[200px]" aria-label="التفاف نصف القطر لصناعة الراديان">
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#CBD5E1" strokeWidth="2" />
          <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke="#64748B" strokeWidth="2" />
          {deg > 0 && deg < 360 && (
            <path
              d={`M ${cx + r} ${cy} A ${r} ${r} 0 ${largeArc} 0 ${endX} ${endY}`}
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="4"
            />
          )}
          {deg === 360 && <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1D4ED8" strokeWidth="4" />}
          <line x1={cx} y1={cy} x2={endX} y2={endY} stroke="#D97706" strokeWidth="2.5" />
          <circle cx={endX} cy={endY} r="4.5" fill="#1D4ED8" />
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="rad-deg">الزاوية بالدرجات</label>
          <span className="font-math tabular-nums font-bold">{formatMathText(`${deg}°`, notation)}</span>
        </div>
        <input id="rad-deg" type="range" min={0} max={360} step={15} value={deg} onChange={(e) => setDeg(Number(e.target.value))} className="math-slider w-full" />
        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1 text-sm">
          <div className="font-math font-bold text-blue-900">
            {formatMathText(`الراديان = ${rad.toFixed(2)} (أو ${(deg / 180).toFixed(2)} {pi})`, notation)}
          </div>
          <p className="text-xs text-slate-600">
            {formatMathText('عند 180° ينطبق طول القوس على 3.14 من نصف القطر تماماً ({pi})!', notation)}
          </p>
        </div>
      </div>
    </div>
  );
}

function TrigWaveSim({ notation }: { notation: NotationMode }) {
  const [deg, setDeg] = useState(45);
  const rad = (deg * Math.PI) / 180;
  const sinVal = Math.sin(rad);
  const cosVal = Math.cos(rad);

  const cx = 75;
  const cy = 90;
  const r = 52;
  const px = cx + r * cosVal;
  const py = cy - r * sinVal;

  // Build sine wave points from 0 to 360
  const wavePoints = Array.from({ length: 37 }, (_, i) => {
    const a = (i * 10 * Math.PI) / 180;
    const x = 165 + i * 5;
    const y = cy - r * Math.sin(a);
    return `${x},${y}`;
  }).join(' ');

  const currentWaveX = 165 + (deg / 360) * 180;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4">
        <svg viewBox="0 0 365 180" className="w-full" aria-label="تحول الدائرة إلى موجة جيبية">
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#CBD5E1" strokeWidth="2" />
          <line x1={cx - r - 8} y1={cy} x2={350} y2={cy} stroke="#CBD5E1" strokeWidth="1" />
          <line x1={cx} y1={py} x2={px} y2={py} stroke="#059669" strokeWidth="2" />
          <line x1={px} y1={cy} x2={px} y2={py} stroke="#1D4ED8" strokeWidth="2.5" />
          <line x1={cx} y1={cy} x2={px} y2={py} stroke="#475569" strokeWidth="1.5" />
          <line x1={px} y1={py} x2={currentWaveX} y2={py} stroke="#94A3B8" strokeDasharray="3 3" strokeWidth="1.2" />
          <polyline fill="none" stroke="#1D4ED8" strokeWidth="2.5" points={wavePoints} />
          <circle cx={px} cy={py} r="4.5" fill="#0F172A" />
          <circle cx={currentWaveX} cy={py} r="4.5" fill="#1D4ED8" />
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="trig-deg">زاوية الدوران θ</label>
          <span className="font-math tabular-nums font-bold">{formatMathText(`${deg}°`, notation)}</span>
        </div>
        <input id="trig-deg" type="range" min={0} max={360} step={5} value={deg} onChange={(e) => setDeg(Number(e.target.value))} className="math-slider w-full" />
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-2.5 font-math font-bold text-blue-900">
            {formatMathText(`{sin} = ${sinVal.toFixed(2)}`, notation)}
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 font-math font-bold text-emerald-900">
            {formatMathText(`{cos} = ${cosVal.toFixed(2)}`, notation)}
          </div>
        </div>
      </div>
    </div>
  );
}

function LimitZoomSim({ notation }: { notation: NotationMode }) {
  const values = [2.0, 2.5, 2.8, 2.95, 2.999, 3.001, 3.05, 3.2];
  const [idx, setIdx] = useState(4);
  const x = values[idx];
  const fx = (x * x - 9) / (x - 3);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="text-xs text-slate-600">
          {formatMathText('نراقب الدالة ({x}² - 9)/({x} - 3) وهي تقترب من الثقب عند {x} = 3:', notation)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs text-slate-500">{formatMathText('قيمة {x} الحالية', notation)}</div>
            <div className="mt-1 font-math text-lg font-bold text-slate-900 tabular-nums">
              {formatMathText(x.toFixed(3), notation)}
            </div>
          </div>
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3">
            <div className="text-xs text-blue-800">ناتج الدالة</div>
            <div className="mt-1 font-math text-lg font-bold text-blue-950 tabular-nums">
              {formatMathText(fx.toFixed(3), notation)}
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="lim-x">{formatMathText('اقترب من 3 (يمين أو يسار)', notation)}</label>
          <span className="font-math tabular-nums font-bold">{formatMathText(String(x), notation)}</span>
        </div>
        <input id="lim-x" type="range" min={0} max={values.length - 1} value={idx} onChange={(e) => setIdx(Number(e.target.value))} className="math-slider w-full" />
        <p className="text-xs text-slate-600">
          {formatMathText('كلما اقتربت من 3، يتجمع الناتج حول 6 تماماً رغم وجود 0/0 عند 3 نفسها!', notation)}
        </p>
      </div>
    </div>
  );
}

function DerivativeCarSim({ notation }: { notation: NotationMode }) {
  const deltas = [2.0, 1.0, 0.5, 0.1, 0.01, 0.001];
  const [idx, setIdx] = useState(2);
  const dx = deltas[idx];
  // f(x) = x^2 at x = 1 -> secant slope = ( (1+dx)^2 - 1 ) / dx = 2 + dx
  const secantSlope = 2 + dx;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-600">
            {formatMathText('الفاصل الزمني Δ{x} عند النقطة {x} = 1', notation)}
          </span>
          <span className="font-math text-xs font-bold text-amber-700">
            {formatMathText(`Δ{x} = ${dx}`, notation)}
          </span>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
          <div className="text-xs text-slate-500">قراءة عداد السرعة (ميل القاطع ← المماس)</div>
          <div className="mt-1 font-math text-2xl font-bold text-blue-800 tabular-nums">
            {formatMathText(secantSlope.toFixed(3), notation)}
          </div>
          <div className="mt-1 text-xs text-emerald-700">
            {formatMathText('المشتقة الحقيقية عند {x}=1 هي 2(1) = 2.000', notation)}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="deriv-dx">{formatMathText('قلّص الفترة الزمنية Δ{x}', notation)}</label>
          <span className="font-math tabular-nums font-bold">{formatMathText(String(dx), notation)}</span>
        </div>
        <input id="deriv-dx" type="range" min={0} max={deltas.length - 1} value={idx} onChange={(e) => setIdx(Number(e.target.value))} className="math-slider w-full" />
        <p className="text-xs text-slate-600">
          {formatMathText('كلما اقترب Δ{x} من الصفر دون أن يساويه، استقر العداد عند السرعة اللحظية 2!', notation)}
        </p>
      </div>
    </div>
  );
}
