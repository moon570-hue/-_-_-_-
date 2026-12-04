import { useState } from 'react';
import { ArrowLeft, Calculator, Compass, FlaskConical, Zap } from 'lucide-react';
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

      {/* Step A: Subject cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setSelectedSubject('math')}
          className={`flex flex-col items-start gap-3 rounded-2xl border p-6 text-right transition-colors ${
            selectedSubject === 'math'
              ? 'border-blue-700 bg-blue-50/40'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex w-full items-center justify-between">
            <Calculator className="h-6 w-6 text-blue-700" />
            <span className="text-xs font-semibold text-emerald-700">متاح الآن · ٦ وحدات</span>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">الرياضيات</h2>
            <p className="mt-1 text-sm text-slate-600">
              من قصة الأعداد والجذور إلى الدوال واللوغاريتمات والمثلثات وبوابة التفاضل.
            </p>
          </div>
        </button>

        <div
          aria-disabled="true"
          className="flex flex-col items-start gap-3 rounded-2xl border border-slate-200 bg-slate-100/70 p-6 text-right opacity-80"
        >
          <div className="flex w-full items-center justify-between">
            <FlaskConical className="h-6 w-6 text-slate-500" />
            <span className="text-xs font-semibold text-amber-700">قريباً</span>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-slate-700">الفيزياء</h2>
            <p className="mt-1 text-sm text-slate-500">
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
