import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BLACK,
  BackgammonGame,
  PlayerColor,
  ServerGameState,
  WHITE,
  chooseBotMove,
  toPersianDigits,
} from '../models/BackgammonModel';
import type { BoardClickMove, GameMode } from '../models/GameSessionTypes';
import { ApiService } from '../services/ApiService';
import { playSound, resumeAudio, setAudioMuted } from '../services/SoundService';
import { BackgammonBoard3DView } from '../views/Board3DView';

const BOT_COLOR: PlayerColor = BLACK;

export function useGameController() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const board3DRef = useRef<BackgammonBoard3DView | null>(null);
  const gameRef = useRef<BackgammonGame>(new BackgammonGame());

  const [gameMode, setGameMode] = useState<GameMode>(null);
  const gameModeRef = useRef<GameMode>(null);

  const [turn, setTurn] = useState<PlayerColor>(WHITE);
  const [movesRemaining, setMovesRemaining] = useState<number[]>([]);
  const [whiteScore, setWhiteScore] = useState<number>(0);
  const [blackScore, setBlackScore] = useState<number>(0);

  const [showLobby, setShowLobby] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [angledView, setAngledView] = useState(false);
  const [muted, setMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const [messageText, setMessageText] = useState<string | null>(null);
  const [botLogText, setBotLogText] = useState<string | null>(null);
  const messageTimerRef = useRef<number | null>(null);

  const onlineRoomRef = useRef<string | null>(null);
  const onlineTokenRef = useRef<string | null>(null);
  const pollHandleRef = useRef<number | null>(null);
  const pollingBusyRef = useRef<boolean>(false);
  const lastServerStateRef = useRef<string | null>(null);
  const onlineStartedRef = useRef<boolean>(false);
  const isHostRef = useRef<boolean>(false);
  const myColorRef = useRef<PlayerColor>(WHITE);
  const awaitingDiceRef = useRef<boolean>(false);

  const [myColorState, setMyColorState] = useState<PlayerColor>(WHITE);
  const [awaitingDice, setAwaitingDice] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [lobbyStatus, setLobbyStatus] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const botBusyRef = useRef<boolean>(false);
  const burnTimerRef = useRef<number | null>(null);
  const botTimersRef = useRef<number[]>([]);

  const showMessage = useCallback((txt: string) => {
    setMessageText(txt);
    if (messageTimerRef.current) window.clearTimeout(messageTimerRef.current);
    messageTimerRef.current = window.setTimeout(() => {
      setMessageText(null);
    }, 3000);
  }, []);

  const clearBotTimers = useCallback(() => {
    botTimersRef.current.forEach((id) => window.clearTimeout(id));
    botTimersRef.current = [];
    botBusyRef.current = false;
  }, []);

  const clearBurnTimer = useCallback(() => {
    if (burnTimerRef.current) {
      window.clearTimeout(burnTimerRef.current);
      burnTimerRef.current = null;
    }
  }, []);

  const isGameOver = useCallback((): boolean => {
    const g = gameRef.current;
    return g.off[WHITE] === 15 || g.off[BLACK] === 15;
  }, []);

  const isBotTurn = useCallback((): boolean => {
    return (
      gameModeRef.current === 'bot' &&
      gameRef.current.turn === BOT_COLOR &&
      !isGameOver()
    );
  }, [isGameOver]);

  const isOpponentTurn = useCallback((): boolean => {
    return (
      gameModeRef.current === 'online' &&
      gameRef.current.turn !== myColorRef.current
    );
  }, []);

  const inputLocked = useCallback((): boolean => {
    return (
      isBotTurn() ||
      isOpponentTurn() ||
      isGameOver() ||
      awaitingDiceRef.current
    );
  }, [isBotTurn, isOpponentTurn, isGameOver]);

  const setAwaiting = useCallback((val: boolean) => {
    awaitingDiceRef.current = val;
    setAwaitingDice(val);
  }, []);

  const stopOnlinePolling = useCallback(() => {
    if (pollHandleRef.current) {
      window.clearInterval(pollHandleRef.current);
      pollHandleRef.current = null;
    }
  }, []);

  const resetOnline = useCallback(() => {
    stopOnlinePolling();
    onlineRoomRef.current = null;
    onlineTokenRef.current = null;
    lastServerStateRef.current = null;
    onlineStartedRef.current = false;
    setAwaiting(false);
    setRoomCode(null);
    setCopiedCode(false);
  }, [stopOnlinePolling, setAwaiting]);

  const syncUIAndCheckBot = useCallback(
    (botStepTrigger?: () => void) => {
      const g = gameRef.current;
      setTurn(g.turn);
      setMovesRemaining([...g.movesRemaining]);
      setWhiteScore(g.off[WHITE]);
      setBlackScore(g.off[BLACK]);

      const mode = gameModeRef.current;
      const botMode = mode === 'bot';
      const online = mode === 'online';

      if (g.off[WHITE] === 15) {
        showMessage(
          online
            ? myColorRef.current === WHITE
              ? 'شما برنده شدید!'
              : 'حریف برنده شد!'
            : botMode
              ? 'شما برنده شدید!'
              : 'مهره سفید برنده شد!'
        );
      } else if (g.off[BLACK] === 15) {
        showMessage(
          online
            ? myColorRef.current === BLACK
              ? 'شما برنده شدید!'
              : 'حریف برنده شد!'
            : botMode
              ? 'رایانه برنده شد!'
              : 'مهره سیاه برنده شد!'
        );
      }

      if (
        botStepTrigger &&
        mode === 'bot' &&
        g.turn === BOT_COLOR &&
        g.off[WHITE] < 15 &&
        g.off[BLACK] < 15 &&
        !botBusyRef.current &&
        !burnTimerRef.current
      ) {
        botStepTrigger();
      }
    },
    [showMessage]
  );

  const botTakeTurnRef = useRef<() => void>(() => {});

  const checkNoMoves = useCallback(() => {
    if (gameModeRef.current === 'online') return;
    if (burnTimerRef.current) return;
    const g = gameRef.current;
    if (g.movesRemaining.length === 0) return;
    if (g.hasAnyMove()) return;

    showMessage('حرکتی با این تاس ممکن نیست!');
    burnTimerRef.current = window.setTimeout(() => {
      burnTimerRef.current = null;
      g.movesRemaining = [];
      g.turn = g.turn === WHITE ? BLACK : WHITE;
      board3DRef.current?.clearHighlights();
      syncUIAndCheckBot(() => botTakeTurnRef.current());
    }, 1500);
  }, [showMessage, syncUIAndCheckBot]);

  const botStep = useCallback(() => {
    if (!isBotTurn()) {
      botBusyRef.current = false;
      return;
    }

    const g = gameRef.current;

    if (g.movesRemaining.length === 0) {
      playSound('dice');
      const d = g.rollDice();
      syncUIAndCheckBot();
      setBotLogText(
        `تاس رایانه: ${toPersianDigits(d[0])} و ${toPersianDigits(d[1])}`
      );
      checkNoMoves();
      if (burnTimerRef.current) {
        botBusyRef.current = false;
        return;
      }
      const tid = window.setTimeout(botStep, 1800);
      botTimersRef.current.push(tid);
      return;
    }

    const moves = g.getAllMoves();
    if (moves.length === 0) {
      checkNoMoves();
      botBusyRef.current = false;
      return;
    }

    const m = chooseBotMove(g, moves);
    board3DRef.current?.addBotMark(m.from, BOT_COLOR, 0xe07a16);
    board3DRef.current?.addBotMark(m.to, BOT_COLOR, 0x38d9c0);
    setBotLogText(`حرکت رایانه با تاس ${toPersianDigits(m.die)}`);

    const tid = window.setTimeout(() => {
      if (!isBotTurn()) {
        botBusyRef.current = false;
        return;
      }
      board3DRef.current?.playMove(m.from, m.to, m.die);
      syncUIAndCheckBot();
      checkNoMoves();
      if (burnTimerRef.current) {
        botBusyRef.current = false;
        return;
      }
      const nextTid = window.setTimeout(botStep, 1400);
      botTimersRef.current.push(nextTid);
    }, 1400);
    botTimersRef.current.push(tid);
  }, [checkNoMoves, isBotTurn, syncUIAndCheckBot]);

  const botTakeTurn = useCallback(() => {
    if (botBusyRef.current) return;
    botBusyRef.current = true;
    board3DRef.current?.clearBotMarks();
    const tid = window.setTimeout(botStep, 1500);
    botTimersRef.current.push(tid);
  }, [botStep]);

  useEffect(() => {
    botTakeTurnRef.current = botTakeTurn;
  }, [botTakeTurn]);

  const applyServerState = useCallback(
    (state: ServerGameState | undefined, redrawBoard = true) => {
      if (!state) return;
      const g = gameRef.current;
      g.board = state.board.map((p) => ({
        count: Number(p.count),
        color: p.color === null ? null : (Number(p.color) as PlayerColor),
      }));
      g.bar = {
        [WHITE]: Number(state.bar[String(WHITE)] || 0),
        [BLACK]: Number(state.bar[String(BLACK)] || 0),
      };
      g.off = {
        [WHITE]: Number(state.off[String(WHITE)] || 0),
        [BLACK]: Number(state.off[String(BLACK)] || 0),
      };
      g.turn = Number(state.turn) as PlayerColor;
      g.dice = Array.isArray(state.dice) ? [...state.dice] : [];
      g.movesRemaining = Array.isArray(state.movesRemaining)
        ? [...state.movesRemaining]
        : [];
      lastServerStateRef.current = JSON.stringify(state);

      if (redrawBoard) {
        board3DRef.current?.clearHighlights();
        board3DRef.current?.updateBoard3D();
      }
      syncUIAndCheckBot();
    },
    [syncUIAndCheckBot]
  );

  const startGame = useCallback(
    (mode: Exclude<GameMode, null>) => {
      gameModeRef.current = mode;
      setGameMode(mode);
      setShowLobby(false);

      if (mode === 'online') {
        board3DRef.current?.setFlipView(myColorRef.current === BLACK);
        setBotLogText(
          isHostRef.current
            ? 'اتصال برقرار شد — شما مهره سفید هستید'
            : 'اتصال برقرار شد — شما مهره سیاه هستید'
        );
      } else {
        board3DRef.current?.setFlipView(false);
        setBotLogText(null);
      }

      resumeAudio();
      syncUIAndCheckBot(() => botTakeTurnRef.current());
    },
    [syncUIAndCheckBot]
  );

  const pollOnlineState = useCallback(async () => {
    const code = onlineRoomRef.current;
    const token = onlineTokenRef.current;
    if (!code || !token || pollingBusyRef.current) return;

    pollingBusyRef.current = true;
    try {
      const data = await ApiService.fetchState(code, token);

      if (data.status === 'playing' && !onlineStartedRef.current) {
        setLobbyStatus('حریف وصل شد؛ بازی شروع شد.');
        onlineStartedRef.current = true;
        startGame('online');
      }

      const serialized = JSON.stringify(data.state);
      if (serialized !== lastServerStateRef.current) {
        applyServerState(data.state, true);
      }
      if (data.status === 'finished') {
        stopOnlinePolling();
      }
    } catch (error) {
      setLobbyStatus(
        error instanceof Error ? error.message : 'خطا در ارتباط با سرور'
      );
    } finally {
      pollingBusyRef.current = false;
    }
  }, [applyServerState, startGame, stopOnlinePolling]);

  const startOnlinePolling = useCallback(() => {
    stopOnlinePolling();
    pollOnlineState();
    pollHandleRef.current = window.setInterval(pollOnlineState, 900);
  }, [pollOnlineState, stopOnlinePolling]);

  const submitOnlineRoll = useCallback(async () => {
    const code = onlineRoomRef.current;
    const token = onlineTokenRef.current;
    if (!code || !token || awaitingDiceRef.current) return;

    setAwaiting(true);
    try {
      const data = await ApiService.rollDice(code, token);
      playSound('dice');
      if (data.result?.passed) {
        showMessage(
          `تاس ${toPersianDigits(data.result.dice[0])} و ${toPersianDigits(
            data.result.dice[1]
          )} — حرکتی ممکن نیست!`
        );
      }
      applyServerState(data.state, true);
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : 'خطا در انداختن تاس'
      );
    } finally {
      setAwaiting(false);
    }
  }, [applyServerState, setAwaiting, showMessage]);

  const submitOnlineMove = useCallback(
    async (from: number | 'bar', to: number | 'off', die: number) => {
      const code = onlineRoomRef.current;
      const token = onlineTokenRef.current;
      if (!code || !token || awaitingDiceRef.current) return;

      setAwaiting(true);
      try {
        const data = await ApiService.submitMove(code, token, from, to, die);
        board3DRef.current?.playMove(from, to, die);
        // Sync server metadata without overwriting the running 3D tween
        applyServerState(data.state, false);
      } catch (error) {
        showMessage(
          error instanceof Error ? error.message : 'حرکت مجاز نیست'
        );
        await pollOnlineState();
      } finally {
        setAwaiting(false);
      }
    },
    [applyServerState, pollOnlineState, setAwaiting, showMessage]
  );

  const handleMoveSelected = useCallback(
    ({ source, target, die }: BoardClickMove) => {
      if (gameModeRef.current === 'online') {
        submitOnlineMove(source, target, die);
      } else {
        board3DRef.current?.playMove(source, target, die);
        syncUIAndCheckBot(() => botTakeTurnRef.current());
        checkNoMoves();
      }
    },
    [checkNoMoves, submitOnlineMove, syncUIAndCheckBot]
  );

  const callbacksRef = useRef({
    isBlocked: () => !gameModeRef.current || inputLocked(),
    onMoveSelected: handleMoveSelected,
  });
  useEffect(() => {
    callbacksRef.current = {
      isBlocked: () => !gameModeRef.current || inputLocked(),
      onMoveSelected: handleMoveSelected,
    };
  }, [handleMoveSelected, inputLocked]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let board: BackgammonBoard3DView | null = null;
    try {
      board = new BackgammonBoard3DView(mount, {
        getGame: () => gameRef.current,
        isInteractionBlocked: () => callbacksRef.current.isBlocked(),
        onMoveSelected: (move) => callbacksRef.current.onMoveSelected(move),
        onContextLostChange: (lost) => setContextLost(lost),
      });
      board3DRef.current = board;
    } catch {
      setWebglError(true);
    }

    return () => {
      stopOnlinePolling();
      clearBotTimers();
      clearBurnTimer();
      board?.dispose();
      board3DRef.current = null;
    };
  }, [clearBotTimers, clearBurnTimer, stopOnlinePolling]);

  useEffect(() => {
    board3DRef.current?.setAngledView(angledView);
  }, [angledView]);

  const handleRollClick = () => {
    if (!gameModeRef.current || inputLocked() || awaitingDiceRef.current) return;
    if (gameRef.current.movesRemaining.length !== 0) return;

    board3DRef.current?.clearBotMarks();
    setBotLogText(null);

    if (gameModeRef.current === 'online') {
      submitOnlineRoll();
      return;
    }

    playSound('dice');
    gameRef.current.rollDice();
    syncUIAndCheckBot(() => botTakeTurnRef.current());
    checkNoMoves();
  };

  const handleCreateRoom = async () => {
    resetOnline();
    isHostRef.current = true;
    myColorRef.current = WHITE;
    setMyColorState(WHITE);
    setLobbyStatus('در حال ساخت اتاق...');
    try {
      const data = await ApiService.createRoom();
      onlineRoomRef.current = data.room_code;
      onlineTokenRef.current = data.player_token;
      setRoomCode(data.room_code);
      setLobbyStatus('اتاق ساخته شد؛ منتظر ورود حریف...');
      applyServerState(data.state, true);
      startOnlinePolling();
    } catch (error) {
      setLobbyStatus(
        error instanceof Error ? error.message : 'خطا در ساخت اتاق'
      );
    }
  };

  const handleJoinRoom = async () => {
    const code = joinCodeInput.toUpperCase().trim();
    if (code.length !== 5) {
      setLobbyStatus('کد اتاق باید ۵ کاراکتر باشد.');
      return;
    }
    resetOnline();
    isHostRef.current = false;
    myColorRef.current = BLACK;
    setMyColorState(BLACK);
    setLobbyStatus('در حال ورود به اتاق...');
    try {
      const data = await ApiService.joinRoom(code);
      onlineRoomRef.current = data.room_code;
      onlineTokenRef.current = data.player_token;
      applyServerState(data.state, true);
      setLobbyStatus('وارد اتاق شدی؛ بازی شروع می‌شود...');
      onlineStartedRef.current = true;
      startGame('online');
      startOnlinePolling();
    } catch (error) {
      setLobbyStatus(
        error instanceof Error ? error.message : 'خطا در ورود به اتاق'
      );
    }
  };

  const handleCopyCode = () => {
    if (!roomCode) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(roomCode).catch(() => {});
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleReturnToMenu = () => {
    resetOnline();
    clearBotTimers();
    clearBurnTimer();
    gameModeRef.current = null;
    setGameMode(null);
    setShowLobby(false);
    setBotLogText(null);
    setMessageText(null);
    gameRef.current = new BackgammonGame();
    board3DRef.current?.clearHighlights();
    board3DRef.current?.clearBotMarks();
    board3DRef.current?.setFlipView(false);
    board3DRef.current?.updateBoard3D();
    syncUIAndCheckBot();
  };

  const handleBackFromLobby = () => {
    resetOnline();
    setLobbyStatus('');
    setShowLobby(false);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setAudioMuted(next);
  };

  const getTurnLabel = (): string => {
    const botMode = gameMode === 'bot';
    const online = gameMode === 'online';
    if (turn === WHITE) {
      return botMode
        ? 'نوبت شما (مهره سفید)'
        : online
          ? myColorState === WHITE
            ? 'نوبت شما (مهره سفید)'
            : 'نوبت حریف (مهره سفید)'
          : 'نوبت مهره سفید';
    }
    return botMode
      ? 'نوبت رایانه (مهره سیاه)'
      : online
        ? myColorState === BLACK
          ? 'نوبت شما (مهره سیاه)'
          : 'نوبت حریف (مهره سیاه)'
        : 'نوبت مهره سیاه';
  };

  const rollDisabled =
    !gameMode ||
    movesRemaining.length > 0 ||
    (gameMode === 'bot' && turn === BOT_COLOR) ||
    (gameMode === 'online' && turn !== myColorState) ||
    whiteScore === 15 ||
    blackScore === 15 ||
    awaitingDice;

  return {
    canvasMountRef,
    gameMode,
    turn,
    turnLabel: getTurnLabel(),
    movesRemaining,
    whiteScore,
    blackScore,
    rollDisabled,
    showLobby,
    setShowLobby,
    showHistory,
    setShowHistory,
    hudCollapsed,
    setHudCollapsed,
    angledView,
    setAngledView,
    muted,
    contextLost,
    webglError,
    messageText,
    botLogText,
    roomCode,
    joinCodeInput,
    setJoinCodeInput,
    lobbyStatus,
    copiedCode,
    startGame,
    handleRollClick,
    handleCreateRoom,
    handleJoinRoom,
    handleCopyCode,
    handleReturnToMenu,
    handleBackFromLobby,
    toggleMute,
  };
}
