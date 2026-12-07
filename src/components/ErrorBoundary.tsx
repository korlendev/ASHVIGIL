import { Component, type ErrorInfo, type ReactNode } from 'react';
import { TRANSLATIONS } from '../game/i18n';
import { clearRunSave, readRunSaveSummary } from '../game/runSave';
import type { Language } from '../game/types';

const LANG_STORAGE_KEY = 'pixel_swarm_language';
const RESTORE_PENDING_KEY = 'ashvigil_restore_pending';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

function readSafeLanguage(): Language {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'vi';
  } catch {
    return 'vi';
  }
}

function hasSavedRunForRecovery(): boolean {
  try {
    return readRunSaveSummary() !== null;
  } catch {
    return false;
  }
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[Ashvigil ErrorBoundary]', error, info.componentStack);
  }

  private handleContinueLastSave = () => {
    try {
      // Leave RESTORE_PENDING_KEY intact if the crash happened during restore so App clears the bad save instead of looping.
      window.location.reload();
    } catch {
      window.location.href = window.location.pathname;
    }
  };

  private handleReturnToMenu = () => {
    try {
      clearRunSave();
      localStorage.removeItem(RESTORE_PENDING_KEY);
    } catch {
      // Ignore storage errors
    }
    try {
      window.location.reload();
    } catch {
      window.location.href = window.location.pathname;
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const t = TRANSLATIONS[readSafeLanguage()];
    const canContinue = hasSavedRunForRecovery();

    return (
      <div
        data-testid="crash-recovery-screen"
        className="fixed inset-0 z-[100] bg-[#070a10] flex items-center justify-center p-4 safe-modal-pad-lg"
        role="alertdialog"
        aria-modal="true"
        aria-label={t.crashRecoverTitle}
      >
        <div className="forge-panel-gold rivets max-w-md w-full p-5 sm:p-6 flex flex-col gap-4 text-center">
          <h1 className="font-pixel text-base sm:text-lg text-[#ffcb57] hud-text-stroke tracking-wide">
            {t.crashRecoverTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#e2e8f0] leading-relaxed">
            {t.crashRecoverBody}
          </p>
          <div className="flex flex-col gap-2.5 pt-1">
            {canContinue && (
              <button
                type="button"
                data-testid="crash-recover-continue-btn"
                onClick={this.handleContinueLastSave}
                className="btn-forge-start glass-hover w-full min-h-[44px] px-4 py-2.5 font-pixel text-xs sm:text-sm cursor-pointer"
              >
                {t.crashRecoverButton}
              </button>
            )}
            <button
              type="button"
              data-testid="crash-recover-menu-btn"
              onClick={this.handleReturnToMenu}
              className="btn-iron-nav glass-hover w-full min-h-[44px] px-4 py-2.5 font-pixel text-xs sm:text-sm cursor-pointer"
            >
              {t.crashRecoverMenu}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
