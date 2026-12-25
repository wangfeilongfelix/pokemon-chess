/**
 * world3d.js — Painterly Storybook 3D Diorama Environments & Dynamic Weather
 * Inspired by high-craft Fire Emblem tactical villages + Nintendo Switch 2 Pokémon worlds:
 *  - Procedural 512x512 painterly PBR textures + bump maps for mossy flagstones & natural meadow grass
 *  - Multi-layer alpha-cutout hand-painted foliage trees casting organic dappled sunlight shadows
 *  - Handcrafted village props: terracotta-roofed timber cottages with rising chimney smoke,
 *    covered wooden merchant wagon, stone wishing well, barrels, wooden fences, lanterns & instanced 3D swaying grass
 *  - All 5 themes upgraded: Meadow Village (草地), Alpine Snow Village (雪地),
 *    Rainy Cobblestone Courtyard (雨天), Coastal Harbor Village (海边), Highland Windmill Prairie (大草地)
 *  - All 4 dynamic 3D weathers: Sunny (晴), Wind Ribbons & Leaves (风), Rain & Puddle Ripples (雨), Swirling Snow (雪)
 */
(function (root) {
  'use strict';

  const SCENES = [
    {
      id: 'focus',
      name: '护眼素雅',
      icon: '🍃',
      defaultWeather: 'sunny',
      skyTop: '#a6b5a2',
      skyMid: '#b9c6b5',
      skyBot: '#c4cfc0',
      fogColor: 0xbfcab9,
      fogDensity: 0.008,
      hemiSky: 0xfffdf8,
      hemiGround: 0x9aa696,
      hemiInt: 0.68,
      sunColor: 0xfffaf0,
      sunInt: 0.78,
      rimColor: 0xdbeafe,
      rimInt: 0.36,
      tileLight: ['#ece5d4', '#e2d9c5'],
      tileDark: ['#72946e', '#658761'],
      sideLight: 0xc9c0ae,
      sideDark: 0x4d694b,
      rimColors: ['#856b52', '#6f5741', '#594432'],
      basePlinth: 0x3b2f25,
      grout: 0x4b5c49,
      tileRoughness: 0.86,
      bumpScale: 0.005,
    },
    {
      id: 'meadow',
      name: '草地',
      icon: '🌿',
      defaultWeather: 'sunny',
      skyTop: '#5aaef2',
      skyMid: '#a5daf8',
      skyBot: '#e5f2d6',
      fogColor: 0xdbeed2,
      fogDensity: 0.018,
      hemiSky: 0xfff8e8,
      hemiGround: 0x5c8f4c,
      hemiInt: 0.72,
      sunColor: 0xfff0cc,
      sunInt: 0.94,
      rimColor: 0xc8deff,
      rimInt: 0.28,
      tileLight: ['#e9e2ce', '#d5ccb4'],
      tileDark: ['#72ab5d', '#588f46'],
      sideLight: 0xbdaea0,
      sideDark: 0x524433,
      rimColors: ['#b59c7e', '#9a8266', '#7d6850'],
      basePlinth: 0x564638,
      grout: 0x3b352c,
      tileRoughness: 0.74,
      bumpScale: 0.036,
    },
    {
      id: 'snow',
      name: '雪地',
      icon: '❄️',
      defaultWeather: 'snow',
      skyTop: '#427ec4',
      skyMid: '#8cbce8',
      skyBot: '#dce9f7',
      fogColor: 0xd6e6f5,
      fogDensity: 0.017,
      hemiSky: 0xf0f7ff,
      hemiGround: 0x7aa0c4,
      hemiInt: 0.76,
      sunColor: 0xfff4e0,
      sunInt: 0.88,
      rimColor: 0xa5d8ff,
      rimInt: 0.36,
      tileLight: ['#f2f7fc', '#dce8f4'],
      tileDark: ['#7db3da', '#5f96c2'],
      sideLight: 0xc2d5e8,
      sideDark: 0x4e7296,
      rimColors: ['#8da4ba', '#738ca6', '#5a728c'],
      basePlinth: 0x3a4d63,
      grout: 0x314559,
      tileRoughness: 0.46,
      bumpScale: 0.028,
    },
    {
      id: 'rain',
      name: '雨天',
      icon: '🌧️',
      defaultWeather: 'rain',
      skyTop: '#455c73',
      skyMid: '#72899e',
      skyBot: '#99aeb8',
      fogColor: 0x899fad,
      fogDensity: 0.024,
      hemiSky: 0xcfe0ee,
      hemiGround: 0x3b5c47,
      hemiInt: 0.66,
      sunColor: 0xdceafa,
      sunInt: 0.72,
      rimColor: 0x93c5fd,
      rimInt: 0.40,
      tileLight: ['#cfdcd8', '#b1c2be'],
      tileDark: ['#4d825d', '#376747'],
      sideLight: 0x839693,
      sideDark: 0x2d4234,
      rimColors: ['#697880', '#53626b', '#414f57'],
      basePlinth: 0x2a353d,
      grout: 0x1f2b30,
      tileRoughness: 0.22,
      bumpScale: 0.032,
    },
    {
      id: 'beach',
      name: '海边',
      icon: '🏖️',
      defaultWeather: 'wind',
      skyTop: '#2a92de',
      skyMid: '#7cccf5',
      skyBot: '#f5eccd',
      fogColor: 0xc2e6f5,
      fogDensity: 0.017,
      hemiSky: 0xfffbef,
      hemiGround: 0x45a3ba,
      hemiInt: 0.76,
      sunColor: 0xfff1cc,
      sunInt: 0.94,
      rimColor: 0x7dd3fc,
      rimInt: 0.34,
      tileLight: ['#f2e4be', '#dfc896'],
      tileDark: ['#4eb6c4', '#3496a8'],
      sideLight: 0xcfb886,
      sideDark: 0x2a7485,
      rimColors: ['#cdb488', '#b4986a', '#967b50'],
      basePlinth: 0x6b5537,
      grout: 0x425f69,
      tileRoughness: 0.52,
      bumpScale: 0.030,
    },
    {
      id: 'prairie',
      name: '大草地',
      icon: '🌾',
      defaultWeather: 'wind',
      skyTop: '#4a98dc',
      skyMid: '#9cd2f2',
      skyBot: '#edecc4',
      fogColor: 0xdfebd0,
      fogDensity: 0.016,
      hemiSky: 0xfff6dc,
      hemiGround: 0x6b9e4b,
      hemiInt: 0.74,
      sunColor: 0xffe8b0,
      sunInt: 0.95,
      rimColor: 0xfde68a,
      rimInt: 0.34,
      tileLight: ['#ece3c4', '#d8cb9e'],
      tileDark: ['#71ad52', '#558f3b'],
      sideLight: 0xc4b584,
      sideDark: 0x4c592e,
      rimColors: ['#bd9c68', '#a38250', '#85683d'],
      basePlinth: 0x544127,
      grout: 0x3b3522,
      tileRoughness: 0.68,
      bumpScale: 0.034,
    },
  ];

  const WEATHERS = [
    { id: 'sunny', name: '晴朗', icon: '☀️' },
    { id: 'wind',  name: '刮风', icon: '💨' },
    { id: 'rain',  name: '下雨', icon: '🌧️' },
    { id: 'snow',  name: '下雪', icon: '❄️' },
  ];

  let THREE = null;
  let scene = null;
  let refs = null;

  let currentSceneId = 'focus';
  let currentWeatherId = 'sunny';

  let worldGroup = null;
  let weatherGroup = null;
  let skyDome = null;

  // Animated diorama registries
  let swayObjects = [];
  let clouds = [];
  let smokePuffs = [];
  let grassMesh = null;
  let grassMeta = [];
  let windmillBlades = null;
  let oceanMesh = null;
  let oceanBaseZ = null;
  let foamRing = null;

  // Reusable grass dummy matrix
  let tmpDummy = null;

  let weatherModeState = {
    snowPoints: null,
    snowVels: null,
    rainLines: null,
    rainData: null,
    rainRipples: [],
    windRibbons: [],
    leaves: [],
    sunMotes: null,
  };

  // ==================== PAINTERLY PROCEDURAL PBR TEXTURES ====================
  function createSkyTexture(topHex, midHex, botHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, topHex);
    g.addColorStop(0.42, midHex);
    g.addColorStop(0.62, botHex);
    g.addColorStop(1.0, botHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * Generates a 512x512 hand-painted flagstone / cobblestone OR natural meadow grass albedo + matching bump map!
   * Gives Fire-Emblem painterly tactical courtyard richness (moss in cracks, warm stone patina, lush grass strokes).
   */
  function createPainterlyTilePair(c1, c2, isDark, sceneId) {
    const size = 512;
    const colCanvas = document.createElement('canvas');
    colCanvas.width = size;
    colCanvas.height = size;
    const ctx = colCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext('2d');

    // Base painterly gradient
    const g = ctx.createRadialGradient(220, 190, 25, 256, 256, 360);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    bctx.fillStyle = '#909090';
    bctx.fillRect(0, 0, size, size);

    if (sceneId === 'focus') {
      // Calm, ultra-clean matte tournament chess square (zero glare, zero busy cracks or foliage!)
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(92, 82, 68, 0.10)';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, size - 8, size - 8);
      for (let i = 0; i < 42; i++) {
        const y = (i / 42) * size;
        ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.025)' : 'rgba(92, 76, 52, 0.025)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
      const map = new THREE.CanvasTexture(colCanvas);
      map.encoding = THREE.sRGBEncoding;
      const bumpMap = new THREE.CanvasTexture(bumpCanvas);
      return { map, bumpMap };
    }

    if (!isDark) {
      // Hand-painted weathered village flagstones / pavers!
      const stones = [
        [18, 18, 224, 212], [254, 18, 240, 148], [254, 178, 240, 152],
        [18, 242, 168, 252], [198, 242, 138, 122], [198, 376, 296, 118],
        [348, 242, 146, 122],
      ];
      for (let i = 0; i < stones.length; i++) {
        const [sx, sy, sw, sh] = stones[i];
        const shade = (i % 3 - 1) * 9;
        // Subtle warm/cool tonal variation per stone
        ctx.fillStyle = shade > 0 ? 'rgba(255, 252, 240, 0.22)' : shade < 0 ? 'rgba(92, 82, 68, 0.12)' : 'rgba(255, 245, 225, 0.08)';
        roundRectPath(ctx, sx, sy, sw, sh, 16);
        ctx.fill();

        // Crisp subtle top-left sunlit stone highlight + bottom-right bevel shadow
        ctx.strokeStyle = 'rgba(255, 255, 248, 0.36)';
        ctx.lineWidth = 4;
        roundRectPath(ctx, sx + 3, sy + 3, sw - 6, sh - 6, 14);
        ctx.stroke();

        ctx.strokeStyle = sceneId === 'snow' ? 'rgba(110, 145, 185, 0.28)' : 'rgba(78, 66, 50, 0.26)';
        ctx.lineWidth = 6;
        roundRectPath(ctx, sx, sy, sw, sh, 16);
        ctx.stroke();

        // Matching raised stone bump
        bctx.fillStyle = '#d8d8d8';
        roundRectPath(bctx, sx + 5, sy + 5, sw - 10, sh - 10, 14);
        bctx.fill();
        bctx.strokeStyle = '#383838';
        bctx.lineWidth = 10;
        roundRectPath(bctx, sx, sy, sw, sh, 16);
        bctx.stroke();
      }

      // Soft moss speckles in stone joints for meadow / rain / prairie
      if (sceneId === 'meadow' || sceneId === 'rain' || sceneId === 'prairie') {
        for (let i = 0; i < 36; i++) {
          const mx = (i * 97) % 470 + 20;
          const my = (i * 131) % 470 + 20;
          ctx.fillStyle = 'rgba(96, 142, 70, 0.20)';
          ctx.beginPath();
          ctx.arc(mx, my, 5 + (i % 7), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (sceneId === 'beach') {
      // Sunlit shallow coastal lagoon water caustics
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.lineWidth = 7;
      for (let y = 52; y < 470; y += 84) {
        ctx.beginPath();
        for (let x = 20; x <= 492; x += 36) {
          const wy = y + Math.sin(x * 0.03 + y) * 14;
          if (x === 20) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      bctx.strokeStyle = '#c8c8c8';
      bctx.lineWidth = 12;
      for (let y = 52; y < 470; y += 84) {
        bctx.beginPath();
        bctx.moveTo(20, y); bctx.lineTo(492, y + 12);
        bctx.stroke();
      }
    } else if (sceneId === 'snow') {
      // Painterly windswept snow & glacier ice facets
      for (let i = 0; i < 55; i++) {
        const x = (i * 73) % 460 + 24;
        const y = (i * 119) % 460 + 24;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(65,115,165,0.12)';
        ctx.beginPath();
        ctx.ellipse(x, y, 24 + (i % 18), 8 + (i % 6), 0.3, 0, Math.PI * 2);
        ctx.fill();

        bctx.fillStyle = i % 2 === 0 ? '#bdbdbd' : '#707070';
        bctx.beginPath();
        bctx.ellipse(x, y, 22, 8, 0.3, 0, Math.PI * 2);
        bctx.fill();
      }
    } else {
      // Painterly Fire-Emblem meadow / forest grass brushstrokes + clover + stone pebbles!
      for (let i = 0; i < 160; i++) {
        const x = (i * 71) % 480 + 16;
        const y = (i * 107) % 480 + 16;
        const len = 14 + (i % 16);
        ctx.strokeStyle = i % 3 === 0
          ? 'rgba(178, 220, 128, 0.26)'
          : i % 3 === 1
            ? 'rgba(42, 86, 36, 0.22)'
            : 'rgba(126, 178, 92, 0.22)';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (i % 2 === 0 ? 5 : -5), y - len);
        ctx.stroke();

        bctx.strokeStyle = i % 2 === 0 ? '#c4c4c4' : '#646464';
        bctx.lineWidth = 4;
        bctx.beginPath();
        bctx.moveTo(x, y); bctx.lineTo(x + 3, y - len);
        bctx.stroke();
      }

      // Tiny wildflowers / buttercups sprinkled subtly in grass
      if (sceneId === 'meadow' || sceneId === 'prairie') {
        for (let i = 0; i < 10; i++) {
          const fx = (i * 137 + 44) % 440 + 36;
          const fy = (i * 193 + 62) % 440 + 36;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 245, 168, 0.72)' : 'rgba(255, 255, 255, 0.68)';
          ctx.beginPath();
          ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Refined hair-thin Fire-Emblem tactical grid margin line + subtle corner ticks!
    ctx.strokeStyle = 'rgba(255, 252, 236, 0.34)';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, size - 6, size - 6);

    const map = new THREE.CanvasTexture(colCanvas);
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.anisotropy = 4;

    return { map, bumpMap };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function createPainterlyStoneRimTexture(colors) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, colors[0]);
    g.addColorStop(0.5, colors[1]);
    g.addColorStop(1, colors[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Carved stone masonry seams
    for (let y = 0; y < 512; y += 64) {
      ctx.strokeStyle = 'rgba(42, 30, 18, 0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
      const off = (y / 64) % 2 === 0 ? 0 : 48;
      for (let x = off; x < 512; x += 96) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 64); ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  /**
   * Hand-painted alpha-cutout Foliage Leaf-Spray Texture (replaces chunky toy sphere trees!).
   * Dozens of individual painted leaves with sunlit highlights & deep cool undersides.
   */
  function createFoliageClusterTexture(baseHex, hiHex, darkHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);

    const drawLeaf = (cx, cy, rx, ry, rot, fill) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Deep underside shadow leaves
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + (i % 3) * 0.2;
      const d = 18 + ((i * 29) % 72);
      drawLeaf(128 + Math.cos(a) * d, 136 + Math.sin(a) * d, 22 + (i % 10), 13 + (i % 6), a, darkHex);
    }
    // Rich midtone leaves
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2 + 0.4;
      const d = 10 + ((i * 37) % 76);
      drawLeaf(128 + Math.cos(a) * d, 124 + Math.sin(a) * d, 20 + (i % 9), 12 + (i % 5), a + 0.5, baseHex);
    }
    // Sunlit top highlight leaves
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const d = 6 + ((i * 23) % 58);
      drawLeaf(122 + Math.cos(a) * d, 108 + Math.sin(a) * d * 0.8, 16 + (i % 7), 10 + (i % 4), a - 0.3, hiHex);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * Hand-painted alpha-cutout Feathered Palm Frond Texture (no boxy flat paddles!).
   */
  function createPalmFrondTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 512);

    // Central spine rib
    ctx.strokeStyle = '#6da842';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(128, 496); ctx.lineTo(128, 24); ctx.stroke();

    // Feathered curved palm leaflets on both sides
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const y = 470 - t * 420;
      const span = Math.sin(t * Math.PI * 0.92 + 0.15) * 112;
      const fill = i % 2 === 0 ? '#4cb050' : '#3a9442';
      for (const side of [-1, 1]) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(128, y);
        ctx.quadraticCurveTo(128 + side * span * 0.6, y - 16, 128 + side * span, y + 18);
        ctx.quadraticCurveTo(128 + side * span * 0.55, y + 8, 128, y + 14);
        ctx.closePath();
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * Hand-painted Terracotta Roof Shingles Texture (straight from the Fire Emblem cottages in user's screenshot!).
   */
  function createRoofShingleTexture(baseHex, darkHex, hiHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let row = 0; row < 10; row++) {
      const y = row * 26;
      const offset = (row % 2) * 18;
      for (let x = -18; x < 274; x += 36) {
        ctx.fillStyle = (row + x) % 3 === 0 ? hiHex : baseHex;
        roundRectPath(ctx, x + offset + 2, y + 2, 32, 23, 6);
        ctx.fill();
        ctx.strokeStyle = darkHex;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function createPainterlyGroundTexture(mainHex, patchHex, pathHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = mainHex;
    ctx.fillRect(0, 0, 512, 512);

    // Organic painterly landscape patches (like the sweeping sunlit village meadow in Screenshot 1!)
    for (let i = 0; i < 42; i++) {
      const x = (i * 113) % 480 + 16;
      const y = (i * 157) % 480 + 16;
      const r = 28 + (i % 45);
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, patchHex);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }

    // Subtle cobblestone village lane radiating out behind the courtyard!
    if (pathHex) {
      ctx.strokeStyle = pathHex;
      ctx.lineWidth = 42;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(256, 256);
      ctx.quadraticCurveTo(210, 145, 165, 25);
      ctx.stroke();

      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.moveTo(256, 256);
      ctx.quadraticCurveTo(335, 175, 450, 95);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createSoftDotTexture(colorHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, colorHex);
    g.addColorStop(0.55, colorHex);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // ==================== HIGH-CRAFT 3D VILLAGE & NATURE PROP BUILDERS ====================
  function clearGroupDeep(grp) {
    while (grp.children.length > 0) {
      const ch = grp.children[0];
      grp.remove(ch);
      ch.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of ms) {
            if (m.map) m.map.dispose();
            if (m.bumpMap) m.bumpMap.dispose();
            m.dispose();
          }
        }
      });
    }
  }

  /**
   * Painterly Multi-Layer Leaf-Canopy Tree (casts REAL dappled leaf shadows across the grass!)
   */
  function addPainterlyTree(x, y, z, scale = 1, palette = ['#4fa84b', '#87d15c', '#296331']) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const barkMat = new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.9 });
    // Tapered organic trunk + branching fork
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.25, 1.35, 9), barkMat);
    trunk.position.y = 0.66;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    for (const [bx, bz, rz] of [[-0.22, 0.08, 0.55], [0.24, -0.06, -0.52]]) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.65, 7), barkMat);
      br.position.set(bx, 1.12, bz);
      br.rotation.z = rz;
      br.castShadow = true;
      g.add(br);
    }

    // Layered crossing alpha-cutout painterly foliage cards!
    const canopy = new THREE.Group();
    canopy.position.y = 1.65;
    const leafTex = createFoliageClusterTexture(palette[0], palette[1], palette[2]);
    const leafMat = new THREE.MeshStandardMaterial({
      map: leafTex,
      alphaTest: 0.42,
      transparent: false,
      side: THREE.DoubleSide,
      roughness: 0.78,
    });

    const cardGeo = new THREE.PlaneGeometry(1.55, 1.55);
    const placements = [
      [0, 0.22, 0, 0.2, 0.0, 1.15],
      [0, 0.20, 0, 0.2, Math.PI / 3, 1.12],
      [0, 0.20, 0, -0.2, (Math.PI * 2) / 3, 1.12],
      [-0.55, -0.10, 0.22, 0.35, 0.4, 0.88],
      [0.56, -0.08, 0.18, 0.32, -0.5, 0.90],
      [0.05, -0.10, -0.48, -0.35, 0.2, 0.88],
      [0.0, 0.52, 0.08, -1.15, 0.1, 0.95], // top dappled umbrella crown!
    ];
    for (const [px, py, pz, rx, ry, sc] of placements) {
      const card = new THREE.Mesh(cardGeo, leafMat);
      card.position.set(px, py, pz);
      card.rotation.set(rx, ry, 0);
      card.scale.setScalar(sc);
      card.castShadow = true;
      card.receiveShadow = true;
      canopy.add(card);
    }

    g.add(canopy);
    worldGroup.add(g);
    swayObjects.push({ obj: canopy, baseRotZ: 0, baseRotX: 0, phase: x * 0.7 + z * 0.5, amp: 0.065 });
  }

  /**
   * Handcrafted Fire-Emblem Storybook Timber Cottage (terracotta shingle roof, warm glowing windows, chimney + live smoke!)
   */
  function addStorybookCottage(x, y, z, rotY = 0, scale = 1, opts = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);

    const isSnow = !!opts.snow;
    const roofTex = isSnow
      ? createRoofShingleTexture('#eef6ff', '#b8d0e6', '#ffffff')
      : createRoofShingleTexture(opts.roofBase || '#cc6838', '#8a3e1d', '#e38352');

    const wallMat = new THREE.MeshStandardMaterial({ color: opts.wallColor || 0xf4ead4, roughness: 0.82 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8f887d, roughness: 0.88 });
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x634124, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.65 });
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffe494,
      emissive: 0xffb347,
      emissiveIntensity: opts.glowWindow ? 0.9 : 0.45,
      roughness: 0.3,
    });

    // Stone foundation plinth
    const found = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.28, 1.44), stoneMat);
    found.position.y = 0.14; found.castShadow = true; found.receiveShadow = true; g.add(found);

    // Warm plaster cottage walls
    const walls = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.92, 1.32), wallMat);
    walls.position.y = 0.74; walls.castShadow = true; walls.receiveShadow = true; g.add(walls);

    // Timber corner & roof beams (classic Fire Emblem Tudor cottage detail!)
    const postGeo = new THREE.BoxGeometry(0.10, 0.96, 0.10);
    for (const sx of [-0.80, 0.80]) {
      for (const sz of [-0.64, 0.64]) {
        const post = new THREE.Mesh(postGeo, beamMat);
        post.position.set(sx, 0.74, sz);
        g.add(post);
      }
    }
    const midBeam = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 1.36), beamMat);
    midBeam.position.y = 0.72;
    g.add(midBeam);

    // Wooden arched door + warm glowing mullioned windows!
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 0.06), beamMat);
    door.position.set(-0.34, 0.56, 0.66); g.add(door);

    const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.06), windowGlowMat);
    win1.position.set(0.34, 0.72, 0.66); g.add(win1);
    const win2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.36), windowGlowMat);
    win2.position.set(0.82, 0.72, 0.0); g.add(win2);

    // Steep pitched shingled gable roof (2 overhanging eaves slabs + gable triangles!)
    const roofSlopeL = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.10, 1.12), roofMat);
    roofSlopeL.position.set(0, 1.50, -0.44);
    roofSlopeL.rotation.x = -0.68;
    roofSlopeL.castShadow = true;
    g.add(roofSlopeL);

    const roofSlopeR = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.10, 1.12), roofMat);
    roofSlopeR.position.set(0, 1.50, 0.44);
    roofSlopeR.rotation.x = 0.68;
    roofSlopeR.castShadow = true;
    g.add(roofSlopeR);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.12, 0.14), beamMat);
    ridge.position.y = 1.88; g.add(ridge);

    // Gable end fill prisms
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-0.66, 0); gableShape.lineTo(0.66, 0); gableShape.lineTo(0, 0.66); gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.62, bevelEnabled: false });
    gableGeo.rotateY(Math.PI / 2);
    gableGeo.translate(-0.81, 1.20, 0);
    const gableMesh = new THREE.Mesh(gableGeo, wallMat);
    gableMesh.castShadow = true;
    g.add(gableMesh);

    // Stone chimney + soft drifting smoke wisps!
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.66, 0.28), stoneMat);
    chimney.position.set(0.46, 1.76, -0.26);
    chimney.castShadow = true;
    g.add(chimney);

    if (!opts.noSmoke) {
      const worldChimney = new THREE.Vector3(0.46, 2.15, -0.26).multiplyScalar(scale);
      worldChimney.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      worldChimney.add(new THREE.Vector3(x, y, z));
      const smokeTex = createSoftDotTexture('rgba(255, 255, 255, 0.72)');
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0.45, depthWrite: false }));
        sp.position.copy(worldChimney);
        worldGroup.add(sp);
        smokePuffs.push({
          sprite: sp,
          origin: worldChimney.clone(),
          age: (i / 4) * 2.8,
          life: 2.8,
        });
      }
    }

    worldGroup.add(g);
  }

  /**
   * Handcrafted Covered Wooden Merchant Wagon + Barrels (directly inspired by user's Screenshot 2!)
   */
  function addCoveredWagon(x, y, z, rotY = 0, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    g.scale.setScalar(scale);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a5b32, roughness: 0.8 });
    const darkWood = new THREE.MeshStandardMaterial({ color: 0x5c3a1d, roughness: 0.85 });
    const canvasMat = new THREE.MeshStandardMaterial({ color: 0xf4e8ce, roughness: 0.85 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.5, metalness: 0.4 });

    // Wooden wagon bed
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.72), woodMat);
    bed.position.y = 0.36; bed.castShadow = true; g.add(bed);

    // Arched cloth canopy over ribs!
    const tarp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.39, 1.12, 14, 1, false, 0, Math.PI),
      canvasMat
    );
    tarp.rotation.z = Math.PI / 2;
    tarp.position.y = 0.48;
    tarp.castShadow = true;
    g.add(tarp);

    // 3 arched timber support bands on canvas
    const ribGeo = new THREE.TorusGeometry(0.40, 0.025, 6, 14, Math.PI);
    for (const rx of [-0.42, 0, 0.42]) {
      const rib = new THREE.Mesh(ribGeo, darkWood);
      rib.position.set(rx, 0.48, 0);
      rib.rotation.y = Math.PI / 2;
      g.add(rib);
    }

    // 4 spoked wooden wagon wheels
    const wheelRimGeo = new THREE.TorusGeometry(0.22, 0.036, 8, 16);
    for (const wx of [-0.38, 0.38]) {
      for (const wz of [-0.38, 0.38]) {
        const w = new THREE.Group();
        w.position.set(wx, 0.24, wz);
        w.add(new THREE.Mesh(wheelRimGeo, darkWood));
        const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.03), woodMat);
        const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.03), woodMat);
        w.add(sp1, sp2);
        w.castShadow = true;
        g.add(w);
      }
    }

    // Cute wooden barrel & crate next to the wagon!
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 12), woodMat);
    barrel.position.set(0.84, 0.17, 0.24); barrel.castShadow = true; g.add(barrel);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.015, 6, 14), ironMat);
    band.rotation.x = Math.PI / 2; band.position.set(0.84, 0.25, 0.24); g.add(band);

    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), darkWood);
    crate.position.set(0.80, 0.14, -0.18); crate.rotation.y = 0.3; crate.castShadow = true; g.add(crate);

    worldGroup.add(g);
  }

  function addWoodenFence(x, y, z, rotY = 0, posts = 3) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const mat = new THREE.MeshStandardMaterial({ color: 0x805734, roughness: 0.88 });
    const span = (posts - 1) * 0.65;
    for (let i = 0; i < posts; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.08), mat);
      p.position.set(-span / 2 + i * 0.65, 0.22, 0);
      p.castShadow = true;
      g.add(p);
    }
    for (const ry of [0.16, 0.34]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(span + 0.12, 0.06, 0.05), mat);
      rail.position.y = ry;
      rail.castShadow = true;
      g.add(rail);
    }
    worldGroup.add(g);
  }

  function addStoneWell(x, y, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d887e, roughness: 0.88 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4526, roughness: 0.84 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xc26338, roughness: 0.68 });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x3b96bf, roughness: 0.12 });

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.44, 0.36, 14), stoneMat);
    ring.position.y = 0.18; ring.castShadow = true; g.add(ring);
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), waterMat);
    water.rotation.x = -Math.PI / 2; water.position.y = 0.37; g.add(water);

    for (const sx of [-0.34, 0.34]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 6), woodMat);
      post.position.set(sx, 0.66, 0); g.add(post);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.36, 4), roofMat);
    roof.rotation.y = Math.PI / 4; roof.position.y = 1.12; roof.castShadow = true; g.add(roof);
    worldGroup.add(g);
  }

  function addLanternPost(x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.5, metalness: 0.5 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe494 });

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.055, 1.35, 8), ironMat);
    pole.position.y = 0.68; pole.castShadow = true; g.add(pole);

    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), glowMat);
    lamp.position.y = 1.42; g.add(lamp);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 6), ironMat);
    cap.position.y = 1.56; g.add(cap);

    // Soft warm glow sprite halo around lantern!
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createSoftDotTexture('rgba(255, 212, 110, 0.85)'),
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      })
    );
    halo.position.y = 1.42;
    halo.scale.set(1.1, 1.1, 1);
    g.add(halo);
    worldGroup.add(g);
  }

  function addSnowPine(x, y, z, scale = 1) {
    // Multi-layered frosted pine foliage cards (richer than plain cones!)
    addPainterlyTree(x, y, z, scale, ['#2f735c', '#eaf5ff', '#1e4a3d']);
  }

  function addSnowman(x, y, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.45 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd93854, roughness: 0.5 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xff7b29, roughness: 0.5 });
    const coalMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6 });

    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), snowMat);
    bot.position.y = 0.38; bot.castShadow = true; g.add(bot);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 14), snowMat);
    head.position.y = 0.92; head.castShadow = true; g.add(head);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.065, 10, 20), redMat);
    scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.70; g.add(scarf);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 10), orangeMat);
    nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.92, 0.32); g.add(nose);
    for (const sx of [-0.10, 0.10]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), coalMat);
      eye.position.set(sx, 1.00, 0.26); g.add(eye);
    }
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.22, 14), redMat);
    hat.position.set(0, 1.24, 0); hat.rotation.z = -0.12; g.add(hat);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), snowMat);
    pom.position.set(0.03, 1.38, 0); g.add(pom);

    g.rotation.y = x > 0 ? -0.45 : 0.45;
    worldGroup.add(g);
    swayObjects.push({ obj: g, baseRotZ: 0, baseRotX: 0, phase: 1.2, amp: 0.035 });
  }

  function addIceCrystal(x, y, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.28,
      roughness: 0.16,
      metalness: 0.18,
      transparent: true,
      opacity: 0.88,
    });
    for (const [sx, sy, sz, r, h, rx, rz] of [[0, 0.48, 0, 0.20, 1.0, 0, 0], [0.22, 0.32, 0.1, 0.14, 0.68, 0.25, -0.35], [-0.20, 0.28, -0.08, 0.14, 0.62, -0.2, 0.3]]) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat);
      m.position.set(sx, sy, sz); m.rotation.set(rx, 0, rz);
      g.add(m);
    }
    worldGroup.add(g);
  }

  function addFeatheredPalmTree(x, y, z, scale = 1, leanDir = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x99673c, roughness: 0.86 });
    let curY = 0;
    let curX = 0;
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.14 - i * 0.012, 0.18 - i * 0.012, 0.44, 8), trunkMat);
      seg.position.set(curX, curY + 0.20, 0);
      seg.rotation.z = -leanDir * (0.08 + i * 0.04);
      seg.castShadow = true;
      g.add(seg);
      curX += leanDir * (0.04 + i * 0.02);
      curY += 0.40;
    }

    const crown = new THREE.Group();
    crown.position.set(curX, curY, 0);
    const frondMat = new THREE.MeshStandardMaterial({
      map: createPalmFrondTexture(),
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.58,
    });
    const frondGeo = new THREE.PlaneGeometry(0.86, 1.72);
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const fg = new THREE.Group();
      fg.rotation.y = ang;
      const f = new THREE.Mesh(frondGeo, frondMat);
      f.rotation.x = -Math.PI / 2 + 0.38;
      f.position.set(0, 0.14, 0.82);
      f.castShadow = true;
      fg.add(f);
      crown.add(fg);
    }

    const cocoMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1d, roughness: 0.6 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), cocoMat);
      c.position.set(Math.cos(a) * 0.14, -0.06, Math.sin(a) * 0.14);
      crown.add(c);
    }

    g.add(crown);
    worldGroup.add(g);
    swayObjects.push({ obj: crown, baseRotZ: 0, baseRotX: 0, phase: x + z, amp: 0.095 });
  }

  function addBeachUmbrella(x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.z = x > 0 ? -0.16 : 0.16;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.30, 8), new THREE.MeshStandardMaterial({ color: 0xe8d5b0, roughness: 0.6 }));
    pole.position.y = 0.65; g.add(pole);
    const redMat = new THREE.MeshStandardMaterial({ color: 0xe6495c, roughness: 0.48, side: THREE.DoubleSide });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.48, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) {
      const seg = new THREE.Mesh(
        new THREE.ConeGeometry(0.90, 0.32, 1, 1, true, (i / 8) * Math.PI * 2, (1 / 8) * Math.PI * 2),
        i % 2 === 0 ? redMat : whiteMat
      );
      seg.position.y = 1.32; seg.castShadow = true; g.add(seg);
    }
    worldGroup.add(g);
  }

  function addWindmill(x, y, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    g.rotation.y = x > 0 ? -0.38 : 0.38;

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x999184, roughness: 0.88 });
    const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf4ead4, roughness: 0.78 });
    const roofMat = new THREE.MeshStandardMaterial({ map: createRoofShingleTexture('#c75e34', '#853a1b', '#de7a4e'), roughness: 0.65 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x734a26, roughness: 0.75 });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.55, side: THREE.DoubleSide });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 0.68, 12), stoneMat);
    base.position.y = 0.34; base.castShadow = true; g.add(base);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.68, 1.75, 12), plasterMat);
    tower.position.y = 1.54; tower.castShadow = true; g.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.66, 12), roofMat);
    roof.position.y = 2.72; roof.castShadow = true; g.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.08), woodMat);
    door.position.set(0, 0.28, 0.76); g.add(door);

    const blades = new THREE.Group();
    blades.position.set(0, 2.22, 0.56);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 10), woodMat);
    hub.rotation.x = Math.PI / 2;
    blades.add(hub);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.42, 0.05), woodMat);
      spar.position.y = 0.71;
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.08, 0.025), sailMat);
      sail.position.set(0.19, 0.80, 0.02);
      arm.add(spar, sail);
      blades.add(arm);
    }
    g.add(blades);
    worldGroup.add(g);
    windmillBlades = blades;
  }

  function addMushroom(x, y, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.34, 10), new THREE.MeshStandardMaterial({ color: 0xf7edd9, roughness: 0.75 }));
    stem.position.y = 0.17; g.add(stem);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0xd9455f, roughness: 0.38 }));
    cap.position.y = 0.28; cap.castShadow = true; g.add(cap);
    const spotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), spotMat);
      sp.position.set(Math.cos(a) * 0.20, 0.43, Math.sin(a) * 0.20);
      g.add(sp);
    }
    worldGroup.add(g);
  }

  function addCloud(x, y, z, scale = 1, tint = 0xffffff, speed = 0.22) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.94, transparent: true, opacity: 0.86 });
    for (const [px, py, pz, r] of [[0, 0, 0, 0.70], [-0.65, -0.1, 0.1, 0.52], [0.68, -0.08, -0.05, 0.56], [0.2, 0.26, -0.1, 0.50]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
      m.position.set(px, py, pz); m.scale.set(1.25, 0.68, 0.88);
      g.add(m);
    }
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    worldGroup.add(g);
    clouds.push({ obj: g, speed, minX: -18, maxX: 18 });
  }

  function addRollingHill(x, y, z, rx, ry, rz, colorHex) {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9 })
    );
    hill.position.set(x, y, z);
    hill.scale.set(rx, ry, rz);
    hill.receiveShadow = true;
    worldGroup.add(hill);
  }

  /**
   * Instanced 3D Swaying Grass Blades (180–240 real individual grass blades around the arena at 1 draw call!)
   */
  function addInstancedGrassField(count, bladeColorHex) {
    const bladeGeo = new THREE.ConeGeometry(0.055, 0.36, 3);
    bladeGeo.translate(0, 0.18, 0);
    const bladeMat = new THREE.MeshStandardMaterial({ color: bladeColorHex, roughness: 0.78 });
    grassMesh = new THREE.InstancedMesh(bladeGeo, bladeMat, count);
    grassMesh.receiveShadow = true;
    grassMeta = [];

    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 8) {
      tries++;
      const gx = (Math.random() - 0.5) * 19;
      const gz = -9.8 + Math.random() * 14.5;
      // Stay cleanly outside the 9.6x9.6 chess courtyard!
      if (Math.abs(gx) < 5.05 && Math.abs(gz) < 5.05) continue;
      grassMeta.push({
        x: gx,
        y: -0.45,
        z: gz,
        rotY: Math.random() * Math.PI * 2,
        scale: 0.68 + Math.random() * 0.78,
        phase: gx * 0.55 + gz * 0.45,
      });
      placed++;
    }
    grassMesh.count = grassMeta.length;
    worldGroup.add(grassMesh);
  }

  // ==================== BUILD ALL 5 PAINTERLY SCENES ====================
  function buildSceneDiorama(sceneId) {
    clearGroupDeep(worldGroup);
    swayObjects = [];
    clouds = [];
    smokePuffs = [];
    grassMesh = null;
    grassMeta = [];
    windmillBlades = null;
    oceanMesh = null;
    oceanBaseZ = null;
    foamRing = null;

    const cfg = SCENES.find((s) => s.id === sceneId) || SCENES[0];

    // 1. Sky Dome + Soft Atmospheric Horizon Fog
    if (skyDome) {
      scene.remove(skyDome);
      skyDome.geometry.dispose();
      if (skyDome.material.map) skyDome.material.map.dispose();
      skyDome.material.dispose();
    }
    skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(46, 24, 16),
      new THREE.MeshBasicMaterial({
        map: createSkyTexture(cfg.skyTop, cfg.skyMid, cfg.skyBot),
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    );
    scene.add(skyDome);
    scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);

    // 2. Apply Painterly PBR Tile Albedo + Bump Maps & Lighting!
    if (refs) {
      refs.hemi.color.setHex(cfg.hemiSky);
      refs.hemi.groundColor.setHex(cfg.hemiGround);
      refs.hemi.intensity = cfg.hemiInt;
      refs.sun.color.setHex(cfg.sunColor);
      refs.sun.intensity = cfg.sunInt;
      refs.rim.color.setHex(cfg.rimColor);
      refs.rim.intensity = cfg.rimInt;

      if (refs.lightTopMat) {
        if (refs.lightTopMat.map) refs.lightTopMat.map.dispose();
        if (refs.lightTopMat.bumpMap) refs.lightTopMat.bumpMap.dispose();
        const pair = createPainterlyTilePair(cfg.tileLight[0], cfg.tileLight[1], false, sceneId);
        refs.lightTopMat.map = pair.map;
        refs.lightTopMat.bumpMap = pair.bumpMap;
        refs.lightTopMat.bumpScale = cfg.bumpScale;
        refs.lightTopMat.roughness = cfg.tileRoughness;
        refs.lightTopMat.needsUpdate = true;
      }
      if (refs.darkTopMat) {
        if (refs.darkTopMat.map) refs.darkTopMat.map.dispose();
        if (refs.darkTopMat.bumpMap) refs.darkTopMat.bumpMap.dispose();
        const pair = createPainterlyTilePair(cfg.tileDark[0], cfg.tileDark[1], true, sceneId);
        refs.darkTopMat.map = pair.map;
        refs.darkTopMat.bumpMap = pair.bumpMap;
        refs.darkTopMat.bumpScale = cfg.bumpScale;
        refs.darkTopMat.roughness = cfg.tileRoughness;
        refs.darkTopMat.needsUpdate = true;
      }
      if (refs.lightSideMat) refs.lightSideMat.color.setHex(cfg.sideLight);
      if (refs.darkSideMat) refs.darkSideMat.color.setHex(cfg.sideDark);
      if (refs.rimMat) {
        if (refs.rimMat.map) refs.rimMat.map.dispose();
        refs.rimMat.map = createPainterlyStoneRimTexture(cfg.rimColors);
        refs.rimMat.needsUpdate = true;
      }
      if (refs.darkBaseMat) refs.darkBaseMat.color.setHex(cfg.basePlinth);
      if (refs.groutMat) refs.groutMat.color.setHex(cfg.grout);
    }

    // 3. Build rich Fire-Emblem-style Painterly Village / Nature Props per scene!
    if (sceneId === 'focus') {
      // Calm low-glare matte sage-parchment tabletop backdrop — zero harsh white glare or distractions!
      const tabletop = new THREE.Mesh(
        new THREE.CircleGeometry(42, 48),
        new THREE.MeshStandardMaterial({
          color: 0x8b9a87,
          roughness: 0.96,
          metalness: 0.0,
        })
      );
      tabletop.rotation.x = -Math.PI / 2;
      tabletop.position.y = -0.46;
      tabletop.receiveShadow = true;
      worldGroup.add(tabletop);
    } else if (sceneId === 'meadow') {
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(38, 42),
        new THREE.MeshStandardMaterial({
          map: createPainterlyGroundTexture('#72ab58', 'rgba(136, 186, 92, 0.35)', 'rgba(218, 212, 194, 0.72)'),
          roughness: 0.92,
        })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.46;
      ground.receiveShadow = true;
      worldGroup.add(ground);

      addRollingHill(-10.5, -0.5, -10.5, 6.2, 2.2, 4.8, 0x619949);
      addRollingHill(10.8, -0.5, -10.8, 6.5, 2.3, 5.0, 0x69a350);

      // Terracotta-roofed Fire Emblem Village Cottages with rising chimney smoke!
      addStorybookCottage(-3.2, -0.45, -6.5, 0.32, 1.02);
      addStorybookCottage(3.5, -0.45, -6.7, -0.40, 0.96, { roofBase: '#bf5e34' });
      // Covered merchant wagon + barrels + stone well + wooden fences!
      addCoveredWagon(0.3, -0.45, -5.9, 0.18, 0.95);
      addStoneWell(-5.7, -0.45, -2.6, 0.95);
      addWoodenFence(-5.4, -0.45, 0.9, Math.PI / 2, 3);
      addWoodenFence(5.4, -0.45, 0.6, Math.PI / 2, 3);
      addLanternPost(-5.1, -0.45, -4.6);
      addLanternPost(5.1, -0.45, -4.6);

      // Layered Alpha-Cutout Painterly Leaf Trees (casting organic dappled shadows!)
      addPainterlyTree(-5.6, -0.45, -5.8, 1.24, ['#4ba348', '#8ad15c', '#285e2f']);
      addPainterlyTree(5.8, -0.45, -5.6, 1.28, ['#469c46', '#82cc58', '#25582c']);
      addPainterlyTree(-6.2, -0.45, 2.6, 1.10, ['#f28db2', '#ffd1e3', '#b85379']); // Cherry blossom!
      addPainterlyTree(6.2, -0.45, 2.8, 1.12, ['#4da64a', '#8dd460', '#2a6130']);

      addInstancedGrassField(200, 0x64a348);
      addCloud(-4.5, 4.5, -12.0, 1.35, 0xffffff, 0.24);
      addCloud(3.8, 4.9, -13.0, 1.50, 0xffffff, 0.20);
    } else if (sceneId === 'snow') {
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(38, 42),
        new THREE.MeshStandardMaterial({
          map: createPainterlyGroundTexture('#e3effa', 'rgba(186, 212, 238, 0.45)', 'rgba(182, 200, 220, 0.6)'),
          roughness: 0.62,
        })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.46;
      ground.receiveShadow = true;
      worldGroup.add(ground);

      addRollingHill(-9.5, -0.5, -10.5, 6.2, 2.4, 4.8, 0xd4e6f7);
      addRollingHill(9.8, -0.5, -10.6, 6.4, 2.5, 5.0, 0xdcebfa);

      // Cozy Snow-Capped Alpine Cabins with glowing amber windows & warm chimney smoke!
      addStorybookCottage(-3.4, -0.45, -6.6, 0.34, 1.0, { snow: true, wallColor: 0xe6dac5, glowWindow: true });
      addStorybookCottage(3.6, -0.45, -6.8, -0.38, 0.94, { snow: true, wallColor: 0xdfd2bc, glowWindow: true });
      addSnowman(-1.1, -0.45, -5.8, 0.96);
      addSnowman(1.6, -0.45, -5.9, 0.88);
      addIceCrystal(0.2, -0.45, -6.2, 1.05);
      addLanternPost(-5.1, -0.45, -4.5);
      addLanternPost(5.1, -0.45, -4.5);
      addWoodenFence(-5.5, -0.45, 0.6, Math.PI / 2, 3);

      addSnowPine(-5.6, -0.45, -5.8, 1.24);
      addSnowPine(5.8, -0.45, -5.7, 1.26);
      addSnowPine(-6.3, -0.45, 2.4, 1.08);
      addSnowPine(6.3, -0.45, 2.5, 1.08);

      addCloud(-4.8, 4.6, -12.0, 1.35, 0xffffff, 0.22);
      addCloud(3.8, 4.9, -12.8, 1.50, 0xf2f8ff, 0.18);
    } else if (sceneId === 'rain') {
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(38, 42),
        new THREE.MeshStandardMaterial({
          map: createPainterlyGroundTexture('#3c664a', 'rgba(42, 76, 56, 0.5)', 'rgba(130, 148, 156, 0.65)'),
          roughness: 0.28,
          metalness: 0.1,
        })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.46;
      ground.receiveShadow = true;
      worldGroup.add(ground);

      const puddleMat = new THREE.MeshStandardMaterial({
        color: 0x699cb8,
        roughness: 0.08,
        metalness: 0.35,
        transparent: true,
        opacity: 0.72,
      });
      for (const [px, pz, pr] of [[-5.6, -0.8, 1.35], [5.6, 0.6, 1.4], [-1.8, -5.8, 1.45], [2.4, -5.7, 1.3]]) {
        const pd = new THREE.Mesh(new THREE.CircleGeometry(pr, 20), puddleMat);
        pd.rotation.x = -Math.PI / 2; pd.position.set(px, -0.44, pz);
        worldGroup.add(pd);
      }

      // Cozy rain-soaked mossy stone cottage + warm glowing amber street lanterns!
      addStorybookCottage(-3.3, -0.45, -6.6, 0.30, 0.98, { roofBase: '#5d6d7a', wallColor: 0xc9cfc8, glowWindow: true });
      addStoneWell(2.8, -0.45, -5.9, 1.05);
      addLanternPost(-5.1, -0.45, -4.4);
      addLanternPost(5.1, -0.45, -4.4);
      addLanternPost(0.0, -0.45, -5.6);

      addPainterlyTree(-5.6, -0.45, -5.8, 1.26, ['#2b7049', '#4a9966', '#18422b']);
      addPainterlyTree(5.7, -0.45, -5.6, 1.28, ['#276944', '#469162', '#163d28']);
      addPainterlyTree(2.0, -0.45, -7.2, 1.12, ['#2c734b', '#4e9c6a', '#19452d']);
      addPainterlyTree(-6.2, -0.45, 2.2, 1.08, ['#2b7049', '#4a9966', '#18422b']);

      addMushroom(-1.3, -0.45, -5.5, 0.95);
      addMushroom(4.2, -0.45, -5.4, 0.90);
      addMushroom(-5.4, -0.45, 1.2, 0.88);
      addInstancedGrassField(160, 0x3a7048);

      addCloud(-4.8, 4.4, -11.6, 1.6, 0x94a8bc, 0.34);
      addCloud(1.4, 4.8, -12.4, 1.8, 0x879db2, 0.30);
    } else if (sceneId === 'beach') {
      const oceanGeo = new THREE.PlaneGeometry(68, 68, 36, 36);
      oceanGeo.rotateX(-Math.PI / 2);
      oceanBaseZ = Float32Array.from(oceanGeo.attributes.position.array);
      oceanMesh = new THREE.Mesh(
        oceanGeo,
        new THREE.MeshStandardMaterial({ color: 0x1ea8c7, roughness: 0.18, metalness: 0.16, flatShading: true })
      );
      oceanMesh.position.y = -0.58;
      oceanMesh.receiveShadow = true;
      worldGroup.add(oceanMesh);

      const island = new THREE.Mesh(
        new THREE.CylinderGeometry(7.0, 8.5, 0.56, 36),
        new THREE.MeshStandardMaterial({ color: 0xedd8a1, roughness: 0.86 })
      );
      island.position.y = -0.66;
      island.receiveShadow = true;
      worldGroup.add(island);

      foamRing = new THREE.Mesh(
        new THREE.RingGeometry(7.2, 7.9, 40),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
      );
      foamRing.rotation.x = -Math.PI / 2;
      foamRing.position.y = -0.45;
      worldGroup.add(foamRing);

      // Mediterranean coastal boathouse + feathered alpha-cutout palm trees + striped umbrella!
      addStorybookCottage(-3.2, -0.42, -6.1, 0.34, 0.88, { roofBase: '#d46246', wallColor: 0xfffaf0, noSmoke: true });
      addBeachUmbrella(2.2, -0.42, -5.8);
      addFeatheredPalmTree(-4.8, -0.42, -5.6, 1.08, 1);
      addFeatheredPalmTree(4.8, -0.42, -5.5, 1.12, -1);
      addFeatheredPalmTree(-5.9, -0.42, 0.8, 0.90, 1);
      addWoodenFence(5.3, -0.42, 0.5, Math.PI / 2, 3);

      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: 0xff6b6b, roughness: 0.5 })
      );
      star.scale.set(1.2, 0.28, 1.2);
      star.position.set(0.2, -0.36, -5.5);
      worldGroup.add(star);

      addCloud(-4.8, 4.6, -12.0, 1.35, 0xffffff, 0.32);
      addCloud(3.5, 4.9, -12.8, 1.55, 0xffffff, 0.26);
    } else if (sceneId === 'prairie') {
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(40, 42),
        new THREE.MeshStandardMaterial({
          map: createPainterlyGroundTexture('#75b052', 'rgba(176, 206, 92, 0.36)', 'rgba(214, 198, 160, 0.68)'),
          roughness: 0.90,
        })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.46;
      ground.receiveShadow = true;
      worldGroup.add(ground);

      addRollingHill(-10.0, -0.5, -10.8, 7.2, 2.7, 5.4, 0x649e44);
      addRollingHill(10.0, -0.5, -11.0, 7.5, 2.8, 5.5, 0x6ea84b);

      // Detailed Stone & Timber Spinning Windmill + Covered Wagon + Rustic Fences!
      addWindmill(-3.0, -0.45, -6.7, 1.06);
      addCoveredWagon(1.8, -0.45, -6.0, -0.25, 0.98);
      addWoodenFence(-5.4, -0.45, -1.2, Math.PI / 2, 4);
      addWoodenFence(5.4, -0.45, -0.8, Math.PI / 2, 4);

      addPainterlyTree(4.6, -0.45, -6.2, 1.22, ['#58a846', '#9ad964', '#316328']);
      addPainterlyTree(-6.0, -0.45, 2.0, 1.06, ['#68b34c', '#aad968', '#396b2b']);
      addPainterlyTree(6.2, -0.45, 2.4, 1.08, ['#58a846', '#9ad964', '#316328']);

      addInstancedGrassField(240, 0x72b548);
      addCloud(-5.2, 4.5, -11.8, 1.35, 0xffffff, 0.62);
      addCloud(1.8, 4.8, -12.6, 1.60, 0xffffff, 0.56);
    }
  }

  // ==================== 4 DYNAMIC 3D WEATHER SYSTEMS ====================
  function buildWeatherFX(weatherId) {
    clearGroupDeep(weatherGroup);
    weatherModeState = {
      snowPoints: null,
      snowVels: null,
      rainLines: null,
      rainData: null,
      rainRipples: [],
      windRibbons: [],
      leaves: [],
      sunMotes: null,
    };

    if (weatherId === 'snow') {
      const count = 260;
      const positions = new Float32Array(count * 3);
      const vels = [];
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 18;
        positions[i * 3 + 1] = Math.random() * 10;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 18;
        vels.push({ vy: 1.05 + Math.random() * 0.95, phase: Math.random() * Math.PI * 2, drift: 0.45 + Math.random() * 0.55 });
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pts = new THREE.Points(
        geo,
        new THREE.PointsMaterial({ map: createSoftDotTexture('rgba(255, 255, 255, 0.96)'), size: 0.24, transparent: true, opacity: 0.92, depthWrite: false })
      );
      weatherGroup.add(pts);
      weatherModeState.snowPoints = pts;
      weatherModeState.snowVels = vels;
    } else if (weatherId === 'rain') {
      const count = 220;
      const positions = new Float32Array(count * 6);
      const data = [];
      for (let i = 0; i < count; i++) {
        const rx = (Math.random() - 0.5) * 18;
        const ry = Math.random() * 11;
        const rz = (Math.random() - 0.5) * 18;
        const spd = 12.5 + Math.random() * 5.0;
        const len = 0.55 + Math.random() * 0.35;
        data.push({ x: rx, y: ry, z: rz, spd, len });
        positions[i * 6] = rx; positions[i * 6 + 1] = ry; positions[i * 6 + 2] = rz;
        positions[i * 6 + 3] = rx - 0.14; positions[i * 6 + 4] = ry - len; positions[i * 6 + 5] = rz + 0.06;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const lines = new THREE.LineSegments(
        geo,
        new THREE.LineBasicMaterial({ color: 0xe6f8ff, transparent: true, opacity: 0.78, depthWrite: false })
      );
      weatherGroup.add(lines);
      weatherModeState.rainLines = lines;
      weatherModeState.rainData = data;

      const ripGeo = new THREE.RingGeometry(0.06, 0.10, 18);
      for (let i = 0; i < 16; i++) {
        const rMesh = new THREE.Mesh(
          ripGeo,
          new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
        );
        rMesh.rotation.x = -Math.PI / 2;
        weatherGroup.add(rMesh);
        weatherModeState.rainRipples.push({ mesh: rMesh, age: Math.random() * 0.9, life: 0.65 + Math.random() * 0.45 });
      }
    } else if (weatherId === 'wind') {
      for (let i = 0; i < 10; i++) {
        const pts = [];
        for (let k = 0; k <= 12; k++) {
          const u = k / 12;
          pts.push(new THREE.Vector3(u * 3.6 - 1.8, Math.sin(u * Math.PI * 2) * 0.22, Math.cos(u * Math.PI) * 0.18));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const ribbon = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 18, 0.036, 6, false),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
        );
        weatherGroup.add(ribbon);
        weatherModeState.windRibbons.push({
          mesh: ribbon,
          x: -10 + Math.random() * 20,
          y: 0.7 + Math.random() * 3.8,
          z: (Math.random() - 0.5) * 11,
          speed: 7.5 + Math.random() * 4.5,
          phase: Math.random() * Math.PI * 2,
        });
      }

      const leafColors = currentSceneId === 'beach'
        ? [0xffffff, 0xbef2ff, 0xffe08a]
        : currentSceneId === 'snow'
          ? [0xffffff, 0xd8f3ff, 0xbae6fd]
          : [0x6fd45b, 0x9ae05c, 0xffb3c6, 0xffe066];
      const leafGeo = new THREE.PlaneGeometry(0.18, 0.11);
      for (let i = 0; i < 36; i++) {
        const m = new THREE.Mesh(
          leafGeo,
          new THREE.MeshBasicMaterial({ color: leafColors[i % leafColors.length], side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
        );
        m.position.set((Math.random() - 0.5) * 16, 0.5 + Math.random() * 4.5, (Math.random() - 0.5) * 14);
        weatherGroup.add(m);
        weatherModeState.leaves.push({
          mesh: m,
          vx: 3.4 + Math.random() * 2.8,
          vy: -0.35 - Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
          rotSpd: 3.0 + Math.random() * 4.0,
        });
      }
    } else {
      // Keep eye-care Focus scene 100% still with zero floating dust motes
      if (currentSceneId === 'focus') return;
      const count = 38;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 13;
        positions[i * 3 + 1] = 0.5 + Math.random() * 4.2;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 13;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pts = new THREE.Points(
        geo,
        new THREE.PointsMaterial({ map: createSoftDotTexture('rgba(255, 240, 150, 0.95)'), size: 0.18, transparent: true, opacity: 0.65, depthWrite: false })
      );
      weatherGroup.add(pts);
      weatherModeState.sunMotes = pts;
    }
  }

  // ==================== FRAME UPDATE ====================
  function update(dt, t) {
    if (!worldGroup || !weatherGroup) return;

    const windBoost = currentWeatherId === 'wind' ? 2.6 : currentWeatherId === 'rain' ? 1.5 : 1.0;

    for (const item of swayObjects) {
      const freq = currentWeatherId === 'wind' ? 3.8 : 1.9;
      item.obj.rotation.z = item.baseRotZ + Math.sin(t * freq + item.phase) * item.amp * windBoost;
      item.obj.rotation.x = item.baseRotX + Math.cos(t * freq * 0.8 + item.phase) * item.amp * 0.5 * windBoost;
    }

    // Sway hundreds of real 3D instanced grass blades in synchronized wind waves!
    if (grassMesh && grassMeta.length > 0 && tmpDummy) {
      const freq = currentWeatherId === 'wind' ? 4.2 : 2.1;
      const amp = currentWeatherId === 'wind' ? 0.34 : 0.12;
      for (let i = 0; i < grassMeta.length; i++) {
        const g = grassMeta[i];
        tmpDummy.position.set(g.x, g.y, g.z);
        tmpDummy.rotation.set(
          Math.cos(t * freq * 0.7 + g.phase) * amp * 0.5,
          g.rotY,
          Math.sin(t * freq + g.phase) * amp
        );
        tmpDummy.scale.setScalar(g.scale);
        tmpDummy.updateMatrix();
        grassMesh.setMatrixAt(i, tmpDummy.matrix);
      }
      grassMesh.instanceMatrix.needsUpdate = true;
    }

    // Gently rise cottage chimney smoke puffs!
    for (const sm of smokePuffs) {
      sm.age += dt;
      if (sm.age >= sm.life) sm.age -= sm.life;
      const p = sm.age / sm.life;
      const driftX = (currentWeatherId === 'wind' ? 1.4 : 0.45) * p;
      sm.sprite.position.set(sm.origin.x + driftX + Math.sin(t * 2 + p * 4) * 0.08, sm.origin.y + p * 1.45, sm.origin.z);
      const sc = 0.25 + p * 0.55;
      sm.sprite.scale.set(sc, sc, 1);
      sm.sprite.material.opacity = Math.sin(p * Math.PI) * 0.52;
    }

    for (const c of clouds) {
      c.obj.position.x += c.speed * windBoost * dt;
      if (c.obj.position.x > c.maxX) c.obj.position.x = c.minX;
    }

    if (windmillBlades) {
      windmillBlades.rotation.z -= (currentWeatherId === 'wind' ? 3.2 : 1.1) * dt;
    }

    if (oceanMesh && oceanBaseZ) {
      const pos = oceanMesh.geometry.attributes.position;
      const arr = pos.array;
      const waveAmp = currentWeatherId === 'wind' ? 0.20 : 0.12;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = oceanBaseZ[i];
        const bz = oceanBaseZ[i + 2];
        arr[i + 1] = Math.sin(bx * 0.55 + t * 2.2) * waveAmp + Math.cos(bz * 0.48 + t * 1.7) * waveAmp * 0.7;
      }
      pos.needsUpdate = true;
      if (foamRing) {
        const s = 1.0 + Math.sin(t * 2.4) * 0.03;
        foamRing.scale.set(s, s, 1);
        foamRing.material.opacity = 0.48 + Math.sin(t * 2.4) * 0.22;
      }
    }

    if (weatherModeState.snowPoints) {
      const pos = weatherModeState.snowPoints.geometry.attributes.position;
      const arr = pos.array;
      const vels = weatherModeState.snowVels;
      for (let i = 0; i < vels.length; i++) {
        const v = vels[i];
        arr[i * 3] += (Math.sin(t * 1.4 + v.phase) * v.drift + 0.35) * dt;
        arr[i * 3 + 1] -= v.vy * dt;
        arr[i * 3 + 2] += Math.cos(t * 1.1 + v.phase) * v.drift * 0.5 * dt;
        if (arr[i * 3 + 1] < -0.3) {
          arr[i * 3] = (Math.random() - 0.5) * 18;
          arr[i * 3 + 1] = 8.5 + Math.random() * 2;
          arr[i * 3 + 2] = (Math.random() - 0.5) * 18;
        }
      }
      pos.needsUpdate = true;
    }

    if (weatherModeState.rainLines) {
      const pos = weatherModeState.rainLines.geometry.attributes.position;
      const arr = pos.array;
      const data = weatherModeState.rainData;
      for (let i = 0; i < data.length; i++) {
        const d = data[i];
        d.x -= 2.4 * dt; d.y -= d.spd * dt; d.z += 0.8 * dt;
        if (d.y < -0.4) {
          d.x = (Math.random() - 0.5) * 18 + 1.5;
          d.y = 9.5 + Math.random() * 2.5;
          d.z = (Math.random() - 0.5) * 18;
        }
        arr[i * 6] = d.x; arr[i * 6 + 1] = d.y; arr[i * 6 + 2] = d.z;
        arr[i * 6 + 3] = d.x - 0.16; arr[i * 6 + 4] = d.y - d.len; arr[i * 6 + 5] = d.z + 0.06;
      }
      pos.needsUpdate = true;

      for (const rip of weatherModeState.rainRipples) {
        rip.age += dt;
        if (rip.age >= rip.life) {
          rip.age = 0;
          const onBoard = Math.random() < 0.65;
          const rx = onBoard ? (Math.random() - 0.5) * 7.6 : (Math.random() < 0.5 ? -5.8 : 5.8) + (Math.random() - 0.5) * 1.4;
          const rz = onBoard ? (Math.random() - 0.5) * 7.6 : (Math.random() - 0.5) * 7.0;
          rip.mesh.position.set(rx, onBoard ? 0.21 : -0.42, rz);
        }
        const p = rip.age / rip.life;
        rip.mesh.scale.setScalar(0.5 + p * 3.0);
        rip.mesh.material.opacity = (1 - p) * 0.68;
      }
    }

    if (weatherModeState.windRibbons.length > 0) {
      for (const rb of weatherModeState.windRibbons) {
        rb.x += rb.speed * dt;
        if (rb.x > 11) {
          rb.x = -11 - Math.random() * 3;
          rb.y = 0.7 + Math.random() * 3.6;
          rb.z = (Math.random() - 0.5) * 10;
        }
        rb.mesh.position.set(rb.x, rb.y + Math.sin(t * 3.2 + rb.phase) * 0.18, rb.z);
        const edgeFade = Math.max(0, 1 - Math.abs(rb.x) / 10.5);
        rb.mesh.material.opacity = edgeFade * 0.72;
      }
    }

    if (weatherModeState.leaves.length > 0) {
      for (const lf of weatherModeState.leaves) {
        lf.mesh.position.x += lf.vx * dt;
        lf.mesh.position.y += (lf.vy + Math.sin(t * 4.5 + lf.phase) * 0.7) * dt;
        lf.mesh.position.z += Math.cos(t * 2.8 + lf.phase) * 0.8 * dt;
        lf.mesh.rotation.x += lf.rotSpd * dt;
        lf.mesh.rotation.y += lf.rotSpd * 0.8 * dt;
        if (lf.mesh.position.x > 9.5 || lf.mesh.position.y < -0.2) {
          lf.mesh.position.set(-9.5 - Math.random() * 2, 1.0 + Math.random() * 4.2, (Math.random() - 0.5) * 12);
        }
      }
    }

    if (weatherModeState.sunMotes) {
      weatherModeState.sunMotes.rotation.y = t * 0.08;
      weatherModeState.sunMotes.position.y = Math.sin(t * 0.9) * 0.18;
    }
  }

  function init(threeScene, sceneRefs) {
    THREE = window.THREE;
    scene = threeScene;
    refs = sceneRefs;
    tmpDummy = new THREE.Object3D();

    worldGroup = new THREE.Group();
    weatherGroup = new THREE.Group();
    scene.add(worldGroup);
    scene.add(weatherGroup);

    buildSceneDiorama(currentSceneId);
    buildWeatherFX(currentWeatherId);
  }

  function setScene(sceneId, autoMatchWeather = true) {
    const found = SCENES.find((s) => s.id === sceneId);
    if (!found) return currentWeatherId;
    currentSceneId = found.id;
    if (autoMatchWeather) currentWeatherId = found.defaultWeather;
    if (scene && worldGroup) {
      buildSceneDiorama(currentSceneId);
      buildWeatherFX(currentWeatherId);
    }
    return currentWeatherId;
  }

  function setWeather(weatherId) {
    const found = WEATHERS.find((w) => w.id === weatherId);
    if (!found) return;
    currentWeatherId = found.id;
    if (scene && weatherGroup) buildWeatherFX(currentWeatherId);
  }

  root.ChessWorld3D = {
    SCENES,
    WEATHERS,
    init,
    setScene,
    setWeather,
    update,
    getScene: () => currentSceneId,
    getWeather: () => currentWeatherId,
  };
})(typeof window !== 'undefined' ? window : globalThis);
