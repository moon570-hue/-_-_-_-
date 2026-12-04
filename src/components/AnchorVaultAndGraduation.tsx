import { ArrowRight, Award, BookmarkCheck } from 'lucide-react';
import type { LessonData, UserProfile } from '../types';
import { formatMathText } from '../utils/notation';
import { VisualAnchorGraphic } from './VisualAnchorGraphic';

interface AnchorVaultScreenProps {
  user: UserProfile;
  lessons: LessonData[];
  savedAnchorLessonIds: number[];
  onBackToIndex: () => void;
}

export function AnchorVaultScreen({
  user,
  lessons,
  savedAnchorLessonIds,
  onBackToIndex,
}: AnchorVaultScreenProps) {
  const notation = user.notation;
  const savedLessons = lessons.filter((l) => savedAnchorLessonIds.includes(l.id));

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-blue-700">ملخص ليلة الامتحان · {user.name}</p>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            خزنة المرسّخات البصرية ({formatMathText(`${savedLessons.length} / ${lessons.length}`, notation)})
          </h1>
        </div>

        <button
          type="button"
          onClick={onBackToIndex}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <ArrowRight className="h-4 w-4" />
          <span>العودة للفهرس</span>
        </button>
      </div>

      {savedLessons.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3">
          <BookmarkCheck className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="font-display text-lg font-bold text-slate-900">الخزنة فارغة حالياً</h2>
          <p className="mx-auto max-w-md text-sm text-slate-600">
            كل درس تكمله أو تجتاز اختباره يحفظ مرسّخه البصري هنا تلقائياً لتراجعه في دقيقة واحدة ليلة الامتحان.
          </p>
          <button
            type="button"
            onClick={onBackToIndex}
            className="min-h-[42px] rounded-xl bg-blue-700 px-5 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            ابدأ أول درس الآن
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {savedLessons.map((lesson) => (
            <article key={lesson.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div>
                <div className="text-xs font-semibold text-blue-700">الدرس {formatMathText(String(lesson.id), notation)}</div>
                <h2 className="font-display text-lg font-bold text-slate-900">{formatMathText(lesson.visualAnchor.title, notation)}</h2>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {formatMathText(lesson.visualAnchor.mnemonicPhrase, notation)}
                </p>
              </div>
              <VisualAnchorGraphic type={lesson.visualAnchor.visualType} notation={notation} />
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

interface GraduationScreenProps {
  user: UserProfile;
  onOpenVault: () => void;
  onBackToIndex: () => void;
}

export function GraduationScreen({ user, onOpenVault, onBackToIndex }: GraduationScreenProps) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <section className="rounded-2xl border border-emerald-200 bg-white p-8 sm:p-10 text-center space-y-6">
        <Award className="mx-auto h-14 w-14 text-emerald-700" />
        <div className="space-y-2">
          <p className="text-xs font-bold text-emerald-700">مبروك إتمام رحلة التأسيس</p>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            أحسنت يا {user.name}! أساسياتك جاهزة الآن لتخصص {user.major}
          </h1>
          <p className="text-sm text-slate-600">
            حققت هدفك: <strong className="text-slate-900">{user.goal}</strong>. سيبقى هذا التطبيق مرجعك السريع طوال سنتك الجامعية الأولى.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenVault}
            className="min-h-[44px] rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
          >
            افتح خزنة المرسّخات البصرية
          </button>
          <button
            type="button"
            onClick={onBackToIndex}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            استعرض الفهرس والتمارين
          </button>
        </div>
      </section>
    </main>
  );
}
