/**
 * Automated verification script for ChessEngine, ChessPuzzles, and GentleAI.
 * Run with: node test_verify.js
 */
const assert = require('assert');
const E = require('./js/engine.js');
const { WORLDS } = require('./js/puzzles.js');
const OP = require('./js/openings.js');
const AI = require('./js/ai.js');

let totalChecked = 0;
let errors = [];

function check(cond, msg) {
  if (!cond) errors.push(msg);
}

const totalPuzzlesCount = WORLDS.reduce((s, w) => s + w.puzzles.length, 0);
console.log(`=== Verifying all ${totalPuzzlesCount} puzzles ===`);

for (const world of WORLDS) {
  console.log(`\nWorld [${world.id}]: ${world.title} (${world.puzzles.length} puzzles)`);

  for (const p of world.puzzles) {
    totalChecked++;
    const state = E.parseFEN(p.fen);

    // Basic sanity
    check(E.findKing(state.board, 'w') !== null, `${p.id}: missing white king`);
    check(E.findKing(state.board, 'b') !== null, `${p.id}: missing black king`);
    check(state.turn === 'w', `${p.id}: turn must be 'w'`);
    check(!E.isInCheck(state.board, 'b'), `${p.id}: black king must NOT already be in check!`);

    const from = E.sqToRC(p.hintPiece);
    const to = E.sqToRC(p.hintTarget);
    const legalMoves = E.generateLegalMoves(state, 'w');
    const hintMove = legalMoves.find(
      (m) => m.from.r === from.r && m.from.c === from.c && m.to.r === to.r && m.to.c === to.c && (!m.promotion || m.promotion === 'q')
    );

    check(!!hintMove, `${p.id}: hint move ${p.hintPiece}->${p.hintTarget} is NOT a legal move!`);
    if (!hintMove) continue;

    const afterHint = E.makeMove(state, hintMove);

    if (world.id === 'capture') {
      check(!E.isInCheck(state.board, 'w'), `${p.id}: capture puzzle should not start with white in check`);
      check(!!hintMove.captured, `${p.id}: hint move does not capture any piece!`);
      const safety = E.analyzeMoveSafety(state, hintMove);
      check(safety.safe, `${p.id}: hint capture is NOT safe (netLoss=${safety.netLoss})!`);
      // Check that no other white piece is left hanging? Just confirm hint capture wins material
      const gained = E.getPieceValue(hintMove.captured.type);
      check(gained >= 1, `${p.id}: captured value too small`);
      console.log(`  ✓ ${p.id} (${p.title}): ${p.hintPiece}->${p.hintTarget} safely captures ${hintMove.captured.type}`);
    } else if (world.id === 'defend') {
      const inCheckBefore = E.isInCheck(state.board, 'w');
      const vulnBefore = E.findVulnerablePieces(state.board, 'w');
      check(inCheckBefore || vulnBefore.length > 0, `${p.id}: NO white piece is actually in danger!`);

      const dangerRC = E.sqToRC(p.dangerSq);
      if (!inCheckBefore) {
        const matchesDanger = vulnBefore.some((v) => v.r === dangerRC.r && v.c === dangerRC.c);
        check(matchesDanger, `${p.id}: dangerSq ${p.dangerSq} is NOT in findVulnerablePieces!`);
      }

      const vulnAfter = E.findVulnerablePieces(afterHint.board, 'w');
      check(!E.isInCheck(afterHint.board, 'w'), `${p.id}: white still in check after hint move`);
      check(
        vulnAfter.length === 0,
        `${p.id}: after hint move ${p.hintPiece}->${p.hintTarget}, white still has vulnerable pieces: ${vulnAfter.map((v) => E.rcToSq(v.r, v.c)).join(', ')}`
      );
      console.log(`  ✓ ${p.id} (${p.title}): saves ${p.dangerSq} via ${p.hintPiece}->${p.hintTarget}`);
    } else if (world.id === 'mate1') {
      check(!E.isInCheck(state.board, 'w'), `${p.id}: mate1 puzzle starts with white in check`);
      if (p.matePiece) {
        check(hintMove.piece.type === p.matePiece, `${p.id}: matePiece tag '${p.matePiece}' != moving piece '${hintMove.piece.type}'`);
      }
      const isMate = E.isCheckmate(afterHint);
      check(isMate, `${p.id}: hint move ${p.hintPiece}->${p.hintTarget} is NOT checkmate! Black legal replies: ${E.generateLegalMoves(afterHint, 'b').map((m) => E.rcToSq(m.from.r, m.from.c) + '->' + E.rcToSq(m.to.r, m.to.c)).join(', ')}`);

      // Count total mate-in-1 solutions for info
      const allMates = legalMoves.filter((m) => (!m.promotion || m.promotion === 'q') && E.isCheckmate(E.makeMove(state, m)));
      console.log(`  ✓ ${p.id} (${p.title}): ${p.hintPiece}->${p.hintTarget}# (total mate-in-1 moves: ${allMates.length})`);
    }
  }
}

