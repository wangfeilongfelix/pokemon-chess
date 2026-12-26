/**
 * app.js — Interactive iPad-First Pokémon Chess Playground Controller
 * Supports:
 *  - 3 Progressive Puzzle Worlds (42 puzzles)
 *  - Multi-Move Checkmate Endgame Trainer (Double Rook, Single Queen, Single Rook)
 *  - Gentle Practice Battle with Blunder Shield & Danger Radar
 *  - Daily Quests, Pokéball Check-In Stamps, Streak Calendar & Sticker Rewards
 */
(function () {
  'use strict';

  const E = window.ChessEngine;
  const P = window.ChessPieces;
  const A = window.KidAudio;
  const Z = window.ChessPuzzles;
  const OP = window.ChessOpenings;
  const AI = window.GentleAI;
  const B3D = window.ChessBoard3D || null;

  const STORAGE_KEY = 'pokechess_progress_v1';

  // Daily Quest Targets (short, fun 5–10 min routine for a 5-year-old!)
  const DAILY_TARGETS = {
    puzzles: 2,    // Solve 2 chess-feel puzzles
    endgame: 1,    // Complete 1 checkmate endgame drill (two rooks / queen / one rook)
    battleMoves: 5, // Play 5 moves (or win 1 game) in Gentle Battle
  };

  function getTodayStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatShortDate(dateStr) {
    const parts = dateStr.split('-');
    return `${parseInt(parts[1], 10)}/${parseInt(parts[2], 10)}`;
  }

  function getWeekdayZh(dateStr) {
    const parts = dateStr.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
  }

  // ==================== APP STATE ====================
  const app = {
    view: 'home', // 'home' | 'puzzle' | 'endgame' | 'opening' | 'free' | 'battle'
    theme: 'classic', // 'classic' | 'sculpt' | 'pokemon'
    boardMode: '3d', // '3d' | 'top3d' | '2d'
    scene3d: 'focus', // 'focus' | 'meadow' | 'snow' | 'rain' | 'beach' | 'prairie'
    weather3d: 'sunny', // 'sunny' | 'wind' | 'rain' | 'snow'
    board3DReady: false,
    isFullscreen: false,
    usedNativeFullscreen: false,
    fsIosTipShown: false,
    progress: loadProgress(),

    // Puzzle state
    worldId: null,
    puzzleIdx: 0,
    puzzleSolved: false,
    hintStage: 0,

    // Endgame Drill state
    endgameDrillId: 'two_rooks',
    endgameSetupIdx: 0,
    endgameHistory: [],
    endgameMovesCount: 0,
    endgameFenceEnabled: true,
    endgameGuardEnabled: true,
    endgameOver: false,

    // Opening Academy state
    openingId: 'italian_piano',
    openingSide: 'w',       // 'w' (Ash White) | 'b' (Cynthia Black)
    openingMode: 'guide',   // 'guide' (coach tips + hint highlight) | 'test' (blind recitation!)
    openingStepIdx: 0,
    openingMistakes: 0,
    openingCompleted: false,
    openingSessionId: 0,
    openingHintShown: false,

    // Free Board / Opening Recitation state (Play BOTH White & Black!)
    freeTimeline: [],       // [{ fen, lastMove, san, uci, label }]
    freeReviewIdx: 0,
    freeFlipped: false,
    freeLastDetectedName: '',

    // Battle state
    battlePresetId: 'mini',
    battleDifficulty: 'lv1', // 'lv1'..'lv5' (5 progressive AI tiers!)
    battlePlayerColor: 'w', // 'w' (Ash White first) | 'b' (Cynthia Black second!)
    battleTimeline: [],     // Read-only ply-by-ply history: [{ fen, lastMove, label }]
    battleReviewIdx: 0,     // Current viewed ply index (strictly no undo!)
    battleSessionId: 0,
    liveCoachText: '',
    liveCoachTitle: '',
    shieldEnabled: true,
    radarEnabled: true,
    pendingGuardMove: null, // shared confirmation move for battle blunder OR endgame blunder/stalemate
    aiThinking: false,
    battleOver: false,

    // Board state
    state: null,
    selectedSq: null,
    legalTargets: [],
    lastMove: null,
    enemyPreviewSq: null,
    enemyPreviewTargets: [],
    overlayArrows: [],
    overlayMarks: [],
    escapeHighlightSqs: [],
    wrongSq: null,
    landedSq: null,
    drag: null,
    lastCoachVoice: '',
  };

  function loadProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      const migrated = !!raw.focusV36Migrated;
      const validTheme = (raw.theme === 'classic' || raw.theme === 'sculpt' || raw.theme === 'pokemon') ? raw.theme : 'classic';
      return {
        solved: raw.solved || {},
        battleWins: raw.battleWins || 0,
        endgameClears: raw.endgameClears || { two_rooks: 0, one_queen: 0, one_rook: 0 },
        openingClears: raw.openingClears || {},
        bonusStars: raw.bonusStars || 0,
        checkins: Array.isArray(raw.checkins) ? raw.checkins : [], // ['YYYY-MM-DD', ...]
        dailyLog: raw.dailyLog || {}, // { 'YYYY-MM-DD': { puzzles, endgame, battleMoves, claimed } }
        focusV36Migrated: true,
        theme: migrated ? validTheme : 'classic',
        boardMode: raw.boardMode || '3d',
        scene3d: migrated ? (raw.scene3d || 'focus') : 'focus',
        weather3d: migrated ? (raw.weather3d || 'sunny') : 'sunny',
        battlePlayerColor: raw.battlePlayerColor === 'b' ? 'b' : 'w',
        battleDifficulty: /^lv[1-5]$/.test(raw.battleDifficulty || '') ? raw.battleDifficulty : 'lv1',
      };
    } catch (_) {
      return {
        solved: {},
        battleWins: 0,
        endgameClears: { two_rooks: 0, one_queen: 0, one_rook: 0 },
        openingClears: {},
        bonusStars: 0,
        checkins: [],
        dailyLog: {},
        focusV36Migrated: true,
        theme: 'classic',
        boardMode: '3d',
        scene3d: 'focus',
        weather3d: 'sunny',
        battlePlayerColor: 'w',
        battleDifficulty: 'lv1',
      };
    }
  }

  function saveProgress() {
    try {
      app.progress.focusV36Migrated = true;
      app.progress.theme = app.theme;
      app.progress.boardMode = app.boardMode;
      app.progress.scene3d = app.scene3d;
      app.progress.weather3d = app.weather3d;
      app.progress.battlePlayerColor = app.battlePlayerColor;
      app.progress.battleDifficulty = app.battleDifficulty;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(app.progress));
    } catch (_) {}
  }

  function playPieceVoiceForTheme(color, type) {
    if (app.theme === 'pokemon') A.playPokemonVoice(color, type);
    else if (app.theme === 'sculpt') A.playPokemonVoice('w', type);
  }

  function is3DMode() {
    return app.board3DReady && (app.boardMode === '3d' || app.boardMode === 'top3d');
  }

  function getPlayerColor() {
    if (app.view === 'battle') return app.battlePlayerColor;
    if (app.view === 'opening') return app.openingSide;
    if (app.view === 'free') return app.state ? app.state.turn : 'w';
    return 'w';
  }

  function isBoardFlipped() {
    if (app.view === 'battle') return app.battlePlayerColor === 'b';
    if (app.view === 'opening') return app.openingSide === 'b';
    if (app.view === 'free') return !!app.freeFlipped;
    return false;
  }

  function isReviewingBattle() {
    return app.view === 'battle' && app.battleTimeline.length > 0 && app.battleReviewIdx < app.battleTimeline.length - 1;
  }

  function isReviewingFree() {
    return app.view === 'free' && app.freeTimeline.length > 0 && app.freeReviewIdx < app.freeTimeline.length - 1;
  }

  function isReviewingAny() {
    return isReviewingBattle() || isReviewingFree();
  }

  function getDisplayedState() {
    if (isReviewingBattle()) {
      const entry = app.battleTimeline[app.battleReviewIdx];
      if (entry) return E.parseFEN(entry.fen);
    }
    if (isReviewingFree()) {
      const entry = app.freeTimeline[app.freeReviewIdx];
      if (entry) return E.parseFEN(entry.fen);
    }
    return app.state;
  }

  function getDisplayedLastMove() {
    if (isReviewingBattle()) {
      const entry = app.battleTimeline[app.battleReviewIdx];
      return entry ? entry.lastMove : null;
    }
    if (isReviewingFree()) {
      const entry = app.freeTimeline[app.freeReviewIdx];
      return entry ? entry.lastMove : null;
    }
    return app.lastMove;
  }

  function getTodayDaily() {
    const today = getTodayStr();
    if (!app.progress.dailyLog[today]) {
      app.progress.dailyLog[today] = { puzzles: 0, endgame: 0, battleMoves: 0, claimed: false };
    }
    return app.progress.dailyLog[today];
  }

  function getStreakDays() {
    const set = new Set(app.progress.checkins || []);
    let streak = 0;
    let offset = set.has(getTodayStr(0)) ? 0 : -1;
    while (set.has(getTodayStr(offset))) {
      streak++;
      offset--;
    }
    return streak;
  }

  function getTotalEndgameClears() {
    const ec = app.progress.endgameClears || {};
    return (ec.two_rooks || 0) + (ec.one_queen || 0) + (ec.one_rook || 0);
  }

  function getTotalStars() {
    return (
      Object.keys(app.progress.solved).length +
      Object.keys(app.progress.openingClears || {}).length +
      (app.progress.battleWins || 0) * 2 +
      getTotalEndgameClears() +
      (app.progress.bonusStars || 0)
    );
  }

  function isDailyAllDone() {
    const d = getTodayDaily();
    return (
      d.puzzles >= DAILY_TARGETS.puzzles &&
      d.endgame >= DAILY_TARGETS.endgame &&
      d.battleMoves >= DAILY_TARGETS.battleMoves
    );
  }

  function recordDailyProgress(type, amount = 1) {
    const d = getTodayDaily();
    if (type === 'puzzles') d.puzzles += amount;
    else if (type === 'endgame') d.endgame += amount;
    else if (type === 'battleMoves') d.battleMoves += amount;
    saveProgress();
  }

  // ==================== DOM REFS ====================
  const $ = (id) => document.getElementById(id);
  const el = {
    btnHome: $('btn-home'),
    btnCheckinLog: $('btn-checkin-log'),
    topStreakLabel: $('top-streak-label'),
    btnTheme: $('btn-theme'),
    themeIcon: $('theme-icon'),
    themeLabel: $('theme-label'),
    btnPokedex: $('btn-pokedex'),
    btnStickers: $('btn-stickers'),
    starCount: $('star-count'),
    btnSound: $('btn-sound'),
    btnFullscreen: $('btn-fullscreen'),
    fsIcon: $('fs-icon'),
    fsLabel: $('fs-label'),
    btnBoardFullscreen: $('btn-board-fullscreen'),
    fsFloatingBar: $('fs-floating-bar'),
    btnFsHome: $('btn-fs-home'),
    btnFsSound: $('btn-fs-sound'),
    btnFsExit: $('btn-fs-exit'),
    fsToast: $('fs-toast'),
    btnParent: $('btn-parent'),
    offlineBadge: $('offline-badge'),

    viewHome: $('view-home'),
    viewPlay: $('view-play'),
    homeMascot: $('home-mascot'),
    dailyDatePill: $('daily-date-pill'),
    dailyStreakNum: $('daily-streak-num'),
    btnOpenCalendar: $('btn-open-calendar'),
    weekStamps: $('week-stamps'),
    questList: $('quest-list'),
    btnClaimDaily: $('btn-claim-daily'),
    worldGrid: $('world-grid'),
    homeSquadList: $('home-squad-list'),

    boardFrame: $('board-frame'),
    boardViewBar: $('board-view-bar'),
    worldFxBar: $('world-fx-bar'),
    btnResetCam: $('btn-reset-cam'),
    board3dContainer: $('board3d-container'),
    board: $('chessboard'),
    overlay: $('board-overlay'),
    skillFxLayer: $('skill-fx-layer'),
    dragGhost: $('drag-ghost'),

    puzzleNav: $('puzzle-nav'),
    btnPrevLevel: $('btn-prev-level'),
    btnNextLevel: $('btn-next-level'),
    btnOpenLevels: $('btn-open-levels'),
    levelWorldTag: $('level-world-tag'),
    levelNumText: $('level-num-text'),

    endgameNav: $('endgame-nav'),
    endgamePresets: $('endgame-presets'),
    btnToggleFence: $('btn-toggle-fence'),
    btnToggleEgGuard: $('btn-toggle-eg-guard'),
    endgameMoveBadge: $('endgame-move-badge'),
    endgameClearBadge: $('endgame-clear-badge'),

    battleNav: $('battle-nav'),
    btnSideW: $('btn-side-w'),
    btnSideB: $('btn-side-b'),
    battleDiffRow: $('battle-diff-row'),
    battleDiffDesc: $('battle-diff-desc'),
    battlePresets: $('battle-presets'),
    btnToggleShield: $('btn-toggle-shield'),
    btnToggleRadar: $('btn-toggle-radar'),
    microTip: $('micro-tip'),

    openingNav: $('opening-nav'),
    btnOpSideW: $('btn-op-side-w'),
    btnOpSideB: $('btn-op-side-b'),
    btnOpModeGuide: $('btn-op-mode-guide'),
    btnOpModeTest: $('btn-op-mode-test'),
    openingPicker: $('opening-picker'),
    openingStepBadge: $('opening-step-badge'),
    openingMasteryBadge: $('opening-mastery-badge'),
    openingSanStrip: $('opening-san-strip'),
    openingActions: $('opening-actions'),
    btnOpHint: $('btn-op-hint'),
    btnOpRetry: $('btn-op-retry'),
    btnOpBattle: $('btn-op-battle'),

    freeNav: $('free-nav'),
    freeTurnPill: $('free-turn-pill'),
    btnFreeFlip: $('btn-free-flip'),
    freeDetectBox: $('free-detect-box'),
    freeSanStrip: $('free-san-strip'),
    btnFreeToBattle: $('btn-free-to-battle'),
    freeActions: $('free-actions'),
    freeReviewStatus: $('free-review-status'),
    btnFreeLive: $('btn-free-live'),
    btnFreeUndo: $('btn-free-undo'),
    btnFreeBack: $('btn-free-back'),
    btnFreeForward: $('btn-free-forward'),
    btnFreeReset: $('btn-free-reset'),

    coachCard: $('coach-card'),
    coachAvatar: $('coach-avatar'),
    coachTitle: $('coach-title'),
    coachText: $('coach-text'),

    blunderCard: $('blunder-guard-card'),
    blunderMsg: $('blunder-msg'),
    btnBlunderCancel: $('btn-blunder-cancel'),
    btnBlunderForce: $('btn-blunder-force'),

    winCard: $('win-card'),
    winHeadline: $('win-headline'),
    winSub: $('win-sub'),
    btnWinNext: $('btn-win-next'),
    btnWinReplay: $('btn-win-replay'),

    puzzleActions: $('puzzle-actions'),
    btnHint: $('btn-hint'),
    btnRetry: $('btn-retry'),

    endgameActions: $('endgame-actions'),
    btnEgHint: $('btn-eg-hint'),
    btnEgUndo: $('btn-eg-undo'),
    btnEgNext: $('btn-eg-next'),

    battleActions: $('battle-actions'),
    battleReviewStatus: $('battle-review-status'),
    btnReviewBack: $('btn-review-back'),
    btnReviewForward: $('btn-review-forward'),
    btnReviewLive: $('btn-review-live'),
    btnBattleReset: $('btn-battle-reset'),

    modalLevels: $('modal-levels'),
    modalLevelsTitle: $('modal-levels-title'),
    levelsFilterBar: $('levels-filter-bar'),
    levelsGrid: $('levels-grid'),
    modalCalendar: $('modal-calendar'),
    calSummary: $('cal-summary'),
    calDaysGrid: $('cal-days-grid'),
    calEndgameStats: $('cal-endgame-stats'),
    modalPokedex: $('modal-pokedex'),
    pokedexGrid: $('pokedex-grid'),
    modalStickers: $('modal-stickers'),
    stickersSummary: $('stickers-summary'),
    stickersGrid: $('stickers-grid'),
    modalParent: $('modal-parent'),
    btnResetProgress: $('btn-reset-progress'),
  };

  // ==================== INITIALIZATION ====================
  function init() {
    app.theme = (app.progress.theme === 'classic' || app.progress.theme === 'sculpt' || app.progress.theme === 'pokemon')
      ? app.progress.theme
      : 'classic';
    app.boardMode = app.progress.boardMode || '3d';
    app.scene3d = app.progress.scene3d || 'focus';
    app.weather3d = app.progress.weather3d || 'sunny';
    app.battlePlayerColor = app.progress.battlePlayerColor === 'b' ? 'b' : 'w';
    app.battleDifficulty = app.progress.battleDifficulty || 'lv1';

    if (B3D && B3D.isSupported() && el.board3dContainer) {
      app.board3DReady = B3D.init(el.board3dContainer, {
        onCameraOffsetChange: (rotated) => {
          if (el.btnResetCam) {
            el.btnResetCam.classList.toggle('hidden', !rotated || !is3DMode());
          }
        },
      });
    }
    if (!app.board3DReady) {
      app.boardMode = '2d';
      if (el.boardViewBar) el.boardViewBar.classList.add('hidden');
      if (el.worldFxBar) el.worldFxBar.classList.add('hidden');
    } else {
      B3D.setScene(app.scene3d, false);
      B3D.setWeather(app.weather3d);
    }

    const unlockOnce = () => {
      A.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('touchstart', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('touchstart', unlockOnce, { passive: true });

    bindEvents();
    applyBoardMode(app.boardMode, false);
    updateWorldFxBar();
    updateTopBar();
    saveProgress();
    renderHome();
    showView('home');
  }

  function applyPieceTheme(nextTheme, autoSyncScene = true) {
    if (nextTheme !== 'classic' && nextTheme !== 'sculpt' && nextTheme !== 'pokemon') return;
    app.theme = nextTheme;
    if (autoSyncScene && app.board3DReady && B3D) {
      if ((nextTheme === 'classic' || nextTheme === 'sculpt') && app.scene3d !== 'focus') {
        app.scene3d = 'focus';
        app.weather3d = B3D.setScene('focus', true);
      } else if (nextTheme === 'pokemon' && app.scene3d === 'focus') {
        app.scene3d = 'meadow';
        app.weather3d = B3D.setScene('meadow', true);
      }
      updateWorldFxBar();
    }
    saveProgress();
    updateTopBar();
    renderHome();
    if (app.view !== 'home') renderBoard();
  }

  function updateWorldFxBar() {
    document.querySelectorAll('.fx-pill[data-scene]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-scene') === app.scene3d);
    });
    document.querySelectorAll('.fx-pill[data-weather]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-weather') === app.weather3d);
    });
  }

  function applyScene3D(sceneId) {
    if (!app.board3DReady || !B3D) return;
    app.scene3d = sceneId;
    app.weather3d = B3D.setScene(sceneId, true);
    saveProgress();
    updateWorldFxBar();
  }

  function applyWeather3D(weatherId) {
    if (!app.board3DReady || !B3D) return;
    app.weather3d = weatherId;
    B3D.setWeather(weatherId);
    saveProgress();
    updateWorldFxBar();
  }

  function applyBoardMode(mode, shouldSave = true) {
    if (!app.board3DReady) mode = '2d';
    app.boardMode = mode;
    if (shouldSave) saveProgress();

    const use3D = is3DMode();
    if (el.boardFrame) el.boardFrame.classList.toggle('mode-3d', use3D);
    if (el.worldFxBar) el.worldFxBar.classList.toggle('hidden', !use3D);
    if (el.board3dContainer) el.board3dContainer.classList.toggle('hidden', !use3D);
    if (el.board) el.board.classList.toggle('hidden', use3D);
    if (el.overlay) el.overlay.classList.toggle('hidden', use3D);
    if (el.btnResetCam && !use3D) el.btnResetCam.classList.add('hidden');

    document.querySelectorAll('.view-mode-btn[data-board-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-board-mode') === mode);
    });

    if (B3D && app.board3DReady) {
      if (use3D) {
        B3D.setCameraPreset(mode);
        B3D.setVisible(app.view !== 'home');
      } else {
        B3D.clearDrag3D();
        B3D.setVisible(false);
      }
    }

    if (app.view !== 'home' && app.state) {
      renderBoard();
    }
  }

  function bindEvents() {
    el.btnHome.addEventListener('click', () => {
      A.playSelect();
      A.stopSpeech();
      app.battleSessionId++;
      app.openingSessionId++;
      app.aiThinking = false;
      showView('home');
      renderHome();
    });

    el.btnCheckinLog.addEventListener('click', openCalendarModal);
    el.btnOpenCalendar.addEventListener('click', openCalendarModal);
    el.btnClaimDaily.addEventListener('click', claimDailyReward);

    el.btnTheme.addEventListener('click', () => {
      A.playSelect();
      const order = ['classic', 'sculpt', 'pokemon'];
      const next = order[(order.indexOf(app.theme) + 1) % order.length];
      applyPieceTheme(next, true);
    });

    document.querySelectorAll('.theme-mode-btn[data-piece-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        A.playSelect();
        applyPieceTheme(btn.getAttribute('data-piece-theme'), true);
      });
    });

    el.btnSound.addEventListener('click', () => {
      A.toggleSound();
      updateTopBar();
    });

    const onToggleFs = () => {
      A.playSelect();
      toggleFullscreen();
    };
    if (el.btnFullscreen) el.btnFullscreen.addEventListener('click', onToggleFs);
    if (el.btnBoardFullscreen) el.btnBoardFullscreen.addEventListener('click', onToggleFs);
    if (el.btnFsExit) {
      el.btnFsExit.addEventListener('click', () => {
        A.playSelect();
        exitFullscreen();
      });
    }
    if (el.btnFsHome) {
      el.btnFsHome.addEventListener('click', () => {
        el.btnHome.click();
      });
    }
    if (el.btnFsSound) {
      el.btnFsSound.addEventListener('click', () => {
        A.toggleSound();
        updateTopBar();
      });
    }

    const onNativeFsChange = () => {
      const nativeActive = !!getNativeFullscreenEl();
      if (!nativeActive && app.isFullscreen && app.usedNativeFullscreen) {
        app.isFullscreen = false;
        app.usedNativeFullscreen = false;
        syncFullscreenUI();
        scheduleBoardResize();
      } else if (nativeActive && !app.isFullscreen) {
        app.isFullscreen = true;
        app.usedNativeFullscreen = true;
        syncFullscreenUI();
        scheduleBoardResize();
      }
    };
    document.addEventListener('fullscreenchange', onNativeFsChange);
    document.addEventListener('webkitfullscreenchange', onNativeFsChange);
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && app.isFullscreen && !getNativeFullscreenEl()) {
        exitFullscreen();
      }
    });

    el.btnPokedex.addEventListener('click', () => {
      A.playSelect();
      renderPokedex();
      el.modalPokedex.classList.remove('hidden');
    });

    el.btnStickers.addEventListener('click', () => {
      A.playSelect();
      renderStickers();
      el.modalStickers.classList.remove('hidden');
    });

    el.btnParent.addEventListener('click', () => {
      A.playSelect();
      el.modalParent.classList.remove('hidden');
    });

    document.querySelectorAll('.modal-close').forEach((btn) => {
      btn.addEventListener('click', () => {
        A.playSelect();
        const target = btn.getAttribute('data-close');
        $(target).classList.add('hidden');
      });
    });

    document.querySelectorAll('.modal').forEach((m) => {
      m.addEventListener('click', (ev) => {
        if (ev.target === m) m.classList.add('hidden');
      });
    });

    el.btnResetProgress.addEventListener('click', () => {
      if (window.confirm('确定要清除所有闯关星星、打卡记录和贴纸重新开始吗？')) {
        app.progress = {
          solved: {},
          battleWins: 0,
          endgameClears: { two_rooks: 0, one_queen: 0, one_rook: 0 },
          bonusStars: 0,
          checkins: [],
          dailyLog: {},
          theme: app.theme,
        };
        saveProgress();
        updateTopBar();
        renderHome();
        el.modalParent.classList.add('hidden');
      }
    });

    el.coachCard.addEventListener('click', () => {
      A.playPokemonVoice(getPlayerColor(), 'q');
    });

    // Puzzle navigation
    el.btnPrevLevel.addEventListener('click', () => {
      if (app.puzzleIdx > 0) {
        A.playSelect();
        startPuzzle(app.worldId, app.puzzleIdx - 1);
      }
    });

    el.btnNextLevel.addEventListener('click', () => {
      const world = getCurrentWorld();
      if (world && app.puzzleIdx < world.puzzles.length - 1) {
        A.playSelect();
        startPuzzle(app.worldId, app.puzzleIdx + 1);
      }
    });

    el.btnOpenLevels.addEventListener('click', () => {
      A.playSelect();
      renderLevelPicker();
      el.modalLevels.classList.remove('hidden');
    });

    el.btnHint.addEventListener('click', triggerHint);
    el.btnRetry.addEventListener('click', () => {
      A.playSelect();
      startPuzzle(app.worldId, app.puzzleIdx);
    });

    // Endgame controls
    el.btnToggleFence.addEventListener('click', () => {
      A.playSelect();
      app.endgameFenceEnabled = !app.endgameFenceEnabled;
      updateEndgameToggles();
      renderBoard();
    });

    el.btnToggleEgGuard.addEventListener('click', () => {
      A.playSelect();
      app.endgameGuardEnabled = !app.endgameGuardEnabled;
      updateEndgameToggles();
    });

    el.btnEgHint.addEventListener('click', triggerEndgameHint);
    el.btnEgUndo.addEventListener('click', undoEndgameMove);
    el.btnEgNext.addEventListener('click', () => {
      A.playSelect();
      const drill = getCurrentEndgameDrill();
      const nextSetup = (app.endgameSetupIdx + 1) % drill.fens.length;
      startEndgameDrill(app.endgameDrillId, nextSetup);
    });

    // Win card buttons
    el.btnWinNext.addEventListener('click', () => {
      A.playSelect();
      if (app.view === 'puzzle') {
        const world = getCurrentWorld();
        if (world && app.puzzleIdx < world.puzzles.length - 1) {
          startPuzzle(app.worldId, app.puzzleIdx + 1);
        } else {
          showView('home');
          renderHome();
        }
      } else if (app.view === 'endgame') {
        const drill = getCurrentEndgameDrill();
        startEndgameDrill(app.endgameDrillId, (app.endgameSetupIdx + 1) % drill.fens.length);
      } else if (app.view === 'opening') {
        const op = getCurrentOpening();
        startBattleFromPosition(
          E.toFEN(app.state),
          app.openingSide,
          `${op.icon} ${op.name}实战`
        );
      } else {
        startBattle(app.battlePresetId);
      }
    });

    el.btnWinReplay.addEventListener('click', () => {
      A.playSelect();
      if (app.view === 'puzzle') startPuzzle(app.worldId, app.puzzleIdx);
      else if (app.view === 'endgame') startEndgameDrill(app.endgameDrillId, app.endgameSetupIdx);
      else if (app.view === 'opening') startOpening(app.openingId, app.openingSide, app.openingMode);
      else startBattle(app.battlePresetId);
    });

    // Opening Academy controls
    if (el.btnOpSideW) {
      el.btnOpSideW.addEventListener('click', () => {
        if (app.openingSide === 'w') return;
        A.playPokemonVoice('w', 'k');
        startOpening(app.openingId, 'w', app.openingMode);
      });
    }
    if (el.btnOpSideB) {
      el.btnOpSideB.addEventListener('click', () => {
        if (app.openingSide === 'b') return;
        A.playPokemonVoice('b', 'k');
        startOpening(app.openingId, 'b', app.openingMode);
      });
    }
    if (el.btnOpModeGuide) {
      el.btnOpModeGuide.addEventListener('click', () => {
        if (app.openingMode === 'guide') return;
        A.playSelect();
        startOpening(app.openingId, app.openingSide, 'guide');
      });
    }
    if (el.btnOpModeTest) {
      el.btnOpModeTest.addEventListener('click', () => {
        if (app.openingMode === 'test') return;
        A.playSelect();
        startOpening(app.openingId, app.openingSide, 'test');
      });
    }
    if (el.btnOpHint) el.btnOpHint.addEventListener('click', () => showOpeningHint(true));
    if (el.btnOpRetry) {
      el.btnOpRetry.addEventListener('click', () => {
        A.playSelect();
        startOpening(app.openingId, app.openingSide, app.openingMode);
      });
    }
    if (el.btnOpBattle) {
      el.btnOpBattle.addEventListener('click', () => {
        A.playSelect();
        const op = getCurrentOpening();
        startBattleFromPosition(E.toFEN(app.state), app.openingSide, `${op.icon} ${op.name}实战`);
      });
    }

    // Free Board Mode controls
    if (el.btnFreeFlip) {
      el.btnFreeFlip.addEventListener('click', () => {
        A.playSelect();
        app.freeFlipped = !app.freeFlipped;
        updateFreeUI();
        renderBoard();
      });
    }
    if (el.btnFreeToBattle) {
      el.btnFreeToBattle.addEventListener('click', () => {
        A.playSelect();
        const curState = getDisplayedState() || app.state;
        const playerCol = app.freeFlipped ? 'b' : 'w';
        const detected = app.freeLastDetectedName ? `${app.freeLastDetectedName}实战` : '自定义摆棋实战';
        startBattleFromPosition(E.toFEN(curState), playerCol, detected);
      });
    }
    if (el.btnFreeUndo) el.btnFreeUndo.addEventListener('click', undoFreeMove);
    if (el.btnFreeBack) el.btnFreeBack.addEventListener('click', () => stepFreeReview(-1));
    if (el.btnFreeForward) el.btnFreeForward.addEventListener('click', () => stepFreeReview(1));
    if (el.btnFreeLive) el.btnFreeLive.addEventListener('click', jumpToLiveFree);
    if (el.btnFreeReset) {
      el.btnFreeReset.addEventListener('click', () => {
        A.playSelect();
        startFreeBoard(app.freeFlipped);
      });
    }

    // Battle controls (Side Picker + Multi-step Read-Only Review, NO undo!)
    if (el.btnSideW) {
      el.btnSideW.addEventListener('click', () => {
        if (app.battlePlayerColor === 'w') return;
        A.playPokemonVoice('w', 'k');
        startBattle(app.battlePresetId, 'w');
      });
    }
    if (el.btnSideB) {
      el.btnSideB.addEventListener('click', () => {
        if (app.battlePlayerColor === 'b') return;
        A.playPokemonVoice('b', 'k');
        startBattle(app.battlePresetId, 'b');
      });
    }

    el.btnToggleShield.addEventListener('click', () => {
      A.playSelect();
      app.shieldEnabled = !app.shieldEnabled;
      updateBattleToggles();
    });

    el.btnToggleRadar.addEventListener('click', () => {
      A.playSelect();
      app.radarEnabled = !app.radarEnabled;
      updateBattleToggles();
      renderBoard();
    });

    if (el.btnReviewBack) {
      el.btnReviewBack.addEventListener('click', () => stepBattleReview(-1));
    }
    if (el.btnReviewForward) {
      el.btnReviewForward.addEventListener('click', () => stepBattleReview(1));
    }
    if (el.btnReviewLive) {
      el.btnReviewLive.addEventListener('click', jumpToLiveBattle);
    }
    el.btnBattleReset.addEventListener('click', () => {
      A.playSelect();
      startBattle(app.battlePresetId, app.battlePlayerColor);
    });

    // Shared Blunder / Stalemate Guard Confirmation buttons
    el.btnBlunderCancel.addEventListener('click', () => {
      A.playSelect();
      app.pendingGuardMove = null;
      app.overlayArrows = [];
      el.blunderCard.classList.add('hidden');
      setCoach('好决定！我们再找一个更稳妥的好格子吧！', '皮卡丘小教练');
      renderBoard();
    });

    el.btnBlunderForce.addEventListener('click', () => {
      const mv = app.pendingGuardMove;
      app.pendingGuardMove = null;
      app.overlayArrows = [];
      el.blunderCard.classList.add('hidden');
      if (!mv) return;
      if (app.view === 'endgame') commitEndgameMove(mv);
      else if (app.view === 'battle') commitBattleMove(mv);
    });

    // 3D / Pseudo-3D / 2D Board View Switcher
    document.querySelectorAll('.view-mode-btn[data-board-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        A.playSelect();
        applyBoardMode(btn.getAttribute('data-board-mode'), true);
      });
    });

    if (el.btnResetCam) {
      el.btnResetCam.addEventListener('click', () => {
        A.playSelect();
        if (B3D && app.board3DReady) B3D.resetCamera();
      });
    }

    // 3D Scene Diorama & Dynamic Weather Switchers
    document.querySelectorAll('.fx-pill[data-scene]').forEach((btn) => {
      btn.addEventListener('click', () => {
        A.playSelect();
        applyScene3D(btn.getAttribute('data-scene'));
      });
    });

    document.querySelectorAll('.fx-pill[data-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        A.playSelect();
        applyWeather3D(btn.getAttribute('data-weather'));
      });
    });

    // Unified Pointer Events on both 2D Chessboard & 3D Arena Canvas
    el.board.addEventListener('pointerdown', onBoardPointerDown);
    if (el.board3dContainer) {
      el.board3dContainer.addEventListener('pointerdown', onBoardPointerDown);
    }
    window.addEventListener('pointermove', onWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);
  }

  let fsToastTimer = null;

  function getNativeFullscreenEl() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function showFsToast(msg, ms = 3800) {
    if (!el.fsToast) return;
    el.fsToast.textContent = msg;
    el.fsToast.classList.remove('hidden');
    if (fsToastTimer) clearTimeout(fsToastTimer);
    fsToastTimer = setTimeout(() => {
      el.fsToast.classList.add('hidden');
    }, ms);
  }

  function scheduleBoardResize() {
    const doResize = () => {
      if (B3D && app.board3DReady && is3DMode()) B3D.resize();
    };
    requestAnimationFrame(doResize);
    setTimeout(doResize, 120);
    setTimeout(doResize, 320);
  }

  function syncFullscreenUI() {
    const fs = !!app.isFullscreen;
    document.body.classList.toggle('is-fullscreen', fs);
    document.body.classList.toggle('in-play-view', app.view !== 'home');
    if (el.btnFullscreen) el.btnFullscreen.classList.toggle('active', fs);
    if (el.fsIcon) el.fsIcon.textContent = fs ? '✕' : '⛶';
    if (el.fsLabel) el.fsLabel.textContent = fs ? '退出全屏' : '全屏';
    if (el.btnBoardFullscreen) {
      el.btnBoardFullscreen.classList.toggle('active', fs);
      el.btnBoardFullscreen.textContent = fs ? '✕ 退出全屏' : '⛶ 全屏';
    }
    if (el.fsFloatingBar) {
      el.fsFloatingBar.classList.toggle('hidden', !(fs && app.view !== 'home'));
    }
  }

  function enterFullscreen() {
    app.isFullscreen = true;
    app.usedNativeFullscreen = false;
    const rootEl = document.documentElement;
    const req = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
    if (typeof req === 'function' && !getNativeFullscreenEl()) {
      try {
        const res = req.call(rootEl);
        app.usedNativeFullscreen = true;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            app.usedNativeFullscreen = false;
          });
        }
      } catch (_) {
        app.usedNativeFullscreen = false;
      }
    } else if (!app.fsIosTipShown && !window.navigator.standalone && /iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      app.fsIosTipShown = true;
      showFsToast('✨ 已开启沉浸大棋盘！点 Safari 分享 ➔「添加到主屏幕」还能隐藏地址栏真全屏');
    }
    syncFullscreenUI();
    try { window.scrollTo(0, 0); } catch (_) {}
    scheduleBoardResize();
  }

  function exitFullscreen() {
    app.isFullscreen = false;
    app.usedNativeFullscreen = false;
    const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
    if (getNativeFullscreenEl() && typeof exitFn === 'function') {
      try {
        const res = exitFn.call(document);
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch (_) {}
    }
    syncFullscreenUI();
    scheduleBoardResize();
  }

  function toggleFullscreen() {
    if (app.isFullscreen) exitFullscreen();
    else enterFullscreen();
  }

  function updateTopBar() {
    el.starCount.textContent = String(getTotalStars());
    el.topStreakLabel.textContent = `连签 ${getStreakDays()} 天`;
    const themeMeta = app.theme === 'classic'
      ? { icon: '♟️', label: '经典专注' }
      : app.theme === 'sculpt'
        ? { icon: '🤍', label: '白黑精灵' }
        : { icon: '🌈', label: '彩色乐园' };
    el.themeIcon.textContent = themeMeta.icon;
    el.themeLabel.textContent = themeMeta.label;
    document.querySelectorAll('.theme-mode-btn[data-piece-theme]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-piece-theme') === app.theme);
    });
    const muted = !A.isSoundEnabled();
    el.btnSound.classList.toggle('muted', muted);
    if (el.btnFsSound) el.btnFsSound.classList.toggle('muted', muted);
    el.btnHome.classList.toggle('hidden', app.view === 'home');
    syncFullscreenUI();
  }

  function showView(name) {
    if (name !== 'battle') {
      app.battleSessionId++;
      app.aiThinking = false;
    }
    if (name !== 'opening') {
      app.openingSessionId++;
    }
    if (name !== 'battle' && name !== 'opening' && name !== 'free') {
      if (el.coachAvatar) el.coachAvatar.innerHTML = P.getPieceSVG('w', 'q', 'pokemon');
    }
    app.view = name;
    syncFullscreenUI();
    try { window.scrollTo(0, 0); } catch (_) {}
    scheduleBoardResize();
    el.viewHome.classList.toggle('hidden', name !== 'home');
    el.viewPlay.classList.toggle('hidden', name === 'home');
    el.puzzleNav.classList.toggle('hidden', name !== 'puzzle');
    el.puzzleActions.classList.toggle('hidden', name !== 'puzzle');
    el.endgameNav.classList.toggle('hidden', name !== 'endgame');
    el.endgameActions.classList.toggle('hidden', name !== 'endgame');
    el.battleNav.classList.toggle('hidden', name !== 'battle');
    el.battleActions.classList.toggle('hidden', name !== 'battle');
    if (el.openingNav) el.openingNav.classList.toggle('hidden', name !== 'opening');
    if (el.openingActions) el.openingActions.classList.toggle('hidden', name !== 'opening');
    if (el.freeNav) el.freeNav.classList.toggle('hidden', name !== 'free');
    if (el.freeActions) el.freeActions.classList.toggle('hidden', name !== 'free');
    if (B3D && app.board3DReady) {
      B3D.setVisible(name !== 'home' && is3DMode());
    }
    updateTopBar();
  }

  // ==================== DAILY CHECK-IN & HOME SCREEN ====================
  function renderDailyCard() {
    const today = getTodayStr();
    const daily = getTodayDaily();
    const streak = getStreakDays();
    const checkinSet = new Set(app.progress.checkins || []);

    el.dailyDatePill.textContent = `${formatShortDate(today)} ${getWeekdayZh(today)}`;
    el.dailyStreakNum.textContent = String(streak);

    // Render last 7 days stamp strip (ending with Today on the right!)
    el.weekStamps.innerHTML = '';
    for (let offset = -6; offset <= 0; offset++) {
      const ds = getTodayStr(offset);
      const stamped = checkinSet.has(ds);
      const isToday = offset === 0;
      const cell = document.createElement('div');
      cell.className = `day-stamp ${stamped ? 'stamped' : ''} ${isToday ? 'today' : ''}`;
      cell.innerHTML = `
        <div class="stamp-ball">${stamped ? '' : isToday ? '⭐' : '·'}</div>
        <span>${isToday ? '今天' : getWeekdayZh(ds)}</span>
      `;
      el.weekStamps.appendChild(cell);
    }

    // Render 3 Daily Quests
    const quests = [
      {
        title: '🎯 棋感小闯关',
        desc: '任意完成 2 关（抓落单/护伙伴/一步杀）',
        cur: Math.min(daily.puzzles, DAILY_TARGETS.puzzles),
        target: DAILY_TARGETS.puzzles,
        action: () => {
          // Jump to first unsolved Mate-in-1 or Capture puzzle
          const w = Z.WORLDS[2];
          let idx = w.puzzles.findIndex((p) => !app.progress.solved[p.id]);
          if (idx === -1) idx = Math.floor(Math.random() * w.puzzles.length);
          startPuzzle(w.id, idx);
        },
      },
      {
        title: '🔥 杀王残局特训',
        desc: '完成 1 次杀王（双车 / 单后 / 单车任选）',
        cur: Math.min(daily.endgame, DAILY_TARGETS.endgame),
        target: DAILY_TARGETS.endgame,
        action: () => startEndgameDrill(app.endgameDrillId, app.endgameSetupIdx),
      },
      {
        title: '⚔️ 大师挑战赛练手',
        desc: '在大师挑战赛走满 5 步或赢 1 盘',
        cur: Math.min(daily.battleMoves, DAILY_TARGETS.battleMoves),
        target: DAILY_TARGETS.battleMoves,
        action: () => startBattle(app.battlePresetId),
      },
    ];

    el.questList.innerHTML = '';
    for (const q of quests) {
      const done = q.cur >= q.target;
      const pct = Math.round((q.cur / q.target) * 100);
      const item = document.createElement('button');
      item.className = `quest-item ${done ? 'done' : ''}`;
      item.innerHTML = `
        <div class="quest-head">
          <span>${q.title}</span>
          <span>${done ? '✅' : '➔'}</span>
        </div>
        <div class="quest-desc">${q.desc}</div>
        <div class="quest-bar-row">
          <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
          <span class="quest-count">${q.cur}/${q.target}</span>
        </div>
      `;
      item.addEventListener('click', () => {
        A.playSelect();
        q.action();
      });
      el.questList.appendChild(item);
    }

    // Daily Reward Claim Button State
    const allDone = isDailyAllDone();
    el.btnClaimDaily.classList.remove('ready', 'claimed');
    if (daily.claimed) {
      el.btnClaimDaily.disabled = true;
      el.btnClaimDaily.classList.add('claimed');
      el.btnClaimDaily.textContent = `✅ 今日已打卡盖章！已领取 ⭐⭐⭐ 奖励（已连续打卡 ${streak} 天 🔥）`;
    } else if (allDone) {
      el.btnClaimDaily.disabled = false;
      el.btnClaimDaily.classList.add('ready');
      el.btnClaimDaily.textContent = '🎁 今日 3 个任务全部完成！点我盖精灵球印章领 ⭐⭐⭐ 大奖！';
    } else {
      const remaining = quests.filter((q) => q.cur < q.target).length;
      el.btnClaimDaily.disabled = true;
      el.btnClaimDaily.textContent = `还差 ${remaining} 个小任务就能戳精灵球打卡领 ⭐⭐⭐ 大奖！点上面任务立刻去练 👆`;
    }
  }

  function claimDailyReward() {
    const today = getTodayStr();
    const daily = getTodayDaily();
    if (daily.claimed || !isDailyAllDone()) return;

    daily.claimed = true;
    app.progress.bonusStars = (app.progress.bonusStars || 0) + 3;
    if (!app.progress.checkins.includes(today)) {
      app.progress.checkins.push(today);
    }
    saveProgress();
    updateTopBar();
    renderDailyCard();

    A.playWin();
    setTimeout(() => A.playPokemonVoice('w', 'q'), 700);
    launchConfetti();
  }

  function openCalendarModal() {
    A.playSelect();
    const streak = getStreakDays();
    const totalDays = (app.progress.checkins || []).length;
    const ec = app.progress.endgameClears || {};

    el.calSummary.innerHTML = `
      <div class="cal-stat-box">
        <div class="cal-stat-num">🔥 ${streak} 天</div>
        <div class="cal-stat-label">当前连续打卡</div>
      </div>
      <div class="cal-stat-box">
        <div class="cal-stat-num">🔴 ${totalDays} 天</div>
        <div class="cal-stat-label">累计打卡天数</div>
      </div>
      <div class="cal-stat-box">
        <div class="cal-stat-num">⭐ ${getTotalStars()}</div>
        <div class="cal-stat-label">总星星数</div>
      </div>
    `;

    const checkinSet = new Set(app.progress.checkins || []);
    el.calDaysGrid.innerHTML = '';
    for (let offset = -13; offset <= 0; offset++) {
      const ds = getTodayStr(offset);
      const stamped = checkinSet.has(ds);
      const isToday = offset === 0;
      const cell = document.createElement('div');
      cell.className = `day-stamp ${stamped ? 'stamped' : ''} ${isToday ? 'today' : ''}`;
      cell.innerHTML = `
        <div class="stamp-ball">${stamped ? '' : isToday ? '⭐' : '·'}</div>
        <span>${formatShortDate(ds)}</span>
      `;
      el.calDaysGrid.appendChild(cell);
    }

    el.calEndgameStats.innerHTML = `
      <div class="cal-stat-box">
        <div class="cal-stat-num">🔥🔥 ${ec.two_rooks || 0} 次</div>
        <div class="cal-stat-label">双车杀王</div>
      </div>
      <div class="cal-stat-box">
        <div class="cal-stat-num">⚡👑 ${ec.one_queen || 0} 次</div>
        <div class="cal-stat-label">单后杀王</div>
      </div>
      <div class="cal-stat-box">
        <div class="cal-stat-num">🔥👑 ${ec.one_rook || 0} 次</div>
        <div class="cal-stat-label">单车杀王</div>
      </div>
    `;

    el.modalCalendar.classList.remove('hidden');
  }

  function renderHome() {
    el.homeMascot.innerHTML = P.getPieceSVG('w', 'q', 'pokemon');
    el.coachAvatar.innerHTML = P.getPieceSVG('w', 'q', 'pokemon');
    updateTopBar();
    renderDailyCard();

    el.worldGrid.innerHTML = '';

    // 1. Featured Card: Opening Academy (Italian, Spanish, Four Knights, Scotch, Queen's Gambit, Sicilian, French!)
    const opClears = app.progress.openingClears || {};
    const opDoneCount = Object.keys(opClears).length;
    const opTotalCount = OP ? OP.OPENINGS.length * 2 : 16;
    const opCard = document.createElement('button');
    opCard.className = 'world-card world-opening';
    opCard.innerHTML = `
      <div class="world-icon-box">📚</div>
      <div class="world-info">
        <div class="world-title">开局道馆（意大利 · 西班牙特训）</div>
        <div class="world-sub">8 大经典国际象棋开局 · 白方/黑方双面演练 · 教练带练 + 盲背考核</div>
        <div class="world-progress-row">
          <span class="world-progress-pill">🇮🇹 意大利</span>
          <span class="world-progress-pill">🇪🇸 西班牙</span>
          <span class="world-progress-pill">⭐ ${opDoneCount} / ${opTotalCount}</span>
        </div>
      </div>
    `;
    opCard.addEventListener('click', () => {
      A.playSelect();
      startOpening(app.openingId, app.openingSide, app.openingMode);
    });
    el.worldGrid.appendChild(opCard);

    // 2. Featured Card: Free Board / Opening Recitation Mode (Play BOTH White & Black!)
    const freeCard = document.createElement('button');
    freeCard.className = 'world-card world-free';
    freeCard.innerHTML = `
      <div class="world-icon-box">🎨</div>
      <div class="world-info">
        <div class="world-title">自由摆棋（背棋谱 · 双人对弈）</div>
        <div class="world-sub">黑白两方全由自己走 · 实时识别开局名称 · 自由悔棋翻转，练背谱超顺手！</div>
        <div class="world-progress-row">
          <span class="world-progress-pill">📖 自动认开局</span>
          <span class="world-progress-pill">🔄 黑白随心摆</span>
        </div>
      </div>
    `;
    freeCard.addEventListener('click', () => {
      A.playSelect();
      startFreeBoard(false);
    });
    el.worldGrid.appendChild(freeCard);

    // 3. Featured Card: Checkmate Endgame Trainer (Double Rook / Single Queen / Single Rook!)
    const ec = app.progress.endgameClears || {};
    const egCard = document.createElement('button');
    egCard.className = 'world-card world-endgame';
    egCard.innerHTML = `
      <div class="world-icon-box">🔥</div>
      <div class="world-info">
        <div class="world-title">杀王残局特训（每日必练！）</div>
        <div class="world-sub">双车推土机杀王 · 单后皮卡丘杀王 · 单车对王杀（带封锁线 + 防逼和护盾）</div>
        <div class="world-progress-row">
          <span class="world-progress-pill">🔥🔥 双车 ${ec.two_rooks || 0} 次</span>
          <span class="world-progress-pill">⚡ 单后 ${ec.one_queen || 0} 次</span>
          <span class="world-progress-pill">🔥 单车 ${ec.one_rook || 0} 次</span>
        </div>
      </div>
    `;
    egCard.addEventListener('click', () => {
      A.playSelect();
      startEndgameDrill(app.endgameDrillId, app.endgameSetupIdx);
    });
    el.worldGrid.appendChild(egCard);

    // 3 Puzzle Worlds
    for (const world of Z.WORLDS) {
      const solvedCount = world.puzzles.filter((p) => app.progress.solved[p.id]).length;
      const pct = Math.round((solvedCount / world.puzzles.length) * 100);
      let nextIdx = world.puzzles.findIndex((p) => !app.progress.solved[p.id]);
      if (nextIdx === -1) nextIdx = 0;

      const card = document.createElement('button');
      card.className = `world-card world-${world.id}`;
      card.innerHTML = `
        <div class="world-icon-box">${world.icon}</div>
        <div class="world-info">
          <div class="world-title">${world.title}</div>
          <div class="world-sub">${world.subtitle}</div>
          <div class="world-progress-row">
            <div class="progress-bar-track"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
            <span class="world-progress-pill">⭐ ${solvedCount} / ${world.puzzles.length}</span>
          </div>
        </div>
      `;
      card.addEventListener('click', () => {
        A.playSelect();
        startPuzzle(world.id, nextIdx);
      });
      el.worldGrid.appendChild(card);
    }

    // Gentle / 5-Tier Battle Card
    const curLvObj = (AI.AI_LEVELS || []).find((l) => l.key === app.battleDifficulty) || (AI.AI_LEVELS && AI.AI_LEVELS[0]);
    const battleCard = document.createElement('button');
    battleCard.className = 'world-card world-battle';
    battleCard.innerHTML = `
      <div class="world-icon-box">⚔️</div>
      <div class="world-info">
        <div class="world-title">小智 vs 竹兰 · 大师挑战赛</div>
        <div class="world-sub">1星温柔启蒙 ➔ 5星冠军竹兰（宝宝和爸爸都能玩！）· 支持执白/执黑</div>
        <div class="world-progress-row">
          <span class="world-progress-pill">🏆 已胜利 ${app.progress.battleWins} 局</span>
          <span class="world-progress-pill">${curLvObj ? curLvObj.short : '1星 启蒙'}</span>
        </div>
      </div>
    `;
    battleCard.addEventListener('click', () => {
      A.playSelect();
      startBattle(app.battlePresetId);
    });
    el.worldGrid.appendChild(battleCard);

    // Home 6 Pokémon Squad interactive strip
    const types = ['k', 'q', 'r', 'b', 'n', 'p'];
    el.homeSquadList.innerHTML = '';
    for (const t of types) {
      const info = P.POKEMON_INFO.w[t];
      const item = document.createElement('button');
      item.className = 'squad-item';
      item.innerHTML = `
        <div class="squad-item-svg">${P.getPieceSVG('w', t, 'pokemon')}</div>
        <div class="squad-item-name">${info.short}</div>
        <div class="squad-item-role">${info.role}</div>
      `;
      item.addEventListener('click', () => {
        A.playPokemonVoice('w', t);
      });
      el.homeSquadList.appendChild(item);
    }
  }

  // ==================== CAPTURE SKILL VISUAL + SOUND FX ====================
  function triggerCaptureSkillFX(move) {
    const piece = move.piece;
    if (app.theme === 'classic') {
      A.playCapture();
      return { name: '吃子', emoji: '♟️', color: '#40916c' };
    }
    const skillColorSide = app.theme === 'sculpt' ? 'w' : piece.color;
    const skill = A.playCaptureSkill(skillColorSide, piece.type);
    const pShort = P.getPokemonShort(piece.color, piece.type, app.theme);

    if (!el.skillFxLayer) return skill;
    el.skillFxLayer.innerHTML = '';

    if (is3DMode() && B3D) {
      B3D.playCaptureFX(move, skill);
    } else {
      const flipped = isBoardFlipped();
      const dispC = flipped ? 7 - move.to.c : move.to.c;
      const dispR = flipped ? 7 - move.to.r : move.to.r;
      const leftPct = (dispC + 0.5) * 12.5;
      const topPct = (dispR + 0.5) * 12.5;
      const burst = document.createElement('div');
      burst.className = 'skill-burst';
      burst.style.left = `${leftPct}%`;
      burst.style.top = `${topPct}%`;
      burst.style.setProperty('--fx-color', skill.color);
      burst.innerHTML = `<span class="skill-burst-ring"></span><span class="skill-burst-emoji">${skill.emoji}</span>`;
      el.skillFxLayer.appendChild(burst);
    }

    const banner = document.createElement('div');
    banner.className = 'skill-banner';
    banner.style.setProperty('--fx-color', skill.color);
    banner.textContent = `${skill.emoji} ${pShort}使出了「${skill.name}」！`;
    el.skillFxLayer.appendChild(banner);

    setTimeout(() => {
      if (el.skillFxLayer) el.skillFxLayer.innerHTML = '';
    }, 1500);

    return skill;
  }

  function setCoach(text, title = '皮卡丘小教练') {
    el.coachTitle.textContent = title;
    el.coachText.textContent = text;
    app.lastCoachVoice = text;
  }

  // ==================== PUZZLE MODE ====================
  function getCurrentWorld() {
    return Z.WORLDS.find((w) => w.id === app.worldId) || null;
  }

  function getCurrentPuzzle() {
    const w = getCurrentWorld();
    return w ? w.puzzles[app.puzzleIdx] : null;
  }

  function startPuzzle(worldId, idx) {
    app.worldId = worldId;
    app.puzzleIdx = idx;
    app.puzzleSolved = false;
    app.hintStage = 0;
    app.selectedSq = null;
    app.legalTargets = [];
    app.lastMove = null;
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    app.overlayArrows = [];
    app.overlayMarks = [];
    app.escapeHighlightSqs = [];
    app.pendingGuardMove = null;
    app.aiThinking = false;

    const world = getCurrentWorld();
    const puzzle = getCurrentPuzzle();
    app.state = E.parseFEN(puzzle.fen);

    el.winCard.classList.add('hidden');
    el.blunderCard.classList.add('hidden');

    el.levelWorldTag.textContent = `${world.icon} ${world.title}`;
    el.levelNumText.textContent = `第 ${idx + 1} / ${world.puzzles.length} 关：${puzzle.title} ▾`;
    el.btnPrevLevel.disabled = idx === 0;
    el.btnNextLevel.disabled = idx === world.puzzles.length - 1;

    showView('puzzle');
    renderBoard();
    setCoach(puzzle.prompt, `第 ${idx + 1} 关 · ${puzzle.title}`);
  }

  function triggerHint() {
    if (app.puzzleSolved) return;
    const puzzle = getCurrentPuzzle();
    if (!puzzle) return;

    A.playHint();
    app.hintStage = Math.min(2, app.hintStage + 1);
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];

    const fromRC = E.sqToRC(puzzle.hintPiece);
    const toRC = E.sqToRC(puzzle.hintTarget);
    const piece = app.state.board[fromRC.r][fromRC.c];
    const pName = piece ? P.getPokemonName(piece.color, piece.type, app.theme) : '小伙伴';

    if (app.hintStage === 1) {
      app.overlayArrows = [];
      if (app.worldId === 'defend') {
        const vuln = E.findVulnerablePieces(app.state.board, 'w');
        if (vuln.length > 0) {
          const v = vuln[0];
          app.overlayArrows.push({
            from: v.attackerMove.from,
            to: { r: v.r, c: v.c },
            color: '#ff4d6d',
            dashed: true,
          });
        }
      }
      selectSquare(fromRC.r, fromRC.c, false);
      setCoach(`提示 1：点一点发光的【${pName}】，看看它能走到哪里？`, '💡 小灯泡提示');
    } else {
      app.overlayArrows = [{ from: fromRC, to: toRC, color: '#ffb703', dashed: false }];
      selectSquare(fromRC.r, fromRC.c, false);
      setCoach(`提示 2：沿着金色大箭头，把【${pName}】走到绿色发光的格子试试看！`, '💡 超级提示');
    }
    renderBoard();
  }

  function handlePuzzleMove(move) {
    const worldId = app.worldId;
    const nextState = E.makeMove(app.state, move);
    const movedName = P.getPokemonShort(move.piece.color, move.piece.type, app.theme);

    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    app.escapeHighlightSqs = [];
    app.overlayArrows = [];
    app.overlayMarks = [];

    if (worldId === 'capture') {
      if (!move.captured) {
        bounceWrongMove(move, `这步没有抓到竹兰队的精灵哦！再找找看，哪一只精灵落单没人保护？`);
        return;
      }
      const safety = E.analyzeMoveSafety(app.state, move);
      if (safety.safe) {
        const capName = P.getPokemonShort('b', move.captured.type, app.theme);
        completePuzzle(move, nextState, `太棒啦！${movedName}一口气安全收服了落单的${capName}！`);
      } else {
        const defPiece = safety.attacker ? safety.attacker.piece : null;
        const defName = defPiece ? P.getPokemonShort('b', defPiece.type, app.theme) : '对手伙伴';
        if (safety.attacker) {
          app.overlayArrows = [{ from: safety.attacker.from, to: move.to, color: '#ff4d6d', dashed: true }];
        }
        bounceWrongMove(
          move,
          `哎呀！那只精灵有【${defName}】在保护呢，吃掉它你的${movedName}会被反吃哦！换一只真正落单的吧！`
        );
      }
      return;
    }

    if (worldId === 'defend') {
      if (E.isCheckmate(nextState)) {
        completePuzzle(move, nextState, `哇塞！你不仅救了伙伴，还一步将死了对手！太厉害啦！`);
        return;
      }
      const vulnAfter = E.findVulnerablePieces(nextState.board, 'w');
      if (vulnAfter.length === 0) {
        const msg = move.captured
          ? `好机智！你直接把捣蛋的精灵收服了，伙伴们全都安全啦！`
          : `太棒啦！所有精灵伙伴都躲到安全的地方啦，真有全局感！`;
        completePuzzle(move, nextState, msg);
      } else {
        const danger = vulnAfter[0];
        const attName = P.getPokemonShort('b', danger.attackerMove.piece.type, app.theme);
        const vicName = P.getPokemonShort('w', danger.piece.type, app.theme);
        const movedToSameDanger = danger.r === move.to.r && danger.c === move.to.c;
        app.overlayArrows = [{ from: danger.attackerMove.from, to: { r: danger.r, c: danger.c }, color: '#ff4d6d', dashed: true }];
        if (movedToSameDanger) {
          bounceWrongMove(move, `哎呀！新格子也被【${attName}】瞄准啦，再换一个更安全的小房子吧！`);
        } else {
          bounceWrongMove(move, `小心哦！【${attName}】正瞄准你的【${vicName}】呢，快去保护或移走它吧！`);
        }
      }
      return;
    }

    if (worldId === 'mate1') {
      if (E.isCheckmate(nextState)) {
        const info = E.analyzeKingSurroundings(nextState, 'b');
        if (info) {
          app.overlayMarks = info.squares
            .filter((sq) => {
              const occ = nextState.board[sq.r][sq.c];
              return !(occ && occ.color === 'w');
            })
            .map((sq) => ({ r: sq.r, c: sq.c, type: 'lock' }));
          app.overlayMarks.push({ r: info.king.r, c: info.king.c, type: 'check' });
        }
        const promoText = move.promotion ? '伊布冲到底线召唤出王牌皮卡丘，' : '';
        completePuzzle(move, nextState, `耶！${promoText}一步将死！竹兰国王周围全被封锁，无路可逃啦！`);
      } else if (E.isInCheck(nextState.board, 'b')) {
        const blackReplies = E.generateLegalMoves(nextState, 'b');
        const kingEscape = blackReplies.find((m) => m.piece.type === 'k');
        const captureChecker = blackReplies.find((m) => m.to.r === move.to.r && m.to.c === move.to.c);

        if (captureChecker) {
          const capName = P.getPokemonShort('b', captureChecker.piece.type, app.theme);
          app.overlayArrows = [{ from: captureChecker.from, to: move.to, color: '#ff4d6d', dashed: true }];
          bounceWrongMove(
            move,
            `差点成功啦！你将军了，不过对手的【${capName}】能把你的${movedName}吃掉哦，找个有伙伴保护的格子吧！`
          );
        } else if (kingEscape) {
          app.escapeHighlightSqs = [kingEscape.to];
          app.overlayArrows = [{ from: kingEscape.from, to: kingEscape.to, color: '#3b9ae1', dashed: true }];
          bounceWrongMove(
            move,
            `好接近啦！你将军了，但竹兰国王还能逃到亮蓝色的格子哦！想想怎么把路全堵死？`
          );
        } else {
          const blocker = blackReplies[0];
          if (blocker) app.overlayArrows = [{ from: blocker.from, to: blocker.to, color: '#3b9ae1', dashed: true }];
          bounceWrongMove(move, `好接近啦！你将军了，但对手还能派精灵挡在中间哦！再试试一步将死！`);
        }
      } else {
        bounceWrongMove(move, `这步还没有“将军”竹兰国王哦！看看哪一步能直接抓到国王，并且让她无路可逃？`);
      }
    }
  }

  function bounceWrongMove(move, message) {
    A.playGentleBounce();
    app.selectedSq = null;
    app.legalTargets = [];
    app.wrongSq = move.from;
    setCoach(message, '皮卡丘小教练');
    renderBoard();
    setTimeout(() => {
      app.wrongSq = null;
      renderBoard();
    }, 500);
  }

  function completePuzzle(move, nextState, praiseMsg) {
    const puzzle = getCurrentPuzzle();
    const prevStars = getTotalStars();
    const isFirstClear = !app.progress.solved[puzzle.id];
    app.progress.solved[puzzle.id] = true;
    recordDailyProgress('puzzles', 1);

    const newStars = getTotalStars();
    const unlockedSticker = P.STICKERS.find((s) => s.starsNeeded > prevStars && s.starsNeeded <= newStars);

    const capSkill = move.captured ? A.getCaptureSkill(move.piece.color, move.piece.type) : null;
    app.state = nextState;
    app.lastMove = {
      from: move.from,
      to: move.to,
      color: move.piece.color,
      pieceType: move.piece.type,
      isOpponent: false,
      isCapture: !!move.captured,
      skillColor: capSkill ? capSkill.color : null,
    };
    app.landedSq = move.to;
    app.selectedSq = null;
    app.legalTargets = [];
    app.puzzleSolved = true;

    updateTopBar();
    renderBoard();

    if (move.captured) {
      triggerCaptureSkillFX(move);
      const delay = move.piece.color === 'w' && move.piece.type === 'q' ? 1600 : 950;
      setTimeout(() => A.playWin(), delay);
    } else {
      A.playWin();
    }
    launchConfetti();

    const world = getCurrentWorld();
    const isLast = app.puzzleIdx === world.puzzles.length - 1;
    const daily = getTodayDaily();
    const dailyHint = daily.puzzles >= DAILY_TARGETS.puzzles ? ' · 📅 今日棋感任务已完成 ✅' : ` · 今日闯关 ${daily.puzzles}/${DAILY_TARGETS.puzzles}`;

    el.btnWinNext.textContent = isLast ? '回到冒险岛 🏠' : '下一关 ➔';
    el.winHeadline.textContent = unlockedSticker
      ? `🎉 解锁新贴纸：${unlockedSticker.name}！`
      : '🎉 太棒啦！挑战成功！';
    el.winSub.textContent = (isFirstClear ? '获得 1 颗新星星 ⭐' : '复习得真棒 ⭐') + dailyHint;

    el.winCard.classList.remove('hidden');
    setCoach(praiseMsg, '🌟 挑战成功');
  }

  // ==================== ENDGAME CHECKMATE DRILL MODE ====================
  function getCurrentEndgameDrill() {
    return AI.ENDGAME_DRILLS.find((d) => d.id === app.endgameDrillId) || AI.ENDGAME_DRILLS[0];
  }

  function startEndgameDrill(drillId, setupIdx = 0) {
    app.endgameDrillId = drillId || 'two_rooks';
    const drill = getCurrentEndgameDrill();
    app.endgameSetupIdx = setupIdx % drill.fens.length;

    app.state = E.parseFEN(drill.fens[app.endgameSetupIdx]);
    app.endgameHistory = [E.toFEN(app.state)];
    app.endgameMovesCount = 0;
    app.endgameOver = false;
    app.puzzleSolved = false;
    app.selectedSq = null;
    app.legalTargets = [];
    app.lastMove = null;
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    app.overlayArrows = [];
    app.overlayMarks = [];
    app.escapeHighlightSqs = [];
    app.pendingGuardMove = null;
    app.aiThinking = false;

    el.winCard.classList.add('hidden');
    el.blunderCard.classList.add('hidden');

    renderEndgamePresets();
    updateEndgameToggles();
    updateEndgameStats();
    showView('endgame');
    renderBoard();
    setCoach(drill.tip, `${drill.icon} ${drill.name}（摆法 ${app.endgameSetupIdx + 1}）`);
  }

  function renderEndgamePresets() {
    el.endgamePresets.innerHTML = '';
    for (const drill of AI.ENDGAME_DRILLS) {
      const btn = document.createElement('button');
      btn.className = `preset-chip ${drill.id === app.endgameDrillId ? 'active' : ''}`;
      btn.textContent = `${drill.icon} ${drill.name}`;
      btn.addEventListener('click', () => {
        A.playSelect();
        startEndgameDrill(drill.id, 0);
      });
      el.endgamePresets.appendChild(btn);
    }
  }

  function updateEndgameToggles() {
    el.btnToggleFence.classList.toggle('active', app.endgameFenceEnabled);
    el.btnToggleFence.textContent = app.endgameFenceEnabled ? '🚧 封锁线：开' : '🚧 封锁线：关';
    el.btnToggleEgGuard.classList.toggle('active', app.endgameGuardEnabled);
    el.btnToggleEgGuard.textContent = app.endgameGuardEnabled ? '🛡️ 防丢子防逼和：开' : '🛡️ 防丢子防逼和：关';
  }

  function updateEndgameStats() {
    const clears = (app.progress.endgameClears && app.progress.endgameClears[app.endgameDrillId]) || 0;
    el.endgameMoveBadge.textContent = `👣 已走 ${app.endgameMovesCount} 步`;
    el.endgameClearBadge.textContent = `🏆 本项已完成 ${clears} 次`;
  }

  function triggerEndgameHint() {
    if (app.endgameOver || app.aiThinking) return;
    const suggestion = AI.suggestEndgameMove(E, app.state);
    if (!suggestion) return;

    A.playHint();
    const mv = suggestion.move;
    app.overlayArrows = [{ from: mv.from, to: mv.to, color: '#ffb703', dashed: false }];
    selectSquare(mv.from.r, mv.from.c, false);
    setCoach(`💡 ${suggestion.reason}`, '💡 杀王小助手');
    renderBoard();
  }

  function handleEndgamePlayerMove(move) {
    if (app.aiThinking || app.endgameOver) return;

    // Endgame Guard: catch BOTH Stalemate (逼和!) AND hanging a Rook/Queen to the Black King!
    if (app.endgameGuardEnabled) {
      const nextPreview = E.makeMove(app.state, move);

      if (E.isStalemate(nextPreview)) {
        A.playGentleBounce();
        app.pendingGuardMove = move;
        app.selectedSq = null;
        app.legalTargets = [];
        app.overlayArrows = [{ from: move.from, to: move.to, color: '#ffb703', dashed: true }];
        const msg = '哎呀！这样走竹兰国王没路走又没被将军，会变成「逼和（平局）」哦！换一步给国王留一格，或者直接将军！';
        el.blunderMsg.textContent = msg;
        el.blunderCard.classList.remove('hidden');
        setCoach(msg, '🛡️ 防逼和小护盾');
        renderBoard();
        return;
      }

      const safety = E.analyzeMoveSafety(app.state, move);
      if (!safety.safe && safety.netLoss >= 4) {
        A.playGentleBounce();
        app.pendingGuardMove = move;
        app.selectedSq = null;
        app.legalTargets = [];
        const movedName = P.getPokemonShort('w', move.piece.type, app.theme);
        app.overlayArrows = [];
        if (safety.attacker) {
          app.overlayArrows.push({ from: safety.attacker.from, to: move.to, color: '#ff4d6d', dashed: true });
        }
        app.overlayArrows.push({ from: move.from, to: move.to, color: '#ffb703', dashed: true });
        const msg = `等一下！竹兰国王会直接把你的【${movedName}】吃掉哦！先离远一点，或者让小智走过来保护它！`;
        el.blunderMsg.textContent = msg;
        el.blunderCard.classList.remove('hidden');
        setCoach(msg, '🛡️ 防丢子小护盾');
        renderBoard();
        return;
      }
    }

    commitEndgameMove(move);
  }

  function commitEndgameMove(move) {
    app.overlayArrows = [];
    app.overlayMarks = [];
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    app.selectedSq = null;
    app.legalTargets = [];

    app.state = E.makeMove(app.state, move);
    app.lastMove = { from: move.from, to: move.to };
    app.landedSq = move.to;
    app.endgameMovesCount += 1;
    updateEndgameStats();

    A.playMove();
    renderBoard();

    // Check Checkmate!
    if (E.isCheckmate(app.state)) {
      app.endgameOver = true;
      const drill = getCurrentEndgameDrill();
      if (!app.progress.endgameClears) app.progress.endgameClears = { two_rooks: 0, one_queen: 0, one_rook: 0 };
      app.progress.endgameClears[drill.id] = (app.progress.endgameClears[drill.id] || 0) + 1;
      recordDailyProgress('endgame', 1);
      updateTopBar();
      updateEndgameStats();

      const info = E.analyzeKingSurroundings(app.state, 'b');
      if (info) {
        app.overlayMarks = info.squares
          .filter((sq) => {
            const occ = app.state.board[sq.r][sq.c];
            return !(occ && occ.color === 'w');
          })
          .map((sq) => ({ r: sq.r, c: sq.c, type: 'lock' }));
        app.overlayMarks.push({ r: info.king.r, c: info.king.c, type: 'check' });
      }
      renderBoard();
      A.playWin();
      setTimeout(() => A.playPokemonVoice('w', 'k'), 800);
      launchConfetti();

      el.winHeadline.textContent = `🎉 ${drill.name}成功！用了 ${app.endgameMovesCount} 步！`;
      el.winSub.textContent = '获得 1 颗特训星星 ⭐ · 📅 今日杀王特训打卡任务已完成 ✅';
      el.btnWinNext.textContent = '换个摆法再练一次 🔀';
      el.winCard.classList.remove('hidden');
      setCoach(`太厉害啦！你成功用【${drill.name}】把竹兰国王一步步逼到死角将死了！`, '🏆 杀王大师');
      return;
    }

    if (E.isStalemate(app.state) || E.isInsufficientMaterial(app.state.board)) {
      app.endgameOver = true;
      A.playGentleBounce();
      el.winHeadline.textContent = '😅 变成平局（逼和）啦！';
      el.winSub.textContent = '点「悔步」退回上一步，给竹兰国王留一格或直接将军就能赢！';
      el.btnWinNext.textContent = '换个摆法再试 🔀';
      el.winCard.classList.remove('hidden');
      setCoach('哎呀走成逼和啦！别灰心，点一下「悔步」就能马上重走这一步！', '💛 差一点点');
      return;
    }

    // Black King responds!
    app.aiThinking = true;
    setCoach('竹兰国王正在找逃跑的路...', '👑 对手逃跑中');
    setTimeout(() => {
      if (app.view !== 'endgame' || app.endgameOver) return;
      const kingMove = AI.chooseEndgameKingMove(E, app.state);
      app.aiThinking = false;
      if (!kingMove) return;

      app.state = E.makeMove(app.state, kingMove);
      app.lastMove = { from: kingMove.from, to: kingMove.to, color: 'b', pieceType: 'k', isOpponent: true };
      app.landedSq = kingMove.to;
      app.endgameHistory.push(E.toFEN(app.state));

      if (kingMove.captured) A.playCapture();
      else {
        A.playMove();
        if (app.theme === 'pokemon' && app.endgameMovesCount % 2 === 1) {
          setTimeout(() => A.playPokemonVoice('b', 'k'), 120);
        }
      }
      renderBoard();

      if (E.isInsufficientMaterial(app.state.board)) {
        app.endgameOver = true;
        A.playGentleBounce();
        el.winHeadline.textContent = '😅 哎呀，棋子被国王吃掉啦！';
        el.winSub.textContent = '点「悔步」退回上一步，离国王远一点就能稳稳杀王！';
        el.btnWinNext.textContent = '重新练一次 🔄';
        el.winCard.classList.remove('hidden');
        setCoach('棋子被国王吃掉啦！点「悔步」退回去再试试！', '💛 加油哦');
        return;
      }

      const bk = E.findKing(app.state.board, 'b');
      const onEdge = bk && (bk.r === 0 || bk.r === 7 || bk.c === 0 || bk.c === 7);
      if (onEdge) {
        setCoach('太棒啦！竹兰国王已经被逼到边线啦！看看怎么把她彻底将死（点💡可以看提示）！', '🔥 快成功啦');
      } else {
        setCoach('轮到你啦！继续缩小金色封锁线，把竹兰国王往边上赶！', `${getCurrentEndgameDrill().icon} ${getCurrentEndgameDrill().name}`);
      }
    }, 520);
  }

  function undoEndgameMove() {
    if (app.aiThinking) return;
    if (app.endgameHistory.length <= 1) {
      A.playGentleBounce();
      return;
    }
    A.playSelect();
    app.endgameHistory.pop();
    app.state = E.parseFEN(app.endgameHistory[app.endgameHistory.length - 1]);
    app.endgameOver = false;
    app.endgameMovesCount = Math.max(0, app.endgameMovesCount - 1);
    app.pendingGuardMove = null;
    app.selectedSq = null;
    app.legalTargets = [];
    app.lastMove = null;
    app.overlayArrows = [];
    app.overlayMarks = [];
    el.winCard.classList.add('hidden');
    el.blunderCard.classList.add('hidden');
    updateEndgameStats();
    renderBoard();
    setCoach('已经退回上一步啦，重新想想怎么缩小包围圈！', '↩️ 悔步成功');
  }

  // ==================== GENTLE BATTLE MODE (PLAY AS WHITE ASH OR BLACK CYNTHIA + READ-ONLY REPLAY!) ====================
  function updateBattleSideUI() {
    const isBlack = app.battlePlayerColor === 'b';
    if (el.btnSideW) el.btnSideW.classList.toggle('active', !isBlack);
    if (el.btnSideB) el.btnSideB.classList.toggle('active', isBlack);
    if (el.coachAvatar) {
      el.coachAvatar.innerHTML = P.getPieceSVG(isBlack ? 'b' : 'w', 'q', 'pokemon');
    }
    if (el.microTip) {
      const oppTeam = isBlack ? '小智队' : '竹兰队';
      el.microTip.textContent = `💡 小秘密：点一下${oppTeam}的宝可梦能看它的攻击范围；点「⏮️ 后退看」能一步步回看对手走法（不能悔棋哦）！`;
    }
  }

  function updateBattleReviewUI() {
    if (app.view !== 'battle') return;
    const maxIdx = Math.max(0, app.battleTimeline.length - 1);
    const curIdx = Math.min(app.battleReviewIdx, maxIdx);
    const reviewing = curIdx < maxIdx;

    if (el.btnReviewBack) el.btnReviewBack.disabled = curIdx <= 0;
    if (el.btnReviewForward) el.btnReviewForward.disabled = !reviewing;
    if (el.btnReviewLive) el.btnReviewLive.classList.toggle('hidden', !reviewing);

    if (el.battleReviewStatus) {
      el.battleReviewStatus.classList.toggle('reviewing', reviewing);
      if (reviewing) {
        const entry = app.battleTimeline[curIdx];
        el.battleReviewStatus.textContent = `👀 回看第 ${curIdx} / ${maxIdx} 步：${entry ? entry.label : ''}（不可悔棋）`;
      } else {
        const latest = app.battleTimeline[maxIdx];
        el.battleReviewStatus.textContent = maxIdx === 0
          ? '📜 第 0 步 · 开局准备中（可随时后退复盘，不悔棋）'
          : `📜 共走 ${maxIdx} 步 · 最新：${latest ? latest.label : ''}`;
      }
    }
  }

  function stepBattleReview(delta) {
    if (app.view !== 'battle' || app.battleTimeline.length <= 1) return;
    const maxIdx = app.battleTimeline.length - 1;
    const nextIdx = Math.max(0, Math.min(maxIdx, app.battleReviewIdx + delta));
    if (nextIdx === app.battleReviewIdx) {
      A.playGentleBounce();
      return;
    }

    A.playSelect();
    app.battleReviewIdx = nextIdx;
    app.selectedSq = null;
    app.legalTargets = [];
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    app.overlayArrows = [];

    updateBattleReviewUI();
    renderBoard();

    if (nextIdx < maxIdx) {
      const entry = app.battleTimeline[nextIdx];
      const msg = nextIdx === 0
        ? '👀 正在回看【开局初始阵型】！点「⏭️ 前进」可以一步步看后续每一步，点「⏩ 回到最新」继续下棋！'
        : `👀 正在回看【第 ${nextIdx} / ${maxIdx} 步】：${entry.label}。可以继续点「⏮️ 后退看」或点「⏩ 回到最新」继续下棋（不能悔棋哦）！`;
      setCoach(msg, '🔍 复盘回看中');
    } else {
      setCoach(app.liveCoachText || '已经回到当前最新局面啦，轮到你走棋！', app.liveCoachTitle || '⚔️ 大师挑战赛');
    }
  }

  function jumpToLiveBattle() {
    if (app.view !== 'battle' || !isReviewingBattle()) return;
    A.playSelect();
    app.battleReviewIdx = app.battleTimeline.length - 1;
    app.selectedSq = null;
    app.legalTargets = [];
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    app.overlayArrows = [];
    updateBattleReviewUI();
    renderBoard();
    setCoach(app.liveCoachText || '回到当前最新局面啦！继续下棋吧！', app.liveCoachTitle || '⚔️ 大师挑战赛');
  }

  function formatMoveLabel(move, plyNum) {
    const team = move.piece.color === 'w' ? '小智的' : '竹兰的';
    const name = P.getPokemonShort(move.piece.color, move.piece.type, app.theme);
    const fromSq = E.rcToSq(move.from.r, move.from.c);
    const toSq = E.rcToSq(move.to.r, move.to.c);
    const capText = move.captured ? `吃${P.getPokemonShort(move.captured.color, move.captured.type, app.theme)}` : '';
    return `第${plyNum}步 ${team}${name} ${fromSq}➔${toSq}${capText ? '（' + capText + '）' : ''}`;
  }

  function setLiveBattleCoach(text, title) {
    app.liveCoachText = text;
    app.liveCoachTitle = title;
    if (!isReviewingBattle()) {
      setCoach(text, title);
    }
  }

  function startBattle(presetId, sideOverride) {
    app.battleSessionId++;
    app.battlePresetId = presetId || 'mini';
    if (sideOverride === 'w' || sideOverride === 'b') {
      app.battlePlayerColor = sideOverride;
      saveProgress();
    }
    const preset = AI.PRESET_BATTLES.find((b) => b.id === app.battlePresetId) || AI.PRESET_BATTLES[0];

    app.state = E.parseFEN(preset.fen);
    app.battleTimeline = [{ fen: E.toFEN(app.state), lastMove: null, label: '开局初始局面' }];
    app.battleReviewIdx = 0;
    app.puzzleSolved = false;
    app.endgameOver = false;
    app.selectedSq = null;
    app.legalTargets = [];
    app.lastMove = null;
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    app.overlayArrows = [];
    app.overlayMarks = [];
    app.escapeHighlightSqs = [];
    app.pendingGuardMove = null;
    app.aiThinking = false;
    app.battleOver = false;

    el.winCard.classList.add('hidden');
    el.blunderCard.classList.add('hidden');

    renderBattleDifficulties();
    renderBattlePresets();
    updateBattleSideUI();
    updateBattleToggles();
    showView('battle');
    updateBattleReviewUI();
    renderBoard();

    const lvInfo = getBattleDifficultyObj();
    if (app.battlePlayerColor === 'b') {
      setLiveBattleCoach(
        `欢迎来到【${preset.name}】（${lvInfo.name}）！你现在操控🌙竹兰冠军黑方（后手），先看小智白方走第一步，注意看粉红色走棋轨迹哦！`,
        `🌙 竹兰黑方 · ${lvInfo.short}`
      );
      scheduleBattleAIMove(780, true);
    } else {
      setLiveBattleCoach(
        `欢迎来到【${preset.name}】（${lvInfo.name}）！你现在操控☀️小智白方（先手），先走第一步吧！${lvInfo.desc}`,
        `☀️ 小智白方 · ${lvInfo.short}`
      );
    }
  }

  function startBattleFromPosition(fen, playerColor, customLabel) {
    app.battleSessionId++;
    app.battlePresetId = 'full';
    app.battlePlayerColor = playerColor === 'b' ? 'b' : 'w';
    saveProgress();

    app.state = E.parseFEN(fen);
    app.battleTimeline = [{ fen: E.toFEN(app.state), lastMove: null, label: customLabel || '自定义开局局面' }];
    app.battleReviewIdx = 0;
    app.puzzleSolved = false;
    app.endgameOver = false;
    app.openingCompleted = false;
    app.selectedSq = null;
    app.legalTargets = [];
    app.lastMove = null;
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    app.overlayArrows = [];
    app.overlayMarks = [];
    app.escapeHighlightSqs = [];
    app.pendingGuardMove = null;
    app.aiThinking = false;
    app.battleOver = false;

    el.winCard.classList.add('hidden');
    el.blunderCard.classList.add('hidden');

    renderBattleDifficulties();
    renderBattlePresets();
    updateBattleSideUI();
    updateBattleToggles();
    showView('battle');
    updateBattleReviewUI();
    renderBoard();

    const lvInfo = getBattleDifficultyObj();
    const mySideText = app.battlePlayerColor === 'w' ? '☀️ 小智白方' : '🌙 竹兰黑方';
    if (app.state.turn !== app.battlePlayerColor) {
      setLiveBattleCoach(
        `已接入【${customLabel || '当前开局'}】！你操控${mySideText}，当前难度【${lvInfo.name}】，对手先走下一步！`,
        `⚔️ ${lvInfo.short}实战`
      );
      scheduleBattleAIMove(720, false);
    } else {
      setLiveBattleCoach(
        `已接入【${customLabel || '当前开局'}】！你操控${mySideText}，当前难度【${lvInfo.name}】，轮到你继续大展身手啦！`,
        `⚔️ ${lvInfo.short}实战`
      );
    }
  }

  function getBattleDifficultyObj() {
    const levels = AI.AI_LEVELS || [];
    return levels.find((l) => l.key === app.battleDifficulty) || levels[0] || { key: 'lv1', short: '1星 启蒙', name: '🌱 1星 · 温柔启蒙', elo: '~400', desc: '' };
  }

  function renderBattleDifficulties() {
    if (!el.battleDiffRow || !AI.AI_LEVELS) return;
    el.battleDiffRow.innerHTML = '';
    const cur = getBattleDifficultyObj();
    if (el.battleDiffDesc) {
      el.battleDiffDesc.textContent = `${cur.name} (${cur.elo})`;
    }
    for (const lv of AI.AI_LEVELS) {
      const btn = document.createElement('button');
      btn.className = `diff-chip diff-${lv.key} ${lv.key === app.battleDifficulty ? 'active' : ''}`;
      btn.title = `${lv.name} (${lv.elo})：${lv.desc}`;
      btn.innerHTML = `${lv.id}星<br>${lv.short.split(' ')[1] || ''}`;
      btn.addEventListener('click', () => {
        if (app.battleDifficulty === lv.key) return;
        A.playSelect();
        app.battleDifficulty = lv.key;
        saveProgress();
        renderBattleDifficulties();
        setLiveBattleCoach(`已切换为【${lv.name} (${lv.elo})】！${lv.desc}`, `🎯 难度：${lv.short}`);
      });
      el.battleDiffRow.appendChild(btn);
    }
  }

  function renderBattlePresets() {
    el.battlePresets.innerHTML = '';
    for (const preset of AI.PRESET_BATTLES) {
      const btn = document.createElement('button');
      btn.className = `preset-chip ${preset.id === app.battlePresetId ? 'active' : ''}`;
      btn.textContent = preset.name;
      btn.addEventListener('click', () => {
        A.playSelect();
        startBattle(preset.id, app.battlePlayerColor);
      });
      el.battlePresets.appendChild(btn);
    }
  }

  function updateBattleToggles() {
    el.btnToggleShield.classList.toggle('active', app.shieldEnabled);
    el.btnToggleShield.textContent = app.shieldEnabled ? '🛡️ 防丢子提醒：开' : '🛡️ 防丢子提醒：关';
    el.btnToggleRadar.classList.toggle('active', app.radarEnabled);
    el.btnToggleRadar.textContent = app.radarEnabled ? '📡 危险雷达：开' : '📡 危险雷达：关';
  }

  function handleBattlePlayerMove(move) {
    if (app.aiThinking || app.battleOver || isReviewingBattle()) return;
    const myColor = app.battlePlayerColor;
    const oppColor = E.opp(myColor);

    if (app.shieldEnabled) {
      const safety = E.analyzeMoveSafety(app.state, move);
      if (!safety.safe && safety.netLoss >= 2) {
        A.playGentleBounce();
        app.pendingGuardMove = move;
        app.selectedSq = null;
        app.legalTargets = [];
        const movedName = P.getPokemonShort(myColor, move.piece.type, app.theme);
        const attName = safety.attacker
          ? P.getPokemonShort(oppColor, safety.attacker.piece.type, app.theme)
          : '对手精灵';

        app.overlayArrows = [];
        if (safety.attacker) {
          app.overlayArrows.push({ from: safety.attacker.from, to: move.to, color: '#ff4d6d', dashed: true });
        }
        app.overlayArrows.push({ from: move.from, to: move.to, color: '#ffb703', dashed: true });

        const warnText = `等一下！如果把【${movedName}】走过去，对方的【${attName}】会把你白白吃掉哦！要换一步吗？`;
        el.blunderMsg.textContent = warnText;
        el.blunderCard.classList.remove('hidden');
        setLiveBattleCoach(warnText, '🛡️ 防丢子小护盾');
        renderBoard();
        return;
      }
    }

    commitBattleMove(move);
  }

  function commitBattleMove(move) {
    const myColor = app.battlePlayerColor;
    const oppColor = E.opp(myColor);
    const myTeamName = myColor === 'w' ? '小智战队' : '竹兰冠军队';
    const oppLeader = oppColor === 'w' ? '小智队长' : '竹兰冠军';

    app.overlayArrows = [];
    app.overlayMarks = [];
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    app.selectedSq = null;
    app.legalTargets = [];

    const capSkill = move.captured ? A.getCaptureSkill(move.piece.color, move.piece.type) : null;
    app.state = E.makeMove(app.state, move);
    const plyNum = app.battleTimeline.length;
    const moveRecord = {
      from: move.from,
      to: move.to,
      color: myColor,
      pieceType: move.piece.type,
      isOpponent: false,
      isCapture: !!move.captured,
      skillColor: capSkill ? capSkill.color : null,
    };
    app.lastMove = moveRecord;
    app.landedSq = move.to;
    app.battleTimeline.push({
      fen: E.toFEN(app.state),
      lastMove: moveRecord,
      label: formatMoveLabel(move, plyNum),
    });
    app.battleReviewIdx = app.battleTimeline.length - 1;
    recordDailyProgress('battleMoves', 1);

    updateBattleReviewUI();
    renderBoard();

    if (move.captured) triggerCaptureSkillFX(move);
    else A.playMove();

    if (E.isCheckmate(app.state)) {
      app.battleOver = true;
      app.progress.battleWins += 1;
      recordDailyProgress('battleMoves', DAILY_TARGETS.battleMoves);
      updateTopBar();
      const info = E.analyzeKingSurroundings(app.state, oppColor);
      if (info) {
        app.overlayMarks = info.squares
          .filter((sq) => {
            const occ = app.state.board[sq.r][sq.c];
            return !(occ && occ.color === myColor);
          })
          .map((sq) => ({ r: sq.r, c: sq.c, type: 'lock' }));
        app.overlayMarks.push({ r: info.king.r, c: info.king.c, type: 'check' });
      }
      renderBoard();
      if (move.captured) setTimeout(() => A.playWin(), 1100);
      else A.playWin();
      launchConfetti();
      el.winHeadline.textContent = '🏆 耶！你赢了这盘棋！';
      el.winSub.textContent = '获得 2 颗冠军星星 ⭐⭐ · 📅 今日对战任务已完成 ✅';
      el.btnWinNext.textContent = '再战一局 ⚔️';
      el.winCard.classList.remove('hidden');
      setLiveBattleCoach(`太厉害啦！你把${oppLeader}将死了！恭喜${myTeamName}赢得这盘宝可梦对战！`, '🏆 冠军诞生');
      return;
    }

    if (E.isStalemate(app.state) || E.isInsufficientMaterial(app.state.board)) {
      app.battleOver = true;
      el.winHeadline.textContent = '🤝 握手言和！平局啦！';
      el.winSub.textContent = '下得真稳，我们再来一局吧！';
      el.btnWinNext.textContent = '再战一局 ⚔️';
      el.winCard.classList.remove('hidden');
      setLiveBattleCoach('这盘棋打成平手啦！下得很认真哦！', '🤝 平局');
      return;
    }

    if (move.promotion) {
      const promoMsg = myColor === 'w'
        ? '哇！伊布冲到底线，召唤出超强王牌皮卡丘王后啦！'
        : '哇！可达鸭冲到底线，召唤出幻之宝可梦梦幻王后啦！';
      setLiveBattleCoach(promoMsg, '✨ 超级升变');
    } else {
      setLiveBattleCoach(`轮到${oppLeader}思考啦...`, '⚔️ 对手思考中');
    }

    const aiDelay = move.captured && (move.piece.type === 'q' || move.piece.type === 'n') ? 1550 : move.captured ? 1100 : 760;
    scheduleBattleAIMove(aiDelay, false);
  }

  function scheduleBattleAIMove(delayMs, isOpening = false) {
    const sessionId = app.battleSessionId;
    const myColor = app.battlePlayerColor;
    const oppColor = E.opp(myColor);
    const myLeader = myColor === 'w' ? '训练家小智' : '竹兰冠军';
    const oppLeader = oppColor === 'w' ? '小智' : '竹兰';
    const coachTitle = myColor === 'w' ? '皮卡丘小教练' : '梦幻小教练';

    app.aiThinking = true;
    setTimeout(() => {
      if (sessionId !== app.battleSessionId || app.view !== 'battle' || app.battleOver) return;
      const aiMove = AI.chooseGentleMove(E, app.state, app.battleDifficulty);
      app.aiThinking = false;
      if (!aiMove) return;

      const wasAtLive = !isReviewingBattle();
      const capSkill = aiMove.captured ? A.getCaptureSkill(aiMove.piece.color, aiMove.piece.type) : null;
      app.state = E.makeMove(app.state, aiMove);
      const plyNum = app.battleTimeline.length;
      const moveRecord = {
        from: aiMove.from,
        to: aiMove.to,
        color: oppColor,
        pieceType: aiMove.piece.type,
        isOpponent: true,
        isCapture: !!aiMove.captured,
        skillColor: capSkill ? capSkill.color : null,
      };
      app.lastMove = moveRecord;
      app.battleTimeline.push({
        fen: E.toFEN(app.state),
        lastMove: moveRecord,
        label: formatMoveLabel(aiMove, plyNum),
      });

      if (wasAtLive) {
        app.battleReviewIdx = app.battleTimeline.length - 1;
        app.landedSq = aiMove.to;
      }

      updateBattleReviewUI();
      renderBoard();

      // Opponent Pokémon sound interaction on EVERY move (both capture & non-capture!)
      if (aiMove.captured) {
        triggerCaptureSkillFX(aiMove);
      } else {
        A.playMove();
        if (app.theme === 'pokemon' || app.theme === 'sculpt') {
          setTimeout(() => {
            if (sessionId === app.battleSessionId && app.view === 'battle') {
              playPieceVoiceForTheme(aiMove.piece.color, aiMove.piece.type);
            }
          }, 120);
        }
      }

      const oppMovedName = P.getPokemonShort(oppColor, aiMove.piece.type, app.theme);
      const fromSqStr = E.rcToSq(aiMove.from.r, aiMove.from.c);
      const toSqStr = E.rcToSq(aiMove.to.r, aiMove.to.c);
      const oppMoveLead = `${oppLeader}派【${oppMovedName}】从 ${fromSqStr} 走到 ${toSqStr} 啦！`;

      if (E.isCheckmate(app.state)) {
        app.battleOver = true;
        A.playGentleBounce();
        el.winHeadline.textContent = '💛 哎呀，这局对手将死啦！';
        el.winSub.textContent = '可以点「⏮️ 后退看」复盘对手怎么走的，然后新开一局赢回来！';
        el.btnWinNext.textContent = '再来一局 ⚔️';
        el.winCard.classList.remove('hidden');
        setLiveBattleCoach(`哎呀，${myLeader}被困住啦！可以点「⏮️ 后退看」回顾刚才几步，然后新开一局赢回来！`, '💛 加油哦');
        return;
      }

      if (E.isStalemate(app.state) || E.isInsufficientMaterial(app.state.board)) {
        app.battleOver = true;
        el.winHeadline.textContent = '🤝 平局啦！';
        el.winSub.textContent = '再来一局挑战吧！';
        el.btnWinNext.textContent = '再战一局 ⚔️';
        el.winCard.classList.remove('hidden');
        setLiveBattleCoach('这盘棋和棋啦，下得真棒！', '🤝 平局');
        return;
      }

      if (E.isInCheck(app.state.board, myColor)) {
        setLiveBattleCoach(`${oppMoveLead}小心哦，${myLeader}被将军啦！快逃跑、挡住或者吃掉对方！`, '⚠️ 将军警报');
      } else {
        const vuln = E.findVulnerablePieces(app.state.board, myColor);
        if (app.radarEnabled && vuln.length > 0 && vuln[0].lossEstimate >= 3) {
          const vicName = P.getPokemonShort(myColor, vuln[0].piece.type, app.theme);
          setLiveBattleCoach(`${oppMoveLead}雷达发现你的【${vicName}】亮红灯有危险哦，先看一看再走！`, '📡 危险雷达');
        } else {
          const freeOpp = E.findVulnerablePieces(app.state.board, oppColor);
          if (!isOpening && freeOpp.length > 0 && freeOpp[0].lossEstimate >= 3) {
            setLiveBattleCoach(`${oppMoveLead}轮到你啦，仔细看看好像有对手的精灵落单了哦！`, coachTitle);
          } else {
            setLiveBattleCoach(`${oppMoveLead}沿着粉色轨迹看清了吗？轮到你走棋啦！`, coachTitle);
          }
        }
      }
    }, delayMs);
  }

  // ==================== BOARD INTERACTION (TAP + iPad DRAG) ====================
  function getSquareFromPoint(clientX, clientY, opts = {}) {
    if (is3DMode() && B3D) {
      return B3D.getSquareFromClientPoint(clientX, clientY, {
        planeOnly: !!opts.planeOnly,
        selectedSq: app.selectedSq,
        legalTargets: app.legalTargets,
      });
    }
    const rect = el.board.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    const dc = Math.floor((x / rect.width) * 8);
    const dr = Math.floor((y / rect.height) * 8);
    if (dr < 0 || dr > 7 || dc < 0 || dc > 7) return null;
    const flipped = isBoardFlipped();
    return {
      r: flipped ? 7 - dr : dr,
      c: flipped ? 7 - dc : dc,
    };
  }

  function selectSquare(r, c, playAudio = true) {
    const myColor = getPlayerColor();
    const piece = app.state.board[r][c];
    if (!piece || piece.color !== myColor) return false;
    app.selectedSq = { r, c };
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    const rawMoves = E.getLegalMovesFrom(app.state, r, c);
    app.legalTargets = rawMoves.filter((m) => !m.promotion || m.promotion === 'q');
    if (playAudio) {
      if (app.theme === 'pokemon' || app.theme === 'sculpt') playPieceVoiceForTheme(piece.color, piece.type);
      else A.playSelect();
    }
    return true;
  }

  function previewEnemyPiece(r, c) {
    const oppColor = E.opp(getPlayerColor());
    const piece = app.state.board[r][c];
    if (!piece || piece.color !== oppColor) return;
    app.selectedSq = null;
    app.legalTargets = [];

    if (app.enemyPreviewSq && app.enemyPreviewSq.r === r && app.enemyPreviewSq.c === c) {
      app.enemyPreviewSq = null;
      app.enemyPreviewTargets = [];
      renderBoard();
      return;
    }

    app.enemyPreviewSq = { r, c };
    const tempOppState = { ...app.state, turn: oppColor };
    const enemyMoves = E.getLegalMovesFrom(tempOppState, r, c);
    const seen = new Set();
    app.enemyPreviewTargets = [];
    for (const mv of enemyMoves) {
      const k = `${mv.to.r},${mv.to.c}`;
      if (!seen.has(k)) {
        seen.add(k);
        app.enemyPreviewTargets.push(mv.to);
      }
    }

    const name = P.getPokemonName(oppColor, piece.type, app.theme);
    const info = P.POKEMON_INFO[oppColor][piece.type];
    setCoach(`紫色亮起来的格子是【${name}】能走到的地方喔！${info.moveTip}`, '👀 精灵透视眼');
    if (app.theme === 'pokemon' || app.theme === 'sculpt') playPieceVoiceForTheme(oppColor, piece.type);
    else A.playSelect();
    renderBoard();
  }

  function findTargetMove(r, c) {
    return app.legalTargets.find((m) => m.to.r === r && m.to.c === c) || null;
  }

  // ==================== OPENING ACADEMY (ITALIAN, SPANISH, ETC. — WHITE & BLACK!) ====================
  function getCurrentOpening() {
    if (!OP || !OP.OPENINGS) return null;
    return OP.OPENINGS.find((o) => o.id === app.openingId) || OP.OPENINGS[0];
  }

  function renderOpeningPicker() {
    if (!el.openingPicker || !OP) return;
    el.openingPicker.innerHTML = '';
    const clears = app.progress.openingClears || {};
    for (const op of OP.OPENINGS) {
      const doneCur = !!clears[`${op.id}_${app.openingSide}`];
      const btn = document.createElement('button');
      btn.className = `opening-chip ${op.id === app.openingId ? 'active' : ''} ${doneCur ? 'done' : ''}`;
      btn.innerHTML = `<span>${op.icon} ${op.shortName}</span><span class="opening-chip-mark">${doneCur ? '✅' : op.tag}</span>`;
      btn.addEventListener('click', () => {
        A.playSelect();
        startOpening(op.id, app.openingSide, app.openingMode);
      });
      el.openingPicker.appendChild(btn);
    }
  }

  function updateOpeningUI() {
    const op = getCurrentOpening();
    if (!op) return;
    const isBlack = app.openingSide === 'b';
    if (el.btnOpSideW) el.btnOpSideW.classList.toggle('active', !isBlack);
    if (el.btnOpSideB) el.btnOpSideB.classList.toggle('active', isBlack);
    if (el.btnOpModeGuide) el.btnOpModeGuide.classList.toggle('active', app.openingMode === 'guide');
    if (el.btnOpModeTest) el.btnOpModeTest.classList.toggle('active', app.openingMode === 'test');
    if (el.coachAvatar) {
      el.coachAvatar.innerHTML = P.getPieceSVG(isBlack ? 'b' : 'w', 'q', 'pokemon');
    }

    const totalPlayerMoves = op.steps.filter((_, idx) => (idx % 2 === 0 ? 'w' : 'b') === app.openingSide).length;
    const donePlayerMoves = op.steps.slice(0, app.openingStepIdx).filter((_, idx) => (idx % 2 === 0 ? 'w' : 'b') === app.openingSide).length;
    if (el.openingStepBadge) {
      el.openingStepBadge.textContent = `${op.icon} ${op.name} · 第 ${donePlayerMoves} / ${totalPlayerMoves} 步`;
    }
    const clears = app.progress.openingClears || {};
    if (el.openingMasteryBadge) {
      el.openingMasteryBadge.textContent = `⭐ 已掌握 ${Object.keys(clears).length}/${OP.OPENINGS.length * 2}`;
    }
    if (el.openingSanStrip) {
      const playedSans = op.steps.slice(0, app.openingStepIdx).map((s) => s.san);
      el.openingSanStrip.textContent = playedSans.length > 0
        ? OP.formatMoveListSAN(playedSans)
        : `【${op.name}】${op.summary}`;
    }
    if (el.microTip) {
      el.microTip.textContent = app.openingMode === 'guide'
        ? '📖 教练带练模式：按小教练口诀走棋，忘记了点「💡 看箭头」就有金色指引！'
        : '🧠 盲背考核模式：没有提前提示，考考你能不能一口气零失误背完这套开局！';
    }
  }

  function promptOpeningCurrentStep() {
    const op = getCurrentOpening();
    if (!op || app.openingStepIdx >= op.steps.length) return;
    const step = op.steps[app.openingStepIdx];
    const sideTitle = app.openingSide === 'w' ? `${op.icon} ${op.name} · 执白小智` : `${op.icon} ${op.name} · 执黑竹兰`;

    if (app.openingMode === 'guide') {
      const tip = app.openingSide === 'w' ? step.tipW : step.tipB;
      setCoach(tip, sideTitle);
    } else {
      const moveNum = Math.floor(app.openingStepIdx / 2) + 1;
      setCoach(`🧠 盲背第 ${moveNum} 回合！想想【${op.name}】这一步该派哪只小伙伴走到哪一格？（真想不起可点「💡 看箭头」）`, `${sideTitle}（盲背）`);
    }
  }

  function showOpeningHint(fullArrow = true) {
    if (app.view !== 'opening' || app.openingCompleted || app.aiThinking) return;
    const op = getCurrentOpening();
    if (!op || app.openingStepIdx >= op.steps.length) return;
    const step = op.steps[app.openingStepIdx];
    const expectedTurn = app.openingStepIdx % 2 === 0 ? 'w' : 'b';
    if (expectedTurn !== app.openingSide) return;

    A.playHint();
    app.openingHintShown = true;
    const f = E.sqToRC(step.from);
    const t = E.sqToRC(step.to);
    if (fullArrow) {
      app.overlayArrows = [{ from: f, to: t, color: '#ffb703', dashed: false }];
    }
    selectSquare(f.r, f.c, false);
    const tip = app.openingSide === 'w' ? step.tipW : step.tipB;
    setCoach(`💡 开局提示（${step.san}）：${tip}`, '💡 教练画箭头啦');
    renderBoard();
  }

  function startOpening(openingId, sideOverride, modeOverride) {
    if (!OP) return;
    app.openingSessionId++;
    app.openingId = openingId || app.openingId || 'italian_piano';
    if (sideOverride === 'w' || sideOverride === 'b') app.openingSide = sideOverride;
    if (modeOverride === 'guide' || modeOverride === 'test') app.openingMode = modeOverride;

    app.state = E.parseFEN(OP.START_FEN);
    app.openingStepIdx = 0;
    app.openingMistakes = 0;
    app.openingCompleted = false;
    app.openingHintShown = false;
    app.selectedSq = null;
    app.legalTargets = [];
    app.lastMove = null;
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    app.overlayArrows = [];
    app.overlayMarks = [];
    app.escapeHighlightSqs = [];
    app.pendingGuardMove = null;
    app.aiThinking = false;

    el.winCard.classList.add('hidden');
    el.blunderCard.classList.add('hidden');

    renderOpeningPicker();
    showView('opening');
    updateOpeningUI();
    renderBoard();

    if (app.openingSide === 'b') {
      const op = getCurrentOpening();
      setCoach(`准备好用🌙竹兰黑方练习【${op.name}】啦！先看白方小智走出第一步...`, `${op.icon} ${op.name} · 执黑`);
      playOpeningOpponentStep(680);
    } else {
      promptOpeningCurrentStep();
      renderBoard();
    }
  }

  function playOpeningOpponentStep(delayMs = 640) {
    const sessionId = app.openingSessionId;
    const op = getCurrentOpening();
    if (!op || app.openingStepIdx >= op.steps.length) return;
    app.aiThinking = true;

    setTimeout(() => {
      if (sessionId !== app.openingSessionId || app.view !== 'opening') return;
      app.aiThinking = false;
      const step = op.steps[app.openingStepIdx];
      if (!step) return;
      const f = E.sqToRC(step.from);
      const t = E.sqToRC(step.to);
      const legal = E.generateLegalMoves(app.state, app.state.turn);
      const mv = legal.find((m) => m.from.r === f.r && m.from.c === f.c && m.to.r === t.r && m.to.c === t.c);
      if (!mv) return;

      const capSkill = mv.captured ? A.getCaptureSkill(mv.piece.color, mv.piece.type) : null;
      app.state = E.makeMove(app.state, mv);
      app.lastMove = {
        from: mv.from,
        to: mv.to,
        color: mv.piece.color,
        pieceType: mv.piece.type,
        isOpponent: true,
        isCapture: !!mv.captured,
        skillColor: capSkill ? capSkill.color : null,
      };
      app.landedSq = mv.to;
      app.openingStepIdx++;
      app.openingHintShown = false;
      app.overlayArrows = [];

      if (mv.captured) triggerCaptureSkillFX(mv);
      else {
        A.playMove();
        if (app.theme === 'pokemon' || app.theme === 'sculpt') {
          setTimeout(() => {
            if (sessionId === app.openingSessionId && app.view === 'opening') {
              playPieceVoiceForTheme(mv.piece.color, mv.piece.type);
            }
          }, 120);
        }
      }

      updateOpeningUI();
      renderBoard();

      if (app.openingStepIdx >= op.steps.length) {
        completeOpeningDrill();
      } else {
        promptOpeningCurrentStep();
        renderBoard();
      }
    }, delayMs);
  }

  function handleOpeningPlayerMove(move) {
    if (app.openingCompleted || app.aiThinking) return;
    const op = getCurrentOpening();
    if (!op || app.openingStepIdx >= op.steps.length) return;
    const step = op.steps[app.openingStepIdx];
    const fromSq = E.rcToSq(move.from.r, move.from.c);
    const toSq = E.rcToSq(move.to.r, move.to.c);

    if (fromSq !== step.from || toSq !== step.to) {
      app.openingMistakes++;
      app.wrongSq = move.from;
      app.selectedSq = null;
      app.legalTargets = [];
      A.playGentleBounce();
      const targetPiece = app.state.board[E.sqToRC(step.from).r][E.sqToRC(step.from).c];
      const pName = targetPiece ? P.getPokemonShort(targetPiece.color, targetPiece.type, app.theme) : '小伙伴';
      if (app.openingMode === 'guide') {
        setCoach(`这步不是【${op.name}】的主线哦！再试试看：把【${pName}】走到 ${step.to}（${step.san}），点「💡 看箭头」可以直接看提示！`, '🌟 差一点点');
      } else {
        setCoach(`咦，这步偏离【${op.name}】棋谱啦！再回忆一下下一步该派【${pName}】去哪一格？（实在忘啦可点「💡 看箭头」）`, '🧠 盲背小提醒');
      }
      renderBoard();
      setTimeout(() => {
        app.wrongSq = null;
        renderBoard();
      }, 480);
      return;
    }

    // Correct opening book move!
    app.selectedSq = null;
    app.legalTargets = [];
    app.overlayArrows = [];
    app.openingHintShown = false;

    const capSkill = move.captured ? A.getCaptureSkill(move.piece.color, move.piece.type) : null;
    app.state = E.makeMove(app.state, move);
    app.lastMove = {
      from: move.from,
      to: move.to,
      color: move.piece.color,
      pieceType: move.piece.type,
      isOpponent: false,
      isCapture: !!move.captured,
      skillColor: capSkill ? capSkill.color : null,
    };
    app.landedSq = move.to;
    app.openingStepIdx++;

    if (move.captured) triggerCaptureSkillFX(move);
    else A.playMove();

    updateOpeningUI();
    renderBoard();

    if (app.openingStepIdx >= op.steps.length) {
      completeOpeningDrill();
    } else {
      setCoach(`走得漂亮（${step.san}）！看对手按照经典棋谱怎么回应...`, '✨ 精准命中');
      playOpeningOpponentStep(move.captured ? 1050 : 620);
    }
  }

  function completeOpeningDrill() {
    const op = getCurrentOpening();
    if (!op) return;
    app.openingCompleted = true;
    const clearKey = `${op.id}_${app.openingSide}`;
    if (!app.progress.openingClears) app.progress.openingClears = {};
    const firstClear = !app.progress.openingClears[clearKey];
    app.progress.openingClears[clearKey] = true;
    saveProgress();
    updateTopBar();
    renderOpeningPicker();
    updateOpeningUI();

    A.playWin();
    launchConfetti();

    const sideLabel = app.openingSide === 'w' ? '执白小智' : '执黑竹兰';
    const perfectBadge = app.openingMistakes === 0
      ? (app.openingMode === 'test' ? '🏆 零失误完美盲背通关！' : '🌟 零失误一气呵成！')
      : `👏 顺利练完（共纠正 ${app.openingMistakes} 次）`;

    el.winHeadline.textContent = `🎉 学会【${op.icon} ${op.name}（${sideLabel}）】啦！`;
    el.winSub.textContent = `${perfectBadge}${firstClear ? ' · 获得 1 颗开局星星 ⭐' : ''}`;
    el.btnWinNext.textContent = '⚔️ 从此局面和 AI 实战 ➔';
    el.winCard.classList.remove('hidden');
    setCoach(
      `太棒啦！你已经完整摆出了【${op.name}（${sideLabel}）】！点「⚔️ 从此局面和 AI 实战」可以直接用刚摆好的阵型继续下完这盘棋哦！`,
      '🏆 开局通关'
    );
  }

  // ==================== FREE BOARD / OPENING RECITATION MODE (PLAY BOTH WHITE & BLACK!) ====================
  function startFreeBoard(flippedOverride = false) {
    if (!OP) return;
    app.freeFlipped = !!flippedOverride;
    app.state = E.parseFEN(OP.START_FEN);
    app.freeTimeline = [{ fen: E.toFEN(app.state), lastMove: null, san: null, uci: null, label: '初始盘面' }];
    app.freeReviewIdx = 0;
    app.freeLastDetectedName = '';
    app.selectedSq = null;
    app.legalTargets = [];
    app.lastMove = null;
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    app.overlayArrows = [];
    app.overlayMarks = [];
    app.escapeHighlightSqs = [];
    app.pendingGuardMove = null;
    app.aiThinking = false;

    el.winCard.classList.add('hidden');
    el.blunderCard.classList.add('hidden');

    showView('free');
    updateFreeUI();
    renderBoard();
    setCoach(
      '欢迎来到【自由摆棋】！这里黑白两方都由你自己走，可以尽情背诵并摆出意大利开局、西班牙开局，或者和爸爸一人一边面对面对弈哦！',
      '🎨 自由摆棋 · 背谱助手'
    );
  }

  function updateFreeUI() {
    if (app.view !== 'free') return;
    const maxIdx = Math.max(0, app.freeTimeline.length - 1);
    const curIdx = Math.min(app.freeReviewIdx, maxIdx);
    const reviewing = curIdx < maxIdx;
    const curState = getDisplayedState() || app.state;
    const turnW = curState.turn === 'w';

    if (el.freeTurnPill) {
      el.freeTurnPill.classList.toggle('turn-b', !turnW);
      el.freeTurnPill.textContent = turnW ? '☀️ 当前轮到：白方小智走' : '🌙 当前轮到：黑方竹兰走';
    }
    if (el.coachAvatar) {
      el.coachAvatar.innerHTML = P.getPieceSVG(turnW ? 'w' : 'b', 'q', 'pokemon');
    }

    const slice = app.freeTimeline.slice(1, curIdx + 1);
    const sans = slice.map((x) => x.san).filter(Boolean);
    const ucis = slice.map((x) => x.uci).filter(Boolean);
    const detected = OP ? OP.detectOpening(ucis) : null;

    if (el.freeDetectBox) {
      el.freeDetectBox.classList.toggle('matched', !!detected);
      el.freeDetectBox.textContent = detected
        ? `🎉 实时认出开局：${detected.icon} ${detected.name}`
        : '📖 棋谱识别：自由摆棋中（试试自己摆出意大利或西班牙开局！）';
    }
    if (el.freeSanStrip) {
      el.freeSanStrip.textContent = sans.length > 0
        ? OP.formatMoveListSAN(sans)
        : '（还没有走棋，黑白两方都可以自己摆哦）';
    }

    if (el.btnFreeUndo) el.btnFreeUndo.disabled = maxIdx <= 0;
    if (el.btnFreeBack) el.btnFreeBack.disabled = curIdx <= 0;
    if (el.btnFreeForward) el.btnFreeForward.disabled = !reviewing;
    if (el.btnFreeLive) el.btnFreeLive.classList.toggle('hidden', !reviewing);

    if (el.freeReviewStatus) {
      el.freeReviewStatus.classList.toggle('reviewing', reviewing);
      if (reviewing) {
        const entry = app.freeTimeline[curIdx];
        el.freeReviewStatus.textContent = `👀 回看第 ${curIdx} / ${maxIdx} 步：${entry ? entry.label : ''}`;
      } else {
        const latest = app.freeTimeline[maxIdx];
        el.freeReviewStatus.textContent = maxIdx === 0
          ? '🎨 第 0 步 · 黑白都能自己走，随时悔棋重摆'
          : `🎨 共摆 ${maxIdx} 步 · 最新：${latest ? latest.label : ''}`;
      }
    }
    if (el.microTip) {
      el.microTip.textContent = '💡 背棋谱秘籍：黑白全由你控制！点「↩️ 悔一步」随时重摆，点「🔄 翻转视角」还能切到黑方视角练习！';
    }
  }

  function handleFreeMove(move) {
    if (isReviewingFree()) {
      A.playGentleBounce();
      setCoach('👀 正在回看之前的步骤，点绿色按钮「⏩ 回到最新一步」就能继续往下摆啦！', '🎨 自由摆棋');
      return;
    }

    const san = OP ? OP.moveToSAN(E, app.state, move) : '';
    const uci = E.rcToSq(move.from.r, move.from.c) + E.rcToSq(move.to.r, move.to.c);
    const capSkill = move.captured ? A.getCaptureSkill(move.piece.color, move.piece.type) : null;

    app.selectedSq = null;
    app.legalTargets = [];
    app.overlayArrows = [];
    app.overlayMarks = [];
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];

    app.state = E.makeMove(app.state, move);
    const plyNum = app.freeTimeline.length;
    const moveRecord = {
      from: move.from,
      to: move.to,
      color: move.piece.color,
      pieceType: move.piece.type,
      isOpponent: move.piece.color === 'b',
      isCapture: !!move.captured,
      skillColor: capSkill ? capSkill.color : null,
    };
    app.lastMove = moveRecord;
    app.landedSq = move.to;
    app.freeTimeline.push({
      fen: E.toFEN(app.state),
      lastMove: moveRecord,
      san,
      uci,
      label: formatMoveLabel(move, plyNum),
    });
    app.freeReviewIdx = app.freeTimeline.length - 1;

    if (move.captured) {
      triggerCaptureSkillFX(move);
    } else {
      A.playMove();
      if (app.theme === 'pokemon' || app.theme === 'sculpt') {
        setTimeout(() => {
          if (app.view === 'free') playPieceVoiceForTheme(move.piece.color, move.piece.type);
        }, 100);
      }
    }

    // Real-time Opening Recognition cheer!
    const ucis = app.freeTimeline.slice(1).map((x) => x.uci);
    const detected = OP ? OP.detectOpening(ucis) : null;

    if (E.isCheckmate(app.state)) {
      const winner = move.piece.color === 'w' ? '☀️ 小智白方' : '🌙 竹兰黑方';
      A.playWin();
      launchConfetti();
      setCoach(`🏆 将死！${winner}赢得了这盘自由摆棋！可以点「↩️ 悔一步」复盘研究，或点「🔄 重摆」再来！`, '🏆 将死啦');
    } else if (E.isStalemate(app.state)) {
      setCoach('🤝 逼和平局啦！点「↩️ 悔一步」可以退回去换一步试试！', '🤝 平局');
    } else if (detected && detected.name !== app.freeLastDetectedName) {
      app.freeLastDetectedName = detected.name;
      setCoach(`🎉 哇！你亲手摆出了【${detected.icon} ${detected.name}】！记忆力超棒，继续往下摆吧！`, '📖 认出经典开局啦');
    } else if (E.isInCheck(app.state.board, app.state.turn)) {
      const victim = app.state.turn === 'w' ? '小智国王' : '竹兰国王';
      setCoach(`⚠️ 将军！现在轮到${victim}解除将军啦！`, '⚠️ 将军');
    } else {
      const nextSide = app.state.turn === 'w' ? '☀️ 白方小智' : '🌙 黑方竹兰';
      setCoach(`刚走了 ${san}！现在轮到 ${nextSide} 走棋，继续摆下一手吧！`, '🎨 自由摆棋');
    }

    updateFreeUI();
    renderBoard();
  }

  function undoFreeMove() {
    if (app.view !== 'free' || app.freeTimeline.length <= 1) {
      A.playGentleBounce();
      return;
    }
    A.playSelect();
    // If reviewing earlier step, truncate cleanly from current view or just pop last ply
    if (isReviewingFree()) {
      app.freeTimeline = app.freeTimeline.slice(0, app.freeReviewIdx + 1);
    } else {
      app.freeTimeline.pop();
    }
    app.freeReviewIdx = app.freeTimeline.length - 1;
    const latest = app.freeTimeline[app.freeReviewIdx];
    app.state = E.parseFEN(latest.fen);
    app.lastMove = latest.lastMove;
    app.selectedSq = null;
    app.legalTargets = [];
    app.overlayArrows = [];
    app.overlayMarks = [];
    const ucis = app.freeTimeline.slice(1).map((x) => x.uci);
    const det = OP ? OP.detectOpening(ucis) : null;
    app.freeLastDetectedName = det ? det.name : '';

    updateFreeUI();
    renderBoard();
    setCoach('↩️ 已经撤回上一步啦，重新摆出你想练的那一招吧！', '↩️ 撤回成功');
  }

  function stepFreeReview(delta) {
    if (app.view !== 'free' || app.freeTimeline.length <= 1) return;
    const maxIdx = app.freeTimeline.length - 1;
    const nextIdx = Math.max(0, Math.min(maxIdx, app.freeReviewIdx + delta));
    if (nextIdx === app.freeReviewIdx) {
      A.playGentleBounce();
      return;
    }
    A.playSelect();
    app.freeReviewIdx = nextIdx;
    app.selectedSq = null;
    app.legalTargets = [];
    updateFreeUI();
    renderBoard();
  }

  function jumpToLiveFree() {
    if (app.view !== 'free' || !isReviewingFree()) return;
    A.playSelect();
    app.freeReviewIdx = app.freeTimeline.length - 1;
    app.selectedSq = null;
    app.legalTargets = [];
    updateFreeUI();
    renderBoard();
    setCoach('回到最新一步啦，继续摆下一手吧！', '🎨 自由摆棋');
  }

  function executePlayerMove(move) {
    if (app.view === 'puzzle') handlePuzzleMove(move);
    else if (app.view === 'endgame') handleEndgamePlayerMove(move);
    else if (app.view === 'opening') handleOpeningPlayerMove(move);
    else if (app.view === 'free') handleFreeMove(move);
    else if (app.view === 'battle') handleBattlePlayerMove(move);
  }

  function onBoardPointerDown(ev) {
    if (ev.button !== undefined && ev.button !== 0) return;
    if (!app.state || app.aiThinking) return;
    if (app.view === 'puzzle' && app.puzzleSolved) return;
    if (app.view === 'endgame' && app.endgameOver) return;
    if (app.view === 'opening' && app.openingCompleted) return;
    if (app.view === 'battle' && app.battleOver) return;

    // Never silently deadlock the board if Blunder/Stalemate Guard card is open:
    // tapping anywhere on the board cleanly dismisses the pending warning so the player can immediately pick another move!
    if (app.pendingGuardMove) {
      app.pendingGuardMove = null;
      app.overlayArrows = [];
      el.blunderCard.classList.add('hidden');
    }

    // Strictly block moving/undoing while stepping back through battle history!
    if (isReviewingBattle()) {
      A.playGentleBounce();
      setCoach('👀 现在正在回看历史走法哦，不能在这里悔棋！点绿色按钮「⏩ 回到当前最新局面继续下棋」就能继续啦！', '🔍 回看模式（不可悔棋）');
      return;
    }
    if (isReviewingFree()) {
      A.playGentleBounce();
      setCoach('👀 正在回看之前的摆棋步骤！点绿色按钮「⏩ 回到最新一步继续摆棋」，或点「↩️ 悔一步」从这里改走法！', '🔍 回看模式');
      return;
    }

    const myColor = getPlayerColor();
    const oppColor = E.opp(myColor);
    if (app.state.turn !== myColor) return;

    const sq = getSquareFromPoint(ev.clientX, ev.clientY);
    if (!sq) return;

    const clickedPiece = app.state.board[sq.r][sq.c];

    if (app.selectedSq) {
      const mv = findTargetMove(sq.r, sq.c);
      if (mv) {
        ev.preventDefault();
        executePlayerMove(mv);
        return;
      }
    }

    if (clickedPiece && clickedPiece.color === myColor) {
      ev.preventDefault();
      const wasAlreadySelected = app.selectedSq && app.selectedSq.r === sq.r && app.selectedSq.c === sq.c;
      selectSquare(sq.r, sq.c, !wasAlreadySelected);
      app.drag = {
        pointerId: ev.pointerId,
        from: sq,
        piece: clickedPiece,
        startX: ev.clientX,
        startY: ev.clientY,
        active: false,
        wasAlreadySelected,
      };
      renderBoard();
      return;
    }

    if (clickedPiece && clickedPiece.color === oppColor) {
      ev.preventDefault();
      previewEnemyPiece(sq.r, sq.c);
      return;
    }

    app.selectedSq = null;
    app.legalTargets = [];
    app.enemyPreviewSq = null;
    app.enemyPreviewTargets = [];
    renderBoard();
  }

  function onWindowPointerMove(ev) {
    if (!app.drag || ev.pointerId !== app.drag.pointerId) return;
    const dx = ev.clientX - app.drag.startX;
    const dy = ev.clientY - app.drag.startY;

    if (!app.drag.active && Math.hypot(dx, dy) > 10) {
      app.drag.active = true;
      if (!is3DMode()) {
        el.dragGhost.innerHTML = P.getPieceSVG(app.drag.piece.color, app.drag.piece.type, app.theme);
        el.dragGhost.classList.remove('hidden');
        renderBoard();
      }
    }

    if (app.drag.active) {
      ev.preventDefault();
      if (is3DMode() && B3D) {
        B3D.updateDrag3D(app.drag.from, ev.clientX, ev.clientY, app.legalTargets);
      } else {
        el.dragGhost.style.left = `${ev.clientX}px`;
        el.dragGhost.style.top = `${ev.clientY}px`;
      }
    }
  }

  function onWindowPointerUp(ev) {
    if (!app.drag || ev.pointerId !== app.drag.pointerId) return;
    const drag = app.drag;
    app.drag = null;
    el.dragGhost.classList.add('hidden');
    if (B3D && app.board3DReady) B3D.clearDrag3D();

    if (drag.active) {
      const dropSq = getSquareFromPoint(ev.clientX, ev.clientY, { planeOnly: true });
      if (dropSq && (dropSq.r !== drag.from.r || dropSq.c !== drag.from.c)) {
        const mv = findTargetMove(dropSq.r, dropSq.c);
        if (mv) {
          executePlayerMove(mv);
          return;
        }
      }
      renderBoard();
    } else if (drag.wasAlreadySelected) {
      app.selectedSq = null;
      app.legalTargets = [];
      renderBoard();
    }
  }

  function onWindowPointerCancel() {
    if (!app.drag) return;
    app.drag = null;
    el.dragGhost.classList.add('hidden');
    if (B3D && app.board3DReady) B3D.clearDrag3D();
    renderBoard();
  }

  // ==================== BOARD RENDERING ====================
  function renderBoard() {
    const viewState = getDisplayedState();
    if (!viewState) return;
    const reviewing = isReviewingAny();
    const flipped = isBoardFlipped();
    const myColor = getPlayerColor();
    const activeLastMove = getDisplayedLastMove();

    const legalEmptySet = new Set();
    const legalCapSet = new Set();
    if (!reviewing) {
      for (const mv of app.legalTargets) {
        const k = `${mv.to.r},${mv.to.c}`;
        if (mv.captured) legalCapSet.add(k);
        else legalEmptySet.add(k);
      }
    }

    const enemyRangeSet = reviewing ? new Set() : new Set(app.enemyPreviewTargets.map((t) => `${t.r},${t.c}`));
    const escapeSet = reviewing ? new Set() : new Set(app.escapeHighlightSqs.map((t) => `${t.r},${t.c}`));

    // Visual Cut-Off Fence in Endgame Mode (shows every square controlled by White's Rooks/Queen!)
    const fenceSet = new Set();
    if (app.view === 'endgame' && app.endgameFenceEnabled && !app.endgameOver) {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const att = E.getAttackers(viewState.board, r, c, 'w');
          if (att.some((a) => a.piece.type === 'r' || a.piece.type === 'q')) {
            fenceSet.add(`${r},${c}`);
          }
        }
      }
    }

    const dangerSet = new Set();
    if (
      !reviewing &&
      ((app.view === 'battle' && app.radarEnabled && !app.battleOver) ||
        (app.view === 'endgame' && app.endgameGuardEnabled && !app.endgameOver)) &&
      viewState.turn === myColor
    ) {
      const vuln = E.findVulnerablePieces(viewState.board, myColor);
      for (const v of vuln) {
        if (v.lossEstimate >= 2) dangerSet.add(`${v.r},${v.c}`);
      }
      if (E.isInCheck(viewState.board, myColor)) {
        const k = E.findKing(viewState.board, myColor);
        if (k) dangerSet.add(`${k.r},${k.c}`);
      }
    }

    let hintFromKey = null;
    let hintToKey = null;
    if (app.view === 'puzzle' && !app.puzzleSolved && app.hintStage > 0) {
      const puzzle = getCurrentPuzzle();
      if (puzzle) {
        const f = E.sqToRC(puzzle.hintPiece);
        const t = E.sqToRC(puzzle.hintTarget);
        hintFromKey = `${f.r},${f.c}`;
        if (app.hintStage >= 2) hintToKey = `${t.r},${t.c}`;
      }
    } else if (app.view === 'opening' && !app.openingCompleted && !app.aiThinking) {
      const op = getCurrentOpening();
      const step = op && op.steps[app.openingStepIdx];
      const expectedTurn = app.openingStepIdx % 2 === 0 ? 'w' : 'b';
      if (step && expectedTurn === app.openingSide && (app.openingMode === 'guide' || app.openingHintShown)) {
        const f = E.sqToRC(step.from);
        const t = E.sqToRC(step.to);
        hintFromKey = `${f.r},${f.c}`;
        if (app.openingHintShown) hintToKey = `${t.r},${t.c}`;
      }
    }

    if (is3DMode() && B3D) {
      B3D.render({
        board: viewState.board,
        theme: app.theme,
        flipped,
        isReviewing: reviewing,
        selectedSq: reviewing ? null : app.selectedSq,
        legalEmptySet,
        legalCapSet,
        enemyRangeSet,
        escapeSet,
        fenceSet,
        dangerSet,
        hintFromKey,
        hintToKey,
        lastMove: activeLastMove,
        wrongSq: reviewing ? null : app.wrongSq,
        landedSq: app.landedSq,
        overlayArrows: reviewing ? [] : app.overlayArrows,
        overlayMarks: reviewing ? [] : app.overlayMarks,
      });
      app.landedSq = null;
      return;
    }

    const files = 'abcdefgh';
    el.board.innerHTML = '';

    for (let dr = 0; dr < 8; dr++) {
      for (let dc = 0; dc < 8; dc++) {
        const r = flipped ? 7 - dr : dr;
        const c = flipped ? 7 - dc : dc;
        const key = `${r},${c}`;
        const sqDiv = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        let cls = `square ${isLight ? 'light' : 'dark'}`;

        if (fenceSet.has(key)) cls += ' fence-glow';
        if (
          activeLastMove &&
          ((activeLastMove.from.r === r && activeLastMove.from.c === c) ||
            (activeLastMove.to.r === r && activeLastMove.to.c === c))
        ) {
          cls += activeLastMove.isOpponent ? ' last-move-opp' : ' last-move';
        }
        if (!reviewing && app.selectedSq && app.selectedSq.r === r && app.selectedSq.c === c) cls += ' selected';
        if (hintFromKey === key) cls += ' hint-from';
        if (hintToKey === key) cls += ' hint-to';
        if (enemyRangeSet.has(key)) cls += ' enemy-range';
        if (escapeSet.has(key)) cls += ' escape-highlight';
        if (dangerSet.has(key)) cls += ' danger-pulse';
        if (legalEmptySet.has(key)) cls += ' legal-empty';
        if (legalCapSet.has(key)) cls += ' legal-capture';

        sqDiv.className = cls;

        if (dc === 0) {
          const rankSpan = document.createElement('span');
          rankSpan.className = 'coord-rank';
          rankSpan.textContent = String(8 - r);
          sqDiv.appendChild(rankSpan);
        }
        if (dr === 7) {
          const fileSpan = document.createElement('span');
          fileSpan.className = 'coord-file';
          fileSpan.textContent = files[c];
          sqDiv.appendChild(fileSpan);
        }

        const piece = viewState.board[r][c];
        if (piece) {
          const wrap = document.createElement('div');
          wrap.className = 'piece-wrap';
          if (app.drag && app.drag.active && app.drag.from.r === r && app.drag.from.c === c) {
            wrap.classList.add('dragging-origin');
          }
          if (!reviewing && app.wrongSq && app.wrongSq.r === r && app.wrongSq.c === c) {
            wrap.classList.add('bounce-wrong');
          }
          if (app.landedSq && app.landedSq.r === r && app.landedSq.c === c) {
            wrap.classList.add('pop-land');
          }
          wrap.innerHTML = P.getPieceSVG(piece.color, piece.type, app.theme);
          sqDiv.appendChild(wrap);

          if (dangerSet.has(key)) {
            const badge = document.createElement('div');
            badge.className = 'danger-badge';
            badge.textContent = '!';
            sqDiv.appendChild(badge);
          }
        }

        el.board.appendChild(sqDiv);
      }
    }

    app.landedSq = null;
    renderOverlaySVG(activeLastMove, flipped, reviewing);
  }

  function renderOverlaySVG(activeLastMove, flipped, reviewing) {
    const parts = [];
    parts.push(`
      <defs>
        <marker id="arrow-gold" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#ffb703" />
        </marker>
        <marker id="arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#ff4d6d" />
        </marker>
        <marker id="arrow-rose" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#ff4d8d" />
        </marker>
        <marker id="arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#3b9ae1" />
        </marker>
      </defs>
    `);

    const toCoord = (rc) => {
      const dr = flipped ? 7 - rc.r : rc.r;
      const dc = flipped ? 7 - rc.c : rc.c;
      return { x: dc * 100 + 50, y: dr * 100 + 50 };
    };

    // Always draw crisp persistent trajectory arrow for the last move in 2D mode too!
    if (activeLastMove && activeLastMove.from && activeLastMove.to) {
      const p1 = toCoord(activeLastMove.from);
      const p2 = toCoord(activeLastMove.to);
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const tx = p2.x - (dx / len) * 26;
      const ty = p2.y - (dy / len) * 26;
      const col = activeLastMove.isOpponent ? '#ff4d8d' : '#ffb703';
      const mkId = activeLastMove.isOpponent ? 'arrow-rose' : 'arrow-gold';
      parts.push(`
        <circle cx="${p1.x}" cy="${p1.y}" r="14" fill="${col}" opacity="0.65" />
        <line x1="${p1.x}" y1="${p1.y}" x2="${tx}" y2="${ty}"
          stroke="${col}" stroke-width="10" stroke-linecap="round"
          stroke-dasharray="14 10" opacity="0.78" marker-end="url(#${mkId})" />
      `);
    }

    if (!reviewing) {
      for (const ar of app.overlayArrows) {
        const p1 = toCoord(ar.from);
        const p2 = toCoord(ar.to);
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const tx = p2.x - (dx / len) * 20;
        const ty = p2.y - (dy / len) * 20;
        const markerId = ar.color === '#ff4d6d' ? 'arrow-red' : ar.color === '#3b9ae1' ? 'arrow-blue' : 'arrow-gold';
        const dash = ar.dashed ? 'stroke-dasharray="16 10"' : '';
        parts.push(`
          <line x1="${p1.x}" y1="${p1.y}" x2="${tx}" y2="${ty}"
            stroke="${ar.color}" stroke-width="14" stroke-linecap="round"
            ${dash} opacity="0.88" marker-end="url(#${markerId})" />
        `);
      }

      for (const mk of app.overlayMarks) {
        const p = toCoord(mk);
        if (mk.type === 'lock') {
          parts.push(`
            <g transform="translate(${p.x}, ${p.y})">
              <circle cx="0" cy="0" r="24" fill="rgba(255, 183, 3, 0.85)" stroke="#fff" stroke-width="4" />
              <text x="0" y="9" text-anchor="middle" font-size="26" font-weight="bold" fill="#fff">✕</text>
            </g>
          `);
        } else if (mk.type === 'check') {
          parts.push(`
            <circle cx="${p.x}" cy="${p.y}" r="44" fill="none" stroke="#ff3b5c" stroke-width="8" stroke-dasharray="12 8" />
          `);
        }
      }
    }

    el.overlay.innerHTML = parts.join('');
  }

  // ==================== MODALS: LEVEL PICKER, POKEDEX, STICKERS ====================
  let levelPieceFilter = 'all';

  function renderLevelPicker(filterOverride) {
    const world = getCurrentWorld();
    if (!world) return;
    if (filterOverride !== undefined) levelPieceFilter = filterOverride;

    const hasPieceTags = world.puzzles.some((p) => !!p.matePiece);
    if (!hasPieceTags) levelPieceFilter = 'all';

    const solvedCount = world.puzzles.filter((p) => !!app.progress.solved[p.id]).length;
    el.modalLevelsTitle.textContent = `${world.icon} ${world.title}（已完成 ${solvedCount}/${world.puzzles.length}）`;

    const pieceMeta = {
      q: { icon: '♕', label: '王后杀' },
      r: { icon: '♖', label: '战车杀' },
      b: { icon: '♗', label: '大象杀' },
      n: { icon: '♘', label: '小马杀' },
      p: { icon: '♙', label: '小兵杀' },
      k: { icon: '♔', label: '国王闪/易位' },
    };

    if (el.levelsFilterBar) {
      el.levelsFilterBar.classList.toggle('hidden', !hasPieceTags);
      el.levelsFilterBar.innerHTML = '';
      if (hasPieceTags) {
        const tabs = [{ key: 'all', text: `👑 全部 (${world.puzzles.length})` }];
        for (const k of ['q', 'r', 'b', 'n', 'p', 'k']) {
          const cnt = world.puzzles.filter((p) => p.matePiece === k).length;
          if (cnt > 0) tabs.push({ key: k, text: `${pieceMeta[k].icon} ${pieceMeta[k].label} (${cnt})` });
        }
        tabs.forEach((tab) => {
          const btn = document.createElement('button');
          btn.className = `level-filter-pill ${levelPieceFilter === tab.key ? 'active' : ''}`;
          btn.textContent = tab.text;
          btn.addEventListener('click', () => {
            A.playSelect();
            renderLevelPicker(tab.key);
          });
          el.levelsFilterBar.appendChild(btn);
        });
      }
    }

    el.levelsGrid.innerHTML = '';

    world.puzzles.forEach((p, idx) => {
      if (hasPieceTags && levelPieceFilter !== 'all' && p.matePiece !== levelPieceFilter) return;
      const done = !!app.progress.solved[p.id];
      const tag = p.matePiece && pieceMeta[p.matePiece] ? pieceMeta[p.matePiece].icon : '';
      const tile = document.createElement('button');
      tile.className = `level-tile ${done ? 'done' : ''} ${idx === app.puzzleIdx ? 'current' : ''}`;
      tile.innerHTML = `
        <div class="level-tile-num">${done ? '⭐' : '🔹'} 第 ${idx + 1} 关${tag ? ` <span class="level-piece-tag">${tag}</span>` : ''}</div>
        <div class="level-tile-name">${p.title}</div>
      `;
      tile.addEventListener('click', () => {
        A.playSelect();
        el.modalLevels.classList.add('hidden');
        startPuzzle(world.id, idx);
      });
      el.levelsGrid.appendChild(tile);
    });
  }

  function renderPokedex() {
    const patterns = {
      k: [[1,1],[1,2],[1,3],[2,1],[2,3],[3,1],[3,2],[3,3]],
      q: [
        [0,2],[1,2],[3,2],[4,2],[2,0],[2,1],[2,3],[2,4],
        [0,0],[1,1],[3,3],[4,4],[0,4],[1,3],[3,1],[4,0],
      ],
      r: [[0,2],[1,2],[3,2],[4,2],[2,0],[2,1],[2,3],[2,4]],
      b: [[0,0],[1,1],[3,3],[4,4],[0,4],[1,3],[3,1],[4,0]],
      n: [[0,1],[0,3],[1,0],[1,4],[3,0],[3,4],[4,1],[4,3]],
      p: [[1,2],[1,1],[1,3]],
    };

    const types = ['k', 'q', 'r', 'b', 'n', 'p'];
    el.pokedexGrid.innerHTML = '';

    const teams = [
      { color: 'w', title: '☀️ 白方：小智战队（点一点听声音）' },
      { color: 'b', title: '🌙 黑方：竹兰冠军队（点一点听声音）' },
    ];

    for (const team of teams) {
      const heading = document.createElement('div');
      heading.className = 'pokedex-team-heading';
      heading.textContent = team.title;
      el.pokedexGrid.appendChild(heading);

      for (const t of types) {
        const info = P.POKEMON_INFO[team.color][t];
        const reach = new Set(patterns[t].map(([r, c]) => `${r},${c}`));
        let miniHtml = '<div class="mini-board">';
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 5; c++) {
            const isC = r === 2 && c === 2;
            const isR = reach.has(`${r},${c}`);
            const shade = (r + c) % 2 === 0 ? 'l' : 'd';
            miniHtml += `<div class="mini-sq ${shade} ${isC ? 'center' : ''} ${isR ? 'reach' : ''}">${isC ? '★' : ''}</div>`;
          }
        }
        miniHtml += '</div>';

        const card = document.createElement('button');
        card.className = `pokedex-card pokedex-${team.color}`;
        card.innerHTML = `
          <div class="pokedex-top">
            <div class="pokedex-svg">${P.getPieceSVG(team.color, t, app.theme)}</div>
            ${miniHtml}
          </div>
          <div class="pokedex-name">${info.name}（${info.role}）</div>
          <div class="pokedex-tip">${info.moveTip}</div>
        `;
        card.addEventListener('click', () => {
          A.playPokemonVoice(team.color, t);
        });
        el.pokedexGrid.appendChild(card);
      }
    }
  }

  function renderStickers() {
    const stars = getTotalStars();
    const unlockedCount = P.STICKERS.filter((s) => stars >= s.starsNeeded).length;
    el.stickersSummary.textContent = `当前共有 ⭐ ${stars} 颗星星，已收集 ${unlockedCount} / ${P.STICKERS.length} 张精灵贴纸！`;
    el.stickersGrid.innerHTML = '';

    for (const st of P.STICKERS) {
      const unlocked = stars >= st.starsNeeded;
      const [color, type] = st.svgKey.split('_');
      const card = document.createElement('div');
      card.className = `sticker-card ${unlocked ? '' : 'locked'}`;
      card.style.background = unlocked ? st.bg : '';
      card.innerHTML = `
        <div class="sticker-svg">${P.getPieceSVG(color, type, 'pokemon')}</div>
        <div class="sticker-name">${unlocked ? `${st.emoji} ${st.name}` : '❓ 神秘精灵'}</div>
        <div class="sticker-req">${unlocked ? '✨ 已解锁' : `需要 ⭐ ${st.starsNeeded} 颗星`}</div>
      `;
      if (unlocked) {
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
          A.playPokemonVoice(color, type);
        });
      }
      el.stickersGrid.appendChild(card);
    }
  }

  // ==================== CONFETTI CELEBRATION ====================
  function launchConfetti() {
    const canvas = $('confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#ffb703', '#ff595e', '#3ec483', '#3b9ae1', '#c77dff', '#ff8fab'];
    const pieces = Array.from({ length: 75 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.25,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 10,
      size: 7 + Math.random() * 7,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.28,
    }));

    let frame = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.34;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
        ctx.restore();
      }
      frame++;
      if (frame < 110) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(tick);
  }

  function initOfflinePWA() {
    if (!('serviceWorker' in navigator)) return;
    const badge = el.offlineBadge;
    const setBadge = (text, ready = false) => {
      if (!badge) return;
      badge.textContent = text;
      badge.classList.remove('hidden');
      badge.classList.toggle('ready', ready);
    };

    setBadge('⏳ 正在下载离线资源包（约 12MB）...', false);

    navigator.serviceWorker.addEventListener('message', (ev) => {
      const msg = ev.data || {};
      if (msg.type === 'CACHE_PROGRESS') {
        const pct = Math.min(99, Math.round((msg.done / Math.max(1, msg.total)) * 100));
        setBadge(`⏳ 正在下载离线包 ${pct}%（${msg.done}/${msg.total}）`, false);
      } else if (msg.type === 'CACHE_READY') {
        setBadge(`✈️ 离线包已就绪（断网/飞机上都能玩 · ${msg.done}/${msg.total}）`, true);
      }
    });

    if (badge) {
      badge.addEventListener('click', () => {
        A.playSelect();
        const ctrl = navigator.serviceWorker.controller;
        if (ctrl) {
          setBadge('🔄 正在检查离线缓存完整性...', false);
          ctrl.postMessage({ type: 'CHECK_CACHE' });
        }
      });
    }

    navigator.serviceWorker.register('./sw.js?v=48').then((reg) => {
      const checkReady = () => {
        const target = reg.active || navigator.serviceWorker.controller;
        if (target) {
          target.postMessage({ type: 'CHECK_CACHE' });
        }
      };
      if (reg.active) {
        checkReady();
      } else if (reg.installing || reg.waiting) {
        const sw = reg.installing || reg.waiting;
        sw.addEventListener('statechange', () => {
          if (sw.state === 'activated') checkReady();
        });
      }
      navigator.serviceWorker.ready.then((r) => {
        if (r && r.active) r.active.postMessage({ type: 'CHECK_CACHE' });
      });
    }).catch(() => {
      if (badge) badge.classList.add('hidden');
    });
  }

  init();
  initOfflinePWA();
})();
