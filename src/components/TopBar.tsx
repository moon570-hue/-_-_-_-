import { LogOut } from 'lucide-react';
import type { AppScreen, UserProfile } from '../types';
import { toArabicDigits } from '../utils/notation';

interface TopBarProps {
  currentScreen: AppScreen;
  user: UserProfile | null;
  completedCount: number;
  totalLessons: number;
  savedAnchorsCount: number;
  hasTestResults: boolean;
  canAccessLessons: boolean;
  onNavigate: (screen: AppScreen) => void;
  onToggleNotation: () => void;
  onRequestExit?: () => void;
}

export function TopBar({
  currentScreen,
  user,
  completedCount,
  totalLessons,
  savedAnchorsCount,
  hasTestResults,
  canAccessLessons,
  onNavigate,
  onToggleNotation,
  onRequestExit,
}: TopBarProps) {
  const showControls = user !== null && currentScreen !== 'onboarding';

  const steps: {
    id: string;
    label: string;
    target: AppScreen;
    unlocked: boolean;
    active: boolean;
  }[] = [
    {
      id: 'onboarding',
      label: 'البيانات',
      target: 'onboarding',
      unlocked: true,
      active: currentScreen === 'onboarding',
    },
    {
      id: 'subject',
      label: 'المادة والاختبار',
      target: 'subject',
      unlocked: user !== null,
      active: currentScreen === 'subject' || currentScreen === 'quick-test',
    },
    {
      id: 'test-results',
      label: 'النتيجة',
      target: 'test-results',
      unlocked: user !== null && hasTestResults,
      active: currentScreen === 'test-results',
    },
    {
      id: 'index',
      label: 'الدروس',
      target: 'index',
      unlocked: user !== null && canAccessLessons,
      active:
        currentScreen === 'index' ||
        currentScreen === 'lesson' ||
        currentScreen === 'unit-workshop' ||
        currentScreen === 'anchor-vault' ||
        currentScreen === 'graduation',
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-4 px-3 py-2.5 sm:px-6 sm:py-3">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => onNavigate(user && canAccessLessons ? 'index' : 'onboarding')}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors cursor-pointer"
        >
          مسار
        </button>

        {/* Zone 2: Compact sequentially locked step navigation */}
        <nav
          className="flex min-w-0 items-center gap-1 sm:gap-1.5 overflow-x-auto"
          aria-label="خطوات المسار"
        >
          {steps.map((step) => (
            <button
              key={step.id}
              type="button"
              disabled={!step.unlocked}
              aria-current={step.active ? 'step' : undefined}
              onClick={() => {
                if (step.unlocked) {
                  onNavigate(step.target);
                }
              }}
              className={`min-h-[34px] sm:min-h-[36px] rounded-lg px-2 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs whitespace-nowrap shrink-0 transition-colors ${
                step.active
                  ? 'bg-blue-700 text-white font-bold shadow-xs'
                  : step.unlocked
                    ? 'text-slate-700 font-medium hover:bg-slate-100 hover:text-slate-900 cursor-pointer'
                    : 'text-slate-400 font-medium cursor-not-allowed opacity-70'
              }`}
            >
              {step.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Secondary Controls (shown after onboarding) */}
        {showControls && (
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {canAccessLessons && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('anchor-vault')}
                  className={`hidden md:inline-flex min-h-[36px] items-center rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    currentScreen === 'anchor-vault'
                      ? 'border-blue-700 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-blue-700'
                  }`}
                >
                  خزنة المرسّخات ({toArabicDigits(String(savedAnchorsCount))})
                </button>
                <span className="hidden lg:inline-block text-xs text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                  {toArabicDigits(String(completedCount))}/{toArabicDigits(String(totalLessons))}
                </span>
              </>
            )}
            <button
              type="button"
              onClick={onToggleNotation}
              className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="تبديل لغة الرموز الرياضية"
            >
              {user.notation === 'EN' ? 'الرموز: x, y · 1, 2' : 'الرموز: س، ص · ١، ٢'}
            </button>
          </div>
        )}

        {currentScreen === 'onboarding' && onRequestExit && (
          <button
            type="button"
            onClick={onRequestExit}
            className="inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="خروج من المسار"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>خروج</span>
          </button>
        )}
      </div>
    </header>
  );
}
