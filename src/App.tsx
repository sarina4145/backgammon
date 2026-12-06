import React, { useEffect, useState } from 'react';
import { useGameController } from './mvc/controllers/useGameController';
import { HistoryView } from './mvc/views/HistoryView';
import { HudView } from './mvc/views/HudView';
import { MenuOverlayView } from './mvc/views/MenuOverlayView';
import { getSharpenedCarpetDataUrl } from './mvc/views/PersianTextures';

export default function App() {
  const controller = useGameController();
  const [carpetBgUrl, setCarpetBgUrl] = useState<string>(
    '/assets/aistudio/images_0a37f486.jpg'
  );

  useEffect(() => {
    getSharpenedCarpetDataUrl((url) => setCarpetBgUrl(url));
  }, []);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden persian-carpet-page select-none font-persian-ui"
      style={{
        backgroundImage: `radial-gradient(circle at center, rgba(18, 8, 6, 0.06) 0%, rgba(12, 5, 4, 0.28) 100%), url("${carpetBgUrl}")`,
      }}
    >
      {/* Dedicated Transparent WebGL Canvas Container */}
      <div ref={controller.canvasMountRef} className="w-full h-full" />

      {/* Graceful WebGL Context Loss or Unavailable Fallback */}
      {(controller.contextLost || controller.webglError) && (
        <div className="fixed inset-0 z-30 flex items-center justify-center persian-carpet-page p-6 text-center pointer-events-none">
          <div className="max-w-md rounded-2xl border border-[#c89b3c]/50 bg-[#23140c] p-8 text-[#f3e6cc]">
            <h2 className="font-persian-display text-2xl font-bold text-[#e5be67] mb-2">
              {controller.webglError
                ? 'پشتیبانی سه‌بعدی در دسترس نیست'
                : 'وقفه در نمایش سه‌بعدی'}
            </h2>
            <p className="text-sm text-[#dcc8a3] leading-6">
              {controller.webglError
                ? 'مرورگر شما در این محیط دسترسی WebGL را فعال نکرده است.'
                : 'مرورگر به‌صورت موقت دسترسی گرافیکی صفحه را متوقف کرد. در حال بازگردانی تخته بازی هستیم.'}
            </p>
          </div>
        </div>
      )}

      {/* Main Menu & Online Lobby over Iranian Persian Carpet */}
      {!controller.gameMode && (
        <MenuOverlayView
          carpetBgUrl={carpetBgUrl}
          showLobby={controller.showLobby}
          roomCode={controller.roomCode}
          joinCodeInput={controller.joinCodeInput}
          lobbyStatus={controller.lobbyStatus}
          copiedCode={controller.copiedCode}
          onSelectMode={(mode) => controller.startGame(mode)}
          onOpenLobby={() => controller.setShowLobby(true)}
          onOpenHistory={() => controller.setShowHistory(true)}
          onCreateRoom={controller.handleCreateRoom}
          onJoinCodeChange={controller.setJoinCodeInput}
          onJoinRoom={controller.handleJoinRoom}
          onCopyCode={controller.handleCopyCode}
          onBackFromLobby={controller.handleBackFromLobby}
        />
      )}

      {/* Embedded History & Wisdom Sub-App */}
      <HistoryView
        open={controller.showHistory}
        onClose={() => controller.setShowHistory(false)}
      />

      {/* In-Game HUD Layer */}
      {controller.gameMode && (
        <HudView
          turn={controller.turn}
          turnLabel={controller.turnLabel}
          whiteScore={controller.whiteScore}
          blackScore={controller.blackScore}
          movesRemaining={controller.movesRemaining}
          rollDisabled={controller.rollDisabled}
          hudCollapsed={controller.hudCollapsed}
          angledView={controller.angledView}
          muted={controller.muted}
          messageText={controller.messageText}
          botLogText={controller.botLogText}
          onRoll={controller.handleRollClick}
          onToggleCollapse={() => controller.setHudCollapsed((c) => !c)}
          onToggleAngledView={() => controller.setAngledView((v) => !v)}
          onToggleMute={controller.toggleMute}
          onReturnToMenu={controller.handleReturnToMenu}
        />
      )}
    </div>
  );
}
