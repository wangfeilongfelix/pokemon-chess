/**
 * GentleAI — Kid-friendly Battle Rival + Interactive Checkmate Endgame Trainer
 * (Double Rook, Single Queen, Single Rook checkmate drills with smart king AI & step-by-step hints!)
 */
(function (root) {
  'use strict';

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

  function chooseGentleMove(engine, state, difficulty = 'gentle') {
    const moves = engine.generateLegalMoves(state, state.turn);
    if (moves.length === 0) return null;

    const scored = moves.map((mv) => {
      const next = engine.makeMove(state, mv);
      let score = 0;

      if (engine.isCheckmate(next)) {
        score += difficulty === 'normal' ? 500 : 40;
      }

      if (mv.captured) {
        const capVal = engine.getPieceValue(mv.captured.type);
        const myVal = engine.getPieceValue(mv.piece.type);
        score += capVal * 10;
        const safety = engine.analyzeMoveSafety(state, mv);
        if (!safety.safe) score -= myVal * 6;
      } else {
        const safety = engine.analyzeMoveSafety(state, mv);
        if (!safety.safe) {
          score -= difficulty === 'normal' ? safety.netLoss * 12 : safety.netLoss * 3.5;
        }
      }

      const homeRank = state.turn === 'w' ? 7 : 0;
      if (mv.piece.type === 'n' || mv.piece.type === 'b') {
        if (mv.from.r === homeRank) score += 4;
      }
      if (mv.piece.type === 'p' && (mv.to.c === 3 || mv.to.c === 4)) {
        score += 3;
      }
      const centerDist = Math.abs(mv.to.r - 3.5) + Math.abs(mv.to.c - 3.5);
      score += (7 - centerDist) * 0.6;

      if (mv.piece.type === 'k' && !mv.isCastle) score -= 4;

      const jitter = difficulty === 'normal' ? 4 : 11;
      score += Math.random() * jitter;

      return { mv, score };
    });

    scored.sort((a, b) => b.score - a.score);
    const poolSize = difficulty === 'normal' ? 1 : Math.min(3, scored.length);
    return scored[Math.floor(Math.random() * poolSize)].mv;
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
      // Always capture an undefended White piece if legal!
      if (mv.captured) score += 200;

      // Stay as close to the center (3.5, 3.5) as possible, avoiding edges & corners
      const edgeDist = Math.min(mv.to.r, 7 - mv.to.r, mv.to.c, 7 - mv.to.c);
      const centerDist = Math.abs(mv.to.r - 3.5) + Math.abs(mv.to.c - 3.5);
      score += edgeDist * 14 - centerDist * 3;

      // Also slightly prefer stepping toward White's rook to challenge it (classic real defense!)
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
   * Priority:
   *  1. Immediate checkmate!
   *  2. Safe move that shrinks Black King's box / pushes Black King toward the edge without blundering or stalemating!
   */
  function suggestEndgameMove(engine, state) {
    const moves = engine.generateLegalMoves(state, 'w');
    if (moves.length === 0) return null;

    // 1. Immediate Mate-in-1!
    for (const mv of moves) {
      const next = engine.makeMove(state, mv);
      if (engine.isCheckmate(next)) {
        return { move: mv, reason: '就是现在！走出这一步就能立刻一步将死竹兰国王啦！' };
      }
    }

    const bk = engine.findKing(state.board, 'b');
    const wk = engine.findKing(state.board, 'w');
    if (!bk || !wk) return { move: moves[0], reason: '试试沿着金色大箭头走走看！' };

    // Count how many heavy pieces (R/Q) White has
    const heavy = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (p && p.color === 'w' && (p.type === 'r' || p.type === 'q')) heavy.push({ r, c, type: p.type });
      }
    }

    // Score each safe, non-stalemating move by how much it restricts Black King's reachable box
    const scored = [];
    for (const mv of moves) {
      const next = engine.makeMove(state, mv);
      if (engine.isStalemate(next)) continue; // NEVER suggest stalemate!

      // Ensure Black King cannot capture any White piece on next turn!
      const blackReplies = engine.generateLegalMoves(next, 'b');
      if (blackReplies.some((bm) => bm.captured)) continue;

      let score = 0;

      // Measure how many legal squares Black King has (fewer is better, as long as > 0!)
      score += (8 - blackReplies.length) * 12;

      // Measure max edge freedom of Black King after its best reply
      let bestReplyCenter = 0;
      for (const bm of blackReplies) {
        const eDist = Math.min(bm.to.r, 7 - bm.to.r, bm.to.c, 7 - bm.to.c);
        if (eDist > bestReplyCenter) bestReplyCenter = eDist;
      }
      score -= bestReplyCenter * 22;

      // Check if this creates a forced Mate-in-2!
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

      // For Single Rook or Single Queen: strongly reward bringing White King closer to Black King!
      if (heavy.length === 1 && mv.piece.type === 'k') {
        const oldDist = Math.abs(wk.r - bk.r) + Math.abs(wk.c - bk.c);
        const newDist = Math.abs(mv.to.r - bk.r) + Math.abs(mv.to.c - bk.c);
        if (newDist < oldDist) score += 26;
        // Bonus for opposition (2 squares apart on same row or file!)
        if ((mv.to.r === bk.r && Math.abs(mv.to.c - bk.c) === 2) || (mv.to.c === bk.c && Math.abs(mv.to.r - bk.r) === 2)) {
          score += 24;
        }
      }

      // For Double Rook: reward rolling a rook to check on the king's rank/file when the other rook seals the adjacent line!
      if (heavy.length >= 2 && mv.piece.type === 'r' && engine.isInCheck(next.board, 'b')) {
        score += 38;
      }

      // Slightly prefer keeping heavy pieces on the far side of the board (safer from Black King!)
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
