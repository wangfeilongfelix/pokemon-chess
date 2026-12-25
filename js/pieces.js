/**
 * ChessPieces — Official Pokédex Artwork Chess Tokens + Classic Staunton SVGs
 *
 * White Team (小智队 — Warm White-Gold Medallion Base):
 *   K: 小智 (Ash)
 *   Q: 皮卡丘 (Pikachu — #25 Official Artwork)
 *   R: 小火龙 (Charmander — #4 Official Artwork)
 *   B: 妙蛙种子 (Bulbasaur — #1 Official Artwork)
 *   N: 甲贺忍蛙 (Greninja — #658 Official Artwork)
 *   P: 伊布 (Eevee — #133 Official Artwork)
 *
 * Black Team (竹兰队 — Deep Midnight-Purple Medallion Base):
 *   k: 竹兰 (Cynthia)
 *   q: 梦幻 (Mew — #151 Official Artwork)
 *   r: 烈咬陆鲨 (Garchomp — #445 Official Artwork)
 *   b: 果然翁 (Wobbuffet — #202 Official Artwork)
 *   n: 谜拟Q (Mimikyu — #778 Official Artwork)
 *   p: 可达鸭 (Psyduck — #54 Official Artwork)
 */
(function (root) {
  'use strict';

  const ASSET_VER = 'v36';

  const POKEMON_INFO = {
    w: {
      k: { name: '小智国王', short: '小智', role: '国王', moveTip: '我是训练家小智！每次能向周围走一格，大家都要保护好队长喔！' },
      q: { name: '皮卡丘王后', short: '皮卡丘', role: '王后', moveTip: '皮卡皮卡！我是小智的王牌皮卡丘王后！横着、竖着、斜着都能走很远！' },
      r: { name: '小火龙战车', short: '小火龙', role: '战车', moveTip: '我是小火龙战车！横着竖着直直冲过去，喷射火焰超厉害！' },
      b: { name: '妙蛙种子大象', short: '妙蛙种子', role: '大象', moveTip: '我是妙蛙种子！沿着斜线飞速滑过去，藤鞭出击！' },
      n: { name: '甲贺忍蛙小马', short: '甲贺忍蛙', role: '小马', moveTip: '我是忍者甲贺忍蛙！我走L字轻功跳过去，还能跳过挡路的棋子！' },
      p: { name: '伊布小兵', short: '伊布', role: '小兵', moveTip: '我是可爱的伊布小兵！往前走、斜着吃；冲到底线就能进化请出皮卡丘王后！' },
    },
    b: {
      k: { name: '竹兰国王', short: '竹兰', role: '国王', moveTip: '神奥冠军竹兰，每次走一格，把她围住将死就赢啦！' },
      q: { name: '梦幻王后', short: '梦幻', role: '王后', moveTip: '可爱的幻之宝可梦梦幻，横竖斜都能飞过去，要小心它喔！' },
      r: { name: '烈咬陆鲨战车', short: '烈咬陆鲨', role: '战车', moveTip: '竹兰的烈咬陆鲨战车，横着竖着直直冲过来！' },
      b: { name: '果然翁大象', short: '果然翁', role: '大象', moveTip: '搞笑的果然翁大象，会沿着斜线偷袭喔！' },
      n: { name: '谜拟Q小马', short: '谜拟Q', role: '小马', moveTip: '神秘的谜拟Q，会跳L字绕过棋子偷袭！' },
      p: { name: '可达鸭小兵', short: '可达鸭', role: '小兵', moveTip: '呆萌的可达鸭小兵，往前走、斜着吃！' },
    },
  };

  const ROLE_SYMBOLS = { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' };

  function sculptTokenHTML(color, type) {
    const canonicalKey = `w_${type}`;
    const info = POKEMON_INFO.w[type];
    const isTrainer = type === 'k';
    const imgClass = isTrainer ? 'poke-img poke-img-trainer' : 'poke-img';
    const sideLabel = color === 'w' ? '白玉' : '黑曜';
    return `
      <div class="poke-token poke-token-sculpt poke-token-sculpt-${color}" aria-label="${sideLabel}${info.role}">
        <div class="poke-medallion poke-medallion-sculpt-${color}"></div>
        <img class="${imgClass}" src="assets/${canonicalKey}.png?${ASSET_VER}" alt="${sideLabel}${info.role}" draggable="false" />
        <span class="poke-role-badge poke-role-sculpt-${color}">${ROLE_SYMBOLS[type]}</span>
      </div>
    `;
  }

  function pokemonTokenHTML(color, type) {
    const key = `${color}_${type}`;
    const info = POKEMON_INFO[color][type];
    const isTrainer = type === 'k';
    const imgClass = isTrainer ? 'poke-img poke-img-trainer' : 'poke-img';
    return `
      <div class="poke-token poke-token-${color}" aria-label="${info.name}">
        <div class="poke-medallion poke-medallion-${color}"></div>
        <img class="${imgClass}" src="assets/${key}.png?${ASSET_VER}" alt="${info.name}" draggable="false" />
        <span class="poke-role-badge poke-role-${color}">${ROLE_SYMBOLS[type]}</span>
      </div>
    `;
  }

  function classicSVG(color, type) {
    const fill = color === 'w' ? '#FFFDF9' : '#31394D';
    const stroke = color === 'w' ? '#2A2D3E' : '#141824';
    const accent = color === 'w' ? '#E9DFCE' : '#4E5A78';
    const detail = color === 'w' ? '#2A2D3E' : '#EBF0FF';

    const shapes = {
      k: `
        <path d="M50 14 L50 28 M43 21 L57 21" stroke="${stroke}" stroke-width="5" stroke-linecap="round"/>
        <path d="M34 36 C34 26 46 26 50 34 C54 26 66 26 66 36 C66 47 58 55 58 63 L42 63 C42 55 34 47 34 36 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="33" y="63" width="34" height="8" rx="3" fill="${accent}" stroke="${stroke}" stroke-width="3"/>
        <path d="M27 83 C27 74 34 71 50 71 C66 71 73 74 73 83 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
      `,
      q: `
        <circle cx="24" cy="27" r="4.5" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
        <circle cx="37" cy="20" r="4.5" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
        <circle cx="50" cy="17" r="4.5" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
        <circle cx="63" cy="20" r="4.5" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
        <circle cx="76" cy="27" r="4.5" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
        <path d="M26 32 L36 62 L64 62 L74 32 L61 46 L62 25 L50 44 L38 25 L39 46 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round"/>
        <rect x="33" y="62" width="34" height="8" rx="3" fill="${accent}" stroke="${stroke}" stroke-width="3"/>
        <path d="M27 83 C27 74 34 70 50 70 C66 70 73 74 73 83 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5"/>
      `,
      r: `
        <path d="M30 20 L30 35 L37 35 L37 64 L63 64 L63 35 L70 35 L70 20 L60 20 L60 28 L54 28 L54 20 L46 20 L46 28 L40 28 L40 20 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
        <line x1="37" y1="36" x2="63" y2="36" stroke="${detail}" stroke-width="2.5"/>
        <rect x="32" y="64" width="36" height="8" rx="3" fill="${accent}" stroke="${stroke}" stroke-width="3"/>
        <path d="M26 83 C26 75 32 72 50 72 C68 72 74 75 74 83 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5"/>
      `,
      b: `
        <circle cx="50" cy="18" r="5.5" fill="${fill}" stroke="${stroke}" stroke-width="3"/>
        <path d="M50 24 C36 33 34 50 40 63 L60 63 C66 50 64 33 50 24 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5"/>
        <path d="M44 43 L56 43 M50 37 L50 49" stroke="${detail}" stroke-width="2.8" stroke-linecap="round"/>
        <rect x="34" y="63" width="32" height="7" rx="3" fill="${accent}" stroke="${stroke}" stroke-width="3"/>
        <path d="M27 83 C27 74 34 70 50 70 C66 70 73 74 73 83 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5"/>
      `,
      n: `
        <path d="M34 71 C34 55 43 49 46 43 C41 44 33 47 28 45 C23 43 24 35 30 30 C36 25 44 19 49 17 L54 22 C63 24 70 34 69 51 C69 60 66 66 66 71 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="40" cy="31" r="3" fill="${detail}"/>
        <path d="M27 83 C27 74 34 70 50 70 C66 70 73 74 73 83 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5"/>
      `,
      p: `
        <circle cx="50" cy="32" r="13" fill="${fill}" stroke="${stroke}" stroke-width="3.5"/>
        <path d="M41 44 C38 54 34 62 34 71 L66 71 C66 62 62 54 59 44 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M28 83 C28 74 35 71 50 71 C65 71 72 74 72 83 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.5"/>
      `,
    };

    return `<svg viewBox="0 0 100 100" class="piece-svg" aria-label="${color}${type}">${shapes[type]}</svg>`;
  }

  const STICKERS = [
    { id: 'pikachu', name: '王牌皮卡丘', starsNeeded: 2, emoji: '⚡', bg: '#FFF3B0', svgKey: 'w_q' },
    { id: 'eevee', name: '超萌小伊布', starsNeeded: 4, emoji: '🦊', bg: '#FFE8CC', svgKey: 'w_p' },
    { id: 'bulbasaur', name: '元气妙蛙种子', starsNeeded: 6, emoji: '🌱', bg: '#D8F3DC', svgKey: 'w_b' },
    { id: 'charmander', name: '火焰小火龙', starsNeeded: 8, emoji: '🔥', bg: '#FFE5D9', svgKey: 'w_r' },
    { id: 'greninja', name: '忍者甲贺忍蛙', starsNeeded: 10, emoji: '💧', bg: '#DBEAFE', svgKey: 'w_n' },
    { id: 'ash', name: '训练家小智', starsNeeded: 12, emoji: '🧢', bg: '#E0F2FE', svgKey: 'w_k' },
    { id: 'psyduck', name: '呆萌可达鸭', starsNeeded: 15, emoji: '🦆', bg: '#FEF3C7', svgKey: 'b_p' },
    { id: 'wobbuffet', name: '搞笑果然翁', starsNeeded: 18, emoji: '🛡️', bg: '#CFFAFE', svgKey: 'b_b' },
    { id: 'mimikyu', name: '神秘谜拟Q', starsNeeded: 21, emoji: '👻', bg: '#E9D5FF', svgKey: 'b_n' },
    { id: 'garchomp', name: '霸气烈咬陆鲨', starsNeeded: 24, emoji: '🦈', bg: '#BFDBFE', svgKey: 'b_r' },
    { id: 'mew', name: '幻之宝可梦梦幻', starsNeeded: 28, emoji: '🩷', bg: '#FCE7F3', svgKey: 'b_q' },
    { id: 'cynthia', name: '神奥冠军竹兰', starsNeeded: 32, emoji: '👑', bg: '#FDE68A', svgKey: 'b_k' },
  ];

  function getPieceSVG(color, type, theme = 'classic') {
    if (theme === 'classic') return classicSVG(color, type);
    if (theme === 'sculpt') return sculptTokenHTML(color, type);
    return pokemonTokenHTML(color, type);
  }

  function getPokemonName(color, type, theme = 'classic') {
    if (theme === 'classic') {
      return (color === 'w' ? '白方' : '黑方') + POKEMON_INFO[color][type].role;
    }
    if (theme === 'sculpt') {
      return (color === 'w' ? '白方' : '黑方') + POKEMON_INFO.w[type].name;
    }
    return POKEMON_INFO[color][type].name;
  }

  function getPokemonShort(color, type, theme = 'classic') {
    if (theme === 'classic') return POKEMON_INFO[color][type].role;
    if (theme === 'sculpt') return (color === 'w' ? '白' : '黑') + POKEMON_INFO.w[type].role;
    return POKEMON_INFO[color][type].short;
  }

  const api = {
    POKEMON_INFO,
    STICKERS,
    getPieceSVG,
    getPokemonName,
    getPokemonShort,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.ChessPieces = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
