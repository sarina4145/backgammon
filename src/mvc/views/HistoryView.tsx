import React, { useEffect } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';

interface HistoryViewProps {
  open: boolean;
  onClose: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#120b08]"
      role="dialog"
      aria-modal="true"
      aria-label="تاریخچه و حکمت تخته نرد کهن ایرانی"
    >
      {/* Top return bar matching carved Persian walnut aesthetic */}
      <header className="shrink-0 flex items-center justify-between px-4 sm:px-6 py-3 bg-[#1e110a] border-b border-[#c89b3c]/40 shadow-md">
        <div className="flex items-center gap-2.5 text-[#f0cf85]">
          <BookOpen className="w-5 h-5 text-[#d4a853]" />
          <span className="font-persian-display text-lg sm:text-xl font-bold">
            تاریخچه و حکمت تخته نرد کهن ایرانی
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-b from-[#a87729] to-[#835818] hover:from-[#bc8731] hover:to-[#94641d] border border-[#e5be67]/45 text-[#fff7e5] text-xs sm:text-sm font-semibold transition-all cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت به بازی تخته نرد</span>
        </button>
      </header>

      {/* Embedded user-provided History & Wisdom sub-application */}
      <iframe
        src="/history/index.html"
        title="آموزش و حکمت تخته نرد کهن ایرانی"
        className="w-full flex-1 border-0 bg-[#120b08]"
      />
    </div>
  );
};
