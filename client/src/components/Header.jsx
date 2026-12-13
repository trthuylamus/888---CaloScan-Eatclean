import React from 'react';
import { Settings, RotateCcw, Sun, Moon } from 'lucide-react';

export default function Header({
  onOpenSettings,
  hasCustomKeys,
  onReset,
  hasResults,
  theme,
  onToggleTheme,
}) {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-page)]/90 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between px-6 sm:px-8">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-[8px] text-left transition-opacity duration-150 hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="text-[var(--accent-text)]"
          >
            <rect
              x="2"
              y="3"
              width="16"
              height="14"
              rx="3"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <line x1="2" y1="9" x2="18" y2="9" stroke="currentColor" strokeWidth="1.5" />
            <line x1="10" y1="9" x2="10" y2="17" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span className="text-[16px] font-semibold leading-none text-[var(--text-primary)]">
            CaloScan
          </span>
          <span className="text-[16px] font-normal leading-none text-[var(--text-secondary)]">
            EatClean
          </span>
        </button>

        <div className="flex items-center gap-2">
          {hasResults && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <RotateCcw size={16} strokeWidth={1.5} className="text-[var(--text-secondary)]" />
              <span>Quét thực đơn khác</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
            title={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ tối'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {theme === 'dark' ? (
              <Sun size={16} strokeWidth={1.5} />
            ) : (
              <Moon size={16} strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Cài đặt kết nối"
            title="Cài đặt kết nối"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Settings size={16} strokeWidth={1.5} />
            {hasCustomKeys && (
              <span
                className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
