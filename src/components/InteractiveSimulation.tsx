import { useState } from 'react';
import type { NotationMode, SimulationId } from '../types';
import { formatMathText } from '../utils/notation';

interface InteractiveSimulationProps {
  simulationId: SimulationId;
  notation: NotationMode;
}

export function InteractiveSimulation({ simulationId, notation }: InteractiveSimulationProps) {
  switch (simulationId) {
    case 'place-value':
      return <PlaceValueSim notation={notation} />;
    case 'order-ops':
      return <OrderOpsSim notation={notation} />;
    case 'fraction-decimal':
      return <FractionDecimalSim notation={notation} />;
    case 'ratio-percent':
      return <RatioPercentSim notation={notation} />;
    case 'power-sci':
      return <PowerSciSim notation={notation} />;
    case 'geometry-pythagoras':
      return <GeometryPythagorasSim notation={notation} />;
    case 'robot-flip':
      return <RobotFlipSim notation={notation} />;
    case 'fraction-flip':
      return <FractionFlipSim notation={notation} />;
    case 'root-squares':
      return <RootSquaresSim notation={notation} />;
    case 'balance-scale':
      return <BalanceScaleSim notation={notation} />;
    case 'pattern-table':
      return <PatternTableSim notation={notation} />;
    case 'variable-box':
      return <VariableBoxSim notation={notation} />;
    case 'simplify-terms':
      return <SimplifyTermsSim notation={notation} />;
    case 'coord-inequality':
      return <CoordInequalitySim notation={notation} />;
    case 'binomial-area':
      return <BinomialAreaSim notation={notation} />;
    case 'quadratic-solver':
      return <QuadraticSolverSim notation={notation} />;
    case 'rational-domain':
      return <RationalDomainSim notation={notation} />;
    case 'radical-exponent':
      return <RadicalExponentSim notation={notation} />;
    case 'distance-inequality':
      return <DistanceInequalitySim notation={notation} />;
    case 'function-machine':
      return <FunctionMachineSim notation={notation} />;
    case 'function-transform':
      return <FunctionTransformSim notation={notation} />;
    case 'function-families':
      return <FunctionFamiliesSim notation={notation} />;
    case 'compose-inverse':
      return <ComposeInverseSim notation={notation} />;
    case 'avg-rate-change':
      return <AvgRateChangeSim notation={notation} />;
    case 'slope-explorer':
      return <SlopeExplorerSim notation={notation} />;
    case 'linear-system':
      return <LinearSystemSim notation={notation} />;
    case 'compound-inequality':
      return <CompoundInequalitySim notation={notation} />;
    case 'polynomial-ops':
      return <PolynomialOpsSim notation={notation} />;
    case 'quadratic-parabola':
      return <QuadraticParabolaSim notation={notation} />;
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
    case 'derivative-rules':
      return <DerivativeRulesSim notation={notation} />;
    case 'optimization-extrema':
      return <OptimizationExtremaSim notation={notation} />;
    case 'riemann-integral':
      return <RiemannIntegralSim notation={notation} />;
    case 'ftc-bridge':
      return <FtcBridgeSim notation={notation} />;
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

function PlaceValueSim({ notation }: { notation: NotationMode }) {
  const [hundreds, setHundreds] = useState(3);
  const [tens, setTens] = useState(4);
  const [ones, setOnes] = useState(7);
  const total = hundreds * 100 + tens * 10 + ones;
  const roundedTen = Math.round(total / 10) * 10;
  const roundedHundred = Math.round(total / 100) * 100;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="grid grid-cols-3 gap-2 text-center" dir="ltr">
          <div className="rounded-lg border border-blue-200 bg-blue-50/80 p-3">
            <div className="text-[11px] font-semibold text-blue-800">المئات (×100)</div>
            <div className="mt-1 font-math text-2xl font-bold text-blue-950 tabular-nums">
              {formatMathText(String(hundreds), notation)}
            </div>
            <div className="mt-0.5 font-math text-xs text-blue-700 tabular-nums">
              {formatMathText(String(hundreds * 100), notation)}
            </div>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-3">
            <div className="text-[11px] font-semibold text-emerald-800">العشرات (×10)</div>
            <div className="mt-1 font-math text-2xl font-bold text-emerald-950 tabular-nums">
              {formatMathText(String(tens), notation)}
            </div>
            <div className="mt-0.5 font-math text-xs text-emerald-700 tabular-nums">
              {formatMathText(String(tens * 10), notation)}
            </div>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3">
            <div className="text-[11px] font-semibold text-amber-800">الآحاد (×1)</div>
            <div className="mt-1 font-math text-2xl font-bold text-amber-950 tabular-nums">
              {formatMathText(String(ones), notation)}
            </div>
            <div className="mt-0.5 font-math text-xs text-amber-700 tabular-nums">
              {formatMathText(String(ones), notation)}
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-center space-y-1">
          <div className="font-math text-lg font-bold text-slate-900 tabular-nums" dir="ltr">
            {formatMathText(`${hundreds * 100} + ${tens * 10} + ${ones} = ${total}`, notation)}
          </div>
          <div className="text-xs text-slate-600">
            {formatMathText(`التقريب لأقرب عشرة: ${roundedTen} · لأقرب مئة: ${roundedHundred}`, notation)}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3.5">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="pv-h">خانة المئات</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(hundreds), notation)}</span>
          </div>
          <input id="pv-h" type="range" min={1} max={9} value={hundreds} onChange={(e) => setHundreds(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="pv-t">خانة العشرات</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(tens), notation)}</span>
          </div>
          <input id="pv-t" type="range" min={0} max={9} value={tens} onChange={(e) => setTens(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="pv-o">خانة الآحاد</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(ones), notation)}</span>
          </div>
          <input id="pv-o" type="range" min={0} max={9} value={ones} onChange={(e) => setOnes(Number(e.target.value))} className="math-slider w-full" />
        </div>
      </div>
    </div>
  );
}

function OrderOpsSim({ notation }: { notation: NotationMode }) {
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const [c, setC] = useState(4);
  const mulFirst = a + b * c;
  const bracketsFirst = (a + b) * c;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="rounded-lg border border-blue-200 bg-white p-3.5 space-y-1">
          <div className="text-xs font-semibold text-blue-800">بدون أقواس (الضرب يسبق الجمع):</div>
          <div className="font-math text-base font-bold text-slate-900 tabular-nums" dir="ltr">
            {formatMathText(`${a} + ${b} × ${c} = ${a} + ${b * c} = ${mulFirst}`, notation)}
          </div>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-1">
          <div className="text-xs font-semibold text-emerald-800">مع الأقواس (الأقواس تغيّر الأولوية):</div>
          <div className="font-math text-base font-bold text-emerald-950 tabular-nums" dir="ltr">
            {formatMathText(`(${a} + ${b}) × ${c} = ${a + b} × ${c} = ${bracketsFirst}`, notation)}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="ops-a">{formatMathText('العدد الأول ({a})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(a), notation)}</span>
          </div>
          <input id="ops-a" type="range" min={1} max={8} value={a} onChange={(e) => setA(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="ops-b">{formatMathText('العدد الثاني ({b})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(b), notation)}</span>
          </div>
          <input id="ops-b" type="range" min={1} max={8} value={b} onChange={(e) => setB(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="ops-c">{formatMathText('المضروب ({c})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(c), notation)}</span>
          </div>
          <input id="ops-c" type="range" min={2} max={8} value={c} onChange={(e) => setC(Number(e.target.value))} className="math-slider w-full" />
        </div>
      </div>
    </div>
  );
}

function FractionDecimalSim({ notation }: { notation: NotationMode }) {
  const [denom, setDenom] = useState(4);
  const [num, setNum] = useState(3);
  const safeNum = Math.min(num, denom);
  const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
  const g = gcd(safeNum, denom);
  const simpNum = safeNum / g;
  const simpDenom = denom / g;
  const decimalVal = (safeNum / denom).toFixed(2).replace(/\.?0+$/, '');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${denom}, minmax(0, 1fr))` }}>
          {Array.from({ length: denom }).map((_, idx) => {
            const filled = idx < safeNum;
            return (
              <div
                key={idx}
                className={`flex h-12 items-center justify-center rounded border font-math text-xs font-bold ${
                  filled
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-300 bg-white text-slate-500'
                }`}
              >
                {formatMathText(`1/${denom}`, notation)}
              </div>
            );
          })}
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-center space-y-1">
          <div className="font-math text-base font-bold text-slate-900 tabular-nums" dir="ltr">
            {formatMathText(
              `${safeNum}/${denom}${g > 1 ? ` = ${simpNum}/${simpDenom}` : ''} = ${decimalVal}`,
              notation
            )}
          </div>
          <p className="text-xs text-slate-600">
            {formatMathText(
              g > 1
                ? `لاحظ التكافؤ: ${safeNum}/${denom} هو نفسه ${simpNum}/${simpDenom} بعد التبسيط على ${g}!`
                : 'الكسر في أبسط صورة، وقيمته العشرية ناتجة عن قسمة البسط على المقام.',
              notation
            )}
          </p>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3.5">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="fd-num">البسط (الأجزاء المظللة)</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(safeNum), notation)}</span>
          </div>
          <input id="fd-num" type="range" min={1} max={denom} value={safeNum} onChange={(e) => setNum(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="fd-den">المقام (مجموع الأجزاء)</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(denom), notation)}</span>
          </div>
          <input
            id="fd-den"
            type="range"
            min={2}
            max={10}
            value={denom}
            onChange={(e) => {
              const nextD = Number(e.target.value);
              setDenom(nextD);
              if (num > nextD) setNum(nextD);
            }}
            className="math-slider w-full"
          />
        </div>
      </div>
    </div>
  );
}

function RatioPercentSim({ notation }: { notation: NotationMode }) {
  const [part, setPart] = useState(3);
  const [whole, setWhole] = useState(5);
  const safePart = Math.min(part, whole);
  const pct = Math.round((safePart / whole) * 100);
  const perTen = ((safePart / whole) * 10).toFixed(1).replace(/\.0$/, '');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-slate-700 tabular-nums">
            <span>{formatMathText(`النسبة: ${safePart} من ${whole}`, notation)}</span>
            <span className="text-blue-700 font-bold">{formatMathText(`${pct}%`, notation)}</span>
          </div>
          <div className="h-6 w-full overflow-hidden rounded-full bg-slate-200">
            <div className="h-full bg-blue-700 transition-all duration-200" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-center text-xs">
          <div className="rounded-lg border border-slate-200 bg-white p-2.5">
            <div className="text-slate-500">في كل 10 وحدات</div>
            <div className="mt-0.5 font-math font-bold text-slate-900 tabular-nums">
              {formatMathText(`${perTen} وحدة`, notation)}
            </div>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5">
            <div className="text-emerald-800">في كل 100 وحدة</div>
            <div className="mt-0.5 font-math font-bold text-emerald-950 tabular-nums">
              {formatMathText(`${pct}%`, notation)}
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3.5">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="rp-part">الجزء</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(safePart), notation)}</span>
          </div>
          <input id="rp-part" type="range" min={1} max={whole} value={safePart} onChange={(e) => setPart(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="rp-whole">الكل</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(whole), notation)}</span>
          </div>
          <input
            id="rp-whole"
            type="range"
            min={2}
            max={10}
            value={whole}
            onChange={(e) => {
              const nextW = Number(e.target.value);
              setWhole(nextW);
              if (part > nextW) setPart(nextW);
            }}
            className="math-slider w-full"
          />
        </div>
      </div>
    </div>
  );
}

function PowerSciSim({ notation }: { notation: NotationMode }) {
  const [mantissa, setMantissa] = useState(3);
  const [exp, setExp] = useState(4);
  const val = mantissa * Math.pow(10, exp);
  const displayVal =
    exp >= 0 ? val.toLocaleString('en-US') : val.toFixed(Math.abs(exp));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 space-y-3 text-center">
        <div className="text-xs font-semibold text-slate-600">الكتابة العلمية مقابل الصورة القياسية</div>
        <div className="font-math text-2xl font-bold text-blue-900 tabular-nums" dir="ltr">
          {formatMathText(`${mantissa} × 10^(${exp})`, notation)}
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 font-math text-base font-bold text-slate-900 tabular-nums" dir="ltr">
          {formatMathText(`= ${displayVal}`, notation)}
        </div>
        <p className="text-xs text-slate-600">
          {exp >= 0
            ? formatMathText(`الأس الموجب (+${exp}) يحرك الفاصلة ${exp} خانات لليمين (أعداد كبيرة).`, notation)
            : formatMathText(`الأس السالب (${exp}) يحرك الفاصلة ${Math.abs(exp)} خانات لليسار (أعداد صغيرة جداً).`, notation)}
        </p>
      </div>

      <div className="lg:col-span-5 space-y-3.5">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="sci-m">المعامل (بين 1 و 9)</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(mantissa), notation)}</span>
          </div>
          <input id="sci-m" type="range" min={1} max={9} value={mantissa} onChange={(e) => setMantissa(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="sci-e">أس العشرة</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(exp), notation)}</span>
          </div>
          <input id="sci-e" type="range" min={-3} max={5} value={exp} onChange={(e) => setExp(Number(e.target.value))} className="math-slider w-full" />
        </div>
      </div>
    </div>
  );
}

function GeometryPythagorasSim({ notation }: { notation: NotationMode }) {
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);
  const c = Math.sqrt(a * a + b * b);
  const area = (a * b) / 2;
  const perimeter = a + b + c;
  const cStr = Number.isInteger(c) ? String(c) : c.toFixed(2);
  const pStr = Number.isInteger(perimeter) ? String(perimeter) : perimeter.toFixed(2);

  const scale = 14;
  const baseX = 35;
  const baseY = 125;
  const w = b * scale;
  const h = a * scale;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 220 150" className="w-full max-w-[230px]" aria-label="مثلث قائم ونظرية فيثاغورس">
          <polygon
            points={`${baseX},${baseY} ${baseX + w},${baseY} ${baseX},${baseY - h}`}
            fill="#DBEAFE"
            stroke="#1D4ED8"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <polyline
            points={`${baseX},${baseY - 10} ${baseX + 10},${baseY - 10} ${baseX + 10},${baseY}`}
            fill="none"
            stroke="#D97706"
            strokeWidth="2"
          />
          <text x={baseX - 14} y={baseY - h / 2} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1E3A8A">
            {formatMathText(String(a), notation)}
          </text>
          <text x={baseX + w / 2} y={baseY + 16} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1E3A8A">
            {formatMathText(String(b), notation)}
          </text>
          <text x={baseX + w / 2 + 12} y={baseY - h / 2 - 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#B45309">
            {formatMathText(`c=${cStr}`, notation)}
          </text>
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="geo-a">{formatMathText('الضلع القائم ({a})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(a), notation)}</span>
          </div>
          <input id="geo-a" type="range" min={3} max={7} value={a} onChange={(e) => setA(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="geo-b">{formatMathText('القاعدة ({b})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(b), notation)}</span>
          </div>
          <input id="geo-b" type="range" min={3} max={9} value={b} onChange={(e) => setB(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
          <div className="font-math font-bold text-blue-900" dir="ltr">
            {formatMathText(`${a}² + ${b}² = ${a * a + b * b}  ⇒  {c} = ${cStr}`, notation)}
          </div>
          <div className="text-slate-600 tabular-nums">
            {formatMathText(`المساحة = ${area} · المحيط = ${pStr}`, notation)}
          </div>
        </div>
      </div>
    </div>
  );
}

function PatternTableSim({ notation }: { notation: NotationMode }) {
  const [stepAdd, setStepAdd] = useState(3);
  const [startOffset, setStartOffset] = useState(1);
  const steps = [1, 2, 3, 4, 5];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs border-collapse rounded-lg overflow-hidden bg-white border border-slate-200">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold">
                <th className="p-2 border-b border-slate-200">{formatMathText('الرتبة ({n})', notation)}</th>
                {steps.map((n) => (
                  <th key={n} className="p-2 border-b border-slate-200 font-math tabular-nums">
                    {formatMathText(String(n), notation)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-2 font-bold text-blue-800">{formatMathText('القيمة', notation)}</td>
                {steps.map((n) => (
                  <td key={n} className="p-2 font-math font-bold text-slate-900 tabular-nums">
                    {formatMathText(String(stepAdd * n + startOffset), notation)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-blue-200 bg-white p-3 text-center space-y-1">
          <div className="text-xs text-slate-500">قاعدة النمط المكتشفة:</div>
          <div className="font-math text-base font-bold text-blue-900" dir="ltr">
            {formatMathText(
              `{n} ← ${stepAdd}{n}${startOffset >= 0 ? ` + ${startOffset}` : ` - ${Math.abs(startOffset)}`}`,
              notation
            )}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3.5">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="pat-step">الزيادة الثابتة كل خطوة</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(`+${stepAdd}`, notation)}</span>
          </div>
          <input
            id="pat-step"
            type="range"
            min={2}
            max={6}
            value={stepAdd}
            onChange={(e) => setStepAdd(Number(e.target.value))}
            className="math-slider w-full"
          />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="pat-off">القيمة الابتدائية عند الصفر</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(startOffset), notation)}</span>
          </div>
          <input
            id="pat-off"
            type="range"
            min={0}
            max={5}
            value={startOffset}
            onChange={(e) => setStartOffset(Number(e.target.value))}
            className="math-slider w-full"
          />
        </div>
        <p className="text-xs text-slate-600">
          {formatMathText(
            `الحد السادس في هذا النمط سيكون: ${stepAdd}×6 + ${startOffset} = ${stepAdd * 6 + startOffset}`,
            notation
          )}
        </p>
      </div>
    </div>
  );
}

function VariableBoxSim({ notation }: { notation: NotationMode }) {
  const [xVal, setXVal] = useState(4);
  const expr1 = 2 * xVal + 3;
  const expr2 = xVal * xVal - 1;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-center gap-3">
          <div className="rounded-xl border-2 border-blue-600 bg-white px-4 py-2 text-center">
            <div className="text-[11px] font-semibold text-blue-700">قيمة المتغير</div>
            <div className="font-math text-lg font-bold text-slate-900" dir="ltr">
              {formatMathText(`{x} = ${xVal}`, notation)}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
            <div className="text-xs text-slate-500">ضعف العدد مضافاً إليه 3:</div>
            <div className="font-math text-sm font-bold text-blue-900" dir="ltr">
              {formatMathText(`2{x} + 3 = 2(${xVal}) + 3 = ${expr1}`, notation)}
            </div>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 space-y-1">
            <div className="text-xs text-emerald-800">مربع العدد مطروحاً منه 1:</div>
            <div className="font-math text-sm font-bold text-emerald-950" dir="ltr">
              {formatMathText(`{x}^2 - 1 = (${xVal})^2 - 1 = ${expr2}`, notation)}
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-xs font-medium text-slate-700">
          <label htmlFor="var-x">{formatMathText('جرّب تغيير قيمة الحرف ({x})', notation)}</label>
          <span className="font-math font-bold tabular-nums">{formatMathText(String(xVal), notation)}</span>
        </div>
        <input
          id="var-x"
          type="range"
          min={-3}
          max={8}
          value={xVal}
          onChange={(e) => setXVal(Number(e.target.value))}
          className="math-slider w-full"
        />
        <p className="text-xs text-slate-600">
          {formatMathText('الحرف {x} يظل ثابتاً في القاعدة، بينما تتغير النتيجة بتغيّر القيمة التي نضعها مكانه.', notation)}
        </p>
      </div>
    </div>
  );
}

function SimplifyTermsSim({ notation }: { notation: NotationMode }) {
  const [a, setA] = useState(3);
  const [b, setB] = useState(2);
  const [c, setC] = useState(4);
  const totalX = a + c;
  const totalConst = a * b;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 space-y-3 text-center">
        <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1">
          <div className="text-xs text-slate-500">1) التعبير الأصلي بالأقواس:</div>
          <div className="font-math text-base font-bold text-slate-900" dir="ltr">
            {formatMathText(`${a}({x} + ${b}) + ${c}{x}`, notation)}
          </div>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-1">
          <div className="text-xs text-amber-800">2) بعد فك الأقواس بالتوزيع:</div>
          <div className="font-math text-base font-bold text-amber-950" dir="ltr">
            {formatMathText(`${a}{x} + ${totalConst} + ${c}{x}`, notation)}
          </div>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 space-y-1">
          <div className="text-xs text-emerald-800">3) بعد تجميع الحدود المتشابهة:</div>
          <div className="font-math text-lg font-bold text-emerald-950" dir="ltr">
            {formatMathText(`${totalX}{x} + ${totalConst}`, notation)}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="simp-a">{formatMathText('المعامل خارج القوس ({a})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(a), notation)}</span>
          </div>
          <input id="simp-a" type="range" min={2} max={5} value={a} onChange={(e) => setA(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="simp-b">{formatMathText('الثابت داخل القوس ({b})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(b), notation)}</span>
          </div>
          <input id="simp-b" type="range" min={1} max={6} value={b} onChange={(e) => setB(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="simp-c">{formatMathText('الحد المشابه المضاف ({c}{x})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(c), notation)}</span>
          </div>
          <input id="simp-c" type="range" min={1} max={6} value={c} onChange={(e) => setC(Number(e.target.value))} className="math-slider w-full" />
        </div>
      </div>
    </div>
  );
}

function CoordInequalitySim({ notation }: { notation: NotationMode }) {
  const [xPoint, setXPoint] = useState(2);
  const [bound, setBound] = useState(1);
  const yPoint = xPoint + 1;
  const toSvgX = (x: number) => 100 + x * 18;
  const toSvgY = (y: number) => 100 - y * 16;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <svg viewBox="0 0 200 190" className="w-full max-w-[200px] mx-auto bg-white rounded-lg border border-slate-200" aria-label="تمثيل النقطة في المستوى الإحداثي">
            <line x1="10" y1="100" x2="190" y2="100" stroke="#94A3B8" strokeWidth="1.5" />
            <line x1="100" y1="10" x2="100" y2="180" stroke="#94A3B8" strokeWidth="1.5" />
            <line x1={toSvgX(xPoint)} y1="100" x2={toSvgX(xPoint)} y2={toSvgY(yPoint)} stroke="#93C5FD" strokeDasharray="3 3" strokeWidth="1.5" />
            <line x1="100" y1={toSvgY(yPoint)} x2={toSvgX(xPoint)} y2={toSvgY(yPoint)} stroke="#93C5FD" strokeDasharray="3 3" strokeWidth="1.5" />
            <circle cx={toSvgX(xPoint)} cy={toSvgY(yPoint)} r="5.5" fill="#1D4ED8" />
            <text x={toSvgX(xPoint)} y={toSvgY(yPoint) - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E3A8A">
              {formatMathText(`(${xPoint}, ${yPoint})`, notation)}
            </text>
          </svg>

          <div className="space-y-3">
            <svg viewBox="0 0 220 75" className="w-full bg-white rounded-lg border border-slate-200 p-1" aria-label="تمثيل المتباينة على خط الأعداد">
              <line x1="15" y1="40" x2="205" y2="40" stroke="#CBD5E1" strokeWidth="3" />
              <line x1={110 + bound * 16} y1="40" x2="200" y2="40" stroke="#059669" strokeWidth="6" strokeLinecap="round" />
              <circle cx={110 + bound * 16} cy="40" r="5" fill="#FFFFFF" stroke="#059669" strokeWidth="2.5" />
              <text x={110 + bound * 16} y="62" textAnchor="middle" fontSize="11" fontWeight="700" fill="#065F46">
                {formatMathText(String(bound), notation)}
              </text>
              <text x="110" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#065F46">
                {formatMathText(`{x} > ${bound} (دائرة مفتوحة)`, notation)}
              </text>
            </svg>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-center font-semibold">
              {xPoint > bound ? (
                <span className="text-emerald-700">
                  {formatMathText(`العدد ${xPoint} يحقق المتباينة (${xPoint} > ${bound})`, notation)}
                </span>
              ) : (
                <span className="text-rose-700">
                  {formatMathText(`العدد ${xPoint} لا يحقق المتباينة (${xPoint} ليس أكبر من ${bound})`, notation)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3.5">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="ci-x">{formatMathText('الإحداثي الأفقي ({x}) للعلاقة {y}={x}+1', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(xPoint), notation)}</span>
          </div>
          <input id="ci-x" type="range" min={-3} max={4} value={xPoint} onChange={(e) => setXPoint(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="ci-b">{formatMathText('حد المتباينة ({x} > حد)', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(bound), notation)}</span>
          </div>
          <input id="ci-b" type="range" min={-3} max={3} value={bound} onChange={(e) => setBound(Number(e.target.value))} className="math-slider w-full" />
        </div>
      </div>
    </div>
  );
}

function QuadraticSolverSim({ notation }: { notation: NotationMode }) {
  const [b, setB] = useState(-4);
  const [c, setC] = useState(3);
  const disc = b * b - 4 * c;
  const toSvgX = (x: number) => 110 + x * 20;
  const toSvgY = (y: number) => 115 - y * 14;

  const pts = Array.from({ length: 41 }, (_, i) => {
    const x = -4 + i * 0.2;
    const y = x * x + b * x + c;
    return `${toSvgX(x)},${Math.max(5, Math.min(200, toSvgY(y)))}`;
  }).join(' ');

  const r1 = disc >= 0 ? ((-b - Math.sqrt(disc)) / 2).toFixed(2).replace(/\.00$/, '') : null;
  const r2 = disc > 0 ? ((-b + Math.sqrt(disc)) / 2).toFixed(2).replace(/\.00$/, '') : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 220 180" className="w-full max-w-[240px]" aria-label="التمثيل البياني للمعادلة التربيعية والمميز">
          <line x1="10" y1="115" x2="210" y2="115" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="110" y1="10" x2="110" y2="170" stroke="#94A3B8" strokeWidth="1.5" />
          <polyline fill="none" stroke="#1D4ED8" strokeWidth="2.5" points={pts} />
          {disc >= 0 && r1 !== null && (
            <circle cx={toSvgX(Number(r1))} cy="115" r="4.5" fill="#059669" />
          )}
          {disc > 0 && r2 !== null && (
            <circle cx={toSvgX(Number(r2))} cy="115" r="4.5" fill="#059669" />
          )}
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3.5">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="qs-b">{formatMathText('معامل {x} ({b})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(b), notation)}</span>
          </div>
          <input id="qs-b" type="range" min={-6} max={6} value={b} onChange={(e) => setB(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="qs-c">{formatMathText('الحد الثابت ({c})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(c), notation)}</span>
          </div>
          <input id="qs-c" type="range" min={-4} max={8} value={c} onChange={(e) => setC(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
          <div className="font-math font-bold text-slate-900" dir="ltr">
            {formatMathText(`{x}² ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}{x} ${c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`} = 0`, notation)}
          </div>
          <div className={`font-bold ${disc > 0 ? 'text-emerald-700' : disc === 0 ? 'text-blue-700' : 'text-rose-700'}`}>
            {formatMathText(
              disc > 0
                ? `المميز Δ = ${disc} > 0: جذران حقيقيان (${r1} و ${r2})`
                : disc === 0
                  ? `المميز Δ = 0: جذر حقيقي مكرر (${r1})`
                  : `المميز Δ = ${disc} < 0: لا توجد جذور حقيقية (لا يقطع محور السينات)`,
              notation
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function RationalDomainSim({ notation }: { notation: NotationMode }) {
  const [xVal, setXVal] = useState(3);
  const isForbidden = xVal === 3;
  const simplified = xVal + 3;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-5 space-y-3 text-center">
        <div className="font-math text-base font-bold text-slate-900" dir="ltr">
          {formatMathText('({x}² - 9) / ({x} - 3)  =  {x} + 3   ({x} ≠ 3)', notation)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs text-slate-500">قيمة المقام ({formatMathText('{x} - 3', notation)})</div>
            <div className={`mt-1 font-math text-lg font-bold tabular-nums ${isForbidden ? 'text-rose-700' : 'text-slate-900'}`}>
              {formatMathText(String(xVal - 3), notation)}
            </div>
          </div>
          <div className={`rounded-lg border p-3 ${isForbidden ? 'border-rose-300 bg-rose-50' : 'border-emerald-200 bg-emerald-50/70'}`}>
            <div className="text-xs text-slate-600">ناتج الكسر</div>
            <div className={`mt-1 font-math text-lg font-bold ${isForbidden ? 'text-rose-800' : 'text-emerald-900'}`}>
              {isForbidden ? 'غير معرّف (قيمة ممنوعة!)' : formatMathText(String(simplified), notation)}
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="rd-x">{formatMathText('جرّب قيمة {x}', notation)}</label>
          <span className="font-math font-bold tabular-nums">{formatMathText(String(xVal), notation)}</span>
        </div>
        <input id="rd-x" type="range" min={-2} max={7} value={xVal} onChange={(e) => setXVal(Number(e.target.value))} className="math-slider w-full" />
        <p className="text-xs text-slate-600">
          {formatMathText('التبسيط يختصر الكسر إلى {x}+3، لكن القيمة الممنوعة {x}=3 تبقى مستثناة من المجال!', notation)}
        </p>
      </div>
    </div>
  );
}

function RadicalExponentSim({ notation }: { notation: NotationMode }) {
  const [base, setBase] = useState(64);
  const [m, setM] = useState(2);
  const [n, setN] = useState(3);
  const rootVal = Math.pow(base, 1 / n);
  const exactVal = Math.pow(base, m / n);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-5 text-center space-y-3">
        <div className="font-math text-lg font-bold text-blue-900" dir="ltr">
          {formatMathText(`${n === 2 ? '√' : '³√'}(${base}${m > 1 ? `^${m}` : ''})  =  ${base}^(${m}/${n})`, notation)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs text-slate-500">١. خذ الجذر أولاً (الأصغر)</div>
            <div className="mt-1 font-math text-base font-bold text-slate-900 tabular-nums">
              {formatMathText(`${base}^(1/${n}) = ${Number.isInteger(rootVal) ? rootVal : rootVal.toFixed(2)}`, notation)}
            </div>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
            <div className="text-xs text-emerald-800">٢. ارفع للأس {formatMathText(String(m), notation)}</div>
            <div className="mt-1 font-math text-base font-bold text-emerald-950 tabular-nums">
              {formatMathText(Number.isInteger(exactVal) ? String(exactVal) : exactVal.toFixed(2), notation)}
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-xs font-medium text-slate-700">
          <span>الأساس</span>
          <div className="flex gap-1.5">
            {[4, 8, 16, 64].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setBase(v)}
                className={`rounded-lg px-2.5 py-1 font-math text-xs font-bold ${
                  base === v ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {formatMathText(String(v), notation)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="re-m">{formatMathText('الأس الداخلي (البسط {m})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(m), notation)}</span>
          </div>
          <input id="re-m" type="range" min={1} max={3} value={m} onChange={(e) => setM(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="re-n">{formatMathText('دليل الجذر (المقام {n})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(n), notation)}</span>
          </div>
          <input id="re-n" type="range" min={2} max={3} value={n} onChange={(e) => setN(Number(e.target.value))} className="math-slider w-full" />
        </div>
      </div>
    </div>
  );
}

function FunctionTransformSim({ notation }: { notation: NotationMode }) {
  const [h, setH] = useState(2);
  const [k, setK] = useState(1);
  const [flip, setFlip] = useState(1);
  const toSvgX = (x: number) => 110 + x * 18;
  const toSvgY = (y: number) => 125 - y * 14;

  const parentPts = Array.from({ length: 33 }, (_, i) => {
    const x = -4 + i * 0.25;
    const y = x * x;
    return `${toSvgX(x)},${Math.max(5, Math.min(175, toSvgY(y)))}`;
  }).join(' ');

  const transPts = Array.from({ length: 33 }, (_, i) => {
    const x = -4 + i * 0.25;
    const y = flip * (x - h) * (x - h) + k;
    return `${toSvgX(x)},${Math.max(5, Math.min(175, toSvgY(y)))}`;
  }).join(' ');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 220 180" className="w-full max-w-[240px]" aria-label="التحويلات الهندسية للدالة التربيعية">
          <line x1="10" y1="125" x2="210" y2="125" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="110" y1="10" x2="110" y2="170" stroke="#94A3B8" strokeWidth="1.5" />
          <polyline fill="none" stroke="#94A3B8" strokeDasharray="4 4" strokeWidth="2" points={parentPts} />
          <polyline fill="none" stroke="#1D4ED8" strokeWidth="2.5" points={transPts} />
          <circle cx={toSvgX(h)} cy={toSvgY(k)} r="4.5" fill="#D97706" />
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="ft-h">{formatMathText('الإزاحة الأفقية ({h})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(h), notation)}</span>
          </div>
          <input id="ft-h" type="range" min={-3} max={3} value={h} onChange={(e) => setH(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="ft-k">{formatMathText('الإزاحة الرأسية ({c})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(k), notation)}</span>
          </div>
          <input id="ft-k" type="range" min={-3} max={3} value={k} onChange={(e) => setK(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="flex items-center justify-between text-xs font-medium text-slate-700">
          <span>الانعكاس حول محور السينات</span>
          <button
            type="button"
            onClick={() => setFlip((prev) => (prev === 1 ? -1 : 1))}
            className={`rounded-lg px-3 py-1.5 font-bold ${flip === -1 ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700'}`}
          >
            {flip === -1 ? 'مقلوبة (-)' : 'عادية (+)'}
          </button>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-center font-math text-xs font-bold text-blue-900" dir="ltr">
          {formatMathText(`{f}({x}) = ${flip === -1 ? '-' : ''}(${h === 0 ? '{x}' : h > 0 ? `{x} - ${h}` : `{x} + ${Math.abs(h)}`})² ${k >= 0 ? `+ ${k}` : `- ${Math.abs(k)}`}`, notation)}
        </div>
      </div>
    </div>
  );
}

function FunctionFamiliesSim({ notation }: { notation: NotationMode }) {
  const [family, setFamily] = useState<'poly' | 'abs' | 'sqrt' | 'rational'>('abs');

  const meta = {
    poly: {
      title: 'كثيرة حدود: {f}({x}) = {x}^3',
      domain: 'كل الأعداد الحقيقية',
      range: 'كل الأعداد الحقيقية',
      desc: 'متصلة دائماً بلا أي ثقوب أو خطوط تقارب.',
    },
    abs: {
      title: 'القيمة المطلقة: {f}({x}) = |{x}|',
      domain: 'كل الأعداد الحقيقية',
      range: '{y} ≥ 0',
      desc: 'تأخذ شكل حرف V ومتماثلة حول محور الصادات لأن السالب يتحول لموجب.',
    },
    sqrt: {
      title: 'الدالة الجذرية: {f}({x}) = √{x}',
      domain: '{x} ≥ 0',
      range: '{y} ≥ 0',
      desc: 'تبدأ من (0, 0) وتنمو ببطء لليمين فقط (ممنوع السالب تحت الجذر).',
    },
    rational: {
      title: 'الدالة النسبية: {f}({x}) = 1 / {x}',
      domain: '{x} ≠ 0',
      range: '{y} ≠ 0',
      desc: 'تنقسم إلى فرعين مع خط تقارب رأسي عند {x}=0 وأفقي عند {y}=0.',
    },
  }[family];

  const toSvgX = (x: number) => 110 + x * 22;
  const toSvgY = (y: number) => 90 - y * 16;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 220 180" className="w-full max-w-[240px]" aria-label="عائلات الدوال الأساسية">
          <line x1="10" y1="90" x2="210" y2="90" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="110" y1="10" x2="110" y2="170" stroke="#94A3B8" strokeWidth="1.5" />
          {family === 'poly' && (
            <polyline
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="2.5"
              points={Array.from({ length: 33 }, (_, i) => {
                const x = -2.2 + i * (4.4 / 32);
                return `${toSvgX(x)},${Math.max(8, Math.min(172, toSvgY((x * x * x) / 2)))}`;
              }).join(' ')}
            />
          )}
          {family === 'abs' && (
            <polyline fill="none" stroke="#1D4ED8" strokeWidth="2.5" points={`${toSvgX(-4)},${toSvgY(4)} ${toSvgX(0)},${toSvgY(0)} ${toSvgX(4)},${toSvgY(4)}`} />
          )}
          {family === 'sqrt' && (
            <polyline
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="2.5"
              points={Array.from({ length: 21 }, (_, i) => {
                const x = i * 0.2;
                return `${toSvgX(x)},${toSvgY(Math.sqrt(x) * 1.6)}`;
              }).join(' ')}
            />
          )}
          {family === 'rational' && (
            <>
              <polyline
                fill="none"
                stroke="#1D4ED8"
                strokeWidth="2.5"
                points={Array.from({ length: 16 }, (_, i) => {
                  const x = 0.25 + i * 0.24;
                  return `${toSvgX(x)},${Math.max(8, toSvgY(1 / x))}`;
                }).join(' ')}
              />
              <polyline
                fill="none"
                stroke="#1D4ED8"
                strokeWidth="2.5"
                points={Array.from({ length: 16 }, (_, i) => {
                  const x = -3.85 + i * 0.24;
                  return `${toSvgX(x)},${Math.min(172, toSvgY(1 / x))}`;
                }).join(' ')}
              />
            </>
          )}
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['abs', 'القيمة المطلقة'],
              ['poly', 'كثيرة حدود'],
              ['sqrt', 'الدالة الجذرية'],
              ['rational', 'الدالة النسبية'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFamily(key)}
              className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                family === key ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5">
          <div className="font-math font-bold text-blue-900">{formatMathText(meta.title, notation)}</div>
          <div className="text-slate-700">{formatMathText(`المجال: ${meta.domain} · المدى: ${meta.range}`, notation)}</div>
          <p className="text-slate-600">{formatMathText(meta.desc, notation)}</p>
        </div>
      </div>
    </div>
  );
}

function ComposeInverseSim({ notation }: { notation: NotationMode }) {
  const [x, setX] = useState(3);
  const gx = 2 * x + 1;
  const fgx = gx * gx;
  const fx = x * x;
  const gfx = 2 * fx + 1;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="text-xs text-slate-600 text-center">
          {formatMathText('{g}({x}) = 2{x} + 1   |   {f}({x}) = {x}²', notation)}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-center">
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 space-y-1">
            <div className="text-xs font-bold text-blue-800">{formatMathText('({f} ∘ {g})({x}) = {f}({g}({x}))', notation)}</div>
            <div className="font-math text-sm font-bold text-blue-950" dir="ltr">
              {formatMathText(`${x} → ${gx} → ${fgx}`, notation)}
            </div>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-1">
            <div className="text-xs font-bold text-amber-800">{formatMathText('({g} ∘ {f})({x}) = {g}({f}({x}))', notation)}</div>
            <div className="font-math text-sm font-bold text-amber-950" dir="ltr">
              {formatMathText(`${x} → ${fx} → ${gfx}`, notation)}
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-center text-xs font-semibold text-emerald-900">
          {formatMathText(`الدالة العكسية لـ {g}: {g}^(-1)(${gx}) = (${gx} - 1) ÷ 2 = ${x} (تعود للبداية!)`, notation)}
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="comp-x">{formatMathText('قيمة المدخل {x}', notation)}</label>
          <span className="font-math font-bold tabular-nums">{formatMathText(String(x), notation)}</span>
        </div>
        <input id="comp-x" type="range" min={0} max={5} value={x} onChange={(e) => setX(Number(e.target.value))} className="math-slider w-full" />
        <p className="text-xs text-slate-600">
          {formatMathText('لاحظ أن ترتيب التركيب مهم جداً ({f}∘{g} ≠ {g}∘{f})، بينما الدالة العكسية تلغي الدالة الأصلية.', notation)}
        </p>
      </div>
    </div>
  );
}

function AvgRateChangeSim({ notation }: { notation: NotationMode }) {
  const [a, setA] = useState(1);
  const [b, setB] = useState(3);
  const safeB = Math.max(a + 1, b);
  const fa = a * a;
  const fb = safeB * safeB;
  const avgRate = (fb - fa) / (safeB - a);

  const toSvgX = (x: number) => 30 + x * 32;
  const toSvgY = (y: number) => 160 - y * 5;

  const curvePts = Array.from({ length: 26 }, (_, i) => {
    const x = i * 0.2;
    return `${toSvgX(x)},${toSvgY(x * x)}`;
  }).join(' ');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 220 180" className="w-full max-w-[240px]" aria-label="متوسط معدل التغير والميل القاطع">
          <line x1="25" y1="160" x2="205" y2="160" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="30" y1="15" x2="30" y2="165" stroke="#94A3B8" strokeWidth="1.5" />
          <polyline fill="none" stroke="#1D4ED8" strokeWidth="2.5" points={curvePts} />
          <line x1={toSvgX(a)} y1={toSvgY(fa)} x2={toSvgX(safeB)} y2={toSvgY(fb)} stroke="#D97706" strokeWidth="2.5" />
          <circle cx={toSvgX(a)} cy={toSvgY(fa)} r="4.5" fill="#059669" />
          <circle cx={toSvgX(safeB)} cy={toSvgY(fb)} r="4.5" fill="#059669" />
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="arc-a">{formatMathText('نقطة البداية ({a})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(a), notation)}</span>
          </div>
          <input id="arc-a" type="range" min={0} max={3} value={a} onChange={(e) => setA(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <label htmlFor="arc-b">{formatMathText('نقطة النهاية ({b})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(safeB), notation)}</span>
          </div>
          <input id="arc-b" type="range" min={1} max={5} value={safeB} onChange={(e) => setB(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
          <div className="font-math font-bold text-slate-900" dir="ltr">
            {formatMathText(`(${fb} - ${fa}) / (${safeB} - ${a}) = ${avgRate}`, notation)}
          </div>
          <p className="text-slate-600">
            {formatMathText('ميل المستقيم الذهبي القاطع يساوي متوسط التغير؛ وعند اقتراب {b} من {a} نصل إلى التغير اللحظي!', notation)}
          </p>
        </div>
      </div>
    </div>
  );
}

function DerivativeRulesSim({ notation }: { notation: NotationMode }) {
  const [rule, setRule] = useState<'power' | 'product' | 'chain' | 'exp_trig'>('power');
  const [x, setX] = useState(1);

  const info = {
    power: {
      label: 'قاعدة القوة',
      fn: '{f}({x}) = {x}^3',
      deriv: "{f}'({x}) = 3{x}^2",
      val: (3 * x * x).toFixed(0),
      note: 'ننزل الأُس 3 للأمام ونطرح 1 من الأُس.',
    },
    product: {
      label: 'قاعدة الضرب',
      fn: '{f}({x}) = {x} · ({x} + 2)',
      deriv: "{f}'({x}) = 1·({x}+2) + {x}·1 = 2{x} + 2",
      val: (2 * x + 2).toFixed(0),
      note: 'مشتقة الأول × الثاني + الأول × مشتقة الثاني.',
    },
    chain: {
      label: 'قاعدة السلسلة',
      fn: '{f}({x}) = (2{x} + 1)^2',
      deriv: "{f}'({x}) = 2(2{x} + 1) · 2 = 4(2{x} + 1)",
      val: (4 * (2 * x + 1)).toFixed(0),
      note: 'نشتق القوس الخارجي أولاً ثم نضرب في مشتقة ما بداخله (2).',
    },
    exp_trig: {
      label: 'الأسية والمثلثية',
      fn: '{f}({x}) = {e}^{x} + {sin}({x})',
      deriv: "{f}'({x}) = {e}^{x} + {cos}({x})",
      val: (Math.exp(x) + Math.cos(x)).toFixed(2),
      note: 'مشتقة {e}^{x} تبقى {e}^{x}، ومشتقة {sin}({x}) هي {cos}({x}).',
    },
  }[rule];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['power', 'قاعدة القوة'],
              ['product', 'قاعدة الضرب'],
              ['chain', 'قاعدة السلسلة'],
              ['exp_trig', 'الأسية والمثلثية'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRule(key)}
              className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                rule === key ? 'bg-blue-700 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-center">
          <div className="font-math text-sm font-bold text-slate-800" dir="ltr">
            {formatMathText(info.fn, notation)}
          </div>
          <div className="font-math text-base font-bold text-blue-800" dir="ltr">
            {formatMathText(info.deriv, notation)}
          </div>
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-900">
            {formatMathText(`عند {x} = ${x}: قيمة المشتقة = ${info.val}`, notation)}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="dr-x">{formatMathText('نقطة الحساب {x}', notation)}</label>
          <span className="font-math font-bold tabular-nums">{formatMathText(String(x), notation)}</span>
        </div>
        <input id="dr-x" type="range" min={0} max={3} value={x} onChange={(e) => setX(Number(e.target.value))} className="math-slider w-full" />
        <p className="text-xs text-slate-600">{formatMathText(info.note, notation)}</p>
      </div>
    </div>
  );
}

function OptimizationExtremaSim({ notation }: { notation: NotationMode }) {
  const [x, setX] = useState(3);
  // f(x) = -x^2 + 6x = x(6 - x) => max at x = 3 (area = 9)
  const fx = -x * x + 6 * x;
  const dfx = -2 * x + 6;
  const status = dfx > 0 ? 'تزايد (المشتقة موجبة)' : dfx < 0 ? 'تناقص (المشتقة سالبة)' : 'قمة عظمى! (المشتقة = 0)';

  const toSvgX = (val: number) => 30 + val * 26;
  const toSvgY = (val: number) => 155 - val * 12;

  const curvePts = Array.from({ length: 25 }, (_, i) => {
    const xv = i * 0.25;
    const yv = -xv * xv + 6 * xv;
    return `${toSvgX(xv)},${toSvgY(yv)}`;
  }).join(' ');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 220 175" className="w-full max-w-[240px]" aria-label="تحليل القيمة العظمى وإشارة المشتقة">
          <line x1="20" y1="155" x2="205" y2="155" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="30" y1="15" x2="30" y2="165" stroke="#94A3B8" strokeWidth="1.5" />
          <polyline fill="none" stroke="#1D4ED8" strokeWidth="2.5" points={curvePts} />
          {/* Tangent segment */}
          <line
            x1={toSvgX(x - 1)}
            y1={toSvgY(fx - dfx)}
            x2={toSvgX(x + 1)}
            y2={toSvgY(fx + dfx)}
            stroke={dfx === 0 ? '#059669' : '#D97706'}
            strokeWidth="2.5"
          />
          <circle cx={toSvgX(x)} cy={toSvgY(fx)} r="5" fill={dfx === 0 ? '#059669' : '#D97706'} />
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="opt-x">{formatMathText('حرّك قيمة {x} في {f}({x}) = -{x}^2 + 6{x}', notation)}</label>
          <span className="font-math font-bold tabular-nums">{formatMathText(String(x), notation)}</span>
        </div>
        <input id="opt-x" type="range" min={0} max={6} step={1} value={x} onChange={(e) => setX(Number(e.target.value))} className="math-slider w-full" />
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
          <div className="font-math font-bold text-slate-900" dir="ltr">
            {formatMathText(`{f}(${x}) = ${fx}   |   {f}'(${x}) = ${dfx}`, notation)}
          </div>
          <div className={`font-bold ${dfx === 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
            {status}
          </div>
        </div>
      </div>
    </div>
  );
}

function RiemannIntegralSim({ notation }: { notation: NotationMode }) {
  const [n, setN] = useState(4);
  // Area under f(x) = x^2 on [0, 3] => exact integral = 3^3 / 3 = 9
  const b = 3;
  const dx = b / n;
  let riemannSum = 0;
  const rects = Array.from({ length: n }, (_, i) => {
    const xRight = (i + 1) * dx;
    const h = xRight * xRight;
    riemannSum += h * dx;
    return { xLeft: i * dx, width: dx, height: h };
  });

  const toSvgX = (val: number) => 28 + val * 52;
  const toSvgY = (val: number) => 155 - val * 14;
  const curvePts = Array.from({ length: 31 }, (_, i) => {
    const xv = i * 0.1;
    return `${toSvgX(xv)},${toSvgY(xv * xv)}`;
  }).join(' ');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 215 175" className="w-full max-w-[240px]" aria-label="مجموع ريمان والمساحة تحت المنحنى">
          {rects.map((r, idx) => (
            <rect
              key={idx}
              x={toSvgX(r.xLeft)}
              y={toSvgY(r.height)}
              width={r.width * 52}
              height={r.height * 14}
              fill="#DBEAFE"
              stroke="#2563EB"
              strokeWidth="1"
              opacity="0.85"
            />
          ))}
          <line x1="20" y1="155" x2="200" y2="155" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="28" y1="15" x2="28" y2="165" stroke="#94A3B8" strokeWidth="1.5" />
          <polyline fill="none" stroke="#1E3A8A" strokeWidth="2.5" points={curvePts} />
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="riemann-n">{formatMathText('عدد المستطيلات ({n})', notation)}</label>
          <span className="font-math font-bold tabular-nums">{formatMathText(String(n), notation)}</span>
        </div>
        <input id="riemann-n" type="range" min={2} max={20} value={n} onChange={(e) => setN(Number(e.target.value))} className="math-slider w-full" />
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5">
          <div className="font-math font-bold text-blue-800">
            {formatMathText(`مجموع ريمان ({n}=${n}): ${riemannSum.toFixed(2)}`, notation)}
          </div>
          <div className="font-math font-bold text-emerald-700">
            {formatMathText('التكامل المحدد الدقيق ∫[0→3] {x}^2 d{x} = 9.00', notation)}
          </div>
          <p className="text-slate-600">كلما زاد عدد المستطيلات، اختفى الفراغ الزائد واقترب المجموع من المساحة الدقيقة.</p>
        </div>
      </div>
    </div>
  );
}

function FtcBridgeSim({ notation }: { notation: NotationMode }) {
  const [b, setB] = useState(3);
  // f(t) = 2t on [0, b] => Area F(b) = b^2, and F'(b) = 2b = f(b)
  const area = b * b;
  const curveTop = 2 * b;

  const toSvgX = (val: number) => 28 + val * 36;
  const toSvgY = (val: number) => 155 - val * 15;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 215 175" className="w-full max-w-[240px]" aria-label="مبرهنة الأساس في التفاضل والتكامل">
          <polygon
            points={`${toSvgX(0)},${toSvgY(0)} ${toSvgX(b)},${toSvgY(0)} ${toSvgX(b)},${toSvgY(curveTop)}`}
            fill="#D1FAE5"
            stroke="#059669"
            strokeWidth="1.5"
          />
          <line x1="20" y1="155" x2="200" y2="155" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="28" y1="15" x2="28" y2="165" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1={toSvgX(0)} y1={toSvgY(0)} x2={toSvgX(4.2)} y2={toSvgY(8.4)} stroke="#1D4ED8" strokeWidth="2.5" />
          <circle cx={toSvgX(b)} cy={toSvgY(curveTop)} r="4.5" fill="#D97706" />
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between text-sm font-medium text-slate-700">
          <label htmlFor="ftc-b">{formatMathText('الحد الأعلى للتكامل ({b})', notation)}</label>
          <span className="font-math font-bold tabular-nums">{formatMathText(String(b), notation)}</span>
        </div>
        <input id="ftc-b" type="range" min={1} max={4} step={1} value={b} onChange={(e) => setB(Number(e.target.value))} className="math-slider w-full" />
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5">
          <div className="font-math font-bold text-emerald-800" dir="ltr">
            {formatMathText(`∫[0→${b}] 2{t} d{t} = F(${b}) - F(0) = ${b}^2 - 0 = ${area}`, notation)}
          </div>
          <div className="font-math font-bold text-blue-800" dir="ltr">
            {formatMathText(`مشتقة المساحة: F'(${b}) = 2(${b}) = ${curveTop} = {f}(${b})`, notation)}
          </div>
          <p className="text-slate-600">معدل نمو المساحة التراكمية عند الحد {formatMathText('{b}', notation)} يساوي تماماً ارتفاع المنحنى عنده!</p>
        </div>
      </div>
    </div>
  );
}

function LinearSystemSim({ notation }: { notation: NotationMode }) {
  const [m1, setM1] = useState(1);
  const [b1, setB1] = useState(1);
  const [m2, setM2] = useState(-1);
  const [b2, setB2] = useState(5);

  const det = m1 - m2;
  const hasUnique = Math.abs(det) > 0.001;
  const isCoincident = !hasUnique && b1 === b2;
  const ix = hasUnique ? (b2 - b1) / det : 0;
  const iy = hasUnique ? m1 * ix + b1 : 0;

  const toSvgX = (x: number) => 110 + x * 16;
  const toSvgY = (y: number) => 110 - y * 16;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 220 220" className="w-full max-w-[230px]" aria-label="تقاطع نظام معادلتين خطيتين">
          <line x1="10" y1="110" x2="210" y2="110" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="110" y1="10" x2="110" y2="210" stroke="#94A3B8" strokeWidth="1.5" />
          <line
            x1={toSvgX(-5)}
            y1={toSvgY(m1 * -5 + b1)}
            x2={toSvgX(5)}
            y2={toSvgY(m1 * 5 + b1)}
            stroke="#1D4ED8"
            strokeWidth="2.5"
          />
          <line
            x1={toSvgX(-5)}
            y1={toSvgY(m2 * -5 + b2)}
            x2={toSvgX(5)}
            y2={toSvgY(m2 * 5 + b2)}
            stroke="#059669"
            strokeWidth="2.5"
            strokeDasharray={isCoincident ? '5 4' : undefined}
          />
          {hasUnique && ix >= -6 && ix <= 6 && iy >= -6 && iy <= 6 && (
            <circle cx={toSvgX(ix)} cy={toSvgY(iy)} r="5.5" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.5" />
          )}
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-blue-800">
            <label htmlFor="sys-m1">{formatMathText('ميل المستقيم الأول ({m}_1)', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(m1), notation)}</span>
          </div>
          <input id="sys-m1" type="range" min={-2} max={2} step={1} value={m1} onChange={(e) => setM1(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-800">
            <label htmlFor="sys-m2">{formatMathText('ميل المستقيم الثاني ({m}_2)', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(m2), notation)}</span>
          </div>
          <input id="sys-m2" type="range" min={-2} max={2} step={1} value={m2} onChange={(e) => setM2(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <label htmlFor="sys-b2">{formatMathText('مقطع المستقيم الثاني ({b}_2)', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(b2), notation)}</span>
          </div>
          <input id="sys-b2" type="range" min={-3} max={5} step={1} value={b2} onChange={(e) => { setB2(Number(e.target.value)); setB1(1); }} className="math-slider w-full" />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
          <div className="font-math text-blue-800" dir="ltr">
            {formatMathText(`{y} = ${m1}{x} + ${b1}`, notation)}
          </div>
          <div className="font-math text-emerald-800" dir="ltr">
            {formatMathText(`{y} = ${m2}{x} ${b2 >= 0 ? `+ ${b2}` : `- ${Math.abs(b2)}`}`, notation)}
          </div>
          <div className="pt-1 font-bold text-amber-800">
            {hasUnique
              ? formatMathText(`حل وحيد (نقطة التقاطع): (${Number(ix.toFixed(2))}, ${Number(iy.toFixed(2))})`, notation)
              : isCoincident
                ? 'مستقيمان متطابقان: عدد لا نهائي من الحلول'
                : 'مستقيمان متوازيان بنفس الميل: لا يوجد حل للنظام'}
          </div>
        </div>
      </div>
    </div>
  );
}

function CompoundInequalitySim({ notation }: { notation: NotationMode }) {
  const [mode, setMode] = useState<'and' | 'or'>('and');
  const [low, setLow] = useState(1);
  const [high, setHigh] = useState(6);

  const toX = (val: number) => 28 + val * 26;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center space-y-3">
        <svg viewBox="0 0 280 90" className="w-full max-w-[290px]" aria-label="تمثيل المتباينة المركبة على خط الأعداد">
          <line x1="18" y1="45" x2="262" y2="45" stroke="#94A3B8" strokeWidth="2" />
          {mode === 'and' ? (
            <line x1={toX(low)} y1="45" x2={toX(high)} y2="45" stroke="#1D4ED8" strokeWidth="5" />
          ) : (
            <>
              <line x1="18" y1="45" x2={toX(low)} y2="45" stroke="#D97706" strokeWidth="5" />
              <line x1={toX(high)} y1="45" x2="262" y2="45" stroke="#D97706" strokeWidth="5" />
            </>
          )}
          {[0, 2, 4, 6, 8].map((tick) => (
            <g key={tick}>
              <line x1={toX(tick)} y1="39" x2={toX(tick)} y2="51" stroke="#64748B" strokeWidth="1.5" />
              <text x={toX(tick)} y="70" textAnchor="middle" fontSize="11" fill="#475569">
                {formatMathText(String(tick), notation)}
              </text>
            </g>
          ))}
          <circle cx={toX(low)} cy="45" r="5.5" fill={mode === 'and' ? '#1D4ED8' : '#FFFFFF'} stroke={mode === 'and' ? '#1D4ED8' : '#D97706'} strokeWidth="2.5" />
          <circle cx={toX(high)} cy="45" r="5.5" fill="#FFFFFF" stroke={mode === 'and' ? '#1D4ED8' : '#D97706'} strokeWidth="2.5" />
        </svg>
        <div className="font-math text-sm font-bold text-slate-800" dir="ltr">
          {mode === 'and'
            ? formatMathText(`${low} ≤ {x} < ${high}   (تقاطع / و)`, notation)
            : formatMathText(`{x} < ${low}  أو  {x} > ${high}   (اتحاد / أو)`, notation)}
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('and')}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              mode === 'and' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {formatMathText('رابط "و" (فترة محصورة)', notation)}
          </button>
          <button
            type="button"
            onClick={() => setMode('or')}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              mode === 'or' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {formatMathText('رابط "أو" (فترتان متباعدتان)', notation)}
          </button>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <label htmlFor="ci-low">{formatMathText('الحد الأدنى ({a})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(low), notation)}</span>
          </div>
          <input id="ci-low" type="range" min={0} max={3} value={low} onChange={(e) => setLow(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <label htmlFor="ci-high">{formatMathText('الحد الأعلى ({b})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(high), notation)}</span>
          </div>
          <input id="ci-high" type="range" min={4} max={8} value={high} onChange={(e) => setHigh(Number(e.target.value))} className="math-slider w-full" />
        </div>
      </div>
    </div>
  );
}

function PolynomialOpsSim({ notation }: { notation: NotationMode }) {
  const [op, setOp] = useState<'add' | 'sub' | 'mul'>('mul');
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);

  const fmtTerm = (coef: number, suffix: string) =>
    coef >= 0 ? `+ ${coef}${suffix}` : `- ${Math.abs(coef)}${suffix}`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5">
          <div className="font-semibold text-slate-600">كثيرتا الحدود الأساسيتان:</div>
          <div className="font-math text-sm font-bold text-blue-800" dir="ltr">
            {formatMathText(`{f}({x}) = {x} ${fmtTerm(a, '')}   (الدرجة 1)`, notation)}
          </div>
          <div className="font-math text-sm font-bold text-emerald-800" dir="ltr">
            {formatMathText(`{g}({x}) = {x} ${fmtTerm(b, '')}   (الدرجة 1)`, notation)}
          </div>
        </div>
        <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs space-y-1">
          <div className="font-bold text-blue-900">الناتج المبسط ودرجته:</div>
          <div className="font-math text-base font-bold text-slate-900" dir="ltr">
            {op === 'add' && formatMathText(`{f}({x}) + {g}({x}) = 2{x} ${fmtTerm(a + b, '')}   (الدرجة 1)`, notation)}
            {op === 'sub' && formatMathText(`{f}({x}) - {g}({x}) = ${a - b}   (الدرجة 0 - ثابت)`, notation)}
            {op === 'mul' && formatMathText(`{f}({x}) · {g}({x}) = {x}^2 ${fmtTerm(a + b, '{x}')} ${fmtTerm(a * b, '')}   (الدرجة 2)`, notation)}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {([
            ['add', 'الجمع (+)'],
            ['sub', 'الطرح (−)'],
            ['mul', 'الضرب (×)'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setOp(key)}
              className={`flex-1 rounded-lg px-2.5 py-2 text-xs font-bold transition-colors ${
                op === key ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <label htmlFor="poly-a">{formatMathText('الحد الثابت {a}', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(a), notation)}</span>
          </div>
          <input id="poly-a" type="range" min={-4} max={5} value={a} onChange={(e) => setA(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <label htmlFor="poly-b">{formatMathText('الحد الثابت {b}', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(b), notation)}</span>
          </div>
          <input id="poly-b" type="range" min={-4} max={5} value={b} onChange={(e) => setB(Number(e.target.value))} className="math-slider w-full" />
        </div>
      </div>
    </div>
  );
}

function QuadraticParabolaSim({ notation }: { notation: NotationMode }) {
  const [a, setA] = useState(1);
  const [h, setH] = useState(1);
  const [k, setK] = useState(-4);

  // f(x) = a(x - h)^2 + k = a x^2 - 2ah x + (ah^2 + k)
  const bCoef = -2 * a * h;
  const cCoef = a * h * h + k;
  const toSvgX = (x: number) => 110 + x * 18;
  const toSvgY = (y: number) => 115 - y * 10;

  const pts = Array.from({ length: 41 }, (_, i) => {
    const x = -4 + i * 0.2;
    const y = a * (x - h) * (x - h) + k;
    return `${toSvgX(x).toFixed(1)},${Math.max(-20, Math.min(240, toSvgY(y))).toFixed(1)}`;
  }).join(' ');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
      <div className="lg:col-span-7 blueprint-grid rounded-xl border border-slate-200 p-4 flex justify-center">
        <svg viewBox="0 0 220 200" className="w-full max-w-[230px]" aria-label="تمثيل القطع المكافئ والرأس ومحور التماثل">
          <line x1="10" y1="115" x2="210" y2="115" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="110" y1="10" x2="110" y2="190" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1={toSvgX(h)} y1="10" x2={toSvgX(h)} y2="190" stroke="#059669" strokeWidth="1.5" strokeDasharray="4 3" />
          <polyline fill="none" stroke="#1D4ED8" strokeWidth="2.8" points={pts} />
          <circle cx={toSvgX(h)} cy={toSvgY(k)} r="5" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setA(1)}
            className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
              a > 0 ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {formatMathText('{a} = 1 (مفتوح للأعلى)', notation)}
          </button>
          <button
            type="button"
            onClick={() => setA(-1)}
            className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
              a < 0 ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {formatMathText('{a} = -1 (مفتوح للأسفل)', notation)}
          </button>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <label htmlFor="quad-h">{formatMathText('محور التماثل ({x} = {h})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(h), notation)}</span>
          </div>
          <input id="quad-h" type="range" min={-2} max={2} value={h} onChange={(e) => setH(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <label htmlFor="quad-k">{formatMathText('ارتفاع الرأس ({c})', notation)}</label>
            <span className="font-math font-bold tabular-nums">{formatMathText(String(k), notation)}</span>
          </div>
          <input id="quad-k" type="range" min={-4} max={4} value={k} onChange={(e) => setK(Number(e.target.value))} className="math-slider w-full" />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
          <div className="font-math font-bold text-blue-800" dir="ltr">
            {formatMathText(`القياسية: ${a === 1 ? '' : '-'}{x}^2 ${bCoef >= 0 ? `+ ${bCoef}` : `- ${Math.abs(bCoef)}`}{x} ${cCoef >= 0 ? `+ ${cCoef}` : `- ${Math.abs(cCoef)}`}`, notation)}
          </div>
          <div className="font-math font-bold text-amber-800">
            {formatMathText(`الرأس: (${h}, ${k})  |  محور التماثل: {x} = ${h}`, notation)}
          </div>
        </div>
      </div>
    </div>
  );
}


