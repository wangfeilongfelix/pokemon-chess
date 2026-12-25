/**
 * GentleAI — 5-Tier Chess AI (Lv.1 Kid Beginner -> Lv.5 Club Champion for Parents!)
 * + Opening Book + Alpha-Beta Search + Capture Quiescence + Interactive Checkmate Endgame Trainer
 */
(function (root) {
  'use strict';

  const AI_LEVELS = [
    {
      id: 1,
      key: 'lv1',
      short: '1星 启蒙',
      name: '🌱 1星 · 温柔启蒙',
      elo: '~400',
      desc: '最温柔的陪伴档，会偶尔留机会给小朋友抓子，建立自信！',
    },
    {
      id: 2,
      key: 'lv2',
      short: '2星 进阶',
      name: '🐥 2星 · 开心进阶',
      elo: '~700',
      desc: '基本不白送子，会看一步吃子与一步杀，适合刚学完基本走法！',
    },
    {
      id: 3,
      key: 'lv3',
      short: '3星 切磋',
      name: '⭐ 3星 · 认真切磋',
      elo: '~1000',
      desc: '2层战术搜索 + 中心开局，适合练意大利/西班牙开局实战！',
    },
    {
      id: 4,
      key: 'lv4',
      short: '4星 高手',
      name: '🔥 4星 · 战术高手',
      elo: '~1300',
      desc: '3层 Alpha-Beta + 经典开局库 + 战术抓漏，已经很有挑战啦！',
    },
    {
      id: 5,
      key: 'lv5',
      short: '5星 冠军',
      name: '👑 5星 · 冠军竹兰',
      elo: '~1600',
      desc: '4层迭代加深 + 静默吃子搜索 + 开局库，爸爸也能畅快对战！',
    },
  ];

  const PRESET_BATTLES = [
    {
      id: 'mini',
      name: '迷你精灵战',
      desc: '少子轻松局（5分钟一盘，超适合刚入门！）',
      badge: '推荐',
      fen: '3qk2r/2pppppp/8/8/8/8/2PPPPPP/3QK2R w Kk - 0 1',
    },
    {
      id: 'squad',
      name: '精灵小队战',
      desc: '王后+战车+大象+小兵，中间敞开直接开战',
      badge: '进阶',
      fen: 'r1bqkb1r/ppp2ppp/8/8/8/8/PPP2PPP/R1BQKB1R w KQkq - 0 1',
    },
    {
      id: 'full',
      name: '标准大棋盘',
      desc: '完整 32 只精灵大对决，和真棋盘一模一样！',
      badge: '经典',
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    },
  ];

  // Interactive Multi-Move Checkmate Drills (Daily Essential Chess Fundamentals!)
  const ENDGAME_DRILLS = [
    {
      id: 'two_rooks',
      name: '双车杀王',
      shortName: '双车推土机',
      icon: '🔥🔥',
      difficulty: '入门必练',
      tip: '双车推土机口诀：一只小火龙封住一排，另一只小火龙再往前推一排，交替把竹兰国王逼到边线将死！',
      fens: [
        '4k3/8/8/8/8/8/1R6/R3K3 w - - 0 1',
        '8/8/3k4/8/8/8/7R/R3K3 w - - 0 1',
        '8/8/8/4k3/8/8/R7/4K2R w - - 0 1',
        '8/4k3/8/8/8/8/6R1/4K2R w - - 0 1',
      ],
    },
    {
      id: 'one_queen',
      name: '单后杀王',
      shortName: '皮卡丘杀王',
      icon: '⚡👑',
      difficulty: '核心必练',
      tip: '单后杀王口诀：先用皮卡丘把竹兰赶到边线，再让小智走过来保护皮卡丘贴身将死，千万别走成“逼和”喔！',
      fens: [
        '4k3/8/8/8/8/8/3Q4/4K3 w - - 0 1',
        '8/8/4k3/8/8/3Q4/8/4K3 w - - 0 1',
        '8/2k5/8/8/8/5Q2/8/4K3 w - - 0 1',
        '8/8/5k2/8/8/8/2Q5/4K3 w - - 0 1',
      ],
    },
    {
      id: 'one_rook',
      name: '单车杀王',
      shortName: '单车对王杀',
      icon: '🔥👑',
      difficulty: '进阶挑战',
      tip: '单车杀王口诀：用小火龙把竹兰关在小盒子里，让小智走过去和竹兰“面对面”，再用小火龙一排排把她赶到边上将死！',
      fens: [
        '4k3/8/3K4/8/8/8/R7/8 w - - 0 1',
        '4k3/8/8/4K3/8/8/R7/8 w - - 0 1',
        '8/8/4k3/8/8/8/R7/4K3 w - - 0 1',
        '8/2k5/8/8/8/4K3/7R/8 w - - 0 1',
      ],
    },
  ];

  // ==================== CLASSICAL OPENING BOOK (FOR LV.3–LV.5) ====================
  // Keys are first 3 FEN tokens: "<placement> <turn> <castling>"
  const OPENING_BOOK = {
    // Move 1 White
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq': ['e2e4', 'e2e4', 'd2d4'],
    // Move 1 Black vs 1.e4 (Italian/Spanish/Sicilian/French)
    'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq': ['e7e5', 'e7e5', 'c7c5', 'e7e6'],
    // Move 1 Black vs 1.d4
    'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq': ['d7d5', 'g8f6'],
    // Move 2 White vs 1.e4 e5
    'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq': ['g1f3'],
    // Move 2 Black vs 1.e4 e5 2.Nf3
    'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq': ['b8c6', 'b8c6', 'g8f6'],
    // Move 3 White vs 1.e4 e5 2.Nf3 Nc6 (Italian, Spanish, Scotch, Four Knights)
    'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq': ['f1c4', 'f1b5', 'd2d4', 'b1c3'],
    // Move 3 Black vs Italian 3.Bc4 (Giuoco Piano / Two Knights)
    'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq': ['f8c5', 'g8f6'],
    // Move 4 White vs Italian 3...Bc5
    'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq': ['c2c3', 'd2d3', 'e1g1'],
    // Move 4 Black vs Italian 4.c3
    'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R b KQkq': ['g8f6'],
    // Move 4 Black vs Italian 4.d3
    'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R b KQkq': ['g8f6', 'd7d6'],
    // Move 4 Black vs Italian 4.O-O
    'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq': ['g8f6'],
    // Move 4 White vs Two Knights 3...Nf6
    'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq': ['d2d3', 'b1c3'],
    // Move 3 Black vs Spanish 3.Bb5 (Morphy / Berlin)
    'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq': ['a7a6', 'a7a6', 'g8f6'],
    // Move 4 White vs Spanish 3...a6
    'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq': ['b5a4'],
    // Move 4 Black vs Spanish 4.Ba4
    'r1bqkbnr/1ppp1ppp/p1n5/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R b KQkq': ['g8f6'],
    // Move 5 White vs Spanish 4...Nf6
    'r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R w KQkq': ['e1g1'],
    // Move 5 Black vs Spanish 5.O-O
    'r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 b kq': ['f8e7'],
    // Move 2 White vs Sicilian 1...c5
    'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq': ['g1f3'],
    // Move 2 Black vs Sicilian 2.Nf3
    'rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq': ['d7d6', 'b8c6'],
    // Move 2 White vs 1.d4 d5
    'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq': ['c2c4', 'g1f3'],
    // Move 2 Black vs Queen's Gambit 2.c4
    'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq': ['e7e6', 'c7c6'],
  };

  // ==================== CENTIPAWN EVALUATION & PIECE-SQUARE TABLES ====================
  const CP_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

  // Tables from White's perspective (row 0 = rank 8, row 7 = rank 1)
  const PST_P = [
    [ 0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [ 5,  5, 10, 26, 26, 10,  5,  5],
    [ 0,  0,  0, 24, 24,  0,  0,  0],
    [ 5, -5,-10,  4,  4,-10, -5,  5],
    [ 5, 10, 10,-20,-20, 10, 10,  5],
    [ 0,  0,  0,  0,  0,  0,  0,  0],
  ];

  const PST_N = [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 12, 16, 16, 12,  0,-30],
    [-30,  6, 16, 22, 22, 16,  6,-30],
    [-30,  0, 16, 22, 22, 16,  0,-30],
    [-30,  6, 14, 16, 16, 14,  6,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50],
  ];

  const PST_B = [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  6, 10, 10,  6,  0,-10],
    [-10,  8,  6, 12, 12,  6,  8,-10],
    [-10,  0, 14, 12, 12, 14,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  6,  0,  0,  0,  0,  6,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20],
  ];

  const PST_R = [
    [ 0,  0,  0,  0,  0,  0,  0,  0],
    [ 6, 12, 12, 12, 12, 12, 12,  6],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [ 0,  0,  2,  8,  8,  4,  0,  0],
  ];

  const PST_Q = [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [ -5,  0,  5,  5,  5,  5,  0, -5],
    [  0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20],
  ];

  const PST_K_MID = [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [ 20, 20,  0,  0,  0,  0, 20, 20],
    [ 20, 32, 12,  0,  0, 10, 34, 20],
  ];

  const PST_K_END = [
    [-40,-25,-20,-15,-15,-20,-25,-40],
    [-25,-10,  0,  5,  5,  0,-10,-25],
    [-20,  0, 15, 20, 20, 15,  0,-20],
    [-15,  5, 20, 28, 28, 20,  5,-15],
    [-15,  5, 20, 28, 28, 20,  5,-15],
    [-20,  0, 15, 20, 20, 15,  0,-20],
    [-25,-10,  0,  5,  5,  0,-10,-25],
    [-40,-25,-20,-15,-15,-20,-25,-40],
  ];

  function evaluatePosition(board, colorToMove) {
    let score = 0; // positive = White advantage
    let wBishops = 0;
    let bBishops = 0;
    let nonPawnMat = 0;
    const wPawnCols = new Int8Array(8);
    const bPawnCols = new Int8Array(8);
    let wkR = 7, wkC = 4, bkR = 0, bkC = 4;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (!p) continue;
        if (p.type !== 'p' && p.type !== 'k') nonPawnMat += CP_VALUES[p.type];
        if (p.type === 'p') {
          if (p.color === 'w') wPawnCols[c]++;
          else bPawnCols[c]++;
        } else if (p.type === 'b') {
          if (p.color === 'w') wBishops++;
          else bBishops++;
        } else if (p.type === 'k') {
          if (p.color === 'w') { wkR = r; wkC = c; }
          else { bkR = r; bkC = c; }
        }
      }
    }

    const isEndgame = nonPawnMat <= 2600;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (!p) continue;
        const isW = p.color === 'w';
        const tr = isW ? r : 7 - r;
        let val = CP_VALUES[p.type];

        if (p.type === 'p') val += PST_P[tr][c];
        else if (p.type === 'n') val += PST_N[tr][c];
        else if (p.type === 'b') val += PST_B[tr][c];
        else if (p.type === 'r') {
          val += PST_R[tr][c];
          // Bonus for rook on open / semi-open file!
          const ownP = isW ? wPawnCols[c] : bPawnCols[c];
          const oppP = isW ? bPawnCols[c] : wPawnCols[c];
          if (ownP === 0) val += oppP === 0 ? 18 : 10;
        } else if (p.type === 'q') val += PST_Q[tr][c];
        else if (p.type === 'k') val += isEndgame ? PST_K_END[tr][c] : PST_K_MID[tr][c];

        score += isW ? val : -val;
      }
    }

    // Bishop pair bonus
    if (wBishops >= 2) score += 30;
    if (bBishops >= 2) score -= 30;

    // Middlegame castled king pawn shield bonus
    if (!isEndgame) {
      if (wkR === 7 && (wkC >= 6 || wkC <= 2)) {
        for (let dc = -1; dc <= 1; dc++) {
          const fc = wkC + dc;
          if (fc >= 0 && fc < 8 && board[6][fc] && board[6][fc].color === 'w' && board[6][fc].type === 'p') {
            score += 14;
          }
        }
      }
      if (bkR === 0 && (bkC >= 6 || bkC <= 2)) {
        for (let dc = -1; dc <= 1; dc++) {
          const fc = bkC + dc;
          if (fc >= 0 && fc < 8 && board[1][fc] && board[1][fc].color === 'b' && board[1][fc].type === 'p') {
            score -= 14;
          }
        }
      }
    }

    return colorToMove === 'w' ? score : -score;
  }

  function scoreMoveOrder(mv) {
    let s = 0;
    if (mv.captured) {
      // MVV-LVA: Most Valuable Victim - Least Valuable Attacker
      s += 10000 + CP_VALUES[mv.captured.type] * 10 - CP_VALUES[mv.piece.type];
    }
    if (mv.promotion) s += 8000 + CP_VALUES[mv.promotion];
    if (mv.isCastle) s += 500;
    const centerDist = Math.abs(mv.to.r - 3.5) + Math.abs(mv.to.c - 3.5);
    s += Math.round((7 - centerDist) * 8);
    return s;
  }

  function orderMoves(moves, pvMoveKey) {
    return moves.slice().sort((a, b) => {
      if (pvMoveKey) {
        const ka = `${a.from.r}${a.from.c}${a.to.r}${a.to.c}${a.promotion || ''}`;
        const kb = `${b.from.r}${b.from.c}${b.to.r}${b.to.c}${b.promotion || ''}`;
        if (ka === pvMoveKey) return -1;
        if (kb === pvMoveKey) return 1;
      }
      return scoreMoveOrder(b) - scoreMoveOrder(a);
    });
  }

  function pickBookMove(engine, state) {
    const fenParts = engine.toFEN(state).split(' ');
    const key = `${fenParts[0]} ${fenParts[1]} ${fenParts[2]}`;
    const list = OPENING_BOOK[key];
    if (!list || list.length === 0) return null;
    const uci = list[Math.floor(Math.random() * list.length)];
    const from = engine.sqToRC(uci.slice(0, 2));
    const to = engine.sqToRC(uci.slice(2, 4));
    const moves = engine.generateLegalMoves(state, state.turn);
    return moves.find((m) => m.from.r === from.r && m.from.c === from.c && m.to.r === to.r && m.to.c === to.c) || null;
  }

  function normalizeLevel(difficulty) {
    if (typeof difficulty === 'number') return Math.max(1, Math.min(5, Math.round(difficulty)));
    if (difficulty === 'lv1' || difficulty === 'gentle') return 1;
    if (difficulty === 'lv2' || difficulty === 'normal') return 2;
    if (difficulty === 'lv3') return 3;
    if (difficulty === 'lv4') return 4;
    if (difficulty === 'lv5') return 5;
    return 1;
  }

  function searchBestMove(engine, state, maxDepth, qMaxDepth, timeBudgetMs, jitterCp) {
    const deadline = Date.now() + timeBudgetMs;
    let timedOut = false;
    let nodes = 0;

    function quiesce(st, alpha, beta, qDepth) {
      nodes++;
      if ((nodes & 255) === 0 && Date.now() > deadline) {
        timedOut = true;
        return alpha;
      }
      const standPat = evaluatePosition(st.board, st.turn);
      if (standPat >= beta) return beta;
      if (standPat > alpha) alpha = standPat;
      if (qDepth <= 0) return alpha;

      const moves = engine.generateLegalMoves(st, st.turn);
      const tactical = moves.filter((m) => m.captured || m.promotion);
      if (tactical.length === 0) return alpha;
      const ordered = orderMoves(tactical, null);

      for (const mv of ordered) {
        // Delta pruning for clearly hopeless captures
        if (mv.captured && !mv.promotion && standPat + CP_VALUES[mv.captured.type] + 180 < alpha) {
          continue;
        }
        const next = engine.makeMove(st, mv);
        const val = -quiesce(next, -beta, -alpha, qDepth - 1);
        if (timedOut) return alpha;
        if (val >= beta) return beta;
        if (val > alpha) alpha = val;
      }
      return alpha;
    }

    function negamax(st, depth, alpha, beta, ply) {
      nodes++;
      if ((nodes & 255) === 0 && Date.now() > deadline) {
        timedOut = true;
        return 0;
      }
      const moves = engine.generateLegalMoves(st, st.turn);
      if (moves.length === 0) {
        if (engine.isInCheck(st.board, st.turn)) {
          return -30000 + ply * 50; // Prefer faster mates!
        }
        return 0; // Stalemate
      }
      if (depth <= 0) {
        return qMaxDepth > 0 ? quiesce(st, alpha, beta, qMaxDepth) : evaluatePosition(st.board, st.turn);
      }

      const ordered = orderMoves(moves, null);
      let best = -Infinity;
      for (const mv of ordered) {
        const next = engine.makeMove(st, mv);
        const val = -negamax(next, depth - 1, -beta, -alpha, ply + 1);
        if (timedOut) return best > -Infinity ? best : alpha;
        if (val > best) best = val;
        if (val > alpha) alpha = val;
        if (alpha >= beta) break;
      }
      return best;
    }

    const rootMoves = engine.generateLegalMoves(state, state.turn);
    if (rootMoves.length === 0) return null;
    if (rootMoves.length === 1) return rootMoves[0];

    let bestMove = rootMoves[0];
    let pvKey = null;

    // Iterative deepening from depth 1..maxDepth so timeBudgetMs always yields a rock-solid move!
    for (let depth = 1; depth <= maxDepth; depth++) {
      const ordered = orderMoves(rootMoves, pvKey);
      let iterBestMove = ordered[0];
      let iterBestScore = -Infinity;
      let alpha = -40000;
      const beta = 40000;
      const scoredList = [];

      for (const mv of ordered) {
        const next = engine.makeMove(state, mv);
        let val;
        if (engine.isCheckmate(next)) {
          val = 30000;
        } else {
          val = -negamax(next, depth - 1, -beta, -alpha, 1);
        }
        if (timedOut) break;

        scoredList.push({ mv, val });
        if (val > iterBestScore) {
          iterBestScore = val;
          iterBestMove = mv;
        }
        if (val > alpha) alpha = val;
        if (iterBestScore >= 29000) break; // Forced mate found!
      }

      if (!timedOut || depth === 1) {
        if (jitterCp > 0 && scoredList.length > 1 && iterBestScore < 20000) {
          scoredList.sort((a, b) => b.val - a.val);
          const near = scoredList.filter((x) => iterBestScore - x.val <= jitterCp);
          bestMove = near[Math.floor(Math.random() * near.length)].mv;
        } else {
          bestMove = iterBestMove;
        }
        pvKey = `${bestMove.from.r}${bestMove.from.c}${bestMove.to.r}${bestMove.to.c}${bestMove.promotion || ''}`;
      }

      if (timedOut || iterBestScore >= 29000) break;
    }

    return bestMove;
  }

  /**
   * Main 5-tier AI entry point (backwards-compatible with 'gentle' / 'normal' / 'lv1'..'lv5' / 1..5).
   */
  function chooseGentleMove(engine, state, difficulty = 'lv1') {
    const level = normalizeLevel(difficulty);
    const moves = engine.generateLegalMoves(state, state.turn);
    if (moves.length === 0) return null;

    // Lv.1 & Lv.2: Kid-friendly 1-ply heuristics (gentle vs. blunder-aware)
    if (level <= 2) {
      const isLv2 = level === 2;
      const scored = moves.map((mv) => {
        const next = engine.makeMove(state, mv);
        let score = 0;

        if (engine.isCheckmate(next)) {
          score += isLv2 ? 500 : 40;
        }

        if (mv.captured) {
          const capVal = engine.getPieceValue(mv.captured.type);
          const myVal = engine.getPieceValue(mv.piece.type);
          score += capVal * 10;
          const safety = engine.analyzeMoveSafety(state, mv);
          if (!safety.safe) score -= myVal * (isLv2 ? 9.5 : 6);
        } else {
          const safety = engine.analyzeMoveSafety(state, mv);
          if (!safety.safe) {
            score -= isLv2 ? safety.netLoss * 13 : safety.netLoss * 3.5;
          }
        }

        const homeRank = state.turn === 'w' ? 7 : 0;
        if (mv.piece.type === 'n' || mv.piece.type === 'b') {
          if (mv.from.r === homeRank) score += isLv2 ? 5 : 4;
        }
        if (mv.piece.type === 'p' && (mv.to.c === 3 || mv.to.c === 4)) {
          score += 3;
        }
        if (mv.isCastle) score += isLv2 ? 6 : 2;
        const centerDist = Math.abs(mv.to.r - 3.5) + Math.abs(mv.to.c - 3.5);
        score += (7 - centerDist) * 0.6;

        if (mv.piece.type === 'k' && !mv.isCastle) score -= 4;

        const jitter = isLv2 ? 3.5 : 11;
        score += Math.random() * jitter;

        return { mv, score };
      });

      scored.sort((a, b) => b.score - a.score);
      const poolSize = isLv2 ? 1 : Math.min(3, scored.length);
      return scored[Math.floor(Math.random() * poolSize)].mv;
    }

    // Lv.3–Lv.5: Use real classical opening book in early moves!
    if ((state.fullmove || 1) <= 6) {
      const bookMove = pickBookMove(engine, state);
      if (bookMove) return bookMove;
    }

    if (level === 3) {
      // ⭐ Lv.3 (~1000 Elo): 2-ply Alpha-Beta + 1-ply recapture check + slight natural variety
      return searchBestMove(engine, state, 2, 1, 220, 28);
    }
    if (level === 4) {
      // 🔥 Lv.4 (~1300 Elo): 3-ply Alpha-Beta + 2-ply capture quiescence
      return searchBestMove(engine, state, 3, 2, 340, 12);
    }
    // 👑 Lv.5 (~1600 Elo): 4-ply Iterative Deepening Alpha-Beta + 4-ply capture quiescence!
    return searchBestMove(engine, state, 4, 4, 480, 0);
  }

  /**
   * Smart escaping Black King AI for Checkmate Endgame Drills:
   * - Captures an undefended Rook/Queen if possible (teaches protecting pieces!)
   * - Otherwise stays toward the center / away from corners and edges so the child truly practices pushing the King!
   */
  function chooseEndgameKingMove(engine, state) {
    const moves = engine.generateLegalMoves(state, 'b');
    if (moves.length === 0) return null;

    const scored = moves.map((mv) => {
      let score = 0;
      if (mv.captured) score += 200;

      const edgeDist = Math.min(mv.to.r, 7 - mv.to.r, mv.to.c, 7 - mv.to.c);
      const centerDist = Math.abs(mv.to.r - 3.5) + Math.abs(mv.to.c - 3.5);
      score += edgeDist * 14 - centerDist * 3;

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = state.board[r][c];
          if (p && p.color === 'w' && p.type === 'r') {
            const d = Math.max(Math.abs(mv.to.r - r), Math.abs(mv.to.c - c));
            if (d === 1) score += 5;
          }
        }
      }

      score += Math.random() * 2.5;
      return { mv, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0].mv;
  }

  /**
   * Computes a helpful, safe, non-stalemating next hint move for White in Endgame Drills!
   */
  function suggestEndgameMove(engine, state) {
    const moves = engine.generateLegalMoves(state, 'w');
    if (moves.length === 0) return null;

    for (const mv of moves) {
      const next = engine.makeMove(state, mv);
      if (engine.isCheckmate(next)) {
        return { move: mv, reason: '就是现在！走出这一步就能立刻一步将死竹兰国王啦！' };
      }
    }

    const bk = engine.findKing(state.board, 'b');
    const wk = engine.findKing(state.board, 'w');
    if (!bk || !wk) return { move: moves[0], reason: '试试沿着金色大箭头走走看！' };

    const heavy = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p && p.color === 'w' && (p.type === 'r' || p.type === 'q')) heavy.push({ r, c, type: p.type });
      }
    }

    const scored = [];
    for (const mv of moves) {
      const next = engine.makeMove(state, mv);
      if (engine.isStalemate(next)) continue;

      const blackReplies = engine.generateLegalMoves(next, 'b');
      if (blackReplies.some((bm) => bm.captured)) continue;

      let score = 0;
      score += (8 - blackReplies.length) * 12;

      let bestReplyCenter = 0;
      for (const bm of blackReplies) {
        const eDist = Math.min(bm.to.r, 7 - bm.to.r, bm.to.c, 7 - bm.to.c);
        if (eDist > bestReplyCenter) bestReplyCenter = eDist;
      }
      score -= bestReplyCenter * 22;

      let isMateIn2 = blackReplies.length > 0;
      for (const bm of blackReplies) {
        const afterB = engine.makeMove(next, bm);
        const wReplies = engine.generateLegalMoves(afterB, 'w');
        const hasMate = wReplies.some((wm) => engine.isCheckmate(engine.makeMove(afterB, wm)));
        if (!hasMate) {
          isMateIn2 = false;
          break;
        }
      }
      if (isMateIn2) score += 250;

      if (heavy.length === 1 && mv.piece.type === 'k') {
        const oldDist = Math.abs(wk.r - bk.r) + Math.abs(wk.c - bk.c);
        const newDist = Math.abs(mv.to.r - bk.r) + Math.abs(mv.to.c - bk.c);
        if (newDist < oldDist) score += 26;
        if ((mv.to.r === bk.r && Math.abs(mv.to.c - bk.c) === 2) || (mv.to.c === bk.c && Math.abs(mv.to.r - bk.r) === 2)) {
          score += 24;
        }
      }

      if (heavy.length >= 2 && mv.piece.type === 'r' && engine.isInCheck(next.board, 'b')) {
        score += 38;
      }

      if (mv.piece.type === 'r' || mv.piece.type === 'q') {
        const distFromBK = Math.max(Math.abs(mv.to.r - bk.r), Math.abs(mv.to.c - bk.c));
        if (distFromBK >= 3) score += 6;
      }

      scored.push({ mv, score, isMateIn2 });
    }

    if (scored.length === 0) return { move: moves[0], reason: '试试这一步！' };
    scored.sort((a, b) => b.score - a.score);
    const best = scored[0];

    let reason = '沿着金色大箭头走，一步步把竹兰国王往边线赶！';
    if (best.isMateIn2) reason = '绝妙好棋！走出这一步，下一手就能将死竹兰国王啦！';
    else if (best.mv.piece.type === 'k') reason = '让小智国王走近一点帮忙封路，配合伙伴把竹兰困在边上！';
    else if (heavy.length >= 2) reason = '推土机出动！用这只小火龙把竹兰国王往边线再推一格！';

    return { move: best.mv, reason };
  }

  const api = {
    AI_LEVELS,
    PRESET_BATTLES,
    ENDGAME_DRILLS,
    chooseGentleMove,
    chooseEndgameKingMove,
    suggestEndgameMove,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.GentleAI = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
