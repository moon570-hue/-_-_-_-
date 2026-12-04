import { ArrowLeft, ArrowRight, LogOut } from 'lucide-react';
import type { AppScreen, UserProfile } from '../types';
import { formatMathText } from '../utils/notation';

interface TopBarProps {
  currentScreen: AppScreen;
  user: UserProfile | null;
  completedCount: number;
  totalLessons: number;
  savedAnchorsCount: number;
  hasTestResults: boolean;
  canAccessLessons: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  showForwardOnOnboarding?: boolean;
  onNavigate: (screen: AppScreen) => void;
  onBack: () => void;
  onForward: () => void;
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
  canGoBack,
  canGoForward,
  showForwardOnOnboarding = false,
  onNavigate,
  onBack,
  onForward,
  onRequestExit,
}: TopBarProps) {
  const showControls = user !== null && currentScreen !== 'onboarding';
  const isTestActive = currentScreen === 'quick-test';
  const backDisabled = isTestActive || !canGoBack;
  const forwardDisabled = isTestActive || !canGoForward;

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
          disabled={isTestActive}
          onClick={() => {
            if (!isTestActive) {
              onNavigate(user && canAccessLessons ? 'index' : 'onboarding');
            }
          }}
          className={`font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 transition-colors ${
            isTestActive ? 'opacity-70 cursor-not-allowed' : 'hover:text-blue-700 cursor-pointer'
          }`}
        >
          مسار
        </button>

        {/* Zone 2: Compact sequentially locked step navigation */}
        <nav
          className="flex min-w-0 items-center gap-1 sm:gap-1.5 overflow-x-auto"
          aria-label="خطوات المسار"
        >
          {steps.map((step) => {
            const stepDisabled = !step.unlocked || isTestActive;
            return (
              <button
                key={step.id}
                type="button"
                disabled={stepDisabled}
                aria-current={step.active ? 'step' : undefined}
                onClick={() => {
                  if (!stepDisabled) {
                    onNavigate(step.target);
                  }
                }}
                className={`min-h-[34px] sm:min-h-[36px] rounded-lg px-2 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs whitespace-nowrap shrink-0 transition-colors ${
                  step.active
                    ? isTestActive
                      ? 'bg-blue-700 text-white font-bold shadow-xs cursor-not-allowed'
                      : 'bg-blue-700 text-white font-bold shadow-xs'
                    : !stepDisabled
                      ? 'text-slate-700 font-medium hover:bg-slate-100 hover:text-slate-900 cursor-pointer'
                      : 'text-slate-400 font-medium cursor-not-allowed opacity-60'
                }`}
              >
                {step.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Secondary Controls & Directional Step Arrows */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {showControls && user && canAccessLessons && (
            <>
              <button
                type="button"
                disabled={isTestActive}
                onClick={() => {
                  if (!isTestActive) {
                    onNavigate('anchor-vault');
                  }
                }}
                className={`hidden md:inline-flex min-h-[36px] items-center rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isTestActive
                    ? 'border-slate-200 bg-slate-50 text-slate-400 opacity-60 cursor-not-allowed'
                    : currentScreen === 'anchor-vault'
                      ? 'border-blue-700 bg-blue-50 text-blue-800 cursor-pointer'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-blue-700 cursor-pointer'
                }`}
              >
                خزنة المرسّخات ({formatMathText(String(savedAnchorsCount), user.notation)})
              </button>
              <span className="hidden lg:inline-block text-xs text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                {formatMathText(`${completedCount}/${totalLessons}`, user.notation)}
              </span>
            </>
          )}

          {currentScreen === 'onboarding' ? (
            <div className="flex items-center gap-1.5 shrink-0">
              {onRequestExit && (
                <button
                  type="button"
                  onClick={onRequestExit}
                  className="inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label="تسجيل الخروج"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>تسجيل الخروج</span>
                </button>
              )}
              {showForwardOnOnboarding && (
                <button
                  type="button"
                  disabled={forwardDisabled}
                  onClick={() => {
                    if (!forwardDisabled) {
                      onForward();
                    }
                  }}
                  className={`inline-flex h-[34px] w-[34px] sm:h-[36px] sm:w-[36px] items-center justify-center rounded-lg border transition-colors shrink-0 ${
                    forwardDisabled
                      ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 cursor-pointer'
                  }`}
                  aria-label="الخطوة التالية"
                  title="الخطوة التالية"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1" role="group" aria-label="التنقل بين الخطوات">
              <button
                type="button"
                disabled={backDisabled}
                onClick={() => {
                  if (!backDisabled) {
                    onBack();
                  }
                }}
                className={`inline-flex h-[34px] w-[34px] sm:h-[36px] sm:w-[36px] items-center justify-center rounded-lg border transition-colors shrink-0 ${
                  backDisabled
                    ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 cursor-pointer'
                }`}
                aria-label="الخطوة السابقة"
                title="الخطوة السابقة"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={forwardDisabled}
                onClick={() => {
                  if (!forwardDisabled) {
                    onForward();
                  }
                }}
                className={`inline-flex h-[34px] w-[34px] sm:h-[36px] sm:w-[36px] items-center justify-center rounded-lg border transition-colors shrink-0 ${
                  forwardDisabled
                    ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 cursor-pointer'
                }`}
                aria-label="الخطوة التالية"
                title="الخطوة التالية"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
