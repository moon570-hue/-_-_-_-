import type { AppScreen, UserProfile } from '../types';
import { toArabicDigits } from '../utils/notation';

interface TopBarProps {
  currentScreen: AppScreen;
  user: UserProfile | null;
  completedCount: number;
  totalLessons: number;
  savedAnchorsCount: number;
  onNavigate: (screen: AppScreen) => void;
  onToggleNotation: () => void;
}

export function TopBar({
  currentScreen,
  user,
  completedCount,
  totalLessons,
  savedAnchorsCount,
  onNavigate,
  onToggleNotation,
}: TopBarProps) {
  const showNav = user !== null && currentScreen !== 'onboarding';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-4 md:gap-8 px-3 py-3 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate(user ? 'index' : 'onboarding')}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors"
        >
          جسر الرياضيات
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        {showNav ? (
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600" aria-label="التنقل الرئيسي">
            <button
              type="button"
              onClick={() => onNavigate('index')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                currentScreen === 'index' ? 'text-blue-700 font-semibold underline underline-offset-8' : ''
              }`}
            >
              الفهرس والمستويات
            </button>
            <button
              type="button"
              onClick={() => onNavigate('anchor-vault')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                currentScreen === 'anchor-vault' ? 'text-blue-700 font-semibold underline underline-offset-8' : ''
              }`}
            >
              خزنة المرسّخات ({toArabicDigits(String(savedAnchorsCount))})
            </button>
            <button
              type="button"
              onClick={() => onNavigate('subject')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                currentScreen === 'subject' ? 'text-blue-700 font-semibold underline underline-offset-8' : ''
              }`}
            >
              إعداد المسار
            </button>
            <span className="text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
              {toArabicDigits(String(completedCount))}/{toArabicDigits(String(totalLessons))} منجز
            </span>
          </nav>
        ) : (
          <div className="hidden md:block text-sm text-slate-500 whitespace-nowrap shrink-0">
            تأسيس رياضيات الهندسة والتقنية
          </div>
        )}

        {/* Zone 3: Action controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {showNav && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('onboarding')}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                تعديل البيانات
              </button>
              <button
                type="button"
                onClick={onToggleNotation}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                aria-label="تبديل لغة الرموز الرياضية"
              >
                {user.notation === 'EN' ? 'الرموز: x, y · 1, 2' : 'الرموز: س، ص · ١، ٢'}
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
