import { useState } from 'react';
import { ArrowLeft, Compass, Lock, Zap } from 'lucide-react';
import type { NotationMode, UserProfile } from '../types';
import { QUICK_TEST_14_QUESTIONS } from '../data/unitsData';
import { toArabicDigits } from '../utils/notation';

interface SubjectAndPathScreenProps {
  user: UserProfile;
  selectedSubject?: 'math' | null;
  quickTestLocked?: boolean;
  onSelectSubject?: (subject: 'math') => void;
  onUpdateNotation: (mode: NotationMode) => void;
  onStartFromZero: () => void;
  onStartQuickTest: () => void;
}

export function SubjectAndPathScreen({
  user,
  selectedSubject: controlledSubject,
  quickTestLocked = false,
  onSelectSubject,
  onUpdateNotation,
  onStartFromZero,
  onStartQuickTest,
}: SubjectAndPathScreenProps) {
  const [internalSubject, setInternalSubject] = useState<'math' | null>('math');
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

      {/* Core Subject Cards (clean light-card UI style; RTL: Math on right, Physics on left) */}
      <div dir="rtl" className="grid grid-cols-2 gap-3 sm:gap-5 items-stretch">
        {/* Right Card: Mathematics */}
        <button
          type="button"
          onClick={() => setSelectedSubject('math')}
          aria-pressed={selectedSubject === 'math'}
          className={`group relative flex h-full flex-col items-center justify-between gap-3 rounded-2xl border p-4 sm:p-6 text-center transition-all cursor-pointer ${
            selectedSubject === 'math'
              ? 'border-blue-600 bg-blue-50/75 text-slate-900 ring-1 ring-blue-600/25 shadow-xs'
              : 'border-slate-200 bg-white text-slate-900 hover:border-blue-300 hover:bg-slate-50/70 shadow-xs'
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute top-3.5 left-3.5 sm:top-4 sm:left-4 flex h-4 w-4 items-center justify-center rounded-full border transition-colors ${
              selectedSubject === 'math'
                ? 'border-blue-600 bg-blue-600'
                : 'border-slate-300 bg-white group-hover:border-slate-400'
            }`}
          >
            {selectedSubject === 'math' && (
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
            )}
          </span>

          <div className="flex flex-col items-center gap-2.5">
            <div
              className={`flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl border transition-colors ${
                selectedSubject === 'math'
                  ? 'border-blue-200 bg-white text-blue-700 shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-blue-700 group-hover:border-blue-200'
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
                  fillOpacity="0.1"
                />
                <path
                  d="M23 28V22H29"
                  stroke="#d97706"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="13.5" cy="12" r="4.5" stroke="#d97706" strokeWidth="2" />
                <path
                  d="M8.5 19.5C11.2 17 15.8 17 18.5 19.5"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <span className="text-[11px] sm:text-xs font-semibold text-emerald-700">
              متاح الآن · ٦ وحدات
            </span>
          </div>

          <div className="space-y-1.5">
            <h2
              className={`font-display text-base sm:text-xl font-bold ${
                selectedSubject === 'math' ? 'text-blue-950' : 'text-slate-900'
              }`}
            >
              الرياضيات
            </h2>
            <p
              className={`text-[11.5px] sm:text-sm leading-relaxed ${
                selectedSubject === 'math' ? 'text-blue-900/80' : 'text-slate-600'
              }`}
            >
              من قصة الأعداد والجذور إلى الدوال واللوغاريتمات والمثلثات وبوابة التفاضل.
            </p>
          </div>
        </button>

        {/* Left Card: Physics (Coming Soon) */}
        <div
          aria-disabled="true"
          className="flex h-full flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/85 p-4 sm:p-6 text-center text-slate-500 opacity-85 shadow-xs cursor-not-allowed"
        >
          <div className="flex flex-col items-center gap-2.5">
            <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white/85 text-slate-400">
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
                  stroke="#cbd5e1"
                  strokeWidth="1.7"
                />
                <circle cx="18" cy="18" r="2.7" fill="currentColor" />
              </svg>
            </div>

            <span className="text-[11px] sm:text-xs font-semibold text-amber-700">
              قريباً
            </span>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-base sm:text-xl font-bold text-slate-700">
              الفيزياء
            </h2>
            <p className="text-[11.5px] sm:text-sm leading-relaxed text-slate-500">
              الحركة والقوى والكهرباء بأسلوب بصري هندسي — يجري تجهيزها قريباً.
            </p>
          </div>
        </div>
      </div>

      {/* Step B: Notation Choice First + Starting Path Selection */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-8 shadow-xs">
        {/* Notation Switcher */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-bold text-slate-900">
              أولاً: اختر لغة الأرقام والرموز الرياضية
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              بما أن المدارس العربية تختلف عن محاضرات الجامعة، اختر الطريقة التي تفضل رؤية المعادلات بها (ويمكنك تغييرها في أي وقت):
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 items-stretch">
            <button
              type="button"
              aria-pressed={user.notation === 'EN'}
              onClick={() => onUpdateNotation('EN')}
              className={`group flex h-full w-full flex-col justify-start gap-2.5 rounded-xl border p-4 sm:p-5 text-right transition-all cursor-pointer ${
                user.notation === 'EN'
                  ? 'border-blue-600 bg-blue-50/80 text-blue-950 ring-1 ring-blue-600/25 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/70'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-3">
                <span
                  className={`font-math text-sm font-bold leading-6 min-h-6 flex items-center ${
                    user.notation === 'EN' ? 'text-blue-950' : 'text-slate-900'
                  }`}
                  dir="ltr"
                >
                  x, y, sin, log · 1, 2, 3
                </span>
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    user.notation === 'EN'
                      ? 'border-blue-600 bg-blue-600'
                      : 'border-slate-300 bg-white group-hover:border-slate-400'
                  }`}
                >
                  {user.notation === 'EN' && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </span>
              </div>
              <span
                className={`text-xs leading-relaxed ${
                  user.notation === 'EN' ? 'text-blue-900/80' : 'text-slate-600'
                }`}
              >
                الرموز والأرقام الإنجليزية (ننصح بها لطلاب الهندسة والتقنية)
              </span>
            </button>

            <button
              type="button"
              aria-pressed={user.notation === 'AR'}
              onClick={() => onUpdateNotation('AR')}
              className={`group flex h-full w-full flex-col justify-start gap-2.5 rounded-xl border p-4 sm:p-5 text-right transition-all cursor-pointer ${
                user.notation === 'AR'
                  ? 'border-blue-600 bg-blue-50/80 text-blue-950 ring-1 ring-blue-600/25 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/70'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-3">
                <span
                  className={`font-math text-sm font-bold leading-6 min-h-6 flex items-center ${
                    user.notation === 'AR' ? 'text-blue-950' : 'text-slate-900'
                  }`}
                >
                  س، ص، جا، لو · ١، ٢، ٣
                </span>
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    user.notation === 'AR'
                      ? 'border-blue-600 bg-blue-600'
                      : 'border-slate-300 bg-white group-hover:border-slate-400'
                  }`}
                >
                  {user.notation === 'AR' && (
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </span>
              </div>
              <span
                className={`text-xs leading-relaxed ${
                  user.notation === 'AR' ? 'text-blue-900/80' : 'text-slate-600'
                }`}
              >
                الرموز والأرقام العربية (للفهم السريع بلغة المدرسة)
              </span>
            </button>
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* Start Path */}
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            ثانياً: كيف تحب أن تبدأ؟
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-stretch">
            <button
              type="button"
              onClick={onStartFromZero}
              className="flex h-full flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-right hover:border-blue-600 hover:bg-blue-50/40 transition-colors cursor-pointer"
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
              disabled={quickTestLocked}
              aria-disabled={quickTestLocked}
              onClick={() => {
                if (!quickTestLocked) {
                  onStartQuickTest();
                }
              }}
              className={`flex h-full flex-col items-start justify-between gap-4 rounded-xl border p-5 text-right transition-colors ${
                quickTestLocked
                  ? 'border-slate-200 bg-slate-100/80 text-slate-400 cursor-not-allowed opacity-75'
                  : 'border-blue-200 bg-blue-50/50 hover:border-blue-700 hover:bg-blue-50 cursor-pointer'
              }`}
            >
              <div className="space-y-1.5">
                <div
                  className={`flex items-center gap-2 font-display text-base font-bold ${
                    quickTestLocked ? 'text-slate-600' : 'text-slate-900'
                  }`}
                >
                  {quickTestLocked ? (
                    <Lock className="h-5 w-5 text-slate-400" aria-hidden="true" />
                  ) : (
                    <Zap className="h-5 w-5 text-blue-700" aria-hidden="true" />
                  )}
                  <span>اختبار سريع ({toArabicDigits(String(QUICK_TEST_14_QUESTIONS.length))} سؤالاً)</span>
                </div>
                <p className={`text-sm ${quickTestLocked ? 'text-slate-500' : 'text-slate-600'}`}>
                  {quickTestLocked
                    ? 'تم اعتماد نتيجة التقييم وتحديد مستواك؛ يمكنك تغيير لغة الرموز أو متابعة الدروس مباشرة.'
                    : 'سؤال واحد من كل درس في الفهرس؛ يحدد نتيجتك من ١٠٠ والمستويات التي تحتاج تعزيزاً فقط.'}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                  quickTestLocked ? 'text-slate-500' : 'text-blue-700'
                }`}
              >
                {quickTestLocked ? (
                  <>
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>إعادة الاختبار متوقفة</span>
                  </>
                ) : (
                  <>
                    <span>ابدأ الاختبار السريع</span>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </>
                )}
              </span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
