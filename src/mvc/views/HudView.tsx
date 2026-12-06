import React from 'react';
import { ChevronDown, ChevronUp, Eye, Home, Volume2, VolumeX } from 'lucide-react';
import { PlayerColor, WHITE, toPersianDigits } from '../models/BackgammonModel';
import { AntiqueDieView } from './AntiqueDieView';

interface HudViewProps {
  turn: PlayerColor;
  turnLabel: string;
  whiteScore: number;
  blackScore: number;
  movesRemaining: number[];
  rollDisabled: boolean;
  hudCollapsed: boolean;
  angledView: boolean;
  muted: boolean;
  messageText: string | null;
  botLogText: string | null;
  onRoll: () => void;
  onToggleCollapse: () => void;
  onToggleAngledView: () => void;
  onToggleMute: () => void;
  onReturnToMenu: () => void;
}

export const HudView: React.FC<HudViewProps> = ({
  turn,
  turnLabel,
  whiteScore,
  blackScore,
  movesRemaining,
  rollDisabled,
  hudCollapsed,
  angledView,
  muted,
  messageText,
  botLogText,
  onRoll,
  onToggleCollapse,
  onToggleAngledView,
  onToggleMute,
  onReturnToMenu,
}) => {
  const die1Val = movesRemaining.length > 0 ? movesRemaining[0] || null : null;
  const die2Val = movesRemaining.length > 0 ? movesRemaining[1] || null : null;

  return (
    <div
      id="ui-layer"
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5"
    >
      {/* Top HUD Row */}
      <div className="flex items-center justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-4 px-4 py-2 rounded-xl bg-[#1f120b]/92 border border-[#c89b3c]/35 shadow-[0_6px_20px_rgba(0,0,0,0.55)] text-xs sm:text-sm tabular-nums">
          <div className="flex items-center gap-2">
            <span
              className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#f5ead0] to-[#bfa472] border border-[#8f6a33] shrink-0"
              aria-hidden="true"
            />
            <span className="text-[#e6d5b5] whitespace-nowrap">
              سفید: <strong className="text-[#f5e7c8]">{toPersianDigits(whiteScore)}</strong>
            </span>
          </div>
          <span className="text-[#c89b3c]/40" aria-hidden="true">
            ·
          </span>
          <div className="flex items-center gap-2">
            <span
              className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#3a251b] to-[#140b07] border border-[#c89b3c]/50 shrink-0"
              aria-hidden="true"
            />
            <span className="text-[#e6d5b5] whitespace-nowrap">
              سیاه: <strong className="text-[#f5e7c8]">{toPersianDigits(blackScore)}</strong>
            </span>
          </div>
        </div>

        <div
          id="turn-box"
          className={`px-5 py-2 rounded-xl border shadow-[0_6px_20px_rgba(0,0,0,0.55)] font-persian-display text-base sm:text-lg font-bold whitespace-nowrap transition-colors duration-200 ${
            turn === WHITE
              ? 'bg-[#efe1c2] text-[#26150a] border-[#b88635]'
              : 'bg-[#21130b] text-[#f0cf85] border-[#c89b3c]/60'
          }`}
        >
          {turnLabel}
        </div>

        <div className="hidden sm:block w-36" aria-hidden="true" />
      </div>

      {/* Center Notification Banner */}
      {messageText && (
        <div
          id="message-box"
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 px-8 py-4 rounded-2xl bg-[#1d1009]/95 border border-[#d4a853]/70 text-[#f5e7c8] font-persian-display text-xl sm:text-2xl font-bold shadow-[0_18px_48px_rgba(0,0,0,0.85)] text-center whitespace-nowrap"
        >
          {messageText}
        </div>
      )}

      {/* Bottom Collapsible Control Dock */}
      <div className="flex flex-col items-center gap-2">
        {botLogText && !hudCollapsed && (
          <div
            id="bot-log"
            className="px-4 py-1.5 rounded-lg bg-[#1d1009]/90 border border-[#c89b3c]/30 text-xs sm:text-sm text-[#e5be67] shadow-md"
          >
            {botLogText}
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#22130b]/95 border border-b-0 border-[#c89b3c]/35 text-[11px] text-[#cbb48d] hover:text-[#f0cf85] transition-colors cursor-pointer"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>نمایش کنترل‌ها</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>پنهان کردن نوار</span>
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 sm:gap-5 px-4 sm:px-6 py-3 rounded-2xl bg-[#1f120b]/95 border border-[#c89b3c]/45 shadow-[0_12px_36px_rgba(0,0,0,0.75)] max-w-[95vw]">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <AntiqueDieView value={die1Val} active={movesRemaining.length > 0} />
              <AntiqueDieView value={die2Val} active={movesRemaining.length > 0} />

              {movesRemaining.length > 2 && (
                <span className="text-xs font-medium text-[#e5be67] tabular-nums whitespace-nowrap">
                  ({toPersianDigits(movesRemaining.length)} حرکت)
                </span>
              )}

              <button
                id="roll-btn"
                type="button"
                disabled={rollDisabled}
                onClick={onRoll}
                className={`px-5 py-2.5 rounded-xl font-semibold text-sm sm:text-base whitespace-nowrap transition-all duration-150 ${
                  rollDisabled
                    ? 'bg-[#3b2517] text-[#8f7756] border border-[#c89b3c]/15 cursor-not-allowed'
                    : 'bg-gradient-to-b from-[#b8842e] to-[#8c5d18] hover:from-[#c99237] hover:to-[#9c691d] text-[#fff8ea] border border-[#f0cf85]/50 shadow-md cursor-pointer'
                }`}
              >
                انداختن تاس
              </button>
            </div>

            <div
              className="hidden sm:block w-px h-8 bg-[#c89b3c]/25"
              aria-hidden="true"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleAngledView}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2d1a0f] hover:bg-[#3c2315] border border-[#c89b3c]/30 text-xs sm:text-sm text-[#e6d5b5] transition-colors whitespace-nowrap cursor-pointer"
                title="تغییر زاویه دید تخته"
              >
                <Eye className="w-4 h-4 text-[#d4a853]" />
                <span>{angledView ? 'نمای عمودی' : 'نمای سه‌بعدی'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className="w-10 h-10 rounded-xl bg-[#2d1a0f] hover:bg-[#3c2315] border border-[#c89b3c]/30 flex items-center justify-center text-[#e6d5b5] transition-colors cursor-pointer"
                aria-label={muted ? 'فعال کردن صدا' : 'بی‌صدا کردن'}
                title={muted ? 'فعال کردن صدا' : 'بی‌صدا کردن'}
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-[#a38b65]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#d4a853]" />
                )}
              </button>

              <button
                id="menu-btn"
                type="button"
                onClick={onReturnToMenu}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#381e12] hover:bg-[#4b2818] border border-[#c89b3c]/35 text-xs sm:text-sm text-[#f0cf85] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>منوی اصلی</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
