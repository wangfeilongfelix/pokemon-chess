/**
 * ChessEngine — Complete, pure-JS chess rules engine for Little Chess Adventure.
 * Works in both Browser (window.ChessEngine) and Node.js (module.exports).
 */
(function (root) {
  'use strict';

  const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
  const PIECE_NAMES_ZH = {
    p: '小兵',
    n: '小马',
    b: '大象',
    r: '战车',
    q: '王后',
    k: '国王',
  };
  const FILES = 'abcdefgh';

  function opp(color) {
    return color === 'w' ? 'b' : 'w';
  }

  function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  function sqToRC(sq) {
    const c = FILES.indexOf(sq[0]);
    const r = 8 - parseInt(sq[1], 10);
    return { r, c };
  }

  function rcToSq(r, c) {
    return FILES[c] + (8 - r);
  }

  function cloneBoard(board) {
    return board.map((row) => row.map((cell) => (cell ? { color: cell.color, type: cell.type } : null)));
  }

  function parseFEN(fen) {
    const parts = fen.trim().split(/\s+/);
    const rows = parts[0].split('/');
    if (rows.length !== 8) throw new Error('Invalid FEN rows: ' + fen);

    const board = [];
    for (let r = 0; r < 8; r++) {
      const row = [];
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') {
          const n = parseInt(ch, 10);
          for (let i = 0; i < n; i++) row.push(null);
        } else {
          const color = ch === ch.toUpperCase() ? 'w' : 'b';
          const type = ch.toLowerCase();
          row.push({ color, type });
        }
      }
      if (row.length !== 8) throw new Error('Invalid FEN row length: ' + fen);
      board.push(row);
    }

    const turn = parts[1] === 'b' ? 'b' : 'w';
    const castling = parts[2] && parts[2] !== '-' ? parts[2] : '';
    const ep = parts[3] && parts[3] !== '-' ? sqToRC(parts[3]) : null;
    const halfmove = parts[4] ? parseInt(parts[4], 10) : 0;
    const fullmove = parts[5] ? parseInt(parts[5], 10) : 1;

    return { board, turn, castling, ep, halfmove, fullmove };
  }

  function toFEN(state) {
    const rows = [];
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      let str = '';
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        if (!p) {
          empty++;
        } else {
          if (empty > 0) {
            str += empty;
            empty = 0;
          }
          str += p.color === 'w' ? p.type.toUpperCase() : p.type;
        }
      }
      if (empty > 0) str += empty;
      rows.push(str);
    }
    const epStr = state.ep ? rcToSq(state.ep.r, state.ep.c) : '-';
    return `${rows.join('/')} ${state.turn} ${state.castling || '-'} ${epStr} ${state.halfmove || 0} ${state.fullmove || 1}`;
  }

  function findKing(board, color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.color === color && p.type === 'k') {
          return { r, c };
        }
      }
    }
    return null;
  }

  /**
   * Returns all pieces of `byColor` that pseudo-attack square (tr, tc).
   */
  function getAttackers(board, tr, tc, byColor) {
    const attackers = [];

    // 1. Pawn attacks
    // White pawns attack upwards (from r+1 to r), black pawns attack downwards (from r-1 to r)
    const pawnRow = byColor === 'w' ? tr + 1 : tr - 1;
    for (const dc of [-1, 1]) {
      const pc = tc + dc;
      if (inBounds(pawnRow, pc)) {
        const p = board[pawnRow][pc];
        if (p && p.color === byColor && p.type === 'p') {
          attackers.push({ r: pawnRow, c: pc, piece: p });
        }
      }
    }

    // 2. Knight attacks
    const knightDeltas = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of knightDeltas) {
      const nr = tr + dr;
      const nc = tc + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p && p.color === byColor && p.type === 'n') {
          attackers.push({ r: nr, c: nc, piece: p });
        }
      }
    }

    // 3. King attacks
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const kr = tr + dr;
        const kc = tc + dc;
        if (inBounds(kr, kc)) {
          const p = board[kr][kc];
          if (p && p.color === byColor && p.type === 'k') {
            attackers.push({ r: kr, c: kc, piece: p });
          }
        }
      }
    }

    // 4. Orthogonal sliding attacks (Rook, Queen)
    const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of orthoDirs) {
      let nr = tr + dr;
      let nc = tc + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p.color === byColor && (p.type === 'r' || p.type === 'q')) {
            attackers.push({ r: nr, c: nc, piece: p });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    // 5. Diagonal sliding attacks (Bishop, Queen)
    const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diagDirs) {
      let nr = tr + dr;
      let nc = tc + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (p.color === byColor && (p.type === 'b' || p.type === 'q')) {
            attackers.push({ r: nr, c: nc, piece: p });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }

    return attackers;
  }

  function isSquareAttacked(board, r, c, byColor) {
    return getAttackers(board, r, c, byColor).length > 0;
  }

  function isInCheck(board, color) {
    const king = findKing(board, color);
    if (!king) return false;
    return isSquareAttacked(board, king.r, king.c, opp(color));
  }

  function makeMove(state, move) {
    const board = cloneBoard(state.board);
    const piece = board[move.from.r][move.from.c];
    if (!piece) throw new Error('No piece at move.from');

    let castling = state.castling || '';
    let ep = null;

    board[move.from.r][move.from.c] = null;

    // En passant capture
    if (move.isEnPassant) {
      const capRow = piece.color === 'w' ? move.to.r + 1 : move.to.r - 1;
      board[capRow][move.to.c] = null;
    }

    // Castling rook movement
    if (move.isCastle) {
      if (move.to.c === 6) {
        board[move.from.r][5] = board[move.from.r][7];
        board[move.from.r][7] = null;
      } else if (move.to.c === 2) {
        board[move.from.r][3] = board[move.from.r][0];
        board[move.from.r][0] = null;
      }
    }

    // Place moved piece (with promotion if applicable)
    const finalType = move.promotion || piece.type;
    board[move.to.r][move.to.c] = { color: piece.color, type: finalType };

    // Set en passant target square on double pawn push
    if (piece.type === 'p' && Math.abs(move.to.r - move.from.r) === 2) {
      ep = { r: (move.from.r + move.to.r) / 2, c: move.from.c };
    }

    // Update castling rights
    if (piece.type === 'k') {
      castling = castling.replace(piece.color === 'w' ? /[KQ]/g : /[kq]/g, '');
    }
    if (move.from.r === 7 && move.from.c === 0) castling = castling.replace('Q', '');
    if (move.from.r === 7 && move.from.c === 7) castling = castling.replace('K', '');
    if (move.from.r === 0 && move.from.c === 0) castling = castling.replace('q', '');
    if (move.from.r === 0 && move.from.c === 7) castling = castling.replace('k', '');
    if (move.to.r === 7 && move.to.c === 0) castling = castling.replace('Q', '');
    if (move.to.r === 7 && move.to.c === 7) castling = castling.replace('K', '');
    if (move.to.r === 0 && move.to.c === 0) castling = castling.replace('q', '');
    if (move.to.r === 0 && move.to.c === 7) castling = castling.replace('k', '');

    const nextTurn = opp(state.turn);
    const halfmove = piece.type === 'p' || move.captured ? 0 : (state.halfmove || 0) + 1;
    const fullmove = state.turn === 'b' ? (state.fullmove || 1) + 1 : (state.fullmove || 1);

    return { board, turn: nextTurn, castling, ep, halfmove, fullmove };
  }

  function generatePseudoMovesForSquare(state, r, c) {
    const board = state.board;
    const piece = board[r][c];
    if (!piece) return [];

    const moves = [];
    const color = piece.color;
    const enemy = opp(color);

    const addMove = (toR, toC, extra = {}) => {
      moves.push({
        from: { r, c },
        to: { r: toR, c: toC },
        piece: { color: piece.color, type: piece.type },
        captured: extra.isEnPassant ? { color: enemy, type: 'p' } : board[toR][toC],
        promotion: extra.promotion || null,
        isCastle: !!extra.isCastle,
        isEnPassant: !!extra.isEnPassant,
      });
    };

    if (piece.type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      const promoRow = color === 'w' ? 0 : 7;

      const oneR = r + dir;
      if (inBounds(oneR, c) && !board[oneR][c]) {
        if (oneR === promoRow) {
          for (const promo of ['q', 'r', 'b', 'n']) addMove(oneR, c, { promotion: promo });
        } else {
          addMove(oneR, c);
          const twoR = r + dir * 2;
          if (r === startRow && inBounds(twoR, c) && !board[twoR][c]) {
            addMove(twoR, c);
          }
        }
      }

      for (const dc of [-1, 1]) {
        const capC = c + dc;
        if (inBounds(oneR, capC)) {
          const target = board[oneR][capC];
          if (target && target.color === enemy) {
            if (oneR === promoRow) {
              for (const promo of ['q', 'r', 'b', 'n']) addMove(oneR, capC, { promotion: promo });
            } else {
              addMove(oneR, capC);
            }
          } else if (state.ep && state.ep.r === oneR && state.ep.c === capC) {
            addMove(oneR, capC, { isEnPassant: true });
          }
        }
      }
    } else if (piece.type === 'n') {
      const deltas = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [dr, dc] of deltas) {
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && (!board[nr][nc] || board[nr][nc].color === enemy)) {
          addMove(nr, nc);
        }
      }
    } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
      const dirs = [];
      if (piece.type === 'r' || piece.type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      if (piece.type === 'b' || piece.type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        while (inBounds(nr, nc)) {
          if (!board[nr][nc]) {
            addMove(nr, nc);
          } else {
            if (board[nr][nc].color === enemy) addMove(nr, nc);
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (piece.type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && (!board[nr][nc] || board[nr][nc].color === enemy)) {
            addMove(nr, nc);
          }
        }
      }
      // Castling
      const homeRow = color === 'w' ? 7 : 0;
      if (r === homeRow && c === 4 && !isSquareAttacked(board, homeRow, 4, enemy)) {
        const kRight = color === 'w' ? 'K' : 'k';
        const qRight = color === 'w' ? 'Q' : 'q';
        if (
          state.castling &&
          state.castling.includes(kRight) &&
          !board[homeRow][5] &&
          !board[homeRow][6] &&
          board[homeRow][7] &&
          board[homeRow][7].color === color &&
          board[homeRow][7].type === 'r' &&
          !isSquareAttacked(board, homeRow, 5, enemy) &&
          !isSquareAttacked(board, homeRow, 6, enemy)
        ) {
          addMove(homeRow, 6, { isCastle: true });
        }
        if (
          state.castling &&
          state.castling.includes(qRight) &&
          !board[homeRow][3] &&
          !board[homeRow][2] &&
          !board[homeRow][1] &&
          board[homeRow][0] &&
          board[homeRow][0].color === color &&
          board[homeRow][0].type === 'r' &&
          !isSquareAttacked(board, homeRow, 3, enemy) &&
          !isSquareAttacked(board, homeRow, 2, enemy)
        ) {
          addMove(homeRow, 2, { isCastle: true });
        }
      }
    }

    return moves;
  }

  function generateLegalMoves(state, colorOverride) {
    const color = colorOverride || state.turn;
    const tempState = color === state.turn ? state : { ...state, turn: color };
    const legal = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = tempState.board[r][c];
        if (p && p.color === color) {
          const pseudo = generatePseudoMovesForSquare(tempState, r, c);
          for (const mv of pseudo) {
            const next = makeMove(tempState, mv);
            if (!isInCheck(next.board, color)) {
              legal.push(mv);
            }
          }
        }
      }
    }
    return legal;
  }

  function getLegalMovesFrom(state, r, c) {
    const p = state.board[r][c];
    if (!p || p.color !== state.turn) return [];
    const pseudo = generatePseudoMovesForSquare(state, r, c);
    return pseudo.filter((mv) => {
      const next = makeMove(state, mv);
      return !isInCheck(next.board, p.color);
    });
  }

  function isCheckmate(state) {
    return isInCheck(state.board, state.turn) && generateLegalMoves(state).length === 0;
  }

  function isStalemate(state) {
    return !isInCheck(state.board, state.turn) && generateLegalMoves(state).length === 0;
  }

  function isInsufficientMaterial(board) {
    const pieces = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type !== 'k') pieces.push(p);
      }
    }
    if (pieces.length === 0) return true;
    if (pieces.length === 1 && (pieces[0].type === 'b' || pieces[0].type === 'n')) return true;
    return false;
  }

  /**
   * Returns pieces of `targetColor` that can currently be profitably captured by `opp(targetColor)`
   * if it were `opp(targetColor)`'s turn.
   * Each item: { r, c, piece, attackers: [move...], defended: boolean, minAttackerVal: number }
   */
  function findVulnerablePieces(board, targetColor) {
    const enemy = opp(targetColor);
    const enemyState = { board: cloneBoard(board), turn: enemy, castling: '', ep: null };
    const enemyMoves = generateLegalMoves(enemyState, enemy);

    const bySquare = new Map();
    for (const mv of enemyMoves) {
      if (mv.captured && mv.captured.color === targetColor && mv.captured.type !== 'k') {
        const key = `${mv.to.r},${mv.to.c}`;
        if (!bySquare.has(key)) bySquare.set(key, []);
        bySquare.get(key).push(mv);
      }
    }

    const vulnerable = [];
    for (const [key, capMoves] of bySquare.entries()) {
      const [r, c] = key.split(',').map(Number);
      const targetPiece = board[r][c];
      if (!targetPiece) continue;

      // Sort capturing moves by lowest attacker value first
      capMoves.sort((a, b) => PIECE_VALUES[a.piece.type] - PIECE_VALUES[b.piece.type]);
      const cheapestCap = capMoves[0];

      // Check if targetColor can legally recapture after cheapestCap
      const afterCap = makeMove(enemyState, cheapestCap);
      const recaptureMoves = generateLegalMoves(afterCap, targetColor).filter(
        (m) => m.to.r === r && m.to.c === c
      );

      const targetVal = PIECE_VALUES[targetPiece.type];
      const attackerVal = PIECE_VALUES[cheapestCap.piece.type];

      const isUndefended = recaptureMoves.length === 0;
      const isFavorableTradeForEnemy = attackerVal < targetVal;

      if (isUndefended || isFavorableTradeForEnemy) {
        vulnerable.push({
          r,
          c,
          piece: targetPiece,
          attackerMove: cheapestCap,
          allAttackMoves: capMoves,
          isUndefended,
          lossEstimate: isUndefended ? targetVal : targetVal - attackerVal,
        });
      }
    }

    vulnerable.sort((a, b) => b.lossEstimate - a.lossEstimate);
    return vulnerable;
  }

  /**
   * Checks if `move` by `state.turn` directly blunders the moved piece (landing on a square
   * where the opponent can profitably capture it for net gain, and the move isn't checkmate).
   */
  function analyzeMoveSafety(state, move) {
    const color = state.turn;
    const enemy = opp(color);
    const nextState = makeMove(state, move);

    if (isCheckmate(nextState)) {
      return { safe: true, isMate: true, reason: 'checkmate' };
    }

    const capturedVal = move.captured ? PIECE_VALUES[move.captured.type] : 0;
    const movedPieceType = move.promotion || move.piece.type;
    const movedVal = PIECE_VALUES[movedPieceType];

    // Check enemy legal captures onto move.to
    const enemyMoves = generateLegalMoves(nextState, enemy);
    const capsOnDest = enemyMoves
      .filter((m) => m.to.r === move.to.r && m.to.c === move.to.c)
      .sort((a, b) => PIECE_VALUES[a.piece.type] - PIECE_VALUES[b.piece.type]);

    if (capsOnDest.length === 0) {
      return { safe: true, isMate: false, netLoss: 0 };
    }

    const bestRecap = capsOnDest[0];
    const afterEnemyCap = makeMove(nextState, bestRecap);
    const myRecaps = generateLegalMoves(afterEnemyCap, color).filter(
      (m) => m.to.r === move.to.r && m.to.c === move.to.c
    );

    const enemyAttackerVal = PIECE_VALUES[bestRecap.piece.type];

    // If I cannot recapture, enemy wins movedVal - capturedVal
    if (myRecaps.length === 0) {
      const netLoss = movedVal - capturedVal;
      if (netLoss > 0) {
        return {
          safe: false,
          netLoss,
          attacker: bestRecap,
          undefended: true,
        };
      }
      return { safe: true, netLoss: 0 };
    }

    // I can recapture: approximate 2-ply net balance
    // Enemy loses enemyAttackerVal, I lose movedVal, I already gained capturedVal
    const netLoss = movedVal - capturedVal - enemyAttackerVal;
    if (netLoss > 0) {
      return {
        safe: false,
        netLoss,
        attacker: bestRecap,
        undefended: false,
      };
    }

    return { safe: true, netLoss: 0 };
  }

  /**
   * Analyze squares around the king for visual mate/check explanation.
   */
  function analyzeKingSurroundings(state, kingColor) {
    const king = findKing(state.board, kingColor);
    if (!king) return null;
    const enemy = opp(kingColor);
    const results = [];

    // Also inspect king's own square (who is giving check)
    const kingAttackers = getAttackers(state.board, king.r, king.c, enemy);

    // Temporarily remove the king to see true sliding rays passing through king
    const boardWithoutKing = cloneBoard(state.board);
    boardWithoutKing[king.r][king.c] = null;

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = king.r + dr;
        const nc = king.c + dc;
        if (!inBounds(nr, nc)) continue;
        const occ = state.board[nr][nc];
        if (occ && occ.color === kingColor) {
          results.push({ r: nr, c: nc, status: 'blocked_own', piece: occ });
        } else {
          const attackers = getAttackers(boardWithoutKing, nr, nc, enemy);
          if (attackers.length > 0) {
            results.push({ r: nr, c: nc, status: 'attacked', attackers });
          } else {
            results.push({ r: nr, c: nc, status: 'escape' });
          }
        }
      }
    }

    return { king, kingAttackers, squares: results };
  }

  function getPieceNameZh(type) {
    return PIECE_NAMES_ZH[type] || '棋子';
  }

  function getPieceValue(type) {
    return PIECE_VALUES[type] || 0;
  }

  const api = {
    PIECE_VALUES,
    PIECE_NAMES_ZH,
    opp,
    inBounds,
    sqToRC,
    rcToSq,
    cloneBoard,
    parseFEN,
    toFEN,
    findKing,
    getAttackers,
    isSquareAttacked,
    isInCheck,
    makeMove,
    generateLegalMoves,
    getLegalMovesFrom,
    isCheckmate,
    isStalemate,
    isInsufficientMaterial,
    findVulnerablePieces,
    analyzeMoveSafety,
    analyzeKingSurroundings,
    getPieceNameZh,
    getPieceValue,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.ChessEngine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