console.log('\n=== Verifying GentleAI presets & 5 Difficulty Tiers ===');
for (const preset of AI.PRESET_BATTLES) {
  const st = E.parseFEN(preset.fen);
  const wMoves = E.generateLegalMoves(st, 'w');
  check(wMoves.length > 0, `Preset ${preset.id}: no white moves`);
  const afterW = E.makeMove(st, wMoves[0]);
  for (const lv of AI.AI_LEVELS) {
    const aiMove = AI.chooseGentleMove(E, afterW, lv.key);
    check(!!aiMove, `Preset ${preset.id} (${lv.key}): AI failed to pick a move`);
  }
  console.log(`  ✓ Preset [${preset.id}] (${preset.name}): ${wMoves.length} opening moves, all 5 AI levels ok`);
}

// Verify Lv.4 & Lv.5 find forced Queen-sacrifice Mate-in-2 (Morphy Opera Mate: 1.Qb8+! Nxb8 2.Rd8#)
const operaSt = E.parseFEN('4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR3R w k - 1 16');
for (const lvKey of ['lv4', 'lv5']) {
  const mv = AI.chooseGentleMove(E, operaSt, lvKey);
  const uci = mv ? E.rcToSq(mv.from.r, mv.from.c) + E.rcToSq(mv.to.r, mv.to.c) : 'null';
  check(uci === 'b3b8', `AI ${lvKey} failed Morphy Mate-in-2 (got ${uci}, expected b3b8)`);
  console.log(`  ✓ AI [${lvKey}] solved forced Mate-in-2 (${uci}!)`);
}

console.log('\n=== Verifying all 8 Openings & Live Opening Recognizer ===');
for (const op of OP.OPENINGS) {
  let st = E.parseFEN(OP.START_FEN);
  const ucis = [];
  const sans = [];
  for (let i = 0; i < op.steps.length; i++) {
    const s = op.steps[i];
    const f = E.sqToRC(s.from);
    const t = E.sqToRC(s.to);
    const mv = E.generateLegalMoves(st, st.turn).find(
      (m) => m.from.r === f.r && m.from.c === f.c && m.to.r === t.r && m.to.c === t.c
    );
    check(!!mv, `Opening ${op.id} step ${i} (${s.from}->${s.to}) is illegal!`);
    if (!mv) break;
    const san = OP.moveToSAN(E, st, mv);
    check(san === s.san, `Opening ${op.id} step ${i}: SAN mismatch (got ${san}, expected ${s.san})`);
    ucis.push(s.from + s.to);
    sans.push(san);
    st = E.makeMove(st, mv);
  }
  const det = OP.detectOpening(ucis);
  check(!!det, `Opening ${op.id}: detectOpening returned null!`);
  console.log(`  ✓ Opening [${op.id}] (${op.name}): ${op.steps.length} plies verified -> "${det ? det.name : 'NONE'}"`);
}

console.log('\n=== Verifying Endgame Checkmate Drills ===');
for (const drill of AI.ENDGAME_DRILLS) {
  for (let i = 0; i < drill.fens.length; i++) {
    const st = E.parseFEN(drill.fens[i]);
    check(E.findKing(st.board, 'w') !== null, `Drill ${drill.id}#${i}: missing white king`);
    check(E.findKing(st.board, 'b') !== null, `Drill ${drill.id}#${i}: missing black king`);
    check(!E.isInCheck(st.board, 'b'), `Drill ${drill.id}#${i}: black king already in check`);
    check(!E.isInCheck(st.board, 'w'), `Drill ${drill.id}#${i}: white king already in check`);
    const hint = AI.suggestEndgameMove(E, st);
    check(!!hint && !!hint.move, `Drill ${drill.id}#${i}: suggestEndgameMove returned null`);
    const next = E.makeMove(st, hint.move);
    check(!E.isStalemate(next), `Drill ${drill.id}#${i}: hint caused stalemate!`);
    if (!E.isCheckmate(next)) {
      const kMove = AI.chooseEndgameKingMove(E, next);
      check(!!kMove, `Drill ${drill.id}#${i}: chooseEndgameKingMove failed`);
      check(!kMove.captured, `Drill ${drill.id}#${i}: hint hung a piece to black king!`);
    }
  }
  console.log(`  ✓ Drill [${drill.id}] (${drill.name}): all ${drill.fens.length} setups + hints + king AI verified`);
}

if (errors.length > 0) {
  console.error('\n❌ VERIFICATION FAILED:');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
} else {
  console.log(`\n✅ ALL ${totalChecked} PUZZLES + PRESETS PASSED 100% VERIFICATION!`);
}
