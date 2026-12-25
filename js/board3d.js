/**
 * board3d.js — Three.js 3D Pokémon Battle Chess Arena (Legends: Arceus / Z-A Inspired)
 * Features:
 *  - Loads all 10 real 3D Pokémon .glb game models locally via GLTFLoader + DRACOLoader + SkeletonUtils
 *    standing directly on the sunlit battle arena tiles (no chess-piece pedestal look!)
 *  - Plays native GLB skeletal animations (idle loops + attack animations) + lively procedural breathing/floating
 *  - Custom-sculpted 3D Nintendo-Chibi Ash (小智) & Cynthia (竹兰) Trainer Kings
 *  - Sleek Legends-style ground team aura rings (Warm Sun-Gold for Ash, Royal Amethyst for Cynthia)
 *  - Classic Mode: Procedurally sculpted 3D Staunton chess pieces
 *  - Full teaching overlays in 3D: glowing stepping orbs, capture rings, endgame fence,
 *    danger radar badges, 3D arched hint/threat arrows, checkmate locks, parabolic jumps & elemental particle FX
 */
(function (root) {
  'use strict';

  const ROLE_SYMBOLS = { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' };
  const MODEL_VER = 'v33';

  // Target 3D sizes (world units, 1 square = 1.0) & per-model orientation/animation tuning
  // Every model is normalized via preRotX/preRotY (YXZ order) so at yaw = 0 it stands upright (+Y) facing straight toward +Z!
  const MODEL_SPECS = {
    w_q: { targetH: 1.06, maxFoot: 0.90, floatY: 0.0,  preRotX: -Math.PI/2, preRotY: 0, useIdleAnim: false, scaleBoost: 1.08 }, // 皮卡丘 Pikachu (upright on feet, facing +Z!)
    w_r: { targetH: 0.98, maxFoot: 0.88, floatY: 0.0,  preRotX: 0,          preRotY: 0, useIdleAnim: false, scaleBoost: 1.04, centerOnHips: true }, // 小火龙 Charmander
    w_b: { targetH: 0.78, maxFoot: 0.88, floatY: 0.0,  preRotX: 0,          preRotY: 0, useIdleAnim: true,  scaleBoost: 1.0  }, // 妙蛙种子 Bulbasaur
    w_n: { targetH: 1.18, maxFoot: 0.90, floatY: 0.0,  preRotX: 0,          preRotY: 0, useIdleAnim: true,  scaleBoost: 1.05 }, // 甲贺忍蛙 Greninja (tall upright defaultwait01_loop, facing +Z!)
    w_p: { targetH: 0.76, maxFoot: 0.80, floatY: 0.0,  preRotX: 0,          preRotY: 0, useIdleAnim: false, scaleBoost: 1.0  }, // 伊布 Eevee
    b_q: { targetH: 0.88, maxFoot: 1.48, floatY: 0.05, preRotX: 0,          preRotY: 0, useIdleAnim: false, scaleBoost: 1.0,  centerOnHips: true }, // 梦幻 Mew (centered on tile, compact floating Queen!)
    b_r: { targetH: 1.24, maxFoot: 0.94, floatY: 0.0,  preRotX: 0,          preRotY: 0, useIdleAnim: false, scaleBoost: 1.0,  centerOnHips: true }, // 烈咬陆鲨 Garchomp
    b_b: { targetH: 0.96, maxFoot: 0.82, floatY: 0.0,  preRotX: 0,          preRotY: 0, useIdleAnim: false, scaleBoost: 1.0  }, // 果然翁 Wobbuffet
    b_n: { targetH: 0.88, maxFoot: 0.84, floatY: 0.0,  preRotX: 0,          preRotY: 0, useIdleAnim: true,  scaleBoost: 1.08 }, // 谜拟Q Mimikyu
    b_p: { targetH: 0.78, maxFoot: 0.78, floatY: 0.0,  preRotX: 0,          preRotY: 0, useIdleAnim: false, scaleBoost: 1.0  }, // 可达鸭 Psyduck
  };

  const POKEMON_MODEL_KEYS = Object.keys(MODEL_SPECS);

  const CAMERA_PRESETS = {
    '3d':    { theta: 0, phi: 0.85, radius: 15.2, targetY: 0.32, targetZ: -0.22 }, // ~41° Nintendo Switch diorama 3D!
    'top3d': { theta: 0, phi: 0.36, radius: 14.3, targetY: 0.0,  targetZ: 0.04 },  // ~69° high pseudo-3D view
  };

  let THREE = null;

  // Core Three.js state
  let container = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let gltfLoader = null;
  let rafId = null;
  let resizeObserver = null;
  let isVisible = false;
  let initialized = false;
  let webglSupported = null;
  let onCameraOffsetChange = null;

  // Lighting & live world material refs (for dynamic 3D scenes & weather!)
  let fxLight = null;
  let fxLightIntensity = 0;
  let cameraShake = 0;
  const worldRefs = {};

  // Camera spherical interpolation state
  let currentPreset = '3d';
  const camCur = { ...CAMERA_PRESETS['3d'] };
  const camTarget = { ...CAMERA_PRESETS['3d'] };
  let orbitDrag = null;

  // Board groups & meshes
  let boardRoot = null;
  let tileEntries = [];        // [r][c] = { group, overlay, borderMesh, curY, targetY, velY, pulse, baseOpacity }
  const tileBaseTopY = 0.18;
  let isFlipped = false;       // true when player plays Black (Cynthia's team at bottom!)
  let fileStripMesh = null;
  let rankStripMesh = null;
  let piecesGroup = null;
  let indicatorsGroup = null;
  let lastMoveTrailGroup = null;
  let arrowsGroup = null;
  let hoverPathGroup = null;
  let feCursorGroup = null;
  let fxGroup = null;
  let dustGroup = null;

  // Fire Emblem interactive hover cursor & tactical path state
  let hoverSq = null;
  let lastHoverPathKey = '';
  const feCursorPos = { x: 0, z: 0, initialized: false };

  // Active pieces map: "r,c" -> entry
  // entry: { group, modelRoot, hitMesh, color, type, theme, r, c, anim, phase, wobbleEnd, dangerSprite, mixer, floatY, isPlaceholder, baseYaw }
  let activePieces = new Map();
  let lastRenderedMoveKey = null;
  let lastRenderedTheme = null;
  let lastSnapshot = null;

  // GLB template cache: key ("w_q", etc.) -> { scene, animations, scale, offsetX, offsetY, offsetZ }
  const glbCache = new Map();
  const glbLoading = new Set();

  // Dragging 3D state
  let dragPieceKey = null;
  let dragWorldPos = null;
  let hoverRingMesh = null;

  // Animated items
  let selectedHaloGroup = null;
  let pulsingItems = [];
  let activeFxParticles = [];
  let activeFxRings = [];
  let activeKnockedPieces = [];
  let activeSkillAttacks = [];   // 3D skill beams, fireballs, lightning, shuriken, claws, pokeball!
  let activeShadowPools = [];    // Mimikyu underground Shadow Sneak gliding pools!
  let lastCombatMoveKey = null;
  let ambientMotes = null;
  // Single-Psyduck global "?" coordinator (ONLY 1 Psyduck at a time gets a "?" + cute head tilt!)
  let psyduckConfusedKey = null;
  let psyduckConfusedStart = 0;
  let psyduckConfusedEnd = 0;
  let psyduckNextPickAt = 0;
  let psyduckLastKey = null;
  let psyduckTiltDir = 1;

  // Caches
  const battlePadMatCache = new Map();
  const cornerBadgeMatCache = new Map();
  const trainerFaceTexCache = new Map();
  const dangerBadgeTexCache = { tex: null };
  const lockBadgeTexCache = { tex: null };
  const questionBadgeTexCache = { tex: null };
  const sharedMats = {};
  const sharedGeos = {};

  // Reusable math
  let raycaster = null;
  let boardPlane = null;
  let dragPlane = null;
  let ndc = null;
  let tmpHit = null;
  let rigEuler = null;
  let rigQuat = null;

  function isSupported() {
    if (webglSupported !== null) return webglSupported;
    if (typeof window === 'undefined' || !window.THREE) {
      webglSupported = false;
      return false;
    }
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
      webglSupported = !!gl;
    } catch (_) {
      webglSupported = false;
    }
    return webglSupported;
  }

  function rcToWorld(r, c) {
    const dr = isFlipped ? 7 - r : r;
    const dc = isFlipped ? 7 - c : c;
    return { x: dc - 3.5, z: dr - 3.5 };
  }

  function worldToRC(x, z) {
    const dc = Math.floor(x + 4);
    const dr = Math.floor(z + 4);
    if (dr < 0 || dr > 7 || dc < 0 || dc > 7) return null;
    return {
      r: isFlipped ? 7 - dr : dr,
      c: isFlipped ? 7 - dc : dc,
    };
  }

  function applyBoardFlip(flipped) {
    const next = !!flipped;
    if (next === isFlipped) return;
    isFlipped = next;

    // Update coordinate strips along the wooden border (a-h / h-a and 8-1 / 1-8)
    if (fileStripMesh) {
      if (fileStripMesh.material.map) fileStripMesh.material.map.dispose();
      fileStripMesh.material.map = createCoordStripTexture(
        isFlipped ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
        false
      );
      fileStripMesh.material.needsUpdate = true;
    }
    if (rankStripMesh) {
      if (rankStripMesh.material.map) rankStripMesh.material.map.dispose();
      rankStripMesh.material.map = createCoordStripTexture(
        isFlipped ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'],
        true
      );
      rankStripMesh.material.needsUpdate = true;
    }

    // Reposition all 64 tile blocks to match flipped mapping (color parity stays identical!)
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const pos = rcToWorld(r, c);
        tileEntries[r][c].group.position.set(pos.x, tileEntries[r][c].curY, pos.z);
      }
    }

    // Clear active pieces so they cleanly rebuild at flipped squares & facing directions
    for (const oldEntry of activePieces.values()) {
      if (oldEntry.anim && oldEntry.anim.vineGrapple) disposeVineGrapple(oldEntry.anim.vineGrapple);
      if (oldEntry.anim && oldEntry.anim.shadowPool) fxGroup.remove(oldEntry.anim.shadowPool);
      piecesGroup.remove(oldEntry.group);
    }
    activePieces.clear();
    lastRenderedMoveKey = null;
    feCursorPos.initialized = false;
  }

  // ==================== PROCEDURAL TEXTURES ====================
  function createArenaRimTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#d8a66c');
    grad.addColorStop(0.5, '#c2884b');
    grad.addColorStop(1, '#ae7338');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 90; i++) {
      const y = (i / 90) * 512;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(98, 54, 18, 0.13)' : 'rgba(255, 232, 192, 0.11)';
      ctx.lineWidth = 1.5 + (i % 4);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 64) {
        ctx.lineTo(x, y + Math.sin(x * 0.014 + i * 0.6) * 5);
      }
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createTacticalTileOverlayTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Fire Emblem glowing translucent tile fill + subtle crisp diagonal tactical stripes + bright inner bevel!
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 165);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
    grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.96)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle Fire Emblem diagonal holographic scanlines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 6;
    for (let i = -256; i < 512; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
    }

    // Bright luminous crisp inner tactical frame border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 238, 238);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createTileTexture(isLight) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    if (isLight) {
      // Sunlit Lumiose plaza sandstone-cream
      const g = ctx.createRadialGradient(112, 102, 12, 128, 128, 185);
      g.addColorStop(0, '#fdf7e7');
      g.addColorStop(1, '#efe1c1');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);

      ctx.strokeStyle = 'rgba(176, 142, 92, 0.16)';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 248, 248);
    } else {
      // Lush Arceus / Z-A battle meadow grass
      const g = ctx.createRadialGradient(112, 102, 12, 128, 128, 185);
      g.addColorStop(0, '#89c474');
      g.addColorStop(1, '#68a355');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 70; i++) {
        const x = (i * 53) % 240 + 8;
        const y = (i * 89) % 240 + 8;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(34,76,28,0.09)';
        ctx.beginPath();
        ctx.arc(x, y, 2.5 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(42, 86, 34, 0.18)';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 248, 248);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createShadowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
    g.addColorStop(0, 'rgba(35, 24, 12, 0.45)');
    g.addColorStop(0.6, 'rgba(35, 24, 12, 0.18)');
    g.addColorStop(1, 'rgba(35, 24, 12, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(canvas);
  }

  /**
   * Draws ultra-bold, unmistakable Staunton chess silhouettes (NO circle!) directly on a 512x512 floor emblem
   * so each 3D Pokémon stands straight on top of its glowing ♔/♕/♖/♗/♘/♙ crest!
   */
  function drawChessEmblemPath(ctx, type) {
    ctx.beginPath();
    if (type === 'k') {
      // ♔ KING: Bold Royal Cross + Crown Crest + Wide Pedestal Base
      // Cross top
      ctx.moveTo(234, 34); ctx.lineTo(278, 34);
      ctx.lineTo(278, 72); ctx.lineTo(318, 72);
      ctx.lineTo(318, 114); ctx.lineTo(278, 114);
      ctx.lineTo(278, 146);
      // Right royal crown lobe
      ctx.bezierCurveTo(366, 128, 444, 188, 422, 274);
      ctx.quadraticCurveTo(404, 336, 368, 376);
      // Wide royal stepped base
      ctx.lineTo(418, 412); ctx.lineTo(418, 468);
      ctx.lineTo(94, 468); ctx.lineTo(94, 412);
      ctx.lineTo(144, 376);
      // Left royal crown lobe
      ctx.quadraticCurveTo(108, 336, 90, 274);
      ctx.bezierCurveTo(68, 188, 146, 128, 234, 146);
      ctx.lineTo(234, 114); ctx.lineTo(194, 114);
      ctx.lineTo(194, 72); ctx.lineTo(234, 72);
      ctx.closePath();
    } else if (type === 'q') {
      // ♕ QUEEN: Bold Glamorous 5-Point Royal Crown Silhouette!
      ctx.moveTo(64, 152);
      ctx.lineTo(144, 294);
      ctx.lineTo(154, 102);
      ctx.lineTo(212, 268);
      ctx.lineTo(256, 78);
      ctx.lineTo(300, 268);
      ctx.lineTo(358, 102);
      ctx.lineTo(368, 294);
      ctx.lineTo(448, 152);
      ctx.lineTo(396, 378);
      ctx.lineTo(426, 418);
      ctx.lineTo(426, 466);
      ctx.lineTo(86, 466);
      ctx.lineTo(86, 418);
      ctx.lineTo(116, 378);
      ctx.closePath();
    } else if (type === 'r') {
      // ♖ ROOK: Chunky Iconic Castle Fortress with 3 Tall Battlements!
      ctx.moveTo(92, 62);
      ctx.lineTo(170, 62); ctx.lineTo(170, 126);
      ctx.lineTo(216, 126); ctx.lineTo(216, 62);
      ctx.lineTo(296, 62); ctx.lineTo(296, 126);
      ctx.lineTo(342, 126); ctx.lineTo(342, 62);
      ctx.lineTo(420, 62);
      ctx.lineTo(420, 194);
      ctx.lineTo(372, 226);
      ctx.lineTo(384, 382);
      ctx.lineTo(430, 416);
      ctx.lineTo(430, 468);
      ctx.lineTo(82, 468);
      ctx.lineTo(82, 416);
      ctx.lineTo(128, 382);
      ctx.lineTo(140, 226);
      ctx.lineTo(92, 194);
      ctx.closePath();
    } else if (type === 'b') {
      // ♗ BISHOP: Bold Pointed Miter Silhouette + Wide Base!
      ctx.moveTo(256, 86);
      ctx.bezierCurveTo(364, 150, 398, 264, 356, 372);
      ctx.lineTo(420, 412);
      ctx.lineTo(420, 468);
      ctx.lineTo(92, 468);
      ctx.lineTo(92, 412);
      ctx.lineTo(156, 372);
      ctx.bezierCurveTo(114, 264, 148, 150, 256, 86);
      ctx.closePath();
    } else if (type === 'n') {
      // ♘ KNIGHT: Bold Unmistakable Chess Horse Head Silhouette!
      ctx.moveTo(112, 468);
      ctx.lineTo(418, 468);
      ctx.lineTo(418, 412);
      ctx.lineTo(388, 386);
      // Curved arched mane & back of horse
      ctx.bezierCurveTo(428, 256, 404, 114, 280, 74);
      ctx.lineTo(246, 34); // pointed ear!
      ctx.lineTo(212, 84);
      // Forehead down to bold snout
      ctx.quadraticCurveTo(132, 128, 86, 206);
      ctx.quadraticCurveTo(64, 246, 102, 272);
      ctx.quadraticCurveTo(136, 286, 184, 256);
      // Chin & throat curving down to chest
      ctx.quadraticCurveTo(222, 232, 232, 268);
      ctx.quadraticCurveTo(176, 318, 144, 386);
      ctx.lineTo(112, 412);
      ctx.closePath();
    } else {
      // ♙ PAWN: Bold Classic Chess Pawn Body + Wide Base (head circle drawn right on top!)
      ctx.moveTo(206, 188);
      ctx.lineTo(306, 188);
      ctx.quadraticCurveTo(334, 224, 312, 252);
      ctx.quadraticCurveTo(352, 318, 368, 382);
      ctx.lineTo(416, 416);
      ctx.lineTo(416, 468);
      ctx.lineTo(96, 468);
      ctx.lineTo(96, 416);
      ctx.lineTo(144, 382);
      ctx.quadraticCurveTo(160, 318, 200, 252);
      ctx.quadraticCurveTo(178, 224, 206, 188);
      ctx.closePath();
    }
  }

  /**
   * Builds a clean, high-transparency luminous Holographic Crystal Chess Emblem (NO circle, NO muddy fill!)
   * directly under each Pokémon:
   *  - Airy translucent glass fill (~18%-24% opacity) so the Fire Emblem tiles & grass shine right through cleanly
   *  - Crisp glowing double-line silhouette contour so ♔ / ♕ / ♖ / ♗ / ♘ / ♙ reads effortlessly
   *  - White Team (Ash): Luminous sunlit gold & pearl-white crystal outline
   *  - Black Team (Cynthia): Luminous royal amethyst & pale-lavender crystal outline
   */
  function getBattleRolePadMaterial(color, type) {
    const key = `${color}_${type}`;
    if (battlePadMatCache.has(key)) return battlePadMatCache.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);

    const isWhite = color === 'w';
    const fillGrad = ctx.createLinearGradient(0, 40, 0, 470);
    if (isWhite) {
      fillGrad.addColorStop(0, 'rgba(255, 250, 224, 0.48)');
      fillGrad.addColorStop(0.55, 'rgba(255, 218, 102, 0.40)');
      fillGrad.addColorStop(1, 'rgba(245, 166, 18, 0.34)');
    } else {
      fillGrad.addColorStop(0, 'rgba(192, 132, 252, 0.46)');
      fillGrad.addColorStop(0.55, 'rgba(126, 34, 206, 0.40)');
      fillGrad.addColorStop(1, 'rgba(76, 29, 149, 0.36)');
    }

    const strokeDark = isWhite ? 'rgba(120, 53, 15, 0.86)' : 'rgba(46, 16, 101, 0.90)';
    const strokeOuter = isWhite ? 'rgba(245, 158, 11, 0.98)' : 'rgba(168, 85, 247, 0.98)';
    const strokeInner = isWhite ? 'rgba(255, 255, 255, 0.95)' : 'rgba(245, 224, 255, 0.95)';
    const glowColor = isWhite ? 'rgba(245, 158, 11, 0.85)' : 'rgba(168, 85, 247, 0.90)';
    const detailColor = isWhite ? 'rgba(146, 64, 14, 0.85)' : 'rgba(243, 232, 255, 0.92)';

    const drawCrystalShape = (drawFn) => {
      // 1. Crisp translucent tinted crystal fill (clear on BOTH light sandstone & green meadow tiles!)
      ctx.save();
      drawFn();
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // 2. Subtle contrast backing contour so silhouette reads cleanly on bright cream squares
      ctx.lineWidth = 24;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = strokeDark;
      ctx.stroke();

      // 3. Radiant outer holographic gold / amethyst contour
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 15;
      ctx.strokeStyle = strokeOuter;
      ctx.stroke();

      // 4. Razor-crisp bright inner specular rim
      ctx.shadowBlur = 0;
      ctx.lineWidth = 5;
      ctx.strokeStyle = strokeInner;
      ctx.stroke();
      ctx.restore();
    };

    // Draw main chess silhouette
    drawCrystalShape(() => drawChessEmblemPath(ctx, type));

    // Clean luminous inner accent lines
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (type === 'q') {
      const pearls = [[64, 140], [154, 92], [256, 66], [358, 92], [448, 140]];
      for (const [px, py] of pearls) {
        drawCrystalShape(() => {
          ctx.beginPath();
          ctx.arc(px, py, 22, 0, Math.PI * 2);
        });
      }
      ctx.strokeStyle = detailColor;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(132, 378); ctx.lineTo(380, 378);
      ctx.stroke();
    } else if (type === 'b') {
      drawCrystalShape(() => {
        ctx.beginPath();
        ctx.arc(256, 60, 26, 0, Math.PI * 2);
      });
      ctx.strokeStyle = detailColor;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(212, 232); ctx.lineTo(300, 232);
      ctx.moveTo(256, 188); ctx.lineTo(256, 276);
      ctx.stroke();
    } else if (type === 'p') {
      drawCrystalShape(() => {
        ctx.beginPath();
        ctx.arc(256, 126, 70, 0, Math.PI * 2);
      });
    } else if (type === 'n') {
      ctx.fillStyle = strokeInner;
      ctx.beginPath();
      ctx.arc(198, 162, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = detailColor;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(160, 396); ctx.lineTo(374, 396);
      ctx.stroke();
    } else if (type === 'r') {
      ctx.strokeStyle = detailColor;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(132, 212); ctx.lineTo(380, 212);
      ctx.moveTo(142, 384); ctx.lineTo(370, 384);
      ctx.stroke();
    } else if (type === 'k') {
      ctx.strokeStyle = detailColor;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(154, 378); ctx.lineTo(358, 378);
      ctx.stroke();
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: 0.96,
    });
    battlePadMatCache.set(key, mat);
    return mat;
  }

  /**
   * Builds a crisp, unmistakable bottom-right corner Chess Piece Coin Medallion (♔/♕/♖/♗/♘/♙)
   * using exact vector silhouettes (never breaks across iPad Safari / Windows fonts!) so every
   * Pokémon's chess role is 100% readable at a single glance even when its body covers the tile center.
   */
  function getCornerRoleBadgeMaterial(color, type, monoStyle = false) {
    const key = `${color}_${type}${monoStyle ? '_m' : ''}`;
    if (cornerBadgeMatCache.has(key)) return cornerBadgeMatCache.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 160, 160);

    const isWhite = color === 'w';

    // 1. Crisp circular coin badge with soft drop shadow & metallic gold / silver / amethyst rim
    ctx.save();
    ctx.shadowColor = 'rgba(20, 20, 35, 0.42)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    const bgGrad = ctx.createRadialGradient(62, 54, 10, 80, 80, 68);
    if (monoStyle) {
      if (isWhite) {
        bgGrad.addColorStop(0, '#ffffff');
        bgGrad.addColorStop(0.75, '#f6f2e8');
        bgGrad.addColorStop(1, '#e2dac8');
      } else {
        bgGrad.addColorStop(0, '#333b4d');
        bgGrad.addColorStop(0.72, '#1f2431');
        bgGrad.addColorStop(1, '#121620');
      }
    } else if (isWhite) {
      bgGrad.addColorStop(0, '#ffffff');
      bgGrad.addColorStop(0.68, '#fff7d6');
      bgGrad.addColorStop(1, '#ffd97d');
    } else {
      bgGrad.addColorStop(0, '#3b2466');
      bgGrad.addColorStop(0.7, '#22153d');
      bgGrad.addColorStop(1, '#140c26');
    }
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(80, 78, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 9;
    ctx.strokeStyle = monoStyle
      ? (isWhite ? '#7c6f5b' : '#cbd5e1')
      : (isWhite ? '#d97706' : '#c084fc');
    ctx.beginPath();
    ctx.arc(80, 78, 64, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bright specular highlight ring
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = isWhite ? 'rgba(255, 255, 255, 0.92)' : 'rgba(241, 245, 249, 0.55)';
    ctx.beginPath();
    ctx.arc(80, 78, 57, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Crisp bold vector chess silhouette inside the coin (scaled cleanly from 512x512!)
    const iconFill = isWhite ? (monoStyle ? '#1e2430' : '#451a03') : '#ffffff';
    const iconCut = isWhite ? (monoStyle ? '#f6f2e8' : '#fff7d6') : (monoStyle ? '#1f2431' : '#22153d');
    ctx.save();
    ctx.translate(80, 78);
    const s = 0.178;
    ctx.scale(s, s);
    ctx.translate(-256, -258);

    ctx.fillStyle = iconFill;
    drawChessEmblemPath(ctx, type);
    ctx.fill();

    // Iconic piece details so Bishop, Queen, Knight & Pawn read effortlessly even at tiny size!
    if (type === 'q') {
      const pearls = [[64, 140], [154, 92], [256, 66], [358, 92], [448, 140]];
      for (const [px, py] of pearls) {
        ctx.beginPath();
        ctx.arc(px, py, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = iconCut;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(126, 378); ctx.lineTo(386, 378);
      ctx.stroke();
    } else if (type === 'b') {
      // Top Bishop miter orb!
      ctx.beginPath();
      ctx.arc(256, 56, 34, 0, Math.PI * 2);
      ctx.fill();
      // Signature Bishop miter diagonal cut + cross so it is 100% unmistakably a Bishop (象)!
      ctx.strokeStyle = iconCut;
      ctx.lineWidth = 24;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(208, 224); ctx.lineTo(304, 224);
      ctx.moveTo(256, 174); ctx.lineTo(256, 274);
      ctx.moveTo(278, 138); ctx.lineTo(338, 198);
      ctx.stroke();
    } else if (type === 'p') {
      ctx.beginPath();
      ctx.arc(256, 122, 78, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'n') {
      ctx.fillStyle = iconCut;
      ctx.beginPath();
      ctx.arc(198, 162, 20, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'r') {
      ctx.strokeStyle = iconCut;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(132, 214); ctx.lineTo(380, 214);
      ctx.stroke();
    } else if (type === 'k') {
      ctx.strokeStyle = iconCut;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(154, 376); ctx.lineTo(358, 376);
      ctx.stroke();
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;

    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: true,
    });
    cornerBadgeMatCache.set(key, mat);
    return mat;
  }

  function createCoordStripTexture(labels, vertical) {
    const canvas = document.createElement('canvas');
    canvas.width = vertical ? 96 : 1024;
    canvas.height = vertical ? 1024 : 96;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.font = '900 44px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < 8; i++) {
      const cx = vertical ? 48 : (i + 0.5) * 128;
      const cy = vertical ? (i + 0.5) * 128 : 48;
      ctx.fillStyle = 'rgba(68, 36, 8, 0.55)';
      ctx.fillText(labels[i], cx + 2, cy + 2);
      ctx.fillStyle = '#fff3d1';
      ctx.fillText(labels[i], cx, cy);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function getTrainerFaceTexture(color) {
    if (trainerFaceTexCache.has(color)) return trainerFaceTexCache.get(color);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Warm anime skin base
    ctx.fillStyle = color === 'w' ? '#ffddc2' : '#ffe6d5';
    ctx.fillRect(0, 0, 256, 256);

    if (color === 'w') {
      // Ash Ketchum: lively big brown anime eyes + iconic cheek Z-marks + bright smile!
      const drawEye = (cx) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(cx, 126, 22, 26, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4a2511';
        ctx.beginPath();
        ctx.ellipse(cx, 128, 16, 21, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1a0c05';
        ctx.beginPath();
        ctx.ellipse(cx, 130, 9, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - 5, 118, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + 6, 136, 3, 0, Math.PI * 2);
        ctx.fill();

        // Bold top eyelash
        ctx.strokeStyle = '#1d1d1d';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, 126, 23, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      };
      drawEye(90);
      drawEye(166);

      // Iconic Ash cheek lightning marks
      ctx.strokeStyle = '#5c3c24';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(58, 152); ctx.lineTo(72, 150); ctx.lineTo(64, 160); ctx.lineTo(78, 158);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(198, 152); ctx.lineTo(184, 150); ctx.lineTo(192, 160); ctx.lineTo(178, 158);
      ctx.stroke();

      // Happy confident grin
      ctx.strokeStyle = '#a34836';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(128, 166, 18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      // Cynthia: cool serene silver-grey champion eyes + soft smile!
      const drawEye = (cx) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(cx, 128, 21, 22, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#58627a';
        ctx.beginPath();
        ctx.ellipse(cx, 129, 14, 17, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1f2433';
        ctx.beginPath();
        ctx.ellipse(cx, 130, 8, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - 5, 121, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#1c1826';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, 128, 22, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      };
      drawEye(92);
      drawEye(164);

      // Soft blush
      ctx.fillStyle = 'rgba(255, 148, 168, 0.25)';
      ctx.beginPath(); ctx.ellipse(76, 152, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(180, 152, 14, 8, 0, 0, Math.PI * 2); ctx.fill();

      // Elegant gentle champion smile
      ctx.strokeStyle = '#b45a65';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(128, 164, 14, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    trainerFaceTexCache.set(color, tex);
    return tex;
  }

  function getDangerBadgeTexture() {
    if (dangerBadgeTexCache.tex) return dangerBadgeTexCache.tex;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.arc(64, 64, 54, 0, Math.PI * 2);
    ctx.fillStyle = '#ff3b5c';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.font = '900 76px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('!', 64, 67);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    dangerBadgeTexCache.tex = tex;
    return tex;
  }

  function getLockBadgeTexture() {
    if (lockBadgeTexCache.tex) return lockBadgeTexCache.tex;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.arc(64, 64, 54, 0, Math.PI * 2);
    ctx.fillStyle = '#ffb703';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.font = '900 70px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('✕', 64, 68);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    lockBadgeTexCache.tex = tex;
    return tex;
  }

  function getQuestionBadgeTexture() {
    if (questionBadgeTexCache.tex) return questionBadgeTexCache.tex;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    // Cute plump cartoon thought-bubble pill with tail dot for Psyduck's dazed "？"!
    ctx.save();
    ctx.shadowColor = 'rgba(72, 42, 110, 0.28)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#fffdf5';
    ctx.strokeStyle = '#ff9f1c';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(64, 56, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Little trailing thought dot
    ctx.beginPath();
    ctx.arc(46, 108, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();

    // Bold playful golden-coral cartoon "?"
    ctx.font = '900 66px "Comic Sans MS", "PingFang SC", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#6b21a8';
    ctx.lineJoin = 'round';
    ctx.strokeText('?', 64, 58);
    ctx.fillStyle = '#ffd166';
    ctx.fillText('?', 64, 58);

    // Cute tiny sparkle highlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(46, 36, 5.5, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    questionBadgeTexCache.tex = tex;
    return tex;
  }

  // ==================== SHARED MATERIALS & GEOMETRIES ====================
  function buildSharedResources() {
    sharedMats.goldTrim = new THREE.MeshStandardMaterial({
      color: 0xd9a23b,
      roughness: 0.26,
      metalness: 0.62,
    });
    sharedMats.silverTrim = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.26,
      metalness: 0.60,
    });
    sharedMats.purpleTrim = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      roughness: 0.26,
      metalness: 0.58,
    });

    // Ground Legends-style glowing Role Emblem Pad right under each Pokémon's feet!
    sharedGeos.battleRing = new THREE.PlaneGeometry(0.95, 0.95);
    // High-contrast White Ivory / Deep Obsidian Chess Pedestals so team side is unmistakable in 0.1s!
    sharedGeos.teamPlinth = new THREE.CylinderGeometry(0.385, 0.425, 0.10, 28);
    sharedGeos.teamPlinthSlim = new THREE.CylinderGeometry(0.375, 0.41, 0.075, 28);
    sharedGeos.teamPlinthTrim = new THREE.TorusGeometry(0.39, 0.017, 8, 28);

    sharedGeos.contactShadow = new THREE.PlaneGeometry(0.86, 0.86);
    sharedMats.contactShadow = new THREE.MeshBasicMaterial({
      map: createShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    });

    sharedGeos.hitCylinder = new THREE.CylinderGeometry(0.38, 0.38, 0.84, 10);
    sharedGeos.idleSpark = new THREE.OctahedronGeometry(0.098, 0);
    sharedGeos.waterDrop = new THREE.SphereGeometry(0.082, 8, 8);
    sharedGeos.vineSeg = new THREE.CylinderGeometry(0.036, 0.044, 1.0, 7);

    // Crisp pointed 3D leaf blade geometry for Bulbasaur's Razor Leaf (飞叶快刀)!
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0.14);
    leafShape.quadraticCurveTo(0.085, 0.03, 0, -0.14);
    leafShape.quadraticCurveTo(-0.085, 0.03, 0, 0.14);
    sharedGeos.razorLeaf = new THREE.ShapeGeometry(leafShape, 8);

    // Classic 3D Staunton & Dual-Tone Ivory/Obsidian Sculpture materials
    sharedMats.classicWhite = new THREE.MeshStandardMaterial({
      color: 0xf2ead8,
      roughness: 0.30,
      metalness: 0.04,
    });
    sharedMats.classicBlack = new THREE.MeshStandardMaterial({
      color: 0x222836,
      roughness: 0.28,
      metalness: 0.16,
      emissive: 0x0a0e18,
      emissiveIntensity: 0.45,
    });
    sharedMats.sculptWhite = new THREE.MeshStandardMaterial({
      color: 0xefe5d0,
      roughness: 0.34,
      metalness: 0.04,
    });
    sharedMats.sculptBlack = new THREE.MeshStandardMaterial({
      color: 0x283042,
      roughness: 0.30,
      metalness: 0.16,
      emissive: 0x0b101d,
      emissiveIntensity: 0.48,
    });
    sharedMats.plinthWhite = new THREE.MeshStandardMaterial({
      color: 0xf7f1e3,
      roughness: 0.32,
      metalness: 0.04,
    });
    sharedMats.plinthBlack = new THREE.MeshStandardMaterial({
      color: 0x1d2330,
      roughness: 0.30,
      metalness: 0.14,
      emissive: 0x070a12,
      emissiveIntensity: 0.45,
    });

    buildClassicStauntonGeometries();
  }

  function makeLatheFromPairs(pairs, segs = 24) {
    return new THREE.LatheGeometry(
      pairs.map(([x, y]) => new THREE.Vector2(x, y)),
      segs
    );
  }

  function buildClassicStauntonGeometries() {
    sharedGeos.staunton_p = makeLatheFromPairs([
      [0.01, 0], [0.33, 0], [0.33, 0.08], [0.27, 0.14], [0.21, 0.24],
      [0.14, 0.48], [0.19, 0.54], [0.12, 0.58], [0.21, 0.70], [0.20, 0.82],
      [0.12, 0.90], [0.01, 0.92],
    ]);
    sharedGeos.staunton_r = makeLatheFromPairs([
      [0.01, 0], [0.36, 0], [0.36, 0.09], [0.29, 0.16], [0.24, 0.26],
      [0.20, 0.72], [0.27, 0.80], [0.27, 0.96], [0.21, 0.96], [0.21, 0.88], [0.01, 0.88],
    ]);
    sharedGeos.staunton_b = makeLatheFromPairs([
      [0.01, 0], [0.35, 0], [0.35, 0.09], [0.28, 0.16], [0.21, 0.28],
      [0.14, 0.62], [0.21, 0.69], [0.15, 0.75], [0.23, 0.90], [0.19, 1.06],
      [0.09, 1.15], [0.01, 1.17],
    ]);
    sharedGeos.staunton_n_base = makeLatheFromPairs([
      [0.01, 0], [0.36, 0], [0.36, 0.09], [0.29, 0.16], [0.24, 0.28], [0.20, 0.36], [0.01, 0.36],
    ]);

    const kShape = new THREE.Shape();
    kShape.moveTo(-0.16, 0.0);
    kShape.lineTo(0.18, 0.0);
    kShape.quadraticCurveTo(0.22, 0.28, 0.14, 0.52);
    kShape.quadraticCurveTo(0.12, 0.68, 0.04, 0.77);
    kShape.lineTo(-0.04, 0.68);
    kShape.quadraticCurveTo(-0.22, 0.58, -0.25, 0.44);
    kShape.quadraticCurveTo(-0.24, 0.37, -0.15, 0.37);
    kShape.quadraticCurveTo(-0.05, 0.38, -0.02, 0.30);
    kShape.quadraticCurveTo(-0.14, 0.18, -0.16, 0.0);

    const kExtrude = new THREE.ExtrudeGeometry(kShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    kExtrude.center();
    sharedGeos.staunton_n_head = kExtrude;

    sharedGeos.staunton_q = makeLatheFromPairs([
      [0.01, 0], [0.38, 0], [0.38, 0.10], [0.31, 0.18], [0.23, 0.30],
      [0.15, 0.78], [0.24, 0.86], [0.17, 0.93], [0.27, 1.15], [0.21, 1.19],
      [0.16, 1.11], [0.01, 1.11],
    ]);
    sharedGeos.staunton_k = makeLatheFromPairs([
      [0.01, 0], [0.40, 0], [0.40, 0.10], [0.33, 0.19], [0.24, 0.32],
      [0.16, 0.84], [0.26, 0.92], [0.18, 1.00], [0.27, 1.24], [0.20, 1.30],
      [0.01, 1.30],
    ]);
  }

  // ==================== REAL 3D POKÉMON GLB MODEL LOADER ====================
  function initGLTFLoader() {
    if (!THREE.GLTFLoader) return;
    gltfLoader = new THREE.GLTFLoader();
    if (THREE.DRACOLoader) {
      const dracoLoader = new THREE.DRACOLoader();
      dracoLoader.setDecoderPath('js/lib/draco/');
      gltfLoader.setDRACOLoader(dracoLoader);
    }
  }

  function pickIdleClip(animations, key) {
    const spec = MODEL_SPECS[key];
    if (!spec || !spec.useIdleAnim) return null;
    if (!animations || animations.length === 0) return null;
    const preferredPatterns = [
      /00000_defaultwait01_loop/i,
      /defaultwait01_loop/i,
      /battlewait01_loop/i,
      /aidle/i,
      /idle/i,
      /wait/i,
      /take 01/i,
    ];
    for (const pat of preferredPatterns) {
      const found = animations.find((a) => pat.test(a.name || ''));
      if (found) return found;
    }
    return animations[0];
  }

  function pickActionClip(animations) {
    if (!animations || animations.length === 0) return null;
    const found = animations.find((a) => /fight|attack|impact|jump/i.test(a.name || ''));
    return found || animations[0];
  }

  /**
   * Computes exact world-space Box3 for BOTH regular Meshes and SkinnedMeshes
   * by evaluating mesh.boneTransform(i, v) on every vertex!
   * Fixes Three.js r147 Box3.setFromObject() ignoring skeletal skinning & huge root scales.
   */
  function computeSkinnedBox3(rootObj) {
    rootObj.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const v = new THREE.Vector3();

    rootObj.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry) return;
      const pos = obj.geometry.attributes && obj.geometry.attributes.position;
      if (!pos || pos.count === 0) return;

      if (obj.isSkinnedMesh && obj.skeleton) {
        obj.skeleton.update();
        // Stride sampling for ultra-dense meshes keeps load time < 2ms while staying exact
        const step = pos.count > 6000 ? 3 : 1;
        for (let i = 0; i < pos.count; i += step) {
          v.fromBufferAttribute(pos, i);
          obj.boneTransform(i, v);
          v.applyMatrix4(obj.matrixWorld);
          if (Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)) {
            box.expandByPoint(v);
          }
        }
      } else {
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          v.applyMatrix4(obj.matrixWorld);
          if (Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)) {
            box.expandByPoint(v);
          }
        }
      }
    });

    if (box.isEmpty()) {
      box.setFromObject(rootObj);
    }
    return box;
  }

  function loadPokemonGLB(key) {
    if (glbCache.has(key) || glbLoading.has(key) || !gltfLoader) return;
    const spec = MODEL_SPECS[key];
    if (!spec) return;

    glbLoading.add(key);
    const url = `assets/models/${key}.glb?${MODEL_VER}`;

    gltfLoader.load(
      url,
      (gltf) => {
        glbLoading.delete(key);
        const raw = gltf.scene;

        // Normalize materials, shadows & disable frustum culling on SkinnedMeshes (prevents invisible Bulbasaur/Charmander!)
        raw.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (!m) continue;
              if (m.map) m.map.encoding = THREE.sRGBEncoding;
              if (m.emissiveMap) m.emissiveMap.encoding = THREE.sRGBEncoding;
              if (m.roughness !== undefined && m.roughness < 0.38) m.roughness = 0.52;
              if (m.metalness !== undefined && m.metalness > 0.25) m.metalness = 0.1;
              m.needsUpdate = true;
            }
          }
        });

        // Measure exact skinned bounds on a temporary posed clone with pre-rotation applied
        const probeClone = THREE.SkeletonUtils && THREE.SkeletonUtils.clone
          ? THREE.SkeletonUtils.clone(raw)
          : raw.clone(true);
        const probeOrient = new THREE.Group();
        probeOrient.rotation.order = 'YXZ';
        probeOrient.rotation.set(spec.preRotX || 0, spec.preRotY || 0, 0);
        probeOrient.add(probeClone);

        const idleClip = pickIdleClip(gltf.animations, key);
        if (idleClip) {
          const probeMixer = new THREE.AnimationMixer(probeClone);
          probeMixer.clipAction(idleClip).play();
          probeMixer.update(0.05);
        }

        const box = computeSkinnedBox3(probeOrient);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const safeH = Math.max(size.y, 0.001);
        const safeXZ = Math.max(size.x, size.z, 0.001);
        let scale = spec.targetH / safeH;
        if (safeXZ * scale > spec.maxFoot) {
          scale = spec.maxFoot / safeXZ;
        }
        scale *= spec.scaleBoost || 1.0;

        // For long-tailed Pokémon (Mew, Garchomp, Charmander), anchor horizontal center on the Hips bone
        // so the Pokémon's body stands dead-center on its square instead of being pushed off-tile by its tail!
        let pivotX = center.x;
        let pivotZ = center.z;
        if (spec.centerOnHips) {
          probeOrient.updateMatrixWorld(true);
          let hipsNode = null;
          probeOrient.traverse((o) => {
            if (!hipsNode && /^(004 )?hips$/i.test(o.name || '')) hipsNode = o;
          });
          if (hipsNode) {
            const hv = new THREE.Vector3();
            hipsNode.getWorldPosition(hv);
            pivotX = hv.x;
            pivotZ = hv.z;
          }
        }

        glbCache.set(key, {
          scene: raw,
          animations: gltf.animations || [],
          scale,
          offsetX: -pivotX * scale,
          offsetY: -box.min.y * scale,
          offsetZ: -pivotZ * scale,
          floatY: spec.floatY || 0,
          preRotX: spec.preRotX || 0,
          preRotY: spec.preRotY || 0,
        });

        if (lastSnapshot) {
          upgradePlaceholdersForKey(key);
        }
      },
      undefined,
      (err) => {
        glbLoading.delete(key);
        console.warn(`[Board3D] Failed to load ${url}:`, err);
      }
    );
  }

  function extractProceduralRig(cloned, key) {
    const byName = new Map();
    const byNorm = new Map();
    cloned.traverse((o) => {
      if (o && o.name) {
        if (!byName.has(o.name)) byName.set(o.name, o);
        const norm = o.name.replace(/[\s_]+/g, '').toLowerCase();
        if (!byNorm.has(norm)) byNorm.set(norm, o);
      }
    });
    const grab = (name) => {
      const bone = byName.get(name) || byNorm.get(name.replace(/[\s_]+/g, '').toLowerCase());
      return bone ? { bone, restQ: bone.quaternion.clone() } : null;
    };
    const grabList = (names) => names.map(grab).filter(Boolean);

    if (key === 'b_q') {
      return {
        key,
        tails: grabList(['Tail1', 'Tail2', 'Tail3', 'Tail4', 'Tail5', 'Tail6', 'Tail7']),
        head: grab('Head'),
        lArm: grab('LArm'),
        rArm: grab('RArm'),
        lForeArm: grab('LForeArm'),
        rForeArm: grab('RForeArm'),
        lEar: grab('LEar'),
        rEar: grab('REar'),
      };
    }
    if (key === 'b_p') {
      return {
        key,
        head: grab('028 Head'),
        jaw: grab('033 LowerJaw'),
        lArm: grab('038 LArm'),
        rArm: grab('049 RArm'),
        lForeArm: grab('039 LForeArm'),
        rForeArm: grab('050 RForeArm'),
        tails: grabList(['024 Tail1', '025 Tail2']),
      };
    }
    if (key === 'w_q') {
      return {
        key,
        head: grab('Head_9'),
        lEar: grab('LEar1_5'),
        rEar: grab('REar1_8'),
        lArm: grab('LArm_12'),
        rArm: grab('RArm_16'),
        tails: grabList(['Tail1_30', 'Tail2_29', 'Tail3_28']),
      };
    }
    if (key === 'w_r') {
      return {
        key,
        head: grab('Head'),
        jaw: grab('Jaw'),
        lArm: grab('LArm'),
        rArm: grab('RArm'),
        tails: grabList(['Tail1', 'Tail2', 'Tail3', 'Tail4', 'Tail5', 'Tail6']),
      };
    }
    if (key === 'w_p') {
      return {
        key,
        head: grab('Head_06'),
        lEar: grab('LEar1_08'),
        rEar: grab('REar1_010'),
        tails: grabList(['Tail1_037', 'Tail2_038', 'Tail3_039']),
      };
    }
    if (key === 'b_r') {
      return {
        key,
        head: grab('Head'),
        jaw: grab('Jaw'),
        lArm: grab('LArm'),
        rArm: grab('RArm'),
        tails: grabList(['Tail1', 'Tail2', 'Tail3', 'Tail4']),
      };
    }
    return null;
  }

  function applyBoneDelta(slot, rx, ry, rz) {
    if (!slot || !rigEuler || !rigQuat) return;
    rigEuler.set(rx, ry, rz, 'XYZ');
    rigQuat.setFromEuler(rigEuler);
    slot.bone.quaternion.copy(slot.restQ).multiply(rigQuat);
  }

  function updateProceduralPokemonIdle(entry, entryKey, t, now, isSelected) {
    const rig = entry.rig;
    const ph = entry.phase;
    const pKey = entry.theme === 'sculpt' ? `w_${entry.type}` : `${entry.color}_${entry.type}`;

    if (rig && pKey === 'b_q') {
      // 💖 MEW: Silky-smooth continuous curved floating ribbon tail (ZERO sharp bends/kinks!) + playful arms & curious head!
      // Verified smooth 3D arc: every joint bends gently 10°–25° into a flowing floating crescent ribbon!
      const curveY = [-0.26, -0.34, -0.36, -0.28, -0.12, 0.08, 0.20];
      const swayZBase = [0.22, 0.26, 0.26, 0.22, 0.14, 0.02, -0.10];
      for (let i = 0; i < rig.tails.length; i++) {
        const waveY = Math.sin(t * 2.3 + ph - i * 0.45) * (0.045 + i * 0.008);
        const waveZ = Math.sin(t * 2.6 + ph - i * 0.50) * (0.06 + i * 0.012);
        applyBoneDelta(rig.tails[i], 0, (curveY[i] || 0) + waveY, (swayZBase[i] || 0) + waveZ);
      }
      const flap = Math.sin(t * 4.2 + ph) * 0.20;
      applyBoneDelta(rig.lArm, 0, -0.42, -0.30 + flap);
      applyBoneDelta(rig.rArm, 0, 0.42, 0.30 - flap);
      applyBoneDelta(rig.lForeArm, 0, -0.25, -0.18);
      applyBoneDelta(rig.rForeArm, 0, 0.25, 0.18);
      applyBoneDelta(rig.head, Math.sin(t * 1.6 + ph) * 0.14, Math.sin(t * 2.2 + ph) * 0.10, Math.sin(t * 2.5 + ph) * 0.16);
      applyBoneDelta(rig.lEar, 0, 0, Math.sin(t * 4.0 + ph) * 0.08);
      applyBoneDelta(rig.rEar, 0, 0, -Math.sin(t * 4.0 + ph) * 0.08);
      return;
    }

    if (rig && pKey === 'b_p') {
      // 🦆 PSYDUCK: ONLY ONE Psyduck on the entire board pops "?" at a time, tilting its head adorably to one side!
      const isTheConfusedOne = !entry.anim && (entryKey === psyduckConfusedKey);
      let env = 0;
      if (isTheConfusedOne) {
        if (isSelected) {
          env = 1.0;
        } else {
          const span = Math.max(1, psyduckConfusedEnd - psyduckConfusedStart);
          const prog = Math.max(0, Math.min(1, (now - psyduckConfusedStart) / span));
          env = Math.sin(prog * Math.PI);
        }
      }

      // Show cartoon "?" bubble ONLY on that 1 chosen Psyduck!
      if (entry.questionSprite) {
        if (isTheConfusedOne && env > 0.03) {
          const popScale = 0.44 * Math.pow(env, 0.52);
          entry.questionSprite.visible = true;
          entry.questionSprite.scale.set(popScale, popScale, 1);
          entry.questionSprite.position.set(
            psyduckTiltDir * 0.14 * env,
            1.08 + 0.10 * env + Math.sin(t * 4.0) * 0.025,
            0
          );
          entry.questionSprite.material.opacity = Math.min(1, env * 1.5);
        } else {
          entry.questionSprite.visible = false;
        }
      }

      if (isTheConfusedOne && env > 0.02) {
        // Cute puzzled head cock to ONE side (NO dizzy fast shaking!) + slight puzzled wing lift!
        const tiltRoll = psyduckTiltDir * 0.44 * env;
        const curiousYaw = psyduckTiltDir * 0.16 * env;
        applyBoneDelta(rig.head, curiousYaw, -0.08 * env, tiltRoll);
        applyBoneDelta(rig.lArm, 0, -0.24 - 0.24 * env, -0.68 + 0.96 * env);
        applyBoneDelta(rig.rArm, 0, 0.24 + 0.24 * env, 0.68 - 0.96 * env);
        applyBoneDelta(rig.lForeArm, 0, -0.18 - 0.24 * env, -0.15 + 0.50 * env);
        applyBoneDelta(rig.rForeArm, 0, 0.18 + 0.24 * env, 0.15 - 0.50 * env);
      } else {
        // Calm, relaxed duck stance for all other Psyducks (arms lowered cleanly, gentle subtle breathing)
        applyBoneDelta(rig.head, Math.sin(t * 1.1 + ph) * 0.06, 0, Math.sin(t * 0.9 + ph) * 0.04);
        const gentleBob = Math.sin(t * 2.2 + ph) * 0.05;
        applyBoneDelta(rig.lArm, 0, -0.24, -0.68 + gentleBob);
        applyBoneDelta(rig.rArm, 0, 0.24, 0.68 - gentleBob);
        applyBoneDelta(rig.lForeArm, 0, -0.18, -0.15);
        applyBoneDelta(rig.rForeArm, 0, 0.18, 0.15);
      }
      for (let i = 0; i < rig.tails.length; i++) {
        applyBoneDelta(rig.tails[i], 0, 0, Math.sin(t * 4.5 + ph - i * 0.4) * 0.18);
      }
      return;
    }

    if (rig && pKey === 'w_q') {
      // ⚡ PIKACHU: Happy lightning-tail wag + perky ear double-twitches + cheerful head glance!
      const wagSpeed = isSelected ? 8.5 : 5.4;
      for (let i = 0; i < rig.tails.length; i++) {
        applyBoneDelta(rig.tails[i], 0, Math.sin(t * wagSpeed + ph - i * 0.45) * (0.20 + i * 0.04), 0);
      }
      const earPulse = ((t * 0.45 + ph) % 1.0) < 0.18 ? Math.sin(t * 28) * 0.20 : Math.sin(t * 2.4 + ph) * 0.05;
      applyBoneDelta(rig.lEar, 0, 0, earPulse);
      applyBoneDelta(rig.rEar, 0, 0, -earPulse * 0.85);
      applyBoneDelta(rig.head, Math.sin(t * 2.0 + ph) * 0.06, Math.sin(t * 1.6 + ph) * 0.16, Math.sin(t * 2.3 + ph) * 0.12);
      const paw = Math.sin(t * 4.4 + ph) * 0.12;
      applyBoneDelta(rig.lArm, paw, 0, 0);
      applyBoneDelta(rig.rArm, -paw, 0, 0);
      return;
    }

    if (rig && pKey === 'w_r') {
      // 🔥 CHARMANDER: Curved swaying flame tail + natural battle arms (no stiff T-pose!) + lively head!
      for (let i = 0; i < rig.tails.length; i++) {
        const upCurve = i < 4 ? -0.11 : -0.05;
        const wag = Math.sin(t * 3.8 + ph - i * 0.48) * (0.14 + i * 0.025);
        applyBoneDelta(rig.tails[i], 0, upCurve, wag);
      }
      const armBob = Math.sin(t * 3.2 + ph) * 0.10;
      applyBoneDelta(rig.lArm, 0, -0.36, -0.54 + armBob);
      applyBoneDelta(rig.rArm, 0, 0.36, 0.54 - armBob);
      applyBoneDelta(rig.head, Math.sin(t * 1.9 + ph) * 0.16, Math.sin(t * 2.6 + ph) * 0.08, Math.sin(t * 1.5 + ph) * 0.10);
      if (rig.jaw) {
        const yawn = ((t * 0.25 + ph) % 1.0) < 0.16 ? Math.abs(Math.sin(t * 8)) * 0.22 : 0.04;
        applyBoneDelta(rig.jaw, 0, yawn, 0);
      }
      return;
    }

    if (rig && pKey === 'w_p') {
      // 🦊 EEVEE: Super energetic puppy-tail wag + perky bunny-ear flutter + curious head bob!
      const wagSpd = isSelected ? 10.5 : 7.0;
      for (let i = 0; i < rig.tails.length; i++) {
        applyBoneDelta(rig.tails[i], 0, Math.sin(t * wagSpd + ph - i * 0.45) * (0.22 + i * 0.04), 0);
      }
      const earFlutter = Math.sin(t * 3.8 + ph) * 0.12;
      applyBoneDelta(rig.lEar, earFlutter, 0, earFlutter * 0.5);
      applyBoneDelta(rig.rEar, -earFlutter * 0.7, 0, -earFlutter * 0.5);
      applyBoneDelta(rig.head, Math.sin(t * 2.4 + ph) * 0.08, Math.sin(t * 1.8 + ph) * 0.14, Math.sin(t * 2.1 + ph) * 0.08);
      return;
    }

    if (rig && pKey === 'b_r') {
      // 🦈 GARCHOMP: Sweeping shark-dragon tail + menacing breathing scythe arms + periodic jaw chomp!
      for (let i = 0; i < rig.tails.length; i++) {
        applyBoneDelta(rig.tails[i], 0, 0.06, Math.sin(t * 2.6 + ph - i * 0.45) * (0.16 + i * 0.03));
      }
      const pump = Math.sin(t * 2.6 + ph) * 0.12;
      applyBoneDelta(rig.lArm, 0, -0.18, -0.16 + pump);
      applyBoneDelta(rig.rArm, 0, 0.18, 0.16 - pump);
      applyBoneDelta(rig.head, Math.sin(t * 1.5 + ph) * 0.10, Math.sin(t * 2.6 + ph) * 0.08, 0);
      if (rig.jaw) {
        const chomp = ((t * 0.22 + ph) % 1.0) < 0.14 ? Math.abs(Math.sin(t * 9)) * 0.28 : 0.04;
        applyBoneDelta(rig.jaw, 0, chomp, 0);
      }
    }
  }

  function instantiatePokemonModel(key) {
    const tpl = glbCache.get(key);
    if (!tpl) return null;

    const cloned = THREE.SkeletonUtils && THREE.SkeletonUtils.clone
      ? THREE.SkeletonUtils.clone(tpl.scene)
      : tpl.scene.clone(true);

    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.frustumCulled = false;
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    const orientGroup = new THREE.Group();
    orientGroup.rotation.order = 'YXZ';
    orientGroup.rotation.set(tpl.preRotX, tpl.preRotY, 0);
    orientGroup.add(cloned);

    const normGroup = new THREE.Group();
    normGroup.scale.setScalar(tpl.scale);
    normGroup.position.set(tpl.offsetX, tpl.offsetY + tpl.floatY, tpl.offsetZ);
    normGroup.add(orientGroup);

    const wrapper = new THREE.Group();
    wrapper.rotation.order = 'YXZ';
    wrapper.add(normGroup);

    let mixer = null;
    const idleClip = pickIdleClip(tpl.animations, key);
    if (idleClip) {
      mixer = new THREE.AnimationMixer(cloned);
      const act = mixer.clipAction(idleClip);
      act.play();
      mixer.update(Math.random() * 1.8);
    }

    const rig = mixer ? null : extractProceduralRig(cloned, key);

    return {
      wrapper,
      cloned,
      mixer,
      rig,
      animations: tpl.animations,
      floatY: tpl.floatY,
    };
  }

  function applySculptMaterial(obj, color) {
    const mat = color === 'w' ? sharedMats.sculptWhite : sharedMats.sculptBlack;
    obj.traverse((node) => {
      if (node.isMesh) {
        if (node.geometry && !node.geometry.attributes.normal) {
          node.geometry.computeVertexNormals();
        }
        node.material = mat;
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
  }

  function upgradePlaceholdersForKey(key) {
    const [color, type] = key.split('_');
    for (const entry of activePieces.values()) {
      const matchPokemon = entry.theme === 'pokemon' && entry.isPlaceholder && entry.color === color && entry.type === type;
      const matchSculpt = entry.theme === 'sculpt' && entry.isPlaceholder && color === 'w' && entry.type === type;
      if (matchPokemon || matchSculpt) {
        const inst = instantiatePokemonModel(key);
        if (!inst) continue;
        if (entry.modelRoot) entry.group.remove(entry.modelRoot);
        if (matchSculpt) {
          applySculptMaterial(inst.wrapper, entry.color);
          inst.wrapper.position.y = 0.10;
        } else {
          inst.wrapper.position.y = 0.075;
        }
        inst.wrapper.rotation.y = entry.baseYaw;
        entry.group.add(inst.wrapper);
        entry.modelRoot = inst.wrapper;
        entry.currentYaw = entry.baseYaw;
        entry.mixer = inst.mixer;
        entry.rig = inst.rig;
        entry.animations = inst.animations;
        entry.floatY = matchSculpt ? 0 : inst.floatY;
        entry.isPlaceholder = false;
      }
    }
  }

  // ==================== CUSTOM 3D CHIBI TRAINERS (ASH & CYNTHIA — BDSP SWITCH STYLE!) ====================
  function createChibiTrainerModel(color) {
    const rootGroup = new THREE.Group();
    rootGroup.rotation.order = 'YXZ';
    const isAsh = color === 'w';

    const skinMat = new THREE.MeshStandardMaterial({ color: isAsh ? 0xffddc2 : 0xffe6d5, roughness: 0.55 });
    const faceMat = new THREE.MeshStandardMaterial({ map: getTrainerFaceTexture(color), roughness: 0.5 });

    if (isAsh) {
      // ===== 小智 (ASH KETCHUM — 3D Switch Chibi Trainer) =====
      const blueJacket = new THREE.MeshStandardMaterial({ color: 0x165cc4, roughness: 0.48 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f7f7, roughness: 0.45 });
      const redMat = new THREE.MeshStandardMaterial({ color: 0xd62839, roughness: 0.42 });
      const packMat = new THREE.MeshStandardMaterial({ color: 0x2a9d5c, roughness: 0.52 });
      const jeansMat = new THREE.MeshStandardMaterial({ color: 0x223b6b, roughness: 0.62 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x14151c, roughness: 0.52 });
      const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1a8f4e, roughness: 0.52 });

      // Sneakers & Legs
      const shoeGeo = new THREE.BoxGeometry(0.14, 0.09, 0.21);
      const legGeo = new THREE.CylinderGeometry(0.068, 0.064, 0.26, 12);
      for (const side of [-1, 1]) {
        const shoe = new THREE.Mesh(shoeGeo, redMat);
        shoe.position.set(side * 0.10, 0.045, 0.03);
        shoe.castShadow = true;
        rootGroup.add(shoe);

        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.025, 0.22), whiteMat);
        sole.position.set(side * 0.10, 0.012, 0.03);
        rootGroup.add(sole);

        const leg = new THREE.Mesh(legGeo, jeansMat);
        leg.position.set(side * 0.10, 0.20, 0);
        leg.castShadow = true;
        rootGroup.add(leg);
      }

      // Blue & White Trainer Jacket Torso
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.34, 16), blueJacket);
      torso.position.y = 0.47;
      torso.castShadow = true;
      rootGroup.add(torso);

      // White shirt stripe & collar
      const frontStripe = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.32, 0.06), whiteMat);
      frontStripe.position.set(0, 0.47, 0.165);
      rootGroup.add(frontStripe);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.036, 10, 20), whiteMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.63;
      rootGroup.add(collar);

      // Cute Kanto green adventure backpack on Ash's back (clearly visible from player side!)
      const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.12), packMat);
      backpack.position.set(0, 0.48, -0.20);
      backpack.castShadow = true;
      rootGroup.add(backpack);
      const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.13), sharedMats.goldTrim);
      packFlap.position.set(0, 0.58, -0.20);
      rootGroup.add(packFlap);

      // Arms (Right arm raised holding a 3D Pokéball!)
      const armGeo = new THREE.CylinderGeometry(0.052, 0.048, 0.24, 10);
      const leftArm = new THREE.Mesh(armGeo, blueJacket);
      leftArm.position.set(-0.23, 0.48, 0.02);
      leftArm.rotation.z = 0.35;
      leftArm.castShadow = true;
      rootGroup.add(leftArm);

      const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), gloveMat);
      leftHand.position.set(-0.28, 0.37, 0.03);
      rootGroup.add(leftHand);

      const rightArm = new THREE.Mesh(armGeo, blueJacket);
      rightArm.position.set(0.24, 0.54, 0.08);
      rightArm.rotation.z = -0.68;
      rightArm.rotation.x = -0.45;
      rightArm.castShadow = true;
      rootGroup.add(rightArm);

      // 3D Shiny Pokéball in Ash's right hand!
      const ballGroup = new THREE.Group();
      ballGroup.position.set(0.32, 0.56, 0.18);
      const ballTop = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), redMat);
      const ballBot = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), whiteMat);
      const ballBelt = new THREE.Mesh(new THREE.TorusGeometry(0.080, 0.011, 8, 20), hairMat);
      ballBelt.rotation.x = Math.PI / 2;
      const ballBtn = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), whiteMat);
      ballBtn.position.z = 0.075;
      ballGroup.add(ballTop, ballBot, ballBelt, ballBtn);
      rootGroup.add(ballGroup);

      // Head + Anime Face
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.255, 22, 20), skinMat);
      head.position.y = 0.87;
      head.castShadow = true;
      rootGroup.add(head);

      // Curved front face patch so eyes & cheek Z-marks look crisp
      const facePatch = new THREE.Mesh(
        new THREE.SphereGeometry(0.259, 20, 16, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.24, Math.PI * 0.56),
        faceMat
      );
      facePatch.position.y = 0.87;
      facePatch.rotation.y = Math.PI / 2; // align front to +Z
      rootGroup.add(facePatch);

      // Spiky black hair tufts around back & sides
      const hairBack = new THREE.Mesh(
        new THREE.SphereGeometry(0.268, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
        hairMat
      );
      hairBack.position.set(0, 0.88, -0.02);
      hairBack.rotation.x = -0.35;
      rootGroup.add(hairBack);

      const spikeGeo = new THREE.ConeGeometry(0.068, 0.19, 8);
      const spikePos = [
        [-0.22, 0.82, 0.11, 0.5, 0, 0.9],
        [0.22, 0.82, 0.11, 0.5, 0, -0.9],
        [-0.18, 0.77, -0.14, -0.6, 0, 0.7],
        [0.18, 0.77, -0.14, -0.6, 0, -0.7],
        [0, 0.76, -0.22, -1.0, 0, 0],
      ];
      for (const [sx, sy, sz, rx, ry, rz] of spikePos) {
        const sp = new THREE.Mesh(spikeGeo, hairMat);
        sp.position.set(sx, sy, sz);
        sp.rotation.set(rx, ry, rz);
        rootGroup.add(sp);
      }

      // Iconic Red & White Ash Trainer Cap!
      const capDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.278, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
        redMat
      );
      capDome.position.set(0, 0.92, -0.01);
      capDome.rotation.x = -0.14;
      capDome.castShadow = true;
      rootGroup.add(capDome);

      const capWhiteFront = new THREE.Mesh(
        new THREE.SphereGeometry(0.281, 16, 12, Math.PI * 0.25, Math.PI * 0.5, 0.15, Math.PI * 0.36),
        whiteMat
      );
      capWhiteFront.position.set(0, 0.92, -0.01);
      capWhiteFront.rotation.x = -0.14;
      rootGroup.add(capWhiteFront);

      // Curved red cap visor facing +Z
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.032, 20, 1, false, -Math.PI * 0.34, Math.PI * 0.68), redMat);
      brim.position.set(0, 0.95, 0.14);
      brim.rotation.x = 0.15;
      brim.castShadow = true;
      rootGroup.add(brim);

      // Subtle Golden King Crown Halo floating gently above Ash's cap!
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 24), sharedMats.goldTrim);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 1.28;
      rootGroup.add(crown);
    } else {
      // ===== 竹兰 (CYNTHIA — 3D Sinnoh Champion Chibi Trainer) =====
      const blackCoat = new THREE.MeshStandardMaterial({ color: 0x181522, roughness: 0.45, metalness: 0.12 });
      const furMat = new THREE.MeshStandardMaterial({ color: 0xcbd0de, roughness: 0.85 });
      const blondeMat = new THREE.MeshStandardMaterial({ color: 0xefc24a, roughness: 0.42, metalness: 0.06 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4b626, roughness: 0.26, metalness: 0.62 });

      // Sleek black champion flared coat + boots
      const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.56, 20), blackCoat);
      coatSkirt.position.y = 0.30;
      coatSkirt.castShadow = true;
      rootGroup.add(coatSkirt);

      // Plush fluffy silver-grey fur hem & collar (Cynthia's signature!)
      const furHem = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 10, 24), furMat);
      furHem.rotation.x = Math.PI / 2;
      furHem.position.y = 0.05;
      rootGroup.add(furHem);

      const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.052, 12, 24), furMat);
      furCollar.rotation.x = Math.PI / 2;
      furCollar.position.y = 0.61;
      rootGroup.add(furCollar);

      // Golden chest diamond clasp
      const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
      brooch.position.set(0, 0.52, 0.17);
      brooch.scale.set(0.8, 1.3, 0.5);
      rootGroup.add(brooch);

      // Arms with fluffy fur cuffs
      const armGeo = new THREE.CylinderGeometry(0.05, 0.056, 0.26, 10);
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(armGeo, blackCoat);
        arm.position.set(side * 0.21, 0.48, 0.03);
        arm.rotation.z = -side * 0.32;
        arm.castShadow = true;
        rootGroup.add(arm);

        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.028, 8, 16), furMat);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(side * 0.25, 0.37, 0.04);
        rootGroup.add(cuff);
      }

      // Head + Elegant Anime Face
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 22, 20), skinMat);
      head.position.y = 0.86;
      head.castShadow = true;
      rootGroup.add(head);

      const facePatch = new THREE.Mesh(
        new THREE.SphereGeometry(0.249, 20, 16, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.24, Math.PI * 0.56),
        faceMat
      );
      facePatch.position.y = 0.86;
      facePatch.rotation.y = Math.PI / 2;
      rootGroup.add(facePatch);

      // Flowing Golden Blonde Hair Dome + Long Champion Hair Cape!
      const hairTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.265, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
        blondeMat
      );
      hairTop.position.set(0, 0.88, -0.02);
      hairTop.rotation.x = -0.22;
      hairTop.castShadow = true;
      rootGroup.add(hairTop);

      const hairCape = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.31, 0.72, 16, 1, false, Math.PI * 0.65, Math.PI * 0.70), blondeMat);
      hairCape.position.set(0, 0.54, -0.05);
      hairCape.castShadow = true;
      rootGroup.add(hairCape);

      // Signature sweeping left bang covering one eye + twin side locks
      const sweepBang = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.30, 10), blondeMat);
      sweepBang.position.set(-0.10, 0.90, 0.21);
      sweepBang.rotation.set(0.18, 0, -0.45);
      rootGroup.add(sweepBang);

      for (const side of [-1, 1]) {
        const sideLock = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.032, 0.44, 10), blondeMat);
        sideLock.position.set(side * 0.22, 0.68, 0.10);
        sideLock.rotation.z = side * 0.08;
        rootGroup.add(sideLock);

        // Cynthia's iconic black hairpins with yellow teardrop jewels!
        const pinBase = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), blackCoat);
        pinBase.scale.set(0.65, 1.15, 0.95);
        pinBase.position.set(side * 0.26, 0.94, 0.02);
        rootGroup.add(pinBase);

        const pinJewel = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), goldMat);
        pinJewel.scale.set(0.7, 1.3, 0.7);
        pinJewel.position.set(side * 0.285, 0.94, 0.05);
        rootGroup.add(pinJewel);
      }

      // Royal Champion Crown Halo floating above Cynthia!
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 24), sharedMats.purpleTrim);
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 1.24;
      rootGroup.add(crown);
    }

    return rootGroup;
  }

  // ==================== BOARD DIORAMA CONSTRUCTION (FIRE EMBLEM 3D TACTICAL GRID!) ====================
  function createTileBorderGeometry(size, thickness) {
    // Hollow glowing 3D rectangular frame lying on XZ plane
    const outer = new THREE.Shape();
    const h = size / 2;
    outer.moveTo(-h, -h);
    outer.lineTo(h, -h);
    outer.lineTo(h, h);
    outer.lineTo(-h, h);
    outer.closePath();

    const inner = new THREE.Path();
    const ih = h - thickness;
    inner.moveTo(-ih, -ih);
    inner.lineTo(-ih, ih);
    inner.lineTo(ih, ih);
    inner.lineTo(ih, -ih);
    inner.closePath();
    outer.holes.push(inner);

    const geo = new THREE.ShapeGeometry(outer);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  function buildFireEmblemCursor() {
    feCursorGroup = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffb703,
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.35,
    });

    // 4 Iconic Fire Emblem 3D L-shaped glowing corner brackets!
    const armLen = 0.25;
    const armThick = 0.055;
    const armH = 0.055;
    const offset = 0.455;
    const corners = [
      [-1, -1], [1, -1],
      [-1,  1], [1,  1],
    ];

    for (const [sx, sz] of corners) {
      const cGroup = new THREE.Group();
      const barX = new THREE.Mesh(new THREE.BoxGeometry(armLen, armH, armThick), mat);
      barX.position.set(sx * (offset - armLen / 2), 0, sz * (offset - armThick / 2));
      const barZ = new THREE.Mesh(new THREE.BoxGeometry(armThick, armH, armLen), mat);
      barZ.position.set(sx * (offset - armThick / 2), 0, sz * (offset - armLen / 2));
      cGroup.add(barX, barZ);
      feCursorGroup.add(cGroup);
    }

    feCursorGroup.visible = false;
    boardRoot.add(feCursorGroup);
  }

  function buildBoardDiorama() {
    boardRoot = new THREE.Group();
    scene.add(boardRoot);

    const rimTex = createArenaRimTexture();
    const rimMat = new THREE.MeshStandardMaterial({
      map: rimTex,
      roughness: 0.46,
      metalness: 0.06,
    });
    const darkBaseMat = new THREE.MeshStandardMaterial({
      color: 0x5c3a1d,
      roughness: 0.62,
      metalness: 0.05,
    });
    const groutMat = new THREE.MeshStandardMaterial({
      color: 0x3b2c1e,
      roughness: 0.85,
      metalness: 0.04,
    });
    worldRefs.rimMat = rimMat;
    worldRefs.darkBaseMat = darkBaseMat;
    worldRefs.groutMat = groutMat;

    // Soft ambient drop shadow beneath the floating tactical arena island
    const boardDropShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 11.6),
      new THREE.MeshBasicMaterial({
        map: createShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.54,
      })
    );
    boardDropShadow.rotation.x = -Math.PI / 2;
    boardDropShadow.position.y = -0.44;
    boardRoot.add(boardDropShadow);

    // Lower terraced arena plinth
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(9.48, 0.28, 9.48), darkBaseMat);
    basePlinth.position.y = -0.26;
    basePlinth.receiveShadow = true;
    boardRoot.add(basePlinth);

    // Carved outer battlefield terrace rim (top at y = 0.08, recessed nicely below the raised 3D tiles at y = 0.18!)
    const mainFrame = new THREE.Mesh(new THREE.BoxGeometry(9.14, 0.22, 9.14), rimMat);
    mainFrame.position.y = -0.03;
    mainFrame.receiveShadow = true;
    mainFrame.castShadow = true;
    boardRoot.add(mainFrame);

    // Deep dark tactical channel bed underneath the 64 individual 3D blocks so every tile gap reads crisply!
    const gridBed = new THREE.Mesh(new THREE.BoxGeometry(8.16, 0.12, 8.16), groutMat);
    gridBed.position.y = 0.03;
    gridBed.receiveShadow = true;
    boardRoot.add(gridBed);

    // 4 Corner Pokéball Gold Studs
    const studCoords = [[-4.26, -4.26], [4.26, -4.26], [-4.26, 4.26], [4.26, 4.26]];
    const studRimGeo = new THREE.CylinderGeometry(0.20, 0.22, 0.06, 20);
    const studRedMat = new THREE.MeshStandardMaterial({ color: 0xef476f, roughness: 0.25, metalness: 0.15 });
    const studWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.1 });
    const studHalfGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.065, 16, 1, false, 0, Math.PI);

    for (const [sx, sz] of studCoords) {
      const stud = new THREE.Group();
      stud.position.set(sx, 0.10, sz);
      stud.add(new THREE.Mesh(studRimGeo, sharedMats.goldTrim));
      const redHalf = new THREE.Mesh(studHalfGeo, studRedMat);
      redHalf.position.y = 0.008;
      redHalf.rotation.y = Math.PI / 2;
      stud.add(redHalf);
      const whiteHalf = new THREE.Mesh(studHalfGeo, studWhiteMat);
      whiteHalf.position.y = 0.008;
      whiteHalf.rotation.y = -Math.PI / 2;
      stud.add(whiteHalf);
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.075, 12), studWhiteMat);
      dot.position.y = 0.008;
      stud.add(dot);
      boardRoot.add(stud);
    }

    // Crisp Coordinate Rim Strips (a-h front, 8-1 left; flips automatically when playing Black!)
    fileStripMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(8.0, 0.44),
      new THREE.MeshBasicMaterial({
        map: createCoordStripTexture(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], false),
        transparent: true,
        depthWrite: false,
      })
    );
    fileStripMesh.rotation.x = -Math.PI / 2;
    fileStripMesh.position.set(0, 0.092, 4.30);
    boardRoot.add(fileStripMesh);

    rankStripMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 8.0),
      new THREE.MeshBasicMaterial({
        map: createCoordStripTexture(['8', '7', '6', '5', '4', '3', '2', '1'], true),
        transparent: true,
        depthWrite: false,
      })
    );
    rankStripMesh.rotation.x = -Math.PI / 2;
    rankStripMesh.position.set(-4.30, 0.092, 0);
    boardRoot.add(rankStripMesh);

    // 64 Individual Sculpted 3D Fire-Emblem Tactical Terrain Blocks!
    const lightTopMat = new THREE.MeshStandardMaterial({
      map: createTileTexture(true),
      roughness: 0.58,
      metalness: 0.04,
    });
    const darkTopMat = new THREE.MeshStandardMaterial({
      map: createTileTexture(false),
      roughness: 0.64,
      metalness: 0.04,
    });
    const lightSideMat = new THREE.MeshStandardMaterial({
      color: 0xd9c39a,
      roughness: 0.72,
      metalness: 0.04,
    });
    const darkSideMat = new THREE.MeshStandardMaterial({
      color: 0x5c4732, // rich meadow turf soil edge!
      roughness: 0.78,
      metalness: 0.03,
    });
    worldRefs.lightTopMat = lightTopMat;
    worldRefs.darkTopMat = darkTopMat;
    worldRefs.lightSideMat = lightSideMat;
    worldRefs.darkSideMat = darkSideMat;

    // Two-tier beveled 3D block: wider lower stone/soil body + slightly inset chamfered top cap!
    const baseBlockGeo = new THREE.BoxGeometry(0.938, 0.14, 0.938);
    const capBlockGeo = new THREE.BoxGeometry(0.896, 0.06, 0.896);
    const overlayGeo = new THREE.PlaneGeometry(0.89, 0.89);
    const borderGeo = createTileBorderGeometry(0.92, 0.055);
    const tacticalOverlayTex = createTacticalTileOverlayTexture();

    tileEntries = [];
    for (let r = 0; r < 8; r++) {
      const rowEntries = [];
      for (let c = 0; c < 8; c++) {
        const isLight = (r + c) % 2 === 0;
        const pos = rcToWorld(r, c);

        const tileGroup = new THREE.Group();
        tileGroup.position.set(pos.x, 0, pos.z);

        // Lower stone/soil block (y: 0.01 .. 0.15)
        const baseMesh = new THREE.Mesh(baseBlockGeo, isLight ? lightSideMat : darkSideMat);
        baseMesh.position.y = 0.08;
        baseMesh.receiveShadow = true;
        baseMesh.castShadow = true;
        tileGroup.add(baseMesh);

        // Top beveled sandstone/grass cap (y: 0.12 .. 0.18 = tileBaseTopY!)
        const capMesh = new THREE.Mesh(capBlockGeo, isLight ? lightTopMat : darkTopMat);
        capMesh.position.y = 0.15;
        capMesh.receiveShadow = true;
        tileGroup.add(capMesh);

        // Fire Emblem Luminous Tactical Grid Plate
        const ovMat = new THREE.MeshBasicMaterial({
          map: tacticalOverlayTex,
          color: 0x38bdf8,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        const ovMesh = new THREE.Mesh(overlayGeo, ovMat);
        ovMesh.rotation.x = -Math.PI / 2;
        ovMesh.position.y = tileBaseTopY + 0.006;
        ovMesh.visible = false;
        tileGroup.add(ovMesh);

        // Raised glowing 3D Tactical Border Frame around this individual tile
        const borderMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        });
        const borderMesh = new THREE.Mesh(borderGeo, borderMat);
        borderMesh.position.y = tileBaseTopY + 0.012;
        borderMesh.visible = false;
        tileGroup.add(borderMesh);

        boardRoot.add(tileGroup);
        rowEntries.push({
          group: tileGroup,
          overlay: ovMesh,
          borderMesh,
          curY: 0,
          targetY: 0,
          velY: 0,
          pulse: false,
          baseOpacity: 0,
          isLegal: false,
          isSelected: false,
        });
      }
      tileEntries.push(rowEntries);
    }

    buildFireEmblemCursor();

    // Hover ring when dragging a Pokémon over a legal square
    hoverRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.37, 0.47, 32),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    hoverRingMesh.rotation.x = -Math.PI / 2;
    hoverRingMesh.position.y = tileBaseTopY + 0.03;
    hoverRingMesh.visible = false;
    boardRoot.add(hoverRingMesh);

    // Ambient motes now managed by ChessWorld3D (weather system)
    ambientMotes = null;

    piecesGroup = new THREE.Group();
    indicatorsGroup = new THREE.Group();
    lastMoveTrailGroup = new THREE.Group();
    arrowsGroup = new THREE.Group();
    hoverPathGroup = new THREE.Group();
    fxGroup = new THREE.Group();
    dustGroup = new THREE.Group();
    boardRoot.add(indicatorsGroup);
    boardRoot.add(lastMoveTrailGroup);
    boardRoot.add(hoverPathGroup);
    boardRoot.add(piecesGroup);
    boardRoot.add(arrowsGroup);
    boardRoot.add(fxGroup);
    boardRoot.add(dustGroup);
  }

  // ==================== PIECE ENTITY FACTORY ====================
  function computeBaseYaw(color, c) {
    const isPlayerBottom = isFlipped ? (color === 'b') : (color === 'w');
    const dc = isFlipped ? 7 - c : c;
    const inwardSign = dc < 4 ? 1 : -1;
    // Both teams face each other head-to-head across the chessboard!
    // Top (opponent) faces forward toward player (+Z); Bottom (player) faces forward toward opponent (-Z).
    // (When you tap/select any of your Pokémon, it happily turns around to smile at you!)
    if (!isPlayerBottom) {
      return inwardSign * 0.10;
    }
    return Math.PI - inwardSign * 0.12;
  }

  function createPokemonBattleEntity(color, type, c) {
    const rootGroup = new THREE.Group();
    const key = `${color}_${type}`;

    // 1. Clean High-Transparency Luminous Crystal Chess Emblem directly on the tile (NO muddy shadow!)
    const emblemMesh = new THREE.Mesh(sharedGeos.battleRing, getBattleRolePadMaterial(color, type));
    emblemMesh.rotation.x = -Math.PI / 2;
    emblemMesh.position.set(0, 0.016, 0.0);
    rootGroup.add(emblemMesh);

    // 2. Soft natural contact shadow + sleek High-Contrast White/Black Team Pedestal!
    const cShadow = new THREE.Mesh(sharedGeos.contactShadow, sharedMats.contactShadow);
    cShadow.rotation.x = -Math.PI / 2;
    cShadow.position.set(0, 0.012, -0.02);
    cShadow.scale.setScalar(0.80);
    rootGroup.add(cShadow);

    const plinth = new THREE.Mesh(
      sharedGeos.teamPlinthSlim,
      color === 'w' ? sharedMats.plinthWhite : sharedMats.plinthBlack
    );
    plinth.position.y = 0.038;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    rootGroup.add(plinth);

    const plinthTrim = new THREE.Mesh(
      sharedGeos.teamPlinthTrim,
      color === 'w' ? sharedMats.goldTrim : sharedMats.silverTrim
    );
    plinthTrim.rotation.x = Math.PI / 2;
    plinthTrim.position.y = 0.072;
    rootGroup.add(plinthTrim);

    // 2b. Crisp bottom-right corner Chess Piece Coin Medallion (always visible next to the Pokémon!)
    const roleBadge = new THREE.Sprite(getCornerRoleBadgeMaterial(color, type, false));
    roleBadge.position.set(0.35, 0.24, 0.36);
    roleBadge.scale.set(0.34, 0.34, 1);
    roleBadge.renderOrder = 16;
    rootGroup.add(roleBadge);

    // 3. Full 3D Character Model standing directly ON TOP of the White/Black Team Pedestal!
    const baseYaw = computeBaseYaw(color, c);

    let modelRoot = null;
    let mixer = null;
    let rig = null;
    let animations = [];
    let floatY = 0;
    let isPlaceholder = false;
    let questionSprite = null;

    if (type === 'k') {
      // Sculpted 3D Nintendo-Chibi Ash or Cynthia
      modelRoot = createChibiTrainerModel(color);
      modelRoot.position.y = 0.075;
      modelRoot.rotation.y = baseYaw;
      rootGroup.add(modelRoot);
    } else if (glbCache.has(key)) {
      // Real Switch 3D Pokémon GLB model!
      const inst = instantiatePokemonModel(key);
      modelRoot = inst.wrapper;
      modelRoot.position.y = 0.075;
      modelRoot.rotation.y = baseYaw;
      mixer = inst.mixer;
      rig = inst.rig;
      animations = inst.animations;
      floatY = inst.floatY;
      rootGroup.add(modelRoot);
    } else {
      // Tiny glowing Pokéball loading placeholder for the fraction of a second while GLB decodes
      loadPokemonGLB(key);
      isPlaceholder = true;
      const ph = new THREE.Group();
      const top = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: color === 'w' ? 0xef476f : 0x7b2cbf, roughness: 0.3 })
      );
      const bot = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
      );
      ph.add(top, bot);
      ph.position.y = 0.32;
      modelRoot = ph;
      rootGroup.add(modelRoot);
    }

    // Psyduck's signature floating cartoon "?" question mark sprite!
    if (key === 'b_p') {
      questionSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: getQuestionBadgeTexture(),
          transparent: true,
          opacity: 0,
          depthTest: false,
        })
      );
      questionSprite.position.set(0, 1.12, 0);
      questionSprite.scale.set(0.38, 0.38, 1);
      questionSprite.renderOrder = 22;
      questionSprite.visible = false;
      rootGroup.add(questionSprite);
    }

    // Forgiving invisible cylinder collider for effortless 5-year-old touch picking
    const hitMesh = new THREE.Mesh(
      sharedGeos.hitCylinder,
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.42;
    rootGroup.add(hitMesh);

    return { group: rootGroup, modelRoot, hitMesh, roleBadge, mixer, rig, questionSprite, animations, floatY, isPlaceholder, baseYaw };
  }

  /**
   * Dual-Tone Luxury Sculpted Pokémon Chess Figures (白黑精灵模式):
   *  - Strictly ONE color per side: Ivory White Porcelain vs Deep Obsidian Onyx!
   *  - Same canonical Pokémon shape for the same chess role on BOTH sides (eliminates "看脸记两套动物"!).
   *  - Thick high-contrast Staunton plinth + crisp monochrome bottom-right ♔♕♖♗♘♙ coin!
   */
  function createSculptPokemonEntity(color, type, c) {
    const rootGroup = new THREE.Group();
    const canonicalKey = `w_${type}`;
    const trimMat = color === 'w' ? sharedMats.goldTrim : sharedMats.silverTrim;

    const cShadow = new THREE.Mesh(sharedGeos.contactShadow, sharedMats.contactShadow);
    cShadow.rotation.x = -Math.PI / 2;
    cShadow.position.y = 0.012;
    cShadow.scale.setScalar(0.84);
    rootGroup.add(cShadow);

    const plinth = new THREE.Mesh(
      sharedGeos.teamPlinth,
      color === 'w' ? sharedMats.plinthWhite : sharedMats.plinthBlack
    );
    plinth.position.y = 0.05;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    rootGroup.add(plinth);

    const plinthTrim = new THREE.Mesh(sharedGeos.teamPlinthTrim, trimMat);
    plinthTrim.rotation.x = Math.PI / 2;
    plinthTrim.position.y = 0.095;
    rootGroup.add(plinthTrim);

    // Crisp monochrome high-contrast corner coin medallion (♔ ♕ ♖ ♗ ♘ ♙)
    const roleBadge = new THREE.Sprite(getCornerRoleBadgeMaterial(color, type, true));
    roleBadge.position.set(0.35, 0.25, 0.36);
    roleBadge.scale.set(0.35, 0.35, 1);
    roleBadge.renderOrder = 16;
    rootGroup.add(roleBadge);

    const baseYaw = computeBaseYaw(color, c);
    let modelRoot = null;
    let mixer = null;
    let rig = null;
    let animations = [];
    let isPlaceholder = false;

    if (type === 'k') {
      // Sculpted Ivory/Obsidian Royal King Figurine with unmistakable metallic King Cross on top!
      modelRoot = createChibiTrainerModel('w');
      applySculptMaterial(modelRoot, color);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 0.065), trimMat);
      crossV.position.set(0, 1.38, 0);
      crossV.castShadow = true;
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.062, 0.065), trimMat);
      crossH.position.set(0, 1.43, 0);
      crossH.castShadow = true;
      modelRoot.add(crossV, crossH);
      modelRoot.position.y = 0.10;
      modelRoot.rotation.y = baseYaw;
      rootGroup.add(modelRoot);
    } else if (glbCache.has(canonicalKey)) {
      const inst = instantiatePokemonModel(canonicalKey);
      modelRoot = inst.wrapper;
      applySculptMaterial(modelRoot, color);
      modelRoot.position.y = 0.10;
      modelRoot.rotation.y = baseYaw;
      mixer = inst.mixer;
      rig = inst.rig;
      animations = inst.animations;
      rootGroup.add(modelRoot);
    } else {
      loadPokemonGLB(canonicalKey);
      isPlaceholder = true;
      const ph = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 16, 12),
        color === 'w' ? sharedMats.sculptWhite : sharedMats.sculptBlack
      );
      ph.position.y = 0.36;
      ph.castShadow = true;
      modelRoot = ph;
      rootGroup.add(modelRoot);
    }

    const hitMesh = new THREE.Mesh(
      sharedGeos.hitCylinder,
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.44;
    rootGroup.add(hitMesh);

    return { group: rootGroup, modelRoot, hitMesh, roleBadge, mixer, rig, questionSprite: null, animations, floatY: 0, isPlaceholder, baseYaw };
  }

  function createClassicPieceMesh(color, type) {
    const rootGroup = new THREE.Group();
    const mat = color === 'w' ? sharedMats.classicWhite : sharedMats.classicBlack;
    const trimMat = color === 'w' ? sharedMats.goldTrim : sharedMats.silverTrim;

    const cShadow = new THREE.Mesh(sharedGeos.contactShadow, sharedMats.contactShadow);
    cShadow.rotation.x = -Math.PI / 2;
    cShadow.position.y = 0.01;
    rootGroup.add(cShadow);

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.024, 10, 28), trimMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.04;
    rootGroup.add(baseRing);

    const modelRoot = new THREE.Group();
    rootGroup.add(modelRoot);

    if (type === 'p') {
      const m = new THREE.Mesh(sharedGeos.staunton_p, mat);
      m.castShadow = true; m.receiveShadow = true;
      modelRoot.add(m);
    } else if (type === 'r') {
      const m = new THREE.Mesh(sharedGeos.staunton_r, mat);
      m.castShadow = true; m.receiveShadow = true;
      modelRoot.add(m);
      const merlonGeo = new THREE.BoxGeometry(0.11, 0.13, 0.10);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const merlon = new THREE.Mesh(merlonGeo, mat);
        merlon.position.set(Math.cos(ang) * 0.21, 1.01, Math.sin(ang) * 0.21);
        merlon.rotation.y = -ang;
        merlon.castShadow = true;
        modelRoot.add(merlon);
      }
    } else if (type === 'b') {
      const m = new THREE.Mesh(sharedGeos.staunton_b, mat);
      m.castShadow = true; m.receiveShadow = true;
      modelRoot.add(m);
      // Unmistakable Bishop diagonal miter band + prominent round finial orb!
      const miterBand = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.022, 8, 24), trimMat);
      miterBand.position.y = 0.94;
      miterBand.rotation.x = Math.PI / 2 + 0.42;
      miterBand.rotation.z = 0.35;
      modelRoot.add(miterBand);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 14), trimMat);
      finial.position.y = 1.23;
      finial.castShadow = true;
      modelRoot.add(finial);
    } else if (type === 'n') {
      const base = new THREE.Mesh(sharedGeos.staunton_n_base, mat);
      base.castShadow = true; base.receiveShadow = true;
      modelRoot.add(base);
      const head = new THREE.Mesh(sharedGeos.staunton_n_head, mat);
      head.position.y = 0.72;
      const isPlayerBottom = isFlipped ? (color === 'b') : (color === 'w');
      head.rotation.y = isPlayerBottom ? -Math.PI / 2 : Math.PI / 2;
      head.castShadow = true; head.receiveShadow = true;
      modelRoot.add(head);
    } else if (type === 'q') {
      const m = new THREE.Mesh(sharedGeos.staunton_q, mat);
      m.castShadow = true; m.receiveShadow = true;
      modelRoot.add(m);
      const pearlGeo = new THREE.SphereGeometry(0.052, 12, 12);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(pearlGeo, trimMat);
        p.position.set(Math.cos(ang) * 0.23, 1.21, Math.sin(ang) * 0.23);
        p.castShadow = true;
        modelRoot.add(p);
      }
      const crownOrb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), trimMat);
      crownOrb.position.y = 1.27;
      crownOrb.castShadow = true;
      modelRoot.add(crownOrb);
    } else if (type === 'k') {
      const m = new THREE.Mesh(sharedGeos.staunton_k, mat);
      m.castShadow = true; m.receiveShadow = true;
      modelRoot.add(m);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.08), trimMat);
      crossV.position.y = 1.44; crossV.castShadow = true;
      modelRoot.add(crossV);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, 0.08), trimMat);
      crossH.position.y = 1.49; crossH.castShadow = true;
      modelRoot.add(crossH);
    }

    const hitMesh = new THREE.Mesh(
      sharedGeos.hitCylinder,
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.42;
    rootGroup.add(hitMesh);

    return { group: rootGroup, modelRoot, hitMesh, mixer: null, animations: [], floatY: 0, isPlaceholder: false, baseYaw: 0 };
  }

  function createPieceEntry(color, type, theme, r, c) {
    const built = theme === 'classic'
      ? createClassicPieceMesh(color, type)
      : theme === 'sculpt'
        ? createSculptPokemonEntity(color, type, c)
        : createPokemonBattleEntity(color, type, c);

    const pos = rcToWorld(r, c);
    built.group.position.set(pos.x, tileBaseTopY, pos.z);
    built.hitMesh.userData = { sq: { r, c }, color, type };

    return {
      group: built.group,
      modelRoot: built.modelRoot,
      hitMesh: built.hitMesh,
      roleBadge: built.roleBadge || null,
      mixer: built.mixer,
      rig: built.rig || null,
      questionSprite: built.questionSprite || null,
      animations: built.animations,
      floatY: built.floatY,
      isPlaceholder: built.isPlaceholder,
      baseYaw: built.baseYaw,
      currentYaw: built.baseYaw,
      color,
      type,
      theme,
      r,
      c,
      phase: (r * 7 + c * 11) * 0.45,
      idleSkillToggle: (c % 2 === 0),
      nextIdleFxAt: performance.now() + (type === 'q' || type === 'b' ? 600 + (c % 3) * 350 : 1200 + Math.random() * 3800),
      anim: null,
      wobbleEnd: 0,
      dangerSprite: null,
    };
  }

  // ==================== INDICATORS, ARROWS & 3D SKILL FX ====================
  function clearGroup(group) {
    while (group.children.length > 0) group.remove(group.children[0]);
  }

  function rebuildIndicators(snap) {
    clearGroup(indicatorsGroup);
    pulsingItems = [];
    selectedHaloGroup = null;

    // 1. Selected Pokémon spinning golden energy halo
    if (snap.selectedSq) {
      const pos = rcToWorld(snap.selectedSq.r, snap.selectedSq.c);
      selectedHaloGroup = new THREE.Group();
      selectedHaloGroup.position.set(pos.x, tileBaseTopY + 0.03, pos.z);

      const outerHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.034, 10, 36),
        new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.94 })
      );
      outerHalo.rotation.x = Math.PI / 2;
      selectedHaloGroup.add(outerHalo);

      const innerHalo = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.38, 6),
        new THREE.MeshBasicMaterial({
          color: 0xfff3b0,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      innerHalo.rotation.x = -Math.PI / 2;
      innerHalo.position.y = 0.01;
      selectedHaloGroup.add(innerHalo);

      indicatorsGroup.add(selectedHaloGroup);
    }

    // 2. Legal empty squares -> crisp Fire Emblem glowing floating tactical crystals + floor beacons
    const orbGeo = new THREE.OctahedronGeometry(0.135, 0);
    const orbGlowGeo = new THREE.RingGeometry(0.17, 0.25, 24);
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.16,
    });
    const orbRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    for (const key of snap.legalEmptySet) {
      const [r, c] = key.split(',').map(Number);
      const pos = rcToWorld(r, c);

      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.set(pos.x, tileBaseTopY + 0.22, pos.z);
      orb.castShadow = true;
      indicatorsGroup.add(orb);
      pulsingItems.push({ mesh: orb, kind: 'orb', baseY: tileBaseTopY + 0.22, phase: (r + c) * 0.6, baseScale: 1 });

      const ring = new THREE.Mesh(orbGlowGeo, orbRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pos.x, tileBaseTopY + 0.025, pos.z);
      indicatorsGroup.add(ring);
    }

    // 3. Legal capture squares -> vivid pulsing crimson target rings
    const capRingGeo = new THREE.TorusGeometry(0.46, 0.048, 12, 32);
    const capRingMat = new THREE.MeshBasicMaterial({
      color: 0xff3b5c,
      transparent: true,
      opacity: 0.94,
    });
    for (const key of snap.legalCapSet) {
      const [r, c] = key.split(',').map(Number);
      const pos = rcToWorld(r, c);
      const ring = new THREE.Mesh(capRingGeo, capRingMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(pos.x, tileBaseTopY + 0.06, pos.z);
      indicatorsGroup.add(ring);
      pulsingItems.push({ mesh: ring, kind: 'capRing', baseY: tileBaseTopY + 0.06, phase: (r + c) * 0.7, baseScale: 1 });
    }

    // 4. Checkmate / Check marks
    for (const mk of snap.overlayMarks || []) {
      const pos = rcToWorld(mk.r, mk.c);
      if (mk.type === 'lock') {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: getLockBadgeTexture(),
            transparent: true,
            depthTest: false,
          })
        );
        sp.position.set(pos.x, tileBaseTopY + 0.42, pos.z);
        sp.scale.set(0.56, 0.56, 1);
        sp.renderOrder = 20;
        indicatorsGroup.add(sp);
        pulsingItems.push({ mesh: sp, kind: 'badge', baseY: tileBaseTopY + 0.42, phase: mk.r + mk.c, baseScale: 0.56 });
      } else if (mk.type === 'check') {
        const checkRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.48, 0.052, 12, 32),
          new THREE.MeshBasicMaterial({ color: 0xff2a55, transparent: true, opacity: 0.95 })
        );
        checkRing.rotation.x = Math.PI / 2;
        checkRing.position.set(pos.x, tileBaseTopY + 0.08, pos.z);
        indicatorsGroup.add(checkRing);
        pulsingItems.push({ mesh: checkRing, kind: 'capRing', baseY: tileBaseTopY + 0.08, phase: 0, baseScale: 1 });
      }
    }
  }

  /**
   * Renders a super clear, persistent 3D luminous trajectory arc from lastMove.from -> lastMove.to
   * so a 5-year-old ALWAYS sees exactly which square the opponent came from and where she landed!
   */
  function rebuildLastMoveTrail(lastMove) {
    clearGroup(lastMoveTrailGroup);
    if (!lastMove || !lastMove.from || !lastMove.to) return;

    const p1 = rcToWorld(lastMove.from.r, lastMove.from.c);
    const p2 = rcToWorld(lastMove.to.r, lastMove.to.c);
    const isOpp = !!lastMove.isOpponent;
    const colorHex = isOpp ? 0xff4d8d : 0xffb703;
    const ringHex = isOpp ? 0xff85b3 : 0xffe066;

    // 1. Glowing departure beacon ring on the vacated FROM square!
    const depRing = new THREE.Mesh(
      new THREE.RingGeometry(0.20, 0.31, 28),
      new THREE.MeshBasicMaterial({
        color: ringHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    depRing.rotation.x = -Math.PI / 2;
    depRing.position.set(p1.x, tileBaseTopY + 0.03, p1.z);
    lastMoveTrailGroup.add(depRing);

    const depDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 20),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    depDot.rotation.x = -Math.PI / 2;
    depDot.position.set(p1.x, tileBaseTopY + 0.032, p1.z);
    lastMoveTrailGroup.add(depDot);

    // 2. Smooth glowing arched trajectory beads + slim light trail from FROM -> TO!
    const start = new THREE.Vector3(p1.x, tileBaseTopY + 0.14, p1.z);
    const end = new THREE.Vector3(p2.x, tileBaseTopY + 0.18, p2.z);
    const dist = start.distanceTo(end);
    if (dist < 0.05) return;

    const mid = new THREE.Vector3(
      (start.x + end.x) * 0.5,
      tileBaseTopY + 0.34 + Math.min(0.55, dist * 0.12),
      (start.z + end.z) * 0.5
    );
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

    const trailMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.62,
      roughness: 0.25,
      transparent: true,
      opacity: isOpp ? 0.86 : 0.65,
    });

    // Translucent ribbon shaft stopping neatly before the target piece
    const shaftPts = curve.getPoints(22).slice(0, 19);
    if (shaftPts.length >= 2) {
      const shaftCurve = new THREE.CatmullRomCurve3(shaftPts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 20, isOpp ? 0.048 : 0.036, 8, false), trailMat);
      lastMoveTrailGroup.add(tube);
    }

    // Glowing floating beads along the arc (makes motion direction unmistakable!)
    const beadCount = Math.max(3, Math.min(8, Math.round(dist * 1.8)));
    for (let i = 1; i < beadCount; i++) {
      const pt = curve.getPoint((i / beadCount) * 0.85);
      const bead = new THREE.Mesh(new THREE.SphereGeometry(isOpp ? 0.068 : 0.052, 10, 10), trailMat);
      bead.position.copy(pt);
      lastMoveTrailGroup.add(bead);
    }

    // Crisp directional arrowhead pointing right into the TO square!
    const tipPt = curve.getPoint(0.86);
    const tangent = curve.getTangent(0.86).normalize();
    const cone = new THREE.Mesh(new THREE.ConeGeometry(isOpp ? 0.145 : 0.12, isOpp ? 0.30 : 0.24, 12), trailMat);
    cone.position.copy(tipPt);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    lastMoveTrailGroup.add(cone);
  }

  function rebuildArrows(arrows) {
    clearGroup(arrowsGroup);
    if (!arrows || arrows.length === 0) return;

    for (const ar of arrows) {
      const p1 = rcToWorld(ar.from.r, ar.from.c);
      const p2 = rcToWorld(ar.to.r, ar.to.c);
      const colorHex = ar.color === '#ff4d6d' ? 0xff4d6d : ar.color === '#3b9ae1' ? 0x3b9ae1 : 0xffb703;

      const start = new THREE.Vector3(p1.x, tileBaseTopY + 0.25, p1.z);
      const end = new THREE.Vector3(p2.x, tileBaseTopY + 0.28, p2.z);
      const dist = start.distanceTo(end);
      const mid = new THREE.Vector3(
        (start.x + end.x) * 0.5,
        tileBaseTopY + 0.62 + Math.min(0.85, dist * 0.16),
        (start.z + end.z) * 0.5
      );
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);

      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.5,
        roughness: 0.25,
        transparent: true,
        opacity: 0.92,
      });

      if (ar.dashed) {
        const steps = Math.max(6, Math.round(dist * 3.2));
        for (let i = 0; i < steps - 1; i++) {
          const t = (i + 0.35) / steps;
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), mat);
          bead.position.copy(curve.getPoint(t));
          arrowsGroup.add(bead);
        }
      } else {
        const shaftPts = curve.getPoints(24).slice(0, 22);
        const shaftCurve = new THREE.CatmullRomCurve3(shaftPts);
        arrowsGroup.add(new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 22, 0.068, 10, false), mat));
      }

      const tipPt = curve.getPoint(0.95);
      const tangent = curve.getTangent(0.95).normalize();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 14), mat);
      cone.position.copy(tipPt);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      arrowsGroup.add(cone);
    }
  }

  function spawnLandingDust(x, z, colorHex = 0xfff3c4) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.28, 24),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, tileBaseTopY + 0.025, z);
    dustGroup.add(ring);
    activeFxRings.push({
      mesh: ring,
      age: 0,
      life: 0.42,
      startScale: 0.55,
      endScale: 2.0,
      startOpacity: 0.72,
    });
  }

  function spawnIdleSkillFX(entry) {
    if (!fxGroup || !sharedGeos.idleSpark) return;
    const pKey = `${entry.color}_${entry.type}`;
    const isHeroSkill = (pKey === 'w_q' || pKey === 'w_b' || pKey === 'b_q');
    if (!isHeroSkill && activeFxParticles.length > 36) return;
    const px = entry.group.position.x;
    const py = entry.group.position.y;
    const pz = entry.group.position.z;

    const addMote = (colorHex, ox, oy, oz, vx, vy, vz, life, gravity = -0.35, scale = 1.0) => {
      if (activeFxParticles.length > 48) return;
      const m = new THREE.Mesh(
        sharedGeos.idleSpark,
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 })
      );
      m.position.set(px + ox, py + oy, pz + oz);
      m.scale.setScalar(scale);
      fxGroup.add(m);
      activeFxParticles.push({
        mesh: m,
        sharedGeo: true,
        vx,
        vy,
        vz,
        gravity,
        rotSpd: (Math.random() - 0.5) * 9,
        age: 0,
        life,
      });
    };

    const addMiniRing = (colorHex, yOff, endScale) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.14, 0.21, 20),
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(px, py + yOff, pz);
      fxGroup.add(ring);
      activeFxRings.push({
        mesh: ring,
        age: 0,
        life: 0.72,
        startScale: 0.55,
        endScale,
        startOpacity: 0.72,
      });
    };

    if (pKey === 'w_q') {
      // ⚡ PIKACHU: Vivid crackling 3D golden-white-cyan zigzag lightning arcs popping directly off BOTH rosy cheeks!
      const yaw = entry.currentYaw || 0;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);

      const cheekBoltGroup = new THREE.Group();
      for (const side of [-1, 1]) {
        const cx = px + fx * 0.14 + rx * (side * 0.22);
        const cy = py + 0.68;
        const cz = pz + fz * 0.14 + rz * (side * 0.22);

        // Glowing electric cheek flash orb!
        const flash = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.92 })
        );
        flash.position.set(cx, cy, cz);
        cheekBoltGroup.add(flash);

        // Two bold crisp 3D zigzag lightning bolts shooting out from each rosy cheek!
        for (let b = 0; b < 2; b++) {
          const pts = [];
          const reach = 0.44 + b * 0.14;
          const upTilt = b === 0 ? 0.30 : -0.08;
          for (let s = 0; s <= 4; s++) {
            const u = s / 4;
            const jit = (s > 0 && s < 4) ? ((s % 2 === 0 ? 1 : -1) * 0.115) : 0;
            pts.push(new THREE.Vector3(
              cx + rx * (side * reach * u) + fx * (0.08 * u + jit * 0.45),
              cy + upTilt * u + jit,
              cz + rz * (side * reach * u) + fz * (0.08 * u + jit * 0.45)
            ));
          }
          const boltColor = b === 0 ? 0xffb703 : 0xe0f7ff;
          const bolt = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, b === 0 ? 0.042 : 0.026, 6, false),
            new THREE.MeshBasicMaterial({ color: boltColor, transparent: true, opacity: 0.98 })
          );
          cheekBoltGroup.add(bolt);
        }
        // Bright electric sparks popping off each cheek
        addMote(0xffd166, cx - px, cy - py, cz - pz, rx * side * 0.95, 0.72, rz * side * 0.95, 0.62, 1.4, 1.2);
        addMote(0xffffff, cx - px, cy - py + 0.08, cz - pz, rx * side * 0.55, 0.95, rz * side * 0.55, 0.55, 1.6, 0.95);
      }
      fxGroup.add(cheekBoltGroup);
      activeSkillAttacks.push({ kind: 'beam', mesh: cheekBoltGroup, age: 0, life: 0.95 });
    } else if (pKey === 'w_r') {
      // 🔥 CHARMANDER: Rising warm tail embers!
      for (let i = 0; i < 3; i++) {
        addMote(i === 0 ? 0xff5a1f : 0xffbe0b, (Math.random() - 0.5) * 0.30, 0.48 + Math.random() * 0.22, (Math.random() - 0.5) * 0.30, (Math.random() - 0.5) * 0.22, 0.92, (Math.random() - 0.5) * 0.22, 0.80, -0.55, 1.1);
      }
    } else if (pKey === 'w_b') {
      // 🌿 BULBASAUR: Alternates between unmistakable 3D 藤鞭 (Vine Whip) and 飞叶快刀 (Razor Leaf)!
      const yaw = entry.currentYaw || 0;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);
      entry.idleSkillToggle = !entry.idleSkillToggle;

      if (entry.idleSkillToggle) {
        // 🌿 VINE WHIP (藤鞭): Bold twin lush arching 3D emerald vines sprouting high from bulb & whipping playfully!
        const vineGroup = new THREE.Group();
        vineGroup.position.set(px, py + 0.48, pz);
        vineGroup.rotation.y = yaw;
        for (const side of [-1, 1]) {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.16, 0.04, -0.05),
            new THREE.Vector3(side * 0.46, 0.48, 0.18),
            new THREE.Vector3(side * 0.34, 0.84, 0.48),
            new THREE.Vector3(side * 0.62, 0.64, 0.72),
          ]);
          const vine = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 16, 0.052, 7, false),
            new THREE.MeshBasicMaterial({ color: side > 0 ? 0x15803d : 0x16a34a, transparent: true, opacity: 0.98 })
          );
          vineGroup.add(vine);
          // Bright neon-lime leaf tip on each vine!
          const tip = new THREE.Mesh(
            new THREE.ConeGeometry(0.075, 0.18, 6),
            new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.98 })
          );
          tip.position.set(side * 0.62, 0.64, 0.72);
          tip.rotation.set(0.7, 0, -side * 0.5);
          vineGroup.add(tip);
        }
        fxGroup.add(vineGroup);
        activeSkillAttacks.push({ kind: 'vine', mesh: vineGroup, baseYaw: yaw, age: 0, life: 1.45 });
      } else if (sharedGeos.razorLeaf) {
        // 🍃 RAZOR LEAF (飞叶快刀): 6 crisp large spinning emerald-lime 3D leaf blades soaring out of the bulb!
        for (let i = 0; i < 6; i++) {
          const spread = (i - 2.5) * 0.42;
          const dirX = fx * Math.cos(spread) + rx * Math.sin(spread);
          const dirZ = fz * Math.cos(spread) + rz * Math.sin(spread);
          const leafMat = new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0x15803d : 0x4ade80,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.98,
          });
          const leaf = new THREE.Mesh(sharedGeos.razorLeaf, leafMat);
          leaf.position.set(px + dirX * 0.22, py + 0.62, pz + dirZ * 0.22);
          leaf.rotation.set(Math.PI * 0.35, yaw + spread, Math.random() * Math.PI);
          leaf.scale.setScalar(2.05);
          fxGroup.add(leaf);
          activeFxParticles.push({
            mesh: leaf,
            sharedGeo: true,
            baseScale: 1.9,
            vx: dirX * 0.95,
            vy: 0.88 + (i % 3) * 0.14,
            vz: dirZ * 0.95,
            gravity: 0.65,
            rotSpd: 16,
            age: 0,
            life: 1.32,
          });
        }
      }
    } else if (pKey === 'w_n') {
      // 💧 Greninja swirling water-shuriken mist + water ring!
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.random();
        addMote(i === 0 ? 0xe0f2fe : 0x0ea5e9, Math.cos(ang) * 0.34, 0.62, Math.sin(ang) * 0.34, -Math.sin(ang) * 0.58, 0.62, Math.cos(ang) * 0.58, 0.74, 0.35, 1.0);
      }
      addMiniRing(0x38bdf8, 0.42, 1.9);
    } else if (pKey === 'w_p') {
      // ✨ Eevee golden Swift starlight!
      for (let i = 0; i < 2; i++) {
        addMote(0xfde047, (Math.random() - 0.5) * 0.32, 0.60, (Math.random() - 0.5) * 0.32, (Math.random() - 0.5) * 0.28, 0.72, (Math.random() - 0.5) * 0.28, 0.76, -0.35, 1.0);
      }
    } else if (pKey === 'b_q') {
      // 💖 Mew floating pink psychic star dance + delicate halo!
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.random();
        addMote(i % 2 === 0 ? 0xfbcfe8 : 0xec4899, Math.cos(ang) * 0.34, 0.56 + Math.random() * 0.28, Math.sin(ang) * 0.34, Math.cos(ang) * 0.36, 0.78, Math.sin(ang) * 0.36, 0.92, -0.45, 1.15);
      }
      addMiniRing(0xf472b6, 0.28, 2.2);
    } else if (pKey === 'b_r') {
      // 🦈 Garchomp fierce blue dragon aura!
      for (let i = 0; i < 3; i++) {
        const ang = Math.random() * Math.PI * 2;
        addMote(i === 0 ? 0x67e8f9 : 0x2563eb, Math.cos(ang) * 0.36, 0.66, Math.sin(ang) * 0.36, Math.cos(ang) * 0.40, 0.92, Math.sin(ang) * 0.40, 0.76, -0.35, 1.15);
      }
    } else if (pKey === 'b_b') {
      // 🛡️ Wobbuffet shimmering cyan Counter shield!
      addMiniRing(0x38bdf8, 0.46, 2.05);
      for (let i = 0; i < 2; i++) {
        addMote(0x7dd3fc, (Math.random() - 0.5) * 0.32, 0.66, (Math.random() - 0.5) * 0.32, 0, 0.72, 0, 0.70, -0.35, 1.0);
      }
    } else if (pKey === 'b_n') {
      // 👻 Mimikyu spooky-cute purple ghost wisps!
      for (let i = 0; i < 3; i++) {
        addMote(i === 0 ? 0xf0abfc : 0x9333ea, (Math.random() - 0.5) * 0.34, 0.52, (Math.random() - 0.5) * 0.34, (Math.random() - 0.5) * 0.26, 0.78, (Math.random() - 0.5) * 0.26, 0.88, -0.45, 1.1);
      }
    } else if (pKey === 'w_k' || pKey === 'b_k') {
      // 👑 Ash / Cynthia champion aura sparkle!
      for (let i = 0; i < 2; i++) {
        addMote(pKey === 'w_k' ? 0xffd166 : 0xc084fc, (Math.random() - 0.5) * 0.36, 1.15, (Math.random() - 0.5) * 0.36, (Math.random() - 0.5) * 0.22, 0.50, (Math.random() - 0.5) * 0.22, 0.80, -0.25, 0.95);
      }
    }
  }

  function spawnWaterSplash(x, z, heavy = true) {
    if (!fxGroup) return;
    // Double expanding translucent cyan & foam-white water ripple rings!
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.31, 28),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0x38bdf8 : 0xe0f2fe,
          transparent: true,
          opacity: heavy ? 0.92 : 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, tileBaseTopY + 0.032 + i * 0.012, z);
      fxGroup.add(ring);
      activeFxRings.push({
        mesh: ring,
        age: -i * 0.07,
        life: heavy ? 0.62 : 0.48,
        startScale: 0.42,
        endScale: (heavy ? 2.85 : 2.15) + i * 0.35,
        startOpacity: heavy ? 0.92 : 0.78,
      });
    }

    // Arcing 3D water-splash fountain droplets spraying up & outward!
    const count = heavy ? 16 : 10;
    const dropGeo = sharedGeos.waterDrop || new THREE.SphereGeometry(0.082, 8, 8);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.32;
      const spd = (heavy ? 1.55 : 1.15) + Math.random() * 1.35;
      const col = i % 3 === 0 ? 0xe0f2fe : i % 3 === 1 ? 0x38bdf8 : 0x0ea5e9;
      const m = new THREE.Mesh(
        dropGeo,
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.92 })
      );
      m.position.set(x + Math.cos(ang) * 0.14, tileBaseTopY + 0.16, z + Math.sin(ang) * 0.14);
      const bScale = (heavy ? 1.05 : 0.85) + Math.random() * 0.45;
      m.scale.setScalar(bScale);
      fxGroup.add(m);
      activeFxParticles.push({
        mesh: m,
        sharedGeo: !!sharedGeos.waterDrop,
        baseScale: bScale,
        vx: Math.cos(ang) * spd,
        vy: (heavy ? 3.2 : 2.35) + Math.random() * 1.9,
        vz: Math.sin(ang) * spd,
        gravity: 11.2,
        rotSpd: 4,
        age: 0,
        life: 0.52 + Math.random() * 0.24,
      });
    }
  }

  function spawnQuickAttackFlash(fromW, toW) {
    if (!fxGroup) return;
    const start = new THREE.Vector3(fromW.x, tileBaseTopY + 0.48, fromW.z);
    const end = new THREE.Vector3(toW.x, tileBaseTopY + 0.48, toW.z);
    const flashGroup = new THREE.Group();

    // 1. Blazing white-gold central electric speed streak + 2 jagged zigzag Quick Attack arcs!
    const coreCurve = new THREE.LineCurve3(start, end);
    const coreTube = new THREE.Mesh(
      new THREE.TubeGeometry(coreCurve, 12, 0.075, 6, false),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
    );
    flashGroup.add(coreTube);

    for (let b = 0; b < 2; b++) {
      const pts = [];
      const segs = 10;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const pt = new THREE.Vector3().lerpVectors(start, end, u);
        if (i > 0 && i < segs) {
          const sign = i % 2 === 0 ? 1 : -1;
          const amp = (b === 0 ? 0.24 : 0.34) * Math.sin(u * Math.PI);
          pt.x += sign * amp * (b === 0 ? 0.8 : -0.7);
          pt.y += (Math.random() - 0.35) * 0.28 + Math.sin(u * Math.PI) * 0.14;
          pt.z += sign * amp * (b === 0 ? -0.6 : 0.8);
        }
        pts.push(pt);
      }
      const bolt = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, b === 0 ? 0.056 : 0.036, 6, false),
        new THREE.MeshBasicMaterial({ color: b === 0 ? 0xffd166 : 0x7dd3fc, transparent: true, opacity: 0.96 })
      );
      flashGroup.add(bolt);
    }

    // 2. Three glowing golden anime speed-afterimages (电光残影) along the dash!
    for (let k = 1; k <= 3; k++) {
      const u = k * 0.24;
      const ghost = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 10),
        new THREE.MeshBasicMaterial({ color: k === 3 ? 0xfff59d : 0xffd166, transparent: true, opacity: 0.42 + k * 0.12 })
      );
      ghost.position.lerpVectors(start, end, u);
      ghost.scale.set(0.85, 1.15, 1.35);
      ghost.lookAt(end);
      flashGroup.add(ghost);
    }

    fxGroup.add(flashGroup);
    activeSkillAttacks.push({ kind: 'beam', mesh: flashGroup, age: 0, life: 0.58 });

    // 3. Departure electric charge shock-ring + burst sparks along the path!
    spawnLandingDust(fromW.x, fromW.z, 0xffd166);
    for (let i = 0; i < 8; i++) {
      const u = (i + 0.5) / 8;
      const sx = fromW.x + (toW.x - fromW.x) * u;
      const sz = fromW.z + (toW.z - fromW.z) * u;
      spawnTrailSpark(sx, tileBaseTopY + 0.45, sz, i % 2 === 0 ? 0xffffff : 0xffd166, 0.095, 1.35);
    }
  }

  function createVineGrappleGroup(toW) {
    const group = new THREE.Group();
    const vineGeo = sharedGeos.vineSeg || new THREE.CylinderGeometry(0.036, 0.044, 1.0, 7);
    const matL = new THREE.MeshBasicMaterial({ color: 0x16a34a, transparent: true, opacity: 0.96 });
    const matR = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.96 });
    const tipGeo = new THREE.ConeGeometry(0.085, 0.21, 6);
    const tipMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.98 });

    const vineL = new THREE.Mesh(vineGeo, matL);
    const vineR = new THREE.Mesh(vineGeo, matR);
    const tipL = new THREE.Mesh(tipGeo, tipMat);
    const tipR = new THREE.Mesh(tipGeo, tipMat);

    // Emerald grapple anchor target ring on the destination tile!
    const anchorRing = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.38, 24),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
    );
    anchorRing.rotation.x = -Math.PI / 2;
    anchorRing.position.set(toW.x, tileBaseTopY + 0.038, toW.z);
    anchorRing.visible = false;

    group.add(vineL, vineR, tipL, tipR, anchorRing);
    fxGroup.add(group);
    return {
      group,
      vineL,
      vineR,
      tipL,
      tipR,
      anchorRing,
      latched: false,
      sharedVineGeo: !!sharedGeos.vineSeg,
    };
  }

  function updateSingleVineMesh(vineMesh, tipMesh, x1, y1, z1, x2, y2, z2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.04) {
      vineMesh.visible = false;
      tipMesh.visible = false;
      return;
    }
    vineMesh.visible = true;
    tipMesh.visible = true;
    vineMesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
    vineMesh.scale.set(1, len, 1);
    const dir = new THREE.Vector3(dx / len, dy / len, dz / len);
    vineMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    tipMesh.position.set(x2, y2, z2);
    tipMesh.quaternion.copy(vineMesh.quaternion);
  }

  function disposeVineGrapple(vg) {
    if (!vg) return;
    fxGroup.remove(vg.group);
    if (!vg.sharedVineGeo) {
      vg.vineL.geometry.dispose();
      vg.vineR.geometry.dispose();
    }
    vg.vineL.material.dispose();
    vg.vineR.material.dispose();
    vg.tipL.geometry.dispose();
    vg.tipL.material.dispose();
    vg.anchorRing.geometry.dispose();
    vg.anchorRing.material.dispose();
  }

  function spawnTrailSpark(x, y, z, colorHex, size = 0.085, vy = 1.2) {
    const m = new THREE.Mesh(
      new THREE.OctahedronGeometry(size, 0),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 })
    );
    m.position.set(x + (Math.random() - 0.5) * 0.25, y, z + (Math.random() - 0.5) * 0.25);
    fxGroup.add(m);
    activeFxParticles.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 0.9,
      vy: vy + Math.random() * 0.8,
      vz: (Math.random() - 0.5) * 0.9,
      rotSpd: (Math.random() - 0.5) * 8,
      age: 0,
      life: 0.42 + Math.random() * 0.2,
    });
  }

  function spawnImpactExplosion(x, z, colorHexInput, heavy = true) {
    const colorHex = new THREE.Color(colorHexInput || '#ffd166');
    if (fxLight) {
      fxLight.color.copy(colorHex);
      fxLight.position.set(x, tileBaseTopY + 1.4, z);
      fxLightIntensity = heavy ? 4.2 : 3.2;
    }
    if (heavy) {
      cameraShake = Math.max(cameraShake, 0.24);
    }

    // Double expanding elemental shockwave rings
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.22, 0.38, 32),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? colorHex : 0xffffff,
          transparent: true,
          opacity: 0.96,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, tileBaseTopY + 0.05 + i * 0.04, z);
      fxGroup.add(ring);
      activeFxRings.push({
        mesh: ring,
        age: -i * 0.08,
        life: 0.72,
        startScale: 0.35,
        endScale: (heavy ? 3.5 : 2.8) + i * 0.5,
        startOpacity: 0.96,
      });
    }

    // 32 3D Elemental Impact Sparks exploding outward!
    const count = heavy ? 32 : 20;
    const sparkGeo = new THREE.OctahedronGeometry(0.115, 0);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 4 === 0 ? 0xffffff : colorHex,
        transparent: true,
        opacity: 1,
      });
      const m = new THREE.Mesh(sparkGeo, mat);
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = 1.8 + Math.random() * 3.2;
      m.position.set(x, tileBaseTopY + 0.45 + Math.random() * 0.35, z);
      m.scale.setScalar(0.65 + Math.random() * 1.0);
      fxGroup.add(m);
      activeFxParticles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 3.0 + Math.random() * 3.4,
        vz: Math.sin(ang) * spd,
        rotSpd: (Math.random() - 0.5) * 12,
        age: 0,
        life: 0.65 + Math.random() * 0.35,
      });
    }
  }

  /**
   * Spawns a signature 3D Pokémon Skill Attack from attacker (fromW) -> victim (toW)
   * with dramatic impact flash, hit-shake, and per-species elemental projectiles/beams!
   */
  function spawnSignatureSkillAttack(fromW, toW, pieceKey, colorHexInput) {
    const colorObj = new THREE.Color(colorHexInput || '#ffd166');
    const start = new THREE.Vector3(fromW.x, tileBaseTopY + 0.68, fromW.z);
    const end = new THREE.Vector3(toW.x, tileBaseTopY + 0.62, toW.z);

    if (pieceKey === 'w_q') {
      // ⚡ PIKACHU THUNDERBOLT: Jagged 3D zigzag lightning bolts from Pikachu + sky thunder strike!
      const boltGroup = new THREE.Group();
      for (let b = 0; b < 3; b++) {
        const pts = [];
        const segs = 9;
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const p = new THREE.Vector3().lerpVectors(start, end, u);
          if (i > 0 && i < segs) {
            p.x += (Math.random() - 0.5) * 0.45;
            p.y += Math.sin(u * Math.PI) * 0.45 + (Math.random() - 0.5) * 0.35;
            p.z += (Math.random() - 0.5) * 0.45;
          }
          pts.push(p);
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const m = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 18, b === 0 ? 0.065 : 0.038, 6, false),
          new THREE.MeshBasicMaterial({ color: b === 0 ? 0xffffff : 0xffd166, transparent: true, opacity: 0.96 })
        );
        boltGroup.add(m);
      }
      // Vertical sky thunder strike crashing straight onto victim!
      const skyPts = [];
      for (let i = 0; i <= 7; i++) {
        const u = i / 7;
        skyPts.push(new THREE.Vector3(
          toW.x + (i > 0 && i < 7 ? (Math.random() - 0.5) * 0.38 : 0),
          tileBaseTopY + 4.8 * (1 - u) + 0.15,
          toW.z + (i > 0 && i < 7 ? (Math.random() - 0.5) * 0.38 : 0)
        ));
      }
      const skyBolt = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(skyPts), 14, 0.085, 6, false),
        new THREE.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.95 })
      );
      boltGroup.add(skyBolt);
      fxGroup.add(boltGroup);
      activeSkillAttacks.push({ kind: 'beam', mesh: boltGroup, age: 0, life: 0.46 });
    } else if (pieceKey === 'w_r') {
      // 🔥 CHARMANDER FLAMETHROWER: 5 roaring expanding 3D fireballs blasting straight at the target!
      for (let i = 0; i < 5; i++) {
        const ball = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.16 + i * 0.02, 1),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff5a1f : 0xffbe0b, transparent: true, opacity: 0.95 })
        );
        ball.position.copy(start);
        fxGroup.add(ball);
        activeSkillAttacks.push({
          kind: 'proj', mesh: ball, start: start.clone(), end: end.clone(),
          arcH: 0.18, spin: 12, grow: true, age: -i * 0.045, life: 0.28,
        });
      }
    } else if (pieceKey === 'w_n') {
      // 💧 GRENINJA GIANT ASH-GRENINJA WATER SHURIKEN: Gleaming 4-blade cyan-white spinning shuriken + water ring!
      const star = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.96 });
      const edgeMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.62, 4), mat);
        blade.rotation.z = (i * Math.PI) / 2;
        blade.position.set(Math.sin((-i * Math.PI) / 2) * 0.28, Math.cos((-i * Math.PI) / 2) * 0.28, 0);
        star.add(blade);
      }
      const aura = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 24), edgeMat);
      star.add(aura);
      star.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), coreMat));
      star.rotation.x = Math.PI / 2;
      star.position.copy(start);
      fxGroup.add(star);
      activeSkillAttacks.push({
        kind: 'proj', mesh: star, start: start.clone(), end: end.clone(),
        arcH: 0.30, spin: 28, grow: false, trailColor: 0x38bdf8, age: 0, life: 0.46,
      });
    } else if (pieceKey === 'w_b') {
      // 🌿 BULBASAUR VINE WHIP: Twin glowing emerald 3D vine lashes!
      const vineGroup = new THREE.Group();
      for (const side of [-1, 1]) {
        const mid = new THREE.Vector3().lerpVectors(start, end, 0.5);
        mid.y += 0.55;
        mid.x += side * 0.45;
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 18, 0.055, 6, false),
          new THREE.MeshBasicMaterial({ color: side > 0 ? 0x34d399 : 0x86efac, transparent: true, opacity: 0.94 })
        );
        vineGroup.add(tube);
      }
      fxGroup.add(vineGroup);
      activeSkillAttacks.push({ kind: 'beam', mesh: vineGroup, age: 0, life: 0.42 });
    } else if (pieceKey === 'w_k') {
      // 🔴 ASH POKÉBALL THROW: High-arc spinning 3D Pokéball tossed onto the target!
      const ball = new THREE.Group();
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.25 }));
      const bot = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }));
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 8, 18), new THREE.MeshBasicMaterial({ color: 0x1a1a1a }));
      belt.rotation.x = Math.PI / 2;
      ball.add(top, bot, belt);
      ball.position.copy(start);
      fxGroup.add(ball);
      activeSkillAttacks.push({
        kind: 'proj', mesh: ball, start: start.clone(), end: end.clone(),
        arcH: 1.55, spin: 16, grow: false, age: 0, life: 0.35,
      });
    } else if (pieceKey === 'b_n' || pieceKey === 'b_r') {
      // 👻 MIMIKYU SHADOW CLAW / 🦈 GARCHOMP DRAGON CLAW: 3 glowing 3D claw slash arcs ripping across the victim!
      const clawGroup = new THREE.Group();
      clawGroup.position.set(toW.x, tileBaseTopY + 0.65, toW.z);
      const c1 = pieceKey === 'b_n' ? 0x9333ea : 0x3b82f6;
      const c2 = pieceKey === 'b_n' ? 0xe879f9 : 0x67e8f9;
      for (let i = -1; i <= 1; i++) {
        const slash = new THREE.Mesh(
          new THREE.TorusGeometry(0.55, 0.048, 8, 20, Math.PI * 0.72),
          new THREE.MeshBasicMaterial({ color: i === 0 ? c2 : c1, transparent: true, opacity: 0.96 })
        );
        slash.position.set(i * 0.16, 0, i * 0.10);
        slash.rotation.set(0.45, Math.atan2(toW.x - fromW.x, toW.z - fromW.z), -0.75);
        clawGroup.add(slash);
      }
      fxGroup.add(clawGroup);
      activeSkillAttacks.push({ kind: 'slash', mesh: clawGroup, age: 0, life: 0.44 });
    } else if (pieceKey === 'b_q') {
      // 💖 MEW PSYCHIC: 4 pulsing pink psychic energy rings streaming into the target!
      for (let i = 0; i < 4; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.24 + i * 0.05, 0.036, 8, 24),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf472b6 : 0xfbcfe8, transparent: true, opacity: 0.92 })
        );
        ring.position.copy(start);
        ring.lookAt(end);
        fxGroup.add(ring);
        activeSkillAttacks.push({
          kind: 'proj', mesh: ring, start: start.clone(), end: end.clone(),
          arcH: 0.12, spin: 0, grow: true, age: -i * 0.05, life: 0.28,
        });
      }
    } else {
      // ✨ EEVEE SWIFT / PSYDUCK WATER GUN / WOBBUFFET / CYNTHIA: Blazing elemental comet orbs!
      for (let i = 0; i < 3; i++) {
        const orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.18, 0),
          new THREE.MeshBasicMaterial({ color: i === 0 ? 0xffffff : colorObj, transparent: true, opacity: 0.95 })
        );
        orb.position.copy(start);
        fxGroup.add(orb);
        activeSkillAttacks.push({
          kind: 'proj', mesh: orb, start: start.clone(), end: end.clone(),
          arcH: 0.35, spin: 14, grow: false, age: -i * 0.05, life: 0.28,
        });
      }
    }
  }

  function playCaptureFX(move, skill) {
    if (!initialized || !move || !move.to) return;
    const key = move.from && move.to ? `${move.from.r},${move.from.c}->${move.to.r},${move.to.c}` : null;
    // Trigger attacker's native GLB attack clip if it has one (e.g., Pikachu Impactrueno / Bulbasaur fight!)
    const attackerEntry = activePieces.get(`${move.to.r},${move.to.c}`);
    if (attackerEntry && attackerEntry.animations && attackerEntry.animations.length > 0) {
      const actClip = pickActionClip(attackerEntry.animations);
      if (actClip && attackerEntry.modelRoot) {
        if (!attackerEntry.mixer) {
          const normGroup = attackerEntry.modelRoot.children[0];
          const orientGroup = normGroup && normGroup.children[0];
          const targetObj = (orientGroup && orientGroup.children[0]) || attackerEntry.modelRoot;
          attackerEntry.mixer = new THREE.AnimationMixer(targetObj);
        }
        const act = attackerEntry.mixer.clipAction(actClip);
        act.reset();
        act.setLoop(THREE.LoopOnce, 1);
        act.clampWhenFinished = false;
        act.play();
      }
    }

    // If render() already launched the full 3-beat skill combat choreography for this exact move, don't duplicate!
    if (key && key === lastCombatMoveKey) return;
    const pos = rcToWorld(move.to.r, move.to.c);
    spawnImpactExplosion(pos.x, pos.z, (skill && skill.color) || '#ffd166', true);
  }

  function rebuildHoverPath(fromSq, toSq, isCapture) {
    const key = fromSq && toSq ? `${fromSq.r},${fromSq.c}->${toSq.r},${toSq.c}:${isCapture}` : '';
    if (key === lastHoverPathKey) return;
    lastHoverPathKey = key;
    clearGroup(hoverPathGroup);
    if (!fromSq || !toSq) return;

    // Build iconic Fire Emblem glowing tactical step-path from selected unit to hovered legal tile!
    const waypoints = [];
    const dr = toSq.r - fromSq.r;
    const dc = toSq.c - fromSq.c;
    const isKnightJump = (Math.abs(dr) === 2 && Math.abs(dc) === 1) || (Math.abs(dr) === 1 && Math.abs(dc) === 2);

    if (isKnightJump) {
      // L-shaped tactical bend for Knight!
      const p0 = rcToWorld(fromSq.r, fromSq.c);
      const midR = Math.abs(dr) === 2 ? toSq.r : fromSq.r;
      const midC = Math.abs(dr) === 2 ? fromSq.c : toSq.c;
      const p1 = rcToWorld(midR, midC);
      const p2 = rcToWorld(toSq.r, toSq.c);
      waypoints.push(
        new THREE.Vector3(p0.x, tileBaseTopY + 0.14, p0.z),
        new THREE.Vector3(p1.x, tileBaseTopY + 0.18, p1.z),
        new THREE.Vector3(p2.x, tileBaseTopY + 0.14, p2.z)
      );
    } else {
      const steps = Math.max(Math.abs(dr), Math.abs(dc), 1);
      for (let i = 0; i <= steps; i++) {
        const rr = fromSq.r + (dr * i) / steps;
        const cc = fromSq.c + (dc * i) / steps;
        const pw = rcToWorld(rr, cc);
        waypoints.push(new THREE.Vector3(pw.x, tileBaseTopY + 0.12, pw.z));
      }
    }

    // High-contrast Fire Emblem Golden Tactical Path (or Crimson for Attack!)
    const colorHex = isCapture ? 0xff2a55 : 0xffb703;
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      transparent: true,
      opacity: 0.94,
    });

    if (waypoints.length >= 2) {
      const curve = new THREE.CatmullRomCurve3(waypoints, false, 'catmullrom', 0.15);
      const shaft = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.065, 8, false), mat);
      hoverPathGroup.add(shaft);

      const tipPt = curve.getPoint(0.96);
      const tan = curve.getTangent(0.96).normalize();
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 12), mat);
      head.position.copy(tipPt);
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
      hoverPathGroup.add(head);
    }
  }

  function triggerTileImpactBounce(r, c, impulse = -1.15) {
    if (tileEntries[r] && tileEntries[r][c]) {
      tileEntries[r][c].velY = impulse;
    }
  }

  // ==================== STATE SYNC & MOVE ANIMATION ====================
  function render(snap) {
    if (!initialized || !snap || !snap.board) return;
    applyBoardFlip(!!snap.flipped);
    lastSnapshot = snap;

    // 1. Update all 64 Fire Emblem 3D Tactical Tile Overlays & Glowing Rim Borders!
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const key = `${r},${c}`;
        const te = tileEntries[r][c];
        let color = null;
        let borderColor = null;
        let opacity = 0;
        let pulse = false;
        let isLegal = false;
        let isSelected = false;

        if (snap.fenceSet && snap.fenceSet.has(key)) {
          color = 0xffc107; borderColor = 0xffd166; opacity = 0.34;
        }
        if (
          snap.lastMove &&
          ((snap.lastMove.from.r === r && snap.lastMove.from.c === c) ||
            (snap.lastMove.to.r === r && snap.lastMove.to.c === c))
        ) {
          if (snap.lastMove.isOpponent) {
            color = 0xff6b9d; borderColor = 0xffb3cc; opacity = 0.50;
          } else {
            color = 0xffe066; borderColor = 0xffb703; opacity = 0.44;
          }
        }
        if (snap.enemyRangeSet && snap.enemyRangeSet.has(key)) {
          // Fire Emblem Purple Danger Zone!
          color = 0x9d4edd; borderColor = 0xd8b4fe; opacity = 0.52;
        }
        if (snap.legalEmptySet && snap.legalEmptySet.has(key)) {
          // Iconic Vivid Fire Emblem Tactical Blue Move Range Tile!
          color = 0x0ea5e9; borderColor = 0x38bdf8; opacity = 0.64; isLegal = true;
        }
        if (snap.legalCapSet && snap.legalCapSet.has(key)) {
          // Iconic Vivid Fire Emblem Crimson Attack Range Tile!
          color = 0xff2a55; borderColor = 0xff758f; opacity = 0.68; pulse = true; isLegal = true;
        }
        if (snap.escapeSet && snap.escapeSet.has(key)) {
          color = 0x3b9ae1; borderColor = 0x93c5fd; opacity = 0.60; pulse = true;
        }
        if (snap.dangerSet && snap.dangerSet.has(key)) {
          color = 0xff3b5c; borderColor = 0xff758f; opacity = 0.58; pulse = true;
        }
        if (snap.hintFromKey === key) {
          color = 0xffb703; borderColor = 0xfff3b0; opacity = 0.70; pulse = true;
        }
        if (snap.hintToKey === key) {
          color = 0x2ec483; borderColor = 0xa7f3d0; opacity = 0.66; pulse = true;
        }
        if (snap.selectedSq && snap.selectedSq.r === r && snap.selectedSq.c === c) {
          color = 0xffd13b; borderColor = 0xffffff; opacity = 0.72; pulse = false; isSelected = true;
        }

        te.isLegal = isLegal;
        te.isSelected = isSelected;

        if (color !== null) {
          te.overlay.visible = true;
          te.overlay.material.color.setHex(color);
          te.overlay.material.opacity = opacity;
          te.baseOpacity = opacity;
          te.pulse = pulse;
          te.borderMesh.visible = true;
          te.borderMesh.material.color.setHex(borderColor || color);
        } else {
          te.overlay.visible = false;
          te.borderMesh.visible = false;
          te.pulse = false;
        }
      }
    }

    if (!snap.selectedSq) {
      rebuildHoverPath(null, null, false);
    }

    // Clear leftover colorful skill/idle particles immediately when switching piece theme
    if (lastRenderedTheme !== snap.theme) {
      lastRenderedTheme = snap.theme;
      clearGroup(fxGroup);
      activeFxParticles.length = 0;
      activeSkillAttacks.length = 0;
      activeShadowPools.length = 0;
    }

    // 2. Detect new move for signature 3D movement animation & 3-Beat Capture Skill Combat!
    const moveKey = snap.lastMove
      ? `${snap.lastMove.from.r},${snap.lastMove.from.c}->${snap.lastMove.to.r},${snap.lastMove.to.c}`
      : null;
    const isNewMove = moveKey && moveKey !== lastRenderedMoveKey && snap.landedSq;
    const moveFromKey = isNewMove ? `${snap.lastMove.from.r},${snap.lastMove.from.c}` : null;
    const moveToKey = isNewMove ? `${snap.lastMove.to.r},${snap.lastMove.to.c}` : null;
    lastRenderedMoveKey = moveKey;

    let isCaptureCombat = false;
    if (isNewMove && activePieces.has(moveToKey)) {
      const victim = activePieces.get(moveToKey);
      const newOcc = snap.board[snap.lastMove.to.r][snap.lastMove.to.c];
      if (newOcc && victim.color !== newOcc.color) {
        activePieces.delete(moveToKey);
        const fromW = rcToWorld(snap.lastMove.from.r, snap.lastMove.from.c);
        const toW = rcToWorld(snap.lastMove.to.r, snap.lastMove.to.c);
        const dirX = (toW.x - fromW.x) || (Math.random() - 0.5);
        const dirZ = (toW.z - fromW.z) || (victim.color === 'b' ? -1 : 1);
        const len = Math.hypot(dirX, dirZ) || 1;
        const skillColor = (snap.lastMove && snap.lastMove.skillColor) || '#ffd166';
        const attackerKey = `${newOcc.color}_${newOcc.type}`;

        if (!snap.isReviewing && snap.theme === 'pokemon') {
          // 3-BEAT CINEMATIC SKILL COMBAT:
          // Beat 1: Attacker fires 3D signature skill at victim (Greninja throws giant spinning Water Shuriken for 480ms!)
          // Beat 2: Impact hit-shake + elemental explosion (+ water splash for Greninja!) + victim KO launch!
          // Beat 3: AFTER hitting enemy, attacker leaps/dashes into the conquered square!
          isCaptureCombat = true;
          lastCombatMoveKey = moveKey;
          const impactDelaySec = attackerKey === 'w_n' ? 0.48 : 0.34;
          spawnSignatureSkillAttack(fromW, toW, attackerKey, skillColor);
          activeKnockedPieces.push({
            group: victim.group,
            baseX: toW.x,
            baseZ: toW.z,
            toR: snap.lastMove.to.r,
            toC: snap.lastMove.to.c,
            attackerKey,
            skillColor,
            impacted: false,
            vx: (dirX / len) * 4.4,
            vy: 5.5,
            vz: (dirZ / len) * 4.4,
            age: -impactDelaySec,
            life: 0.58,
          });
        } else {
          activeKnockedPieces.push({
            group: victim.group,
            impacted: true,
            vx: (dirX / len) * 3.4,
            vy: 4.2,
            vz: (dirZ / len) * 3.4,
            age: 0,
            life: 0.55,
          });
        }
      }
    }

    // 3. Reconcile activePieces against snap.board
    const nextPieces = new Map();
    const now = performance.now();

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = snap.board[r][c];
        if (!piece) continue;
        const key = `${r},${c}`;
        let entry = null;

        if (isNewMove && key === moveToKey && activePieces.has(moveFromKey)) {
          const prev = activePieces.get(moveFromKey);
          if (prev.color === piece.color && prev.type === piece.type && prev.theme === snap.theme) {
            entry = prev;
            activePieces.delete(moveFromKey);
            const fromW = rcToWorld(snap.lastMove.from.r, snap.lastMove.from.c);
            const toW = rcToWorld(r, c);
            entry.r = r;
            entry.c = c;
            entry.baseYaw = computeBaseYaw(piece.color, c);
            entry.hitMesh.userData.sq = { r, c };
            // Signature Per-Pokémon 3D Movement Animation!
            const moveYaw = Math.atan2(toW.x - fromW.x, toW.z - fromW.z);
            const isOppMove = !!(snap.lastMove && snap.lastMove.isOpponent);
            const isReview = !!snap.isReviewing;
            const style = snap.theme === 'pokemon' ? `${piece.color}_${piece.type}` : 'classic';
            // For Greninja capture: wait 540ms so the Water Shuriken clearly HITS & blasts enemy away BEFORE jumping over!
            const moveDelayMs = isCaptureCombat ? (style === 'w_n' ? 540 : 360) : 0;

            let duration = isReview ? 240 : isOppMove ? 660 : 420;
            if (!isReview) {
              if (style === 'b_n') duration = isOppMove ? 920 : 780;       // Mimikyu Shadow Sneak underground dive!
              else if (style === 'w_n') duration = isOppMove ? 820 : 660;  // Greninja 360° ninja front-flip + water splash!
              else if (style === 'w_b') duration = isOppMove ? 920 : 780;  // Bulbasaur Vine Whip grapple pull!
              else if (style === 'w_q') duration = isOppMove ? 620 : 480;  // Pikachu Quick Attack electric flash dash!
              else if (style === 'b_q') duration = isOppMove ? 740 : 560;  // Mew psychic twirl!
            }

            // Spawn Mimikyu's gliding dark purple Shadow Pool OR Bulbasaur's twin 3D Grapple Vines!
            let shadowPool = null;
            let vineGrapple = null;
            if (style === 'b_n' && !isReview) {
              const poolGroup = new THREE.Group();
              const darkDisc = new THREE.Mesh(
                new THREE.CircleGeometry(0.42, 24),
                new THREE.MeshBasicMaterial({ color: 0x160926, transparent: true, opacity: 0.88, depthWrite: false })
              );
              darkDisc.rotation.x = -Math.PI / 2;
              const auraRing = new THREE.Mesh(
                new THREE.RingGeometry(0.34, 0.50, 24),
                new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
              );
              auraRing.rotation.x = -Math.PI / 2;
              auraRing.position.y = 0.004;
              poolGroup.add(darkDisc, auraRing);
              poolGroup.position.set(fromW.x, tileBaseTopY + 0.03, fromW.z);
              fxGroup.add(poolGroup);
              shadowPool = poolGroup;
              activeShadowPools.push(poolGroup);
            } else if (style === 'w_b' && !isReview) {
              vineGrapple = createVineGrappleGroup(toW);
            }

            entry.anim = {
              fromX: fromW.x,
              fromZ: fromW.z,
              toX: toW.x,
              toZ: toW.z,
              moveYaw,
              style,
              arcH: style === 'w_n' ? 1.95 : style === 'b_q' ? 0.90 : isOppMove ? 0.72 : 0.56,
              startTime: now + moveDelayMs,
              windDuration: moveDelayMs || 340,
              duration,
              landed: false,
              takeoffSplashed: false,
              flashSpawned: false,
              lastSparkAt: 0,
              shadowPool,
              vineGrapple,
            };
          }
        }

        if (!entry && activePieces.has(key)) {
          const existing = activePieces.get(key);
          if (existing.color === piece.color && existing.type === piece.type && existing.theme === snap.theme) {
            entry = existing;
            activePieces.delete(key);
          }
        }

        if (!entry) {
          entry = createPieceEntry(piece.color, piece.type, snap.theme, r, c);
          piecesGroup.add(entry.group);
          if (isNewMove && key === moveToKey) {
            const fromW = rcToWorld(snap.lastMove.from.r, snap.lastMove.from.c);
            const toW = rcToWorld(r, c);
            const moveYaw = Math.atan2(toW.x - fromW.x, toW.z - fromW.z);
            entry.anim = {
              fromX: fromW.x,
              fromZ: fromW.z,
              toX: toW.x,
              toZ: toW.z,
              moveYaw,
              arcH: piece.type === 'n' ? 1.38 : 0.56,
              startTime: now,
              duration: 320,
              landed: false,
            };
          }
        }

        if (snap.wrongSq && snap.wrongSq.r === r && snap.wrongSq.c === c) {
          entry.wobbleEnd = now + 460;
        }

        // Danger Radar floating 3D "!" alert badge
        const isInDanger = snap.dangerSet && snap.dangerSet.has(key);
        if (isInDanger && !entry.dangerSprite) {
          const sp = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: getDangerBadgeTexture(),
              transparent: true,
              depthTest: false,
            })
          );
          sp.position.set(0.28, 1.36, 0);
          sp.scale.set(0.42, 0.42, 1);
          sp.renderOrder = 25;
          entry.group.add(sp);
          entry.dangerSprite = sp;
        } else if (!isInDanger && entry.dangerSprite) {
          entry.group.remove(entry.dangerSprite);
          entry.dangerSprite = null;
        }

        nextPieces.set(key, entry);
      }
    }

    for (const oldEntry of activePieces.values()) {
      if (oldEntry.anim && oldEntry.anim.vineGrapple) disposeVineGrapple(oldEntry.anim.vineGrapple);
      if (oldEntry.anim && oldEntry.anim.shadowPool) fxGroup.remove(oldEntry.anim.shadowPool);
      piecesGroup.remove(oldEntry.group);
    }
    activePieces = nextPieces;

    rebuildIndicators(snap);
    rebuildLastMoveTrail(snap.lastMove);
    rebuildArrows(snap.overlayArrows);
  }

  // ==================== RAYCASTING & 3D DRAGGING ====================
  function updateNDCFromClient(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return false;
    ndc.x = (x / rect.width) * 2 - 1;
    ndc.y = -(y / rect.height) * 2 + 1;
    return true;
  }

  function getSquareFromClientPoint(clientX, clientY, opts = {}) {
    if (!initialized || !renderer || !camera) return null;
    if (!updateNDCFromClient(clientX, clientY)) return null;

    raycaster.setFromCamera(ndc, camera);

    let planeSq = null;
    if (raycaster.ray.intersectPlane(boardPlane, tmpHit)) {
      planeSq = worldToRC(tmpHit.x, tmpHit.z);
    }
    if (opts.planeOnly) return planeSq;

    const hitMeshes = [];
    for (const entry of activePieces.values()) hitMeshes.push(entry.hitMesh);
    const hits = raycaster.intersectObjects(hitMeshes, false);

    if (hits.length > 0) {
      const hitSq = hits[0].object.userData.sq;
      // If a piece is selected and the user taps a glowing legal destination square whose
      // lower edge is overlapped by a tall piece standing in front of it, prefer the legal square!
      if (
        opts.selectedSq &&
        opts.legalTargets &&
        planeSq &&
        (planeSq.r !== hitSq.r || planeSq.c !== hitSq.c)
      ) {
        const isPlaneLegal = opts.legalTargets.some((m) => m.to.r === planeSq.r && m.to.c === planeSq.c);
        const isHitLegal = opts.legalTargets.some((m) => m.to.r === hitSq.r && m.to.c === hitSq.c);
        if (isPlaneLegal && !isHitLegal) return planeSq;
      }
      return { r: hitSq.r, c: hitSq.c };
    }

    return planeSq;
  }

  function updateDrag3D(fromSq, clientX, clientY, legalTargets) {
    if (!initialized || !fromSq) {
      clearDrag3D();
      return;
    }
    dragPieceKey = `${fromSq.r},${fromSq.c}`;

    if (updateNDCFromClient(clientX, clientY)) {
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(dragPlane, tmpHit)) {
        dragWorldPos = {
          x: Math.max(-4.3, Math.min(4.3, tmpHit.x)),
          z: Math.max(-4.3, Math.min(4.3, tmpHit.z)),
        };
      }
      const sq = raycaster.ray.intersectPlane(boardPlane, tmpHit) ? worldToRC(tmpHit.x, tmpHit.z) : null;

      if (sq && legalTargets && legalTargets.some((m) => m.to.r === sq.r && m.to.c === sq.c)) {
        const w = rcToWorld(sq.r, sq.c);
        hoverRingMesh.position.set(w.x, tileBaseTopY + 0.03, w.z);
        hoverRingMesh.visible = true;
        hoverSq = sq;
        const isCap = lastSnapshot && lastSnapshot.legalCapSet && lastSnapshot.legalCapSet.has(`${sq.r},${sq.c}`);
        rebuildHoverPath(fromSq, sq, isCap);
      } else {
        hoverRingMesh.visible = false;
        rebuildHoverPath(null, null, false);
      }
    }
  }

  function clearDrag3D() {
    dragPieceKey = null;
    dragWorldPos = null;
    if (hoverRingMesh) hoverRingMesh.visible = false;
    rebuildHoverPath(null, null, false);
  }

  // ==================== CAMERA CONTROLS ====================
  function updateCameraPosition() {
    if (!camera) return;
    const sinPhi = Math.sin(camCur.phi);
    const x = Math.sin(camCur.theta) * sinPhi * camCur.radius;
    const y = Math.cos(camCur.phi) * camCur.radius;
    const z = Math.cos(camCur.theta) * sinPhi * camCur.radius + camCur.targetZ;

    let sx = 0;
    let sy = 0;
    if (cameraShake > 0.004) {
      sx = (Math.random() - 0.5) * cameraShake;
      sy = (Math.random() - 0.5) * cameraShake;
    }

    camera.position.set(x + sx, y + sy, z);
    camera.lookAt(sx * 0.4, camCur.targetY + sy * 0.4, camCur.targetZ);
  }

  function setCameraPreset(presetName) {
    const p = CAMERA_PRESETS[presetName] || CAMERA_PRESETS['3d'];
    currentPreset = presetName in CAMERA_PRESETS ? presetName : '3d';
    camTarget.theta = p.theta;
    camTarget.phi = p.phi;
    camTarget.radius = p.radius;
    camTarget.targetY = p.targetY;
    camTarget.targetZ = p.targetZ;
    notifyCameraOffset();
  }

  function resetCamera() {
    setCameraPreset(currentPreset);
  }

  function isCameraRotated() {
    const base = CAMERA_PRESETS[currentPreset] || CAMERA_PRESETS['3d'];
    return Math.abs(camTarget.theta - base.theta) > 0.03 || Math.abs(camTarget.phi - base.phi) > 0.04;
  }

  function notifyCameraOffset() {
    if (typeof onCameraOffsetChange === 'function') {
      onCameraOffsetChange(isCameraRotated());
    }
  }

  function bindCameraOrbitEvents() {
    const dom = renderer.domElement;
    dom.addEventListener('contextmenu', (ev) => ev.preventDefault());

    dom.addEventListener('pointerdown', (ev) => {
      const isSecondary = ev.button === 2 || ev.button === 1;
      let isOutsideGrid = false;
      if (!isSecondary && ev.button === 0) {
        const sq = getSquareFromClientPoint(ev.clientX, ev.clientY);
        isOutsideGrid = !sq;
      }
      if (isSecondary || isOutsideGrid) {
        ev.preventDefault();
        orbitDrag = {
          pointerId: ev.pointerId,
          startX: ev.clientX,
          startY: ev.clientY,
          startTheta: camTarget.theta,
          startPhi: camTarget.phi,
        };
      }
    });

    window.addEventListener('pointermove', (ev) => {
      if (!orbitDrag || ev.pointerId !== orbitDrag.pointerId) return;
      const dx = ev.clientX - orbitDrag.startX;
      const dy = ev.clientY - orbitDrag.startY;
      camTarget.theta = Math.max(-1.05, Math.min(1.05, orbitDrag.startTheta - dx * 0.0058));
      camTarget.phi = Math.max(0.24, Math.min(1.05, orbitDrag.startPhi - dy * 0.0046));
      notifyCameraOffset();
    });

    const endOrbit = (ev) => {
      if (orbitDrag && ev.pointerId === orbitDrag.pointerId) orbitDrag = null;
    };
    window.addEventListener('pointerup', endOrbit);
    window.addEventListener('pointercancel', endOrbit);

    dom.addEventListener('dblclick', (ev) => {
      const sq = getSquareFromClientPoint(ev.clientX, ev.clientY);
      if (!sq) resetCamera();
    });

    // Fire Emblem live tactical hover cursor & movement path preview on pointer hover!
    dom.addEventListener('pointermove', (ev) => {
      if (orbitDrag || dragPieceKey || ev.pointerType === 'touch') return;
      const sq = getSquareFromClientPoint(ev.clientX, ev.clientY, { planeOnly: true });
      hoverSq = sq;

      if (sq && lastSnapshot && lastSnapshot.selectedSq) {
        const k = `${sq.r},${sq.c}`;
        const isEmptyLegal = lastSnapshot.legalEmptySet && lastSnapshot.legalEmptySet.has(k);
        const isCapLegal = lastSnapshot.legalCapSet && lastSnapshot.legalCapSet.has(k);
        if (isEmptyLegal || isCapLegal) {
          rebuildHoverPath(lastSnapshot.selectedSq, sq, isCapLegal);
          return;
        }
      }
      rebuildHoverPath(null, null, false);
    });

    dom.addEventListener('pointerleave', () => {
      hoverSq = null;
      rebuildHoverPath(null, null, false);
    });
  }

  // Shortest-angle angular lerp helper
  function lerpAngle(a, b, t) {
    let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  // ==================== ANIMATION LOOP ====================
  let lastFrameTime = 0;

  function tick(now) {
    if (!isVisible || !initialized) {
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(tick);

    const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 0.016;
    lastFrameTime = now;
    const t = now * 0.001;

    // 1. Camera smooth interpolation
    const lerp = 1 - Math.exp(-8 * dt);
    camCur.theta += (camTarget.theta - camCur.theta) * lerp;
    camCur.phi += (camTarget.phi - camCur.phi) * lerp;
    camCur.radius += (camTarget.radius - camCur.radius) * lerp;
    camCur.targetY += (camTarget.targetY - camCur.targetY) * lerp;
    camCur.targetZ += (camTarget.targetZ - camCur.targetZ) * lerp;
    updateCameraPosition();

    // 2. Fire Emblem Individual 3D Tile Spring Elevation + Tactical Glow Pulse!
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const te = tileEntries[r][c];
        const isHovered = hoverSq && hoverSq.r === r && hoverSq.c === c;
        // Individual 3D block rises gently when selected, hovered, or part of legal Fire Emblem move range!
        te.targetY = te.isSelected ? 0.075 : isHovered ? 0.055 : te.isLegal ? 0.025 : 0;

        // Damped spring physics (feels crisp & tactile like NS2 Fire Emblem tiles!)
        const force = (te.targetY - te.curY) * 140;
        te.velY = (te.velY + force * dt) * Math.exp(-13 * dt);
        te.curY += te.velY * dt;
        te.group.position.y = te.curY;

        if (te.overlay.visible && te.pulse) {
          te.overlay.material.opacity = te.baseOpacity * (0.68 + 0.32 * Math.sin(t * 5.2));
        }
      }
    }

    // 2b. Fire Emblem 4-Corner Glowing Tactical Cursor smoothly glides between hovered / selected squares!
    if (feCursorGroup) {
      const activeSq = hoverSq || (lastSnapshot && lastSnapshot.selectedSq) || null;
      if (activeSq) {
        const w = rcToWorld(activeSq.r, activeSq.c);
        const tileLift = tileEntries[activeSq.r] ? tileEntries[activeSq.r][activeSq.c].curY : 0;
        if (!feCursorPos.initialized) {
          feCursorPos.x = w.x;
          feCursorPos.z = w.z;
          feCursorPos.initialized = true;
        } else {
          const cLerp = 1 - Math.exp(-22 * dt);
          feCursorPos.x += (w.x - feCursorPos.x) * cLerp;
          feCursorPos.z += (w.z - feCursorPos.z) * cLerp;
        }
        feCursorGroup.visible = true;
        feCursorGroup.position.set(feCursorPos.x, tileBaseTopY + tileLift + 0.055 + Math.sin(t * 6.0) * 0.014, feCursorPos.z);
        const cs = 1.0 + Math.sin(t * 6.0) * 0.032;
        feCursorGroup.scale.set(cs, 1, cs);
      } else {
        feCursorGroup.visible = false;
        feCursorPos.initialized = false;
      }
    }

    // 3. Spin selected golden halo
    if (selectedHaloGroup) {
      selectedHaloGroup.rotation.y = t * 1.6;
      const s = 1 + Math.sin(t * 4.5) * 0.05;
      selectedHaloGroup.scale.set(s, 1, s);
    }

    // 4. Animate legal crystals, capture rings & lock badges
    for (const item of pulsingItems) {
      if (item.kind === 'orb') {
        item.mesh.position.y = item.baseY + Math.sin(t * 3.8 + item.phase) * 0.05;
        item.mesh.rotation.y = t * 2.2 + item.phase;
        item.mesh.scale.setScalar(1 + Math.sin(t * 3.8 + item.phase) * 0.08);
      } else if (item.kind === 'capRing') {
        const s = 0.94 + Math.sin(t * 5.5 + item.phase) * 0.08;
        item.mesh.scale.set(s, s, 1);
      } else if (item.kind === 'badge') {
        item.mesh.position.y = item.baseY + Math.sin(t * 4.5 + item.phase) * 0.05;
      }
    }

    // 5. Update every 3D Pokémon / Trainer / Classic piece
    const selKey = lastSnapshot && lastSnapshot.selectedSq
      ? `${lastSnapshot.selectedSq.r},${lastSnapshot.selectedSq.c}`
      : null;

    // 🦆 Global Single-Psyduck "?" Coordinator: ONLY ONE Psyduck on the entire board shows "?" + tilts its head at a time!
    const selEntry = selKey ? activePieces.get(selKey) : null;
    if (selEntry && selEntry.theme === 'pokemon' && selEntry.color === 'b' && selEntry.type === 'p' && !selEntry.anim) {
      if (psyduckConfusedKey !== selKey) {
        psyduckConfusedKey = selKey;
        psyduckLastKey = selKey;
        psyduckConfusedStart = now;
        psyduckConfusedEnd = now + 2600;
        psyduckTiltDir = Math.random() < 0.5 ? 1 : -1;
      }
    } else {
      if (psyduckConfusedKey) {
        const curDuck = activePieces.get(psyduckConfusedKey);
        if (!curDuck || curDuck.anim || curDuck.color !== 'b' || curDuck.type !== 'p' || now >= psyduckConfusedEnd) {
          psyduckConfusedKey = null;
          psyduckNextPickAt = now + 1600 + Math.random() * 1800;
        }
      }
      if (!psyduckConfusedKey && now >= psyduckNextPickAt) {
        const ducks = [];
        for (const [k, e] of activePieces.entries()) {
          if (e.theme === 'pokemon' && !e.isPlaceholder && !e.anim && e.color === 'b' && e.type === 'p') {
            ducks.push(k);
          }
        }
        if (ducks.length > 0) {
          const pool = ducks.length > 1 ? ducks.filter((k) => k !== psyduckLastKey) : ducks;
          psyduckConfusedKey = pool[Math.floor(Math.random() * pool.length)];
          psyduckLastKey = psyduckConfusedKey;
          psyduckConfusedStart = now;
          psyduckConfusedEnd = now + 2400;
          psyduckTiltDir = Math.random() < 0.5 ? 1 : -1;
        }
      }
    }

    for (const [key, entry] of activePieces.entries()) {
      // Advance real GLB skeletal animations!
      if (entry.mixer) entry.mixer.update(dt);

      const baseW = rcToWorld(entry.r, entry.c);
      let desiredYaw = entry.baseYaw;

      if (dragPieceKey === key && dragWorldPos) {
        entry.group.position.x += (dragWorldPos.x - entry.group.position.x) * Math.min(1, 22 * dt);
        entry.group.position.z += (dragWorldPos.z - entry.group.position.z) * Math.min(1, 22 * dt);
        entry.group.position.y += (tileBaseTopY + 0.62 - entry.group.position.y) * Math.min(1, 18 * dt);
        desiredYaw = entry.baseYaw; // Stay facing forward toward the battlefield while carried!
      } else if (entry.anim) {
        const a = entry.anim;
        const elapsed = now - a.startTime;
        desiredYaw = a.moveYaw;

        if (elapsed < 0) {
          // Capture Combat Wind-Up Beat: stand ready on FROM square throwing skill / charging!
          const windP = Math.max(0, 1 + elapsed / (a.windDuration || 340)); // 0 -> 1
          entry.group.position.set(a.fromX, tileBaseTopY + Math.sin(windP * Math.PI) * 0.16, a.fromZ);
          if (entry.modelRoot) {
            entry.modelRoot.scale.set(1 + windP * 0.09, 1 - windP * 0.05, 1 + windP * 0.09);
            if (a.style === 'w_n') {
              // Greninja cool ninja shuriken-throw forward follow-through lean!
              entry.modelRoot.rotation.x = Math.sin(windP * Math.PI) * 0.28;
            }
          }
          if (a.vineGrapple) a.vineGrapple.group.visible = false;
        } else {
          const p = Math.min(1, elapsed / a.duration);
          const ease = 1 - Math.pow(1 - p, 3);
          const curX = a.fromX + (a.toX - a.fromX) * ease;
          const curZ = a.fromZ + (a.toZ - a.fromZ) * ease;

          if (a.style === 'b_n') {
            // 👻 MIMIKYU SHADOW SNEAK: Sink into ground -> glide invisibly as dark purple shadow pool -> burst out!
            if (p < 0.28) {
              const sub = p / 0.28;
              entry.group.position.set(a.fromX, tileBaseTopY - sub * 0.95, a.fromZ);
              if (entry.modelRoot) {
                entry.modelRoot.visible = true;
                entry.modelRoot.scale.set(1 + sub * 0.15, Math.max(0.05, 1 - sub * 0.92), 1 + sub * 0.15);
              }
              if (a.shadowPool) {
                a.shadowPool.position.set(a.fromX, tileBaseTopY + 0.03, a.fromZ);
                a.shadowPool.scale.setScalar(0.3 + sub * 0.9);
                a.shadowPool.rotation.y += dt * 6;
              }
            } else if (p < 0.72) {
              const glide = (p - 0.28) / 0.44;
              const gx = a.fromX + (a.toX - a.fromX) * glide;
              const gz = a.fromZ + (a.toZ - a.fromZ) * glide;
              entry.group.position.set(gx, tileBaseTopY - 1.1, gz);
              if (entry.modelRoot) entry.modelRoot.visible = false;
              if (entry.roleBadge) entry.roleBadge.visible = false;
              if (a.shadowPool) {
                a.shadowPool.position.set(gx, tileBaseTopY + 0.032, gz);
                a.shadowPool.scale.setScalar(1.05 + Math.sin(glide * Math.PI * 4) * 0.14);
                a.shadowPool.rotation.y += dt * 10;
              }
              if (now - a.lastSparkAt > 55) {
                a.lastSparkAt = now;
                spawnTrailSpark(gx, tileBaseTopY + 0.15, gz, 0x9333ea, 0.09, 1.4);
              }
            } else {
              const rise = (p - 0.72) / 0.28;
              const pop = 1 - Math.pow(1 - rise, 3);
              entry.group.position.set(a.toX, tileBaseTopY - (1 - pop) * 0.90 + Math.sin(rise * Math.PI) * 0.22, a.toZ);
              if (entry.modelRoot) {
                entry.modelRoot.visible = true;
                entry.modelRoot.scale.set(1.12 - pop * 0.12, 0.2 + pop * 0.8, 1.12 - pop * 0.12);
              }
              if (entry.roleBadge) entry.roleBadge.visible = true;
              if (a.shadowPool) {
                a.shadowPool.position.set(a.toX, tileBaseTopY + 0.03, a.toZ);
                a.shadowPool.scale.setScalar(Math.max(0.01, (1 - rise) * 1.25));
              }
            }
          } else if (a.style === 'w_n') {
            // 🐸 GRENINJA NINJA WATER-SPLASH SOMERSAULT: Crouch -> takeoff water splash -> high 360° flip w/ water drops -> big splash landing!
            if (p < 0.14) {
              const c = p / 0.14;
              entry.group.position.set(a.fromX, tileBaseTopY, a.fromZ);
              if (entry.modelRoot) {
                entry.modelRoot.rotation.x = 0;
                entry.modelRoot.scale.set(1 + c * 0.15, 1 - c * 0.28, 1 + c * 0.15);
              }
            } else {
              if (!a.takeoffSplashed) {
                a.takeoffSplashed = true;
                spawnWaterSplash(a.fromX, a.fromZ, false);
              }
              const fp = (p - 0.14) / 0.86;
              const fe = 1 - Math.pow(1 - fp, 2.3);
              const nx = a.fromX + (a.toX - a.fromX) * fe;
              const nz = a.fromZ + (a.toZ - a.fromZ) * fe;
              const ny = tileBaseTopY + Math.sin(fp * Math.PI) * a.arcH;
              entry.group.position.set(nx, ny, nz);
              if (entry.modelRoot) {
                entry.modelRoot.scale.set(1, 1, 1);
                entry.modelRoot.rotation.x = fp * Math.PI * 2; // Full 360° ninja front flip!
              }
              if (now - a.lastSparkAt > 48) {
                a.lastSparkAt = now;
                spawnTrailSpark(nx, ny + 0.25, nz, Math.random() < 0.4 ? 0xe0f2fe : 0x38bdf8, 0.09, 0.75);
              }
            }
          } else if (a.style === 'w_q') {
            // ⚡ PIKACHU QUICK ATTACK (电光一闪): Charge crouch -> blazing lightning streak + afterimages hyper-dash -> skid stop!
            if (p < 0.22) {
              const ch = p / 0.22;
              entry.group.position.set(a.fromX, tileBaseTopY, a.fromZ);
              if (entry.modelRoot) {
                entry.modelRoot.scale.set(1 + ch * 0.18, 1 - ch * 0.22, 1 + ch * 0.18);
                entry.modelRoot.rotation.x = ch * 0.34;
              }
              if (now - a.lastSparkAt > 45) {
                a.lastSparkAt = now;
                spawnTrailSpark(a.fromX, tileBaseTopY + 0.42, a.fromZ, 0xfff59d, 0.085, 1.3);
              }
            } else if (p < 0.74) {
              if (!a.flashSpawned) {
                a.flashSpawned = true;
                spawnQuickAttackFlash({ x: a.fromX, z: a.fromZ }, { x: a.toX, z: a.toZ });
              }
              const dp = (p - 0.22) / 0.52;
              const de = 1 - Math.pow(1 - dp, 3.6); // Ultra-snappy anime Quick Attack burst!
              const qx = a.fromX + (a.toX - a.fromX) * de;
              const qz = a.fromZ + (a.toZ - a.fromZ) * de;
              const qy = tileBaseTopY + Math.sin(dp * Math.PI) * 0.28;
              entry.group.position.set(qx, qy, qz);
              if (entry.modelRoot) {
                const stretch = Math.sin(dp * Math.PI);
                entry.modelRoot.scale.set(1 - stretch * 0.22, 1 - stretch * 0.16, 1 + stretch * 0.46);
                entry.modelRoot.rotation.x = 0.38 * stretch;
              }
              if (now - a.lastSparkAt > 36) {
                a.lastSparkAt = now;
                spawnTrailSpark(qx, qy + 0.38, qz, Math.random() < 0.45 ? 0xffffff : 0xffd166, 0.095, 1.1);
              }
            } else {
              const sp = (p - 0.74) / 0.26;
              const bounce = Math.sin(sp * Math.PI);
              entry.group.position.set(a.toX, tileBaseTopY + bounce * 0.10, a.toZ);
              if (entry.modelRoot) {
                entry.modelRoot.scale.set(1 + bounce * 0.12, 1 - bounce * 0.12, 1 + bounce * 0.08);
                entry.modelRoot.rotation.x = -bounce * 0.12;
              }
            }
          } else if (a.style === 'b_q') {
            // 💖 MEW PSYCHIC FLOATING 360° TWIRL!
            const ny = tileBaseTopY + Math.sin(p * Math.PI) * a.arcH;
            entry.group.position.set(curX, ny, curZ);
            desiredYaw = a.moveYaw + p * Math.PI * 2;
            if (now - a.lastSparkAt > 65) {
              a.lastSparkAt = now;
              spawnTrailSpark(curX, ny + 0.4, curZ, 0xf472b6, 0.08, 0.7);
            }
          } else if (a.style === 'w_r') {
            // 🔥 CHARMANDER FLAME CHARGE DOUBLE-BOUND!
            const hopY = Math.abs(Math.sin(p * Math.PI * 2)) * 0.44;
            entry.group.position.set(curX, tileBaseTopY + hopY, curZ);
            if (now - a.lastSparkAt > 65) {
              a.lastSparkAt = now;
              spawnTrailSpark(curX, tileBaseTopY + 0.28, curZ, 0xff6b35, 0.08, 1.0);
            }
          } else if (a.style === 'b_r') {
            // 🦈 GARCHOMP SUPERSONIC DRAGON SWOOP!
            entry.group.position.set(curX, tileBaseTopY + Math.sin(p * Math.PI) * 0.62, curZ);
            if (entry.modelRoot) entry.modelRoot.rotation.x = Math.sin(p * Math.PI) * 0.36;
            if (now - a.lastSparkAt > 60) {
              a.lastSparkAt = now;
              spawnTrailSpark(curX, tileBaseTopY + 0.45, curZ, 0x60a5fa, 0.09, 0.6);
            }
          } else if (a.style === 'w_b') {
            // 🌿 BULBASAUR VINE WHIP GRAPPLE PULL (藤鞭甩出抓地 ➔ 帅气拉过去!):
            const rx = Math.cos(a.moveYaw);
            const rz = -Math.sin(a.moveYaw);
            const vg = a.vineGrapple;
            if (vg) vg.group.visible = true;

            if (p < 0.34) {
              // Beat 1: Shoot twin glowing green vines straight out from bulb to latch onto destination tile!
              const sp = p / 0.34;
              const shootEase = 1 - Math.pow(1 - sp, 2.2);
              entry.group.position.set(a.fromX, tileBaseTopY, a.fromZ);
              if (entry.modelRoot) {
                entry.modelRoot.scale.set(1 + sp * 0.12, 1 - sp * 0.14, 1 + sp * 0.12);
                entry.modelRoot.rotation.x = sp * 0.20;
              }
              if (vg) {
                const bxL = a.fromX - rx * 0.18, bzL = a.fromZ - rz * 0.18;
                const bxR = a.fromX + rx * 0.18, bzR = a.fromZ + rz * 0.18;
                const by = tileBaseTopY + 0.46;
                const txL = a.toX - rx * 0.16, tzL = a.toZ - rz * 0.16;
                const txR = a.toX + rx * 0.16, tzR = a.toZ + rz * 0.16;
                const ty = tileBaseTopY + 0.10;
                const whipLift = Math.sin(sp * Math.PI) * 0.36;
                updateSingleVineMesh(
                  vg.vineL, vg.tipL, bxL, by, bzL,
                  bxL + (txL - bxL) * shootEase, by + (ty - by) * shootEase + whipLift, bzL + (tzL - bzL) * shootEase
                );
                updateSingleVineMesh(
                  vg.vineR, vg.tipR, bxR, by, bzR,
                  bxR + (txR - bxR) * shootEase, by + (ty - by) * shootEase + whipLift, bzR + (tzR - bzR) * shootEase
                );
              }
            } else if (p < 0.86) {
              // Beat 2: Vines LATCH onto destination square and yank Bulbasaur smoothly flying right into the tile!
              const pullP = (p - 0.34) / 0.52;
              const pullEase = pullP < 0.5 ? 2 * pullP * pullP : 1 - Math.pow(-2 * pullP + 2, 2) / 2;
              const bx = a.fromX + (a.toX - a.fromX) * pullEase;
              const bz = a.fromZ + (a.toZ - a.fromZ) * pullEase;
              const by = tileBaseTopY + Math.sin(pullP * Math.PI) * 0.62;
              entry.group.position.set(bx, by, bz);
              if (entry.modelRoot) {
                const zip = Math.sin(pullP * Math.PI);
                entry.modelRoot.scale.set(1 - zip * 0.10, 1 - zip * 0.06, 1 + zip * 0.22);
                entry.modelRoot.rotation.x = zip * 0.30;
              }
              if (vg) {
                if (!vg.latched) {
                  vg.latched = true;
                  vg.anchorRing.visible = true;
                  spawnLandingDust(a.toX, a.toZ, 0x22c55e);
                  for (let k = 0; k < 4; k++) {
                    spawnTrailSpark(a.toX, tileBaseTopY + 0.22, a.toZ, k % 2 === 0 ? 0x4ade80 : 0x16a34a, 0.09, 1.5);
                  }
                }
                vg.anchorRing.rotation.z += dt * 7;
                vg.anchorRing.scale.setScalar(0.85 + Math.sin(pullP * Math.PI) * 0.35);
                const sY = by + 0.46;
                updateSingleVineMesh(vg.vineL, vg.tipL, bx - rx * 0.18, sY, bz - rz * 0.18, a.toX - rx * 0.16, tileBaseTopY + 0.10, a.toZ - rz * 0.16);
                updateSingleVineMesh(vg.vineR, vg.tipR, bx + rx * 0.18, sY, bz + rz * 0.18, a.toX + rx * 0.16, tileBaseTopY + 0.10, a.toZ + rz * 0.16);
              }
              if (now - a.lastSparkAt > 55) {
                a.lastSparkAt = now;
                spawnTrailSpark(bx, by + 0.32, bz, 0x4ade80, 0.085, 0.9);
              }
            } else {
              // Beat 3: Clean heroic landing & vine retraction!
              const lp = (p - 0.86) / 0.14;
              const bounce = Math.sin(lp * Math.PI);
              entry.group.position.set(a.toX, tileBaseTopY, a.toZ);
              if (entry.modelRoot) {
                entry.modelRoot.scale.set(1 + bounce * 0.14, 1 - bounce * 0.14, 1 + bounce * 0.10);
                entry.modelRoot.rotation.x = 0;
              }
              if (vg) vg.group.visible = false;
            }
          } else if (a.style === 'b_b') {
            // 🛡️ WOBBUFFET COMICAL BOING-BOING SQUASH & STRETCH!
            const bounce = Math.abs(Math.sin(p * Math.PI * 2));
            entry.group.position.set(curX, tileBaseTopY + bounce * 0.56, curZ);
            if (entry.modelRoot) {
              entry.modelRoot.scale.set(1.14 - bounce * 0.22, 0.84 + bounce * 0.28, 1.14 - bounce * 0.22);
            }
          } else if (a.style === 'b_p') {
            // 🦆 PSYDUCK CUTE WADDLING DUCK STEPS!
            entry.group.position.set(curX, tileBaseTopY + Math.abs(Math.sin(p * Math.PI * 3)) * 0.24, curZ);
            if (entry.modelRoot) entry.modelRoot.rotation.z = Math.sin(p * Math.PI * 6) * 0.22;
          } else {
            // Agile Eevee hop / Trainer stride / Classic smooth arc
            entry.group.position.set(curX, tileBaseTopY + Math.sin(p * Math.PI) * a.arcH, curZ);
          }

          if (p >= 1) {
            if (!a.landed) {
              a.landed = true;
              const slam = a.style === 'b_r' ? -1.85 : a.style === 'w_n' || a.style === 'b_n' ? -1.6 : -1.15;
              triggerTileImpactBounce(entry.r, entry.c, slam);
              if (a.style === 'w_n') {
                spawnWaterSplash(a.toX, a.toZ, true);
              } else {
                const dustCol = a.style === 'b_n' ? 0xa855f7 : a.style === 'w_b' ? 0x22c55e : a.style === 'w_q' ? 0xffd166 : entry.color === 'w' ? 0xffe08a : 0xd8b4fe;
                spawnLandingDust(a.toX, a.toZ, dustCol);
              }
            }
            if (a.shadowPool) {
              fxGroup.remove(a.shadowPool);
              a.shadowPool = null;
            }
            if (a.vineGrapple) {
              disposeVineGrapple(a.vineGrapple);
              a.vineGrapple = null;
            }
            if (entry.modelRoot) {
              entry.modelRoot.visible = true;
              entry.modelRoot.rotation.x = 0;
              entry.modelRoot.rotation.z = 0;
              entry.modelRoot.scale.set(1, 1, 1);
            }
            if (entry.roleBadge) entry.roleBadge.visible = true;
            entry.anim = null;
          }
        }
      } else {
        const isSelected = key === selKey;
        const tileLift = tileEntries[entry.r] ? tileEntries[entry.r][entry.c].curY : 0;
        const pKey = `${entry.color}_${entry.type}`;
        // Selected Pokémon playfully bounces & turns straight toward the camera ("ready coach!")
        const hop = isSelected ? 0.14 + Math.abs(Math.sin(t * 5.6)) * 0.14 : 0;

        // 💖 Mew playful aerial figure-8 flying dance right over her square!
        let danceX = 0;
        let danceZ = 0;
        let hover = entry.floatY > 0 ? Math.sin(t * 2.8 + entry.phase) * 0.045 : 0;
        if (entry.theme === 'pokemon' && pKey === 'b_q') {
          danceX = Math.sin(t * 1.9 + entry.phase) * 0.12;
          danceZ = Math.sin(t * 3.8 + entry.phase) * 0.055;
          hover = 0.06 + Math.sin(t * 2.9 + entry.phase) * 0.06;
        }

        let wobbleX = 0;
        if (entry.wobbleEnd > now) {
          const rem = (entry.wobbleEnd - now) / 460;
          wobbleX = Math.sin(rem * Math.PI * 6) * 0.14 * rem;
        }

        entry.group.position.x += (baseW.x + danceX + wobbleX - entry.group.position.x) * Math.min(1, 14 * dt);
        entry.group.position.z += (baseW.z + danceZ - entry.group.position.z) * Math.min(1, 14 * dt);
        entry.group.position.y += (tileBaseTopY + tileLift + hop + hover - entry.group.position.y) * Math.min(1, 14 * dt);

        if (entry.theme === 'pokemon' && pKey === 'b_q') {
          // Mew twists playfully as she glides in her aerial figure-8 (while still facing the rival team)!
          desiredYaw = entry.baseYaw + Math.sin(t * 1.9 + entry.phase) * 0.34;
        }

        // Real 3D skeletal bone animations (subtle in sculpt mode, full vibrant idle in pokemon mode!)
        if ((entry.theme === 'pokemon' || entry.theme === 'sculpt') && !entry.isPlaceholder) {
          updateProceduralPokemonIdle(entry, key, t, now, isSelected);
        }

        // Lively body motion & periodic signature idle micro-skills for full-color Pokémon!
        if (entry.modelRoot && entry.theme === 'pokemon' && !entry.isPlaceholder) {
          if (pKey === 'b_q') {
            entry.modelRoot.rotation.z = -Math.cos(t * 1.9 + entry.phase) * 0.14;
            entry.modelRoot.rotation.x = Math.sin(t * 2.9 + entry.phase) * 0.09;
            const breath = Math.sin(t * 3.0 + entry.phase) * 0.025;
            entry.modelRoot.scale.set(1 - breath * 0.3, 1 + breath, 1 - breath * 0.3);
          } else if (pKey === 'b_b') {
            // 🛡️ Wobbuffet comical bouncy rubbery salute sway!
            const boing = Math.sin(t * 3.4 + entry.phase) * 0.055;
            entry.modelRoot.scale.set(1 - boing * 0.55, 1 + boing, 1 - boing * 0.55);
            entry.modelRoot.rotation.z = Math.sin(t * 2.4 + entry.phase) * 0.11;
            entry.modelRoot.rotation.x = 0;
          } else if (!entry.mixer) {
            const breath = Math.sin(t * 2.9 + entry.phase) * 0.026;
            entry.modelRoot.scale.set(1 - breath * 0.35, 1 + breath, 1 - breath * 0.35);
            entry.modelRoot.rotation.z = 0;
            entry.modelRoot.rotation.x = 0;
          } else if (pKey === 'b_n') {
            entry.modelRoot.rotation.z = Math.sin(t * 2.2 + entry.phase) * 0.06;
          }

          // Periodic signature idle elemental micro-skill sparkles!
          if (now >= (entry.nextIdleFxAt || 0)) {
            const interval = pKey === 'w_q'
              ? (isSelected ? 980 : 1450)
              : pKey === 'w_b'
                ? 2100
                : pKey === 'b_q'
                  ? 1600
                  : (entry.type === 'p' ? 4800 : 2800);
            entry.nextIdleFxAt = now + interval + Math.random() * 900;
            if (pKey !== 'b_p') {
              spawnIdleSkillFX(entry);
            }
          }
        } else if (entry.isPlaceholder && entry.modelRoot) {
          entry.modelRoot.rotation.y += dt * 3.5;
        }
      }

      // Smoothly turn Pokémon / Trainer / Sculpted figurine toward desired facing yaw
      if (entry.modelRoot && (entry.theme === 'pokemon' || entry.theme === 'sculpt') && !entry.isPlaceholder) {
        entry.currentYaw = lerpAngle(entry.currentYaw, desiredYaw, Math.min(1, 10 * dt));
        entry.modelRoot.rotation.y = entry.currentYaw;
      }

      if (entry.dangerSprite) {
        const s = 0.40 + Math.sin(t * 7.5) * 0.05;
        entry.dangerSprite.scale.set(s, s, 1);
      }
    }

    // 6. Animate 3D Skill Projectiles / Lightning / Claws / Pokéball Attacks!
    for (let i = activeSkillAttacks.length - 1; i >= 0; i--) {
      const sk = activeSkillAttacks[i];
      sk.age += dt;
      if (sk.age < 0) {
        sk.mesh.visible = false;
        continue;
      }
      sk.mesh.visible = true;
      const prog = sk.age / sk.life;
      if (prog >= 1) {
        fxGroup.remove(sk.mesh);
        sk.mesh.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
          if (o.material) o.material.dispose();
        });
        activeSkillAttacks.splice(i, 1);
      } else if (sk.kind === 'proj') {
        const p = Math.min(1, prog);
        sk.mesh.position.lerpVectors(sk.start, sk.end, p);
        sk.mesh.position.y += Math.sin(p * Math.PI) * (sk.arcH || 0);
        if (sk.spin) sk.mesh.rotation.z += sk.spin * dt;
        if (sk.grow) sk.mesh.scale.setScalar(0.6 + p * 1.15);
        if (sk.trailColor && Math.random() < 0.65) {
          spawnTrailSpark(sk.mesh.position.x, sk.mesh.position.y, sk.mesh.position.z, sk.trailColor, 0.085, 0.7);
        }
      } else if (sk.kind === 'beam') {
        const flick = 0.75 + Math.sin(prog * Math.PI * 10) * 0.25;
        sk.mesh.traverse((o) => {
          if (o.material) o.material.opacity = (1 - prog * 0.85) * flick;
        });
      } else if (sk.kind === 'vine') {
        // 🌿 Bulbasaur playful idle Vine Whip extend -> sway -> retract!
        const ext = Math.sin(Math.min(1, prog) * Math.PI);
        sk.mesh.scale.set(0.25 + ext * 0.85, 0.25 + ext * 0.85, 0.15 + ext * 0.95);
        sk.mesh.rotation.y = (sk.baseYaw || 0) + Math.sin(prog * Math.PI * 3) * 0.22;
        sk.mesh.traverse((o) => {
          if (o.material) o.material.opacity = Math.min(0.96, ext * 2.2);
        });
      } else if (sk.kind === 'slash') {
        sk.mesh.scale.setScalar(0.55 + prog * 1.1);
        sk.mesh.rotation.z += dt * 4.5;
        sk.mesh.traverse((o) => {
          if (o.material) o.material.opacity = Math.max(0, 1 - prog);
        });
      }
    }

    // 6b. Animate knocked-out captured pieces (with delayed skill-impact tremble -> HIT-SHAKE -> KO launch!)
    for (let i = activeKnockedPieces.length - 1; i >= 0; i--) {
      const k = activeKnockedPieces[i];
      k.age += dt;
      if (k.age < 0) {
        // Anticipation hit-tremble right before impact!
        if (k.age > -0.14 && k.baseX !== undefined) {
          k.group.position.x = k.baseX + (Math.random() - 0.5) * 0.14;
          k.group.position.z = k.baseZ + (Math.random() - 0.5) * 0.14;
        }
        continue;
      }
      if (!k.impacted) {
        k.impacted = true;
        spawnImpactExplosion(k.baseX, k.baseZ, k.skillColor, true);
        if (k.attackerKey === 'w_n') {
          spawnWaterSplash(k.baseX, k.baseZ, true);
        }
        if (k.toR !== undefined && k.toC !== undefined) {
          triggerTileImpactBounce(k.toR, k.toC, -1.95);
        }
      }
      if (k.age >= k.life) {
        piecesGroup.remove(k.group);
        activeKnockedPieces.splice(i, 1);
      } else {
        k.group.position.x += k.vx * dt;
        k.group.position.y += k.vy * dt;
        k.group.position.z += k.vz * dt;
        k.vy -= 16 * dt;
        k.group.rotation.x += 9 * dt;
        k.group.rotation.z += 7 * dt;
        k.group.scale.setScalar(Math.max(0.01, 1 - k.age / k.life));
      }
    }

    // Decay impact camera micro-shake smoothly
    if (cameraShake > 0.002) {
      cameraShake *= Math.exp(-11 * dt);
    } else {
      cameraShake = 0;
    }

    // 7. Shockwave rings & landing dust
    for (let i = activeFxRings.length - 1; i >= 0; i--) {
      const r = activeFxRings[i];
      r.age += dt;
      if (r.age < 0) continue;
      const p = r.age / r.life;
      if (p >= 1) {
        if (r.mesh.parent) r.mesh.parent.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        activeFxRings.splice(i, 1);
      } else {
        const ease = 1 - Math.pow(1 - p, 2);
        r.mesh.scale.setScalar(r.startScale + (r.endScale - r.startScale) * ease);
        r.mesh.material.opacity = r.startOpacity * (1 - p);
      }
    }

    // 8. 3D Elemental Sparks
    for (let i = activeFxParticles.length - 1; i >= 0; i--) {
      const p = activeFxParticles[i];
      p.age += dt;
      const prog = p.age / p.life;
      if (prog >= 1) {
        fxGroup.remove(p.mesh);
        if (!p.sharedGeo) p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        activeFxParticles.splice(i, 1);
      } else {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy -= (p.gravity !== undefined ? p.gravity : 9.5) * dt;
        p.mesh.rotation.x += p.rotSpd * dt;
        p.mesh.rotation.y += p.rotSpd * dt;
        p.mesh.material.opacity = 1 - prog;
        p.mesh.scale.setScalar((p.baseScale || 1) * Math.max(0.01, 1 - prog * 0.55));
      }
    }

    if (fxLight && fxLightIntensity > 0.01) {
      fxLightIntensity *= Math.exp(-5.5 * dt);
      fxLight.intensity = fxLightIntensity;
    } else if (fxLight) {
      fxLight.intensity = 0;
    }

    if (window.ChessWorld3D) {
      window.ChessWorld3D.update(dt, t);
    }

    renderer.render(scene, camera);
  }

  // ==================== PUBLIC LIFECYCLE ====================
  function resize() {
    if (!initialized || !container || !renderer || !camera) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w < 10 || h < 10) return;

    camera.aspect = w / h;
    const baseFov = 36;
    camera.fov = w < h ? baseFov / (w / h) : baseFov;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function init(containerEl, opts = {}) {
    if (initialized) return true;
    if (!isSupported() || !containerEl) return false;

    THREE = window.THREE;
    container = containerEl;
    onCameraOffsetChange = opts.onCameraOffsetChange || null;

    raycaster = new THREE.Raycaster();
    boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -tileBaseTopY);
    dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(tileBaseTopY + 0.62));
    ndc = new THREE.Vector2();
    tmpHit = new THREE.Vector3();
    rigEuler = new THREE.Euler();
    rigQuat = new THREE.Quaternion();

    scene = new THREE.Scene();

    const w = Math.max(container.clientWidth || 600, 100);
    const h = Math.max(container.clientHeight || 600, 100);
    camera = new THREE.PerspectiveCamera(36, w / h, 0.5, 120);

    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.LinearToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.className = 'board3d-canvas';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Rich, saturated Nintendo Switch OLED daylight lighting rig (vivid reds, oranges, golds & Fire Emblem blues!)
    const hemi = new THREE.HemisphereLight(0xfff9eb, 0x67a858, 0.72);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff0cc, 0.94);
    sun.position.set(8.5, 13.8, 5.8);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 36;
    const d = 11.4;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0006;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0xd9c8ff, 0.45);
    rim.position.set(-6.0, 7.5, -7.5);
    scene.add(rim);

    worldRefs.hemi = hemi;
    worldRefs.sun = sun;
    worldRefs.rim = rim;

    fxLight = new THREE.PointLight(0xffd166, 0, 7.5, 1.8);
    scene.add(fxLight);

    initGLTFLoader();
    buildSharedResources();
    buildBoardDiorama();
    if (window.ChessWorld3D) {
      window.ChessWorld3D.init(scene, worldRefs);
    }
    updateCameraPosition();
    bindCameraOrbitEvents();

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => resize());
      resizeObserver.observe(container);
    } else {
      window.addEventListener('resize', resize);
    }

    // Preload all 10 real 3D Pokémon GLB models right away (smaller ones first!)
    const loadOrder = ['w_q', 'w_r', 'w_p', 'b_q', 'b_r', 'b_b', 'b_n', 'b_p', 'w_b', 'w_n'];
    for (const key of loadOrder) {
      loadPokemonGLB(key);
    }

    initialized = true;
    return true;
  }

  function setVisible(visible) {
    isVisible = !!visible;
    if (isVisible && initialized) {
      resize();
      if (!rafId) {
        lastFrameTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    } else if (!isVisible && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function getDomElement() {
    return renderer ? renderer.domElement : null;
  }

  function setScene(sceneId, autoMatchWeather = true) {
    if (window.ChessWorld3D) {
      return window.ChessWorld3D.setScene(sceneId, autoMatchWeather);
    }
    return 'sunny';
  }

  function setWeather(weatherId) {
    if (window.ChessWorld3D) {
      window.ChessWorld3D.setWeather(weatherId);
    }
  }

  root.ChessBoard3D = {
    isSupported,
    init,
    render,
    resize,
    setVisible,
    setCameraPreset,
    resetCamera,
    setScene,
    setWeather,
    getSquareFromClientPoint,
    updateDrag3D,
    clearDrag3D,
    playCaptureFX,
    getDomElement,
  };
})(typeof window !== 'undefined' ? window : globalThis);
