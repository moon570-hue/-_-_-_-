import { useState } from 'react';
import { ArrowLeft, Compass, Zap } from 'lucide-react';
import type { NotationMode, UserProfile } from '../types';

interface SubjectAndPathScreenProps {
  user: UserProfile;
  selectedSubject?: 'math' | null;
  onSelectSubject?: (subject: 'math') => void;
  onUpdateNotation: (mode: NotationMode) => void;
  onStartFromZero: () => void;
  onStartQuickTest: () => void;
}

export function SubjectAndPathScreen({
  user,
  selectedSubject: controlledSubject,
  onSelectSubject,
  onUpdateNotation,
  onStartFromZero,
  onStartQuickTest,
}: SubjectAndPathScreenProps) {
  const [internalSubject, setInternalSubject] = useState<'math' | null>(null);
  const selectedSubject = controlledSubject !== undefined ? controlledSubject : internalSubject;

  function setSelectedSubject(subject: 'math') {
    if (onSelectSubject) {
      onSelectSubject(subject);
    } else {
      setInternalSubject(subject);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-blue-700">
          {user.name} · {user.major}
        </p>
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          اختر المادة الدراسية لبدء رحلتك
        </h1>
        <p className="text-sm text-slate-600">
          هدفك المسجل: {user.goal}
        </p>
      </div>

      {/* Step A: Side-by-side balanced two-column subject cards (RTL: Math on right, Physics on left) */}
      <div dir="rtl" className="grid grid-cols-2 gap-3 sm:gap-5">
        {/* Right Card: Mathematics */}
        <button
          type="button"
          onClick={() => setSelectedSubject('math')}
          aria-pressed={selectedSubject === 'math'}
          className={`group flex h-full flex-col items-center justify-between gap-3 rounded-2xl border p-4 sm:p-6 text-center transition-all cursor-pointer ${
            selectedSubject === 'math'
              ? 'border-blue-400 bg-slate-900 text-white ring-2 ring-blue-500/35 shadow-lg'
              : 'border-slate-800 bg-slate-900 text-white hover:border-blue-400/70 hover:bg-slate-900/95 shadow-sm'
          }`}
        >
          <div className="flex flex-col items-center gap-2.5">
            <div
              className={`flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl border transition-colors ${
                selectedSubject === 'math'
                  ? 'border-blue-400/50 bg-blue-500/20 text-blue-300'
                  : 'border-slate-700 bg-slate-800/90 text-blue-300 group-hover:border-blue-400/40'
              }`}
            >
              {/* Appealing Math / Geometry Icon (Compass, Triangle & Pi/Curve) */}
              <svg
                viewBox="0 0 36 36"
                fill="none"
                aria-hidden="true"
                className="h-7 w-7 sm:h-8 sm:w-8"
              >
                <polygon
                  points="7,28 29,28 29,9"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  fill="currentColor"
                  fillOpacity="0.14"
                />
                <path
                  d="M23 28V22H29"
                  stroke="#fbbf24"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="13.5" cy="12" r="4.5" stroke="#fbbf24" strokeWidth="2" />
                <path
                  d="M8.5 19.5C11.2 17 15.8 17 18.5 19.5"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <span className="text-[11px] sm:text-xs font-semibold text-emerald-300">
              متاح الآن · ٦ وحدات
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-base sm:text-xl font-bold text-white">
              الرياضيات
            </h2>
            <p className="text-[11.5px] sm:text-sm leading-relaxed text-slate-300">
              من قصة الأعداد والجذور إلى الدوال واللوغاريتمات والمثلثات وبوابة التفاضل.
            </p>
          </div>
        </button>

        {/* Left Card: Physics (Coming Soon) */}
        <div
          aria-disabled="true"
          className="flex h-full flex-col items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/80 p-4 sm:p-6 text-center text-slate-200 opacity-85 shadow-sm cursor-not-allowed"
        >
          <div className="flex flex-col items-center gap-2.5">
            <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl border border-slate-700/80 bg-slate-800/80 text-amber-300">
              {/* Appealing Physics / Atom Icon */}
              <svg
                viewBox="0 0 36 36"
                fill="none"
                aria-hidden="true"
                className="h-7 w-7 sm:h-8 sm:w-8"
              >
                <ellipse
                  cx="18"
                  cy="18"
                  rx="12.5"
                  ry="5"
                  transform="rotate(35 18 18)"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <ellipse
                  cx="18"
                  cy="18"
                  rx="12.5"
                  ry="5"
                  transform="rotate(-35 18 18)"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <ellipse
                  cx="18"
                  cy="18"
                  rx="12.5"
                  ry="5"
                  transform="rotate(90 18 18)"
                  stroke="#94a3b8"
                  strokeWidth="1.7"
                  strokeOpacity="0.8"
                />
                <circle cx="18" cy="18" r="2.7" fill="currentColor" />
              </svg>
            </div>

            <span className="text-[11px] sm:text-xs font-semibold text-amber-300">
              قريباً
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-base sm:text-xl font-bold text-slate-100">
              الفيزياء
            </h2>
            <p className="text-[11.5px] sm:text-sm leading-relaxed text-slate-400">
              الحركة والقوى والكهرباء بأسلوب بصري هندسي — يجري تجهيزها قريباً.
            </p>
          </div>
        </div>
      </div>

      {/* Step B: Notation Choice + Path Selection after clicking Math */}
      {selectedSubject === 'math' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-8">
          {/* Notation Switcher */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900">
              أولاً: اختر لغة الأرقام والرموز الرياضية
            </h2>
            <p className="text-sm text-slate-600">
              بما أن المدارس العربية تختلف عن محاضرات الجامعة، اختر الطريقة التي تفضل رؤية المعادلات بها (ويمكنك تغييرها في أي وقت):
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onUpdateNotation('EN')}
                className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-4 py-3 text-right transition-colors ${
                  user.notation === 'EN'
                    ? 'border-blue-700 bg-blue-50 text-blue-950'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <span className="font-math text-sm font-bold" dir="ltr">
                  x, y, sin, log · 1, 2, 3
                </span>
                <span className="mt-1 text-xs text-slate-600">
                  الرموز والأرقام الإنجليزية (ننصح بها لطلاب الهندسة والتقنية)
                </span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateNotation('AR')}
                className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-4 py-3 text-right transition-colors ${
                  user.notation === 'AR'
                    ? 'border-blue-700 bg-blue-50 text-blue-950'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <span className="font-math text-sm font-bold">
                  س، ص، جا، لو · ١، ٢، ٣
                </span>
                <span className="mt-1 text-xs text-slate-600">
                  الرموز والأرقام العربية (للفهم السريع بلغة المدرسة)
                </span>
              </button>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Start Path */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900">
              ثانياً: كيف تحب أن تبدأ؟
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={onStartFromZero}
                className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-right hover:border-blue-600 hover:bg-blue-50/40 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                    <Compass className="h-5 w-5 text-emerald-700" />
                    <span>البدء من الصفر</span>
                  </div>
                  <p className="text-sm text-slate-600">
                    ادخل مباشرة إلى خريطة المستويات لتكتشف قصة الأعداد من البداية بأسلوب ممتع.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                  افتح المستويات الآن <ArrowLeft className="h-3.5 w-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={onStartQuickTest}
                className="flex flex-col items-start justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/50 p-5 text-right hover:border-blue-700 hover:bg-blue-50 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                    <Zap className="h-5 w-5 text-blue-700" />
                    <span>اختبار سريع (١٤ سؤالاً)</span>
                  </div>
                  <p className="text-sm text-slate-600">
                    سؤال واحد من كل درس في الفهرس؛ يحدد نتيجتك من ١٠٠ والمستويات التي تحتاج تعزيزاً فقط.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700">
                  ابدأ الاختبار السريع <ArrowLeft className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
