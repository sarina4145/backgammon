import React from 'react';
import { Check, Copy } from 'lucide-react';
import { CornerOrnament } from './CornerOrnament';

interface MenuOverlayViewProps {
  carpetBgUrl: string;
  showLobby: boolean;
  roomCode: string | null;
  joinCodeInput: string;
  lobbyStatus: string;
  copiedCode: boolean;
  onSelectMode: (mode: 'pvp' | 'bot') => void;
  onOpenLobby: () => void;
  onOpenHistory: () => void;
  onCreateRoom: () => void;
  onJoinCodeChange: (value: string) => void;
  onJoinRoom: () => void;
  onCopyCode: () => void;
  onBackFromLobby: () => void;
}

export const MenuOverlayView: React.FC<MenuOverlayViewProps> = ({
  carpetBgUrl,
  showLobby,
  roomCode,
  joinCodeInput,
  lobbyStatus,
  copiedCode,
  onSelectMode,
  onOpenLobby,
  onOpenHistory,
  onCreateRoom,
  onJoinCodeChange,
  onJoinRoom,
  onCopyCode,
  onBackFromLobby,
}) => {
  return (
    <div
      id="menu-overlay"
      className="fixed inset-0 z-40 flex items-center justify-center p-5 sm:p-8 persian-carpet-page persian-carpet-frame"
      style={{
        backgroundImage: `radial-gradient(circle at center, rgba(18, 8, 6, 0.06) 0%, rgba(12, 5, 4, 0.28) 100%), url("${carpetBgUrl}")`,
      }}
    >
      {!showLobby ? (
        <div className="relative w-full max-w-md bg-[#22130b]/96 border border-[#c89b3c]/65 rounded-2xl px-7 py-8 sm:px-9 sm:py-9 text-center text-[#f3e6cc] shadow-[0_24px_64px_rgba(0,0,0,0.88)]">
          <CornerOrnament position="top-right" className="absolute top-2.5 right-2.5" />
          <CornerOrnament position="top-left" className="absolute top-2.5 left-2.5" />
          <CornerOrnament
            position="bottom-right"
            className="absolute bottom-2.5 right-2.5"
          />
          <CornerOrnament
            position="bottom-left"
            className="absolute bottom-2.5 left-2.5"
          />

          <div className="flex justify-center mb-2" aria-hidden="true">
            <svg viewBox="0 0 64 24" className="w-20 h-6 text-[#d4a853]">
              <line
                x1="4"
                y1="12"
                x2="22"
                y2="12"
                stroke="currentColor"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
              <path
                d="M32 3 L35 9 L41 12 L35 15 L32 21 L29 15 L23 12 L29 9 Z"
                fill="currentColor"
                fillOpacity="0.85"
              />
              <circle cx="32" cy="12" r="2.4" fill="#227c7a" />
              <line
                x1="42"
                y1="12"
                x2="60"
                y2="12"
                stroke="currentColor"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
            </svg>
          </div>

          <h1 className="font-persian-display text-4xl font-bold text-[#f0cf85] tracking-tight mb-1">
            تخته نرد
          </h1>
          <p className="text-sm text-[#cbb48d] mb-6">حالت بازی را انتخاب کنید</p>

          <div className="space-y-3">
            <button
              id="mode-pvp"
              type="button"
              onClick={() => onSelectMode('pvp')}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-b from-[#a87729] to-[#835818] hover:from-[#bc8731] hover:to-[#94641d] border border-[#e5be67]/45 text-[#fff7e5] font-semibold transition-all duration-150 cursor-pointer shadow-md"
            >
              <span className="block text-base sm:text-lg whitespace-nowrap">
                بازی دو نفره
              </span>
              <span className="block text-xs font-normal text-[#f3dfb7]/85 mt-0.5">
                دو بازیکن روی یک دستگاه
              </span>
            </button>

            <button
              id="mode-bot"
              type="button"
              onClick={() => onSelectMode('bot')}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-b from-[#a87729] to-[#835818] hover:from-[#bc8731] hover:to-[#94641d] border border-[#e5be67]/45 text-[#fff7e5] font-semibold transition-all duration-150 cursor-pointer shadow-md"
            >
              <span className="block text-base sm:text-lg whitespace-nowrap">
                بازی با رایانه
              </span>
              <span className="block text-xs font-normal text-[#f3dfb7]/85 mt-0.5">
                شما مهره سفید، رایانه مهره سیاه
              </span>
            </button>

            <button
              id="mode-online"
              type="button"
              onClick={onOpenLobby}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-b from-[#1d6466] to-[#134749] hover:from-[#23777a] hover:to-[#18575a] border border-[#4db6b3]/40 text-[#eefaf9] font-semibold transition-all duration-150 cursor-pointer shadow-md"
            >
              <span className="block text-base sm:text-lg whitespace-nowrap">
                بازی آنلاین
              </span>
              <span className="block text-xs font-normal text-[#c5eceb]/85 mt-0.5">
                رقابت با دوست از راه دور با کد اتاق
              </span>
            </button>

            <button
              id="mode-history"
              type="button"
              onClick={onOpenHistory}
              className="w-full py-3.5 px-5 rounded-xl bg-[#341c11] hover:bg-[#442517] border border-[#c89b3c]/35 text-[#ecd5a7] font-semibold transition-all duration-150 cursor-pointer"
            >
              <span className="block text-base sm:text-lg whitespace-nowrap">
                تاریخچه بازی
              </span>
              <span className="block text-xs font-normal text-[#cbb48d]/85 mt-0.5">
                سرگذشت و حکمت تخته نرد در ایران باستان
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div
          id="lobby-card"
          className="relative w-full max-w-md bg-[#22130b]/96 border border-[#c89b3c]/65 rounded-2xl px-7 py-8 sm:px-9 text-center text-[#f3e6cc] shadow-[0_24px_64px_rgba(0,0,0,0.88)]"
        >
          <CornerOrnament position="top-right" className="absolute top-2.5 right-2.5" />
          <CornerOrnament position="top-left" className="absolute top-2.5 left-2.5" />
          <CornerOrnament
            position="bottom-right"
            className="absolute bottom-2.5 right-2.5"
          />
          <CornerOrnament
            position="bottom-left"
            className="absolute bottom-2.5 left-2.5"
          />

          <h1 className="font-persian-display text-3xl font-bold text-[#f0cf85] mb-5">
            بازی آنلاین
          </h1>

          <button
            id="create-room"
            type="button"
            onClick={onCreateRoom}
            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-b from-[#a87729] to-[#835818] hover:from-[#bc8731] hover:to-[#94641d] border border-[#e5be67]/45 text-[#fff7e5] font-semibold transition-all duration-150 cursor-pointer"
          >
            <span className="block text-base sm:text-lg">ساخت اتاق</span>
            <span className="block text-xs font-normal text-[#f3dfb7]/85 mt-0.5">
              شما با مهره سفید بازی می‌کنید
            </span>
          </button>

          {roomCode && (
            <div
              id="room-code-box"
              className="mt-4 p-4 rounded-xl bg-[#180d07] border border-[#c89b3c]/35"
            >
              <p className="text-xs text-[#cbb48d]">
                این کد را برای دوست خود بفرستید:
              </p>
              <div
                id="room-code"
                dir="ltr"
                className="text-3xl font-bold tracking-[0.25em] my-2 select-all text-[#f0cf85] tabular-nums"
              >
                {roomCode}
              </div>
              <button
                id="copy-code"
                type="button"
                onClick={onCopyCode}
                className="inline-flex items-center gap-1.5 text-xs text-[#4db6b3] hover:text-[#78d2cf] transition-colors cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>کپی کد</span>
                  </>
                )}
              </button>
            </div>
          )}

          <div className="my-5 flex items-center gap-3 text-xs text-[#a38b65]">
            <span className="flex-1 h-px bg-[#c89b3c]/25" />
            <span>یا</span>
            <span className="flex-1 h-px bg-[#c89b3c]/25" />
          </div>

          <input
            id="join-code"
            dir="ltr"
            maxLength={5}
            value={joinCodeInput}
            onChange={(e) => onJoinCodeChange(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onJoinRoom();
            }}
            placeholder="کد اتاق"
            autoComplete="off"
            className="w-full text-center text-xl tracking-[0.22em] font-bold rounded-xl py-2.5 px-4 bg-[#f3e6cc] text-[#22130b] placeholder:text-[#8c704c] border border-[#c89b3c] uppercase"
          />

          <button
            id="join-room"
            type="button"
            onClick={onJoinRoom}
            className="mt-3 w-full py-3.5 px-5 rounded-xl bg-gradient-to-b from-[#1d6466] to-[#134749] hover:from-[#23777a] hover:to-[#18575a] border border-[#4db6b3]/40 text-[#eefaf9] font-semibold transition-all duration-150 cursor-pointer"
          >
            <span className="block text-base sm:text-lg">ورود به اتاق</span>
            <span className="block text-xs font-normal text-[#c5eceb]/85 mt-0.5">
              شما با مهره سیاه بازی می‌کنید
            </span>
          </button>

          <p
            id="lobby-status"
            className="mt-4 text-xs sm:text-sm text-[#e5be67] min-h-[1.5rem]"
          >
            {lobbyStatus}
          </p>

          <button
            id="lobby-back"
            type="button"
            onClick={onBackFromLobby}
            className="mt-2 text-sm text-[#cbb48d] hover:text-[#f3e6cc] underline underline-offset-4 transition-colors cursor-pointer"
          >
            بازگشت
          </button>
        </div>
      )}
    </div>
  );
};
