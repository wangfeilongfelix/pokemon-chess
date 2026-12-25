/**
 * KidAudio — All-Star Approved Real Anime Pokémon Voice Pools + Capture Skill FX
 * ZERO AI TTS! Every single Pokémon uses the exact auditioned voice clips approved by parent!
 *
 * White Team (小智队):
 *   w_q (皮卡丘): 5 random real Otani Ikue Japanese cries + real Thunderbolt skill!
 *   w_p (伊布):   4 random real Aoi Yuki Japanese cries!
 *   w_r (小火龙): charmander_cute_1..3.mp3 (3 Mandarin Ep17 cute baby hums!)
 *   w_b (妙蛙种子): bulbasaur_cute_1..3.mp3 (3 cute anime "达内达内!" cries!)
 *   w_n (甲贺忍蛙): greninja_cool_1..3.mp3 (3 zero-BGM cool aloof short anime Greninja cries!)
 *   w_k (小智):   ash_cn_1..3.mp3 (3 official Mandarin VA 汪世玮 studio dry-mic Chinese lines!)
 *
 * Black Team (竹兰队):
 *   b_q (梦幻):     4 random real Japanese Mew cries!
 *   b_r (烈咬陆鲨): garchomp_cool_1..3.mp3 (3 sleek cool deep dragon-shark / mach-jet sounds, zero harsh noise & zero BGM!)
 *   b_b (果然翁):   wobbuffet_sonansu_1..3.mp3 (3 classic Chinese anime "索纳斯!" cries!)
 *   b_n (谜拟Q):    mimikyu_1.mp3
 *   b_p (可达鸭):   psyduck_1.mp3
 *   b_k (竹兰):     cynthia_yujie_1,2,3,5,6.mp3 (5 zero-BGM studio dry-mic Pokémon Masters EX Cynthia 御姐 interjections!)
 */
(function (root) {
  'use strict';

  const VER = 'v45';
  let audioCtx = null;
  let soundEnabled = true;
  let unlocked = false;
  let currentVoiceAudio = null;
  let currentSkillAudio = null;
  const lastPickedMap = new Map();
  const clipCache = new Map();

  const VOICE_POOLS = {
    w_k: [
      { url: `sounds/sfx/ash_cn_1.mp3?${VER}`, volume: 0.84 },
      { url: `sounds/sfx/ash_cn_2.mp3?${VER}`, volume: 0.84 },
      { url: `sounds/sfx/ash_cn_3.mp3?${VER}`, volume: 0.84 },
    ],
    w_q: [
      { url: `sounds/sfx/pika_tap_1.mp3?${VER}`, volume: 0.92 },
      { url: `sounds/sfx/pika_tap_2.mp3?${VER}`, volume: 0.92 },
      { url: `sounds/sfx/pika_tap_3.mp3?${VER}`, volume: 0.92 },
      { url: `sounds/sfx/pika_tap_4.mp3?${VER}`, volume: 0.92 },
      { url: `sounds/sfx/pika_tap_5.mp3?${VER}`, volume: 0.92 },
    ],
    w_p: [
      { url: `sounds/sfx/eevee_1.mp3?${VER}`, volume: 0.92 },
      { url: `sounds/sfx/eevee_2.mp3?${VER}`, volume: 0.9 },
      { url: `sounds/sfx/eevee_3.mp3?${VER}`, volume: 0.9 },
      { url: `sounds/sfx/eevee_4.mp3?${VER}`, volume: 0.88, maxMs: 3200 },
    ],
    w_r: [
      { url: `sounds/sfx/charmander_cute_1.mp3?${VER}`, volume: 0.78 },
      { url: `sounds/sfx/charmander_cute_2.mp3?${VER}`, volume: 0.78 },
      { url: `sounds/sfx/charmander_cute_3.mp3?${VER}`, volume: 0.78 },
    ],
    w_b: [
      { url: `sounds/sfx/bulbasaur_cute_1.mp3?${VER}`, volume: 0.80 },
      { url: `sounds/sfx/bulbasaur_cute_2.mp3?${VER}`, volume: 0.80 },
      { url: `sounds/sfx/bulbasaur_cute_3.mp3?${VER}`, volume: 0.80 },
    ],
    w_n: [
      { url: `sounds/sfx/greninja_cool_1.mp3?${VER}`, volume: 0.84 },
      { url: `sounds/sfx/greninja_cool_2.mp3?${VER}`, volume: 0.84 },
      { url: `sounds/sfx/greninja_cool_3.mp3?${VER}`, volume: 0.84 },
    ],
    b_k: [
      { url: `sounds/sfx/cynthia_yujie_1.mp3?${VER}`, volume: 0.82 },
      { url: `sounds/sfx/cynthia_yujie_2.mp3?${VER}`, volume: 0.82 },
      { url: `sounds/sfx/cynthia_yujie_3.mp3?${VER}`, volume: 0.80 },
      { url: `sounds/sfx/cynthia_yujie_5.mp3?${VER}`, volume: 0.80 },
      { url: `sounds/sfx/cynthia_yujie_6.mp3?${VER}`, volume: 0.80 },
    ],
    b_q: [
      { url: `sounds/sfx/mew_1.mp3?${VER}`, volume: 0.92 },
      { url: `sounds/sfx/mew_2.mp3?${VER}`, volume: 0.92 },
      { url: `sounds/sfx/mew_3.mp3?${VER}`, volume: 0.92 },
      { url: `sounds/sfx/mew_4.mp3?${VER}`, volume: 0.92 },
    ],
    b_r: [
      { url: `sounds/sfx/garchomp_cool_1.mp3?${VER}`, volume: 0.78 },
      { url: `sounds/sfx/garchomp_cool_2.mp3?${VER}`, volume: 0.76 },
      { url: `sounds/sfx/garchomp_cool_3.mp3?${VER}`, volume: 0.76 },
    ],
    b_b: [
      { url: `sounds/sfx/wobbuffet_sonansu_1.mp3?${VER}`, volume: 0.80 },
      { url: `sounds/sfx/wobbuffet_sonansu_2.mp3?${VER}`, volume: 0.80 },
      { url: `sounds/sfx/wobbuffet_sonansu_3.mp3?${VER}`, volume: 0.80 },
    ],
    b_n: [
      { url: `sounds/sfx/mimikyu_1.mp3?${VER}`, volume: 0.78 },
    ],
    b_p: [
      { url: `sounds/sfx/psyduck_1.mp3?${VER}`, volume: 0.9 },
    ],
  };

  const CAPTURE_SKILLS = {
    w_q: { name: '十万伏特', emoji: '⚡', color: '#FFD166', sound: `sounds/sfx/pika_thunderbolt.mp3?${VER}`, synth: 'electric', volume: 0.9 },
    w_r: { name: '喷射火焰', emoji: '🔥', color: '#FF6B35', sound: `sounds/sfx/skill_super.mp3?${VER}`, synth: 'fire', volume: 0.8 },
    w_b: { name: '藤鞭出击', emoji: '🌿', color: '#52B788', sound: `sounds/sfx/skill_super.mp3?${VER}`, synth: 'slash', volume: 0.78 },
    w_n: { name: '飞水手里剑', emoji: '💧', color: '#38BDF8', sound: `sounds/sfx/skill_super.mp3?${VER}`, synth: 'water', volume: 0.8 },
    w_p: { name: '电光一闪', emoji: '✨', color: '#F59E0B', sound: `sounds/sfx/skill_super.mp3?${VER}`, synth: 'spark', volume: 0.78 },
    w_k: { name: '去吧！精灵球', emoji: '🔴', color: '#EF476F', sound: `sounds/sfx/pokeball_pop.mp3?${VER}`, synth: 'ball', volume: 0.86 },
    b_q: { name: '精神强念', emoji: '💖', color: '#F472B6', sound: `sounds/sfx/skill_super.mp3?${VER}`, synth: 'psychic', volume: 0.78 },
    b_r: { name: '龙爪猛击', emoji: '💥', color: '#3B82F6', sound: `sounds/sfx/skill_super.mp3?${VER}`, synth: 'spark', volume: 0.72 },
    b_b: { name: '双倍奉还', emoji: '🛡️', color: '#22D3EE', sound: `sounds/sfx/skill_super.mp3?${VER}`, synth: 'spark', volume: 0.78 },
    b_n: { name: '暗影爪', emoji: '👻', color: '#A855F7', sound: `sounds/sfx/skill_super.mp3?${VER}`, synth: 'shadow', volume: 0.78 },
    b_p: { name: '念力水枪', emoji: '💧', color: '#FACC15', sound: `sounds/sfx/skill_super.mp3?${VER}`, synth: 'water', volume: 0.78 },
    b_k: { name: '冠军指令', emoji: '👑', color: '#F59E0B', sound: `sounds/sfx/skill_super.mp3?${VER}`, synth: 'slash', volume: 0.78 },
  };

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem('pokechess_audio_v2') || '{}');
      if (typeof saved.sound === 'boolean') soundEnabled = saved.sound;
    } catch (_) {}
  }

  function saveSettings() {
    try {
      localStorage.setItem('pokechess_audio_v2', JSON.stringify({ sound: soundEnabled }));
    } catch (_) {}
  }

  function ensureContext() {
    if (!audioCtx && typeof window !== 'undefined') {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    return audioCtx;
  }

  function runWithAudioCtx(fn) {
    if (!soundEnabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => { try { fn(ctx); } catch (_) {} }).catch(() => {});
    } else {
      try { fn(ctx); } catch (_) {}
    }
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    const ctx = ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function playTone(freq, startOffset, duration, type = 'sine', volume = 0.16) {
    runWithAudioCtx((ctx) => {
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    });
  }

  function playSweep(startFreq, endFreq, startOffset, duration, type = 'triangle', volume = 0.15) {
    runWithAudioCtx((ctx) => {
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    });
  }

  function playElementalLayer(kind) {
    switch (kind) {
      case 'spark':
        playTone(1174, 0, 0.05, 'triangle', 0.14);
        playTone(1568, 0.05, 0.06, 'triangle', 0.14);
        playTone(2093, 0.1, 0.09, 'sine', 0.14);
        break;
      case 'slash':
        playSweep(1300, 420, 0, 0.13, 'triangle', 0.14);
        playTone(1760, 0.06, 0.09, 'sine', 0.13);
        break;
      case 'water':
        playSweep(480, 960, 0, 0.1, 'sine', 0.15);
        playSweep(640, 1280, 0.08, 0.12, 'sine', 0.14);
        break;
      case 'fire':
        playSweep(240, 620, 0, 0.15, 'triangle', 0.14);
        playSweep(580, 260, 0.14, 0.16, 'sine', 0.14);
        break;
      case 'psychic':
        playTone(880, 0, 0.12, 'sine', 0.14);
        playTone(1174.66, 0.06, 0.14, 'sine', 0.14);
        playTone(1567.98, 0.12, 0.18, 'sine', 0.14);
        break;
      case 'shadow':
        playSweep(560, 300, 0, 0.15, 'sine', 0.15);
        playSweep(720, 360, 0.09, 0.16, 'sine', 0.13);
        break;
      default:
        break;
    }
  }

  function playMP3(url, opts = {}) {
    if (!soundEnabled) return null;
    const volume = opts.volume !== undefined ? opts.volume : 0.85;
    const maxMs = opts.maxMs || 0;
    const slot = opts.slot || 'voice';

    if (slot === 'voice' && currentVoiceAudio) {
      try { currentVoiceAudio.pause(); currentVoiceAudio.currentTime = 0; } catch (_) {}
    }
    if (slot === 'skill' && currentSkillAudio) {
      try { currentSkillAudio.pause(); currentSkillAudio.currentTime = 0; } catch (_) {}
    }

    let audio = clipCache.get(url);
    if (!audio) {
      audio = new Audio(url);
      audio.preload = 'auto';
      clipCache.set(url, audio);
    } else {
      audio.currentTime = 0;
    }

    audio.volume = volume;
    if (slot === 'voice') currentVoiceAudio = audio;
    else currentSkillAudio = audio;

    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => { if (opts.onFail) opts.onFail(); });
    }

    if (maxMs > 0) {
      setTimeout(() => {
        if ((slot === 'voice' && currentVoiceAudio === audio) || (slot === 'skill' && currentSkillAudio === audio)) {
          try { audio.pause(); audio.currentTime = 0; } catch (_) {}
        }
      }, maxMs);
    }

    return audio;
  }

  function stopAudio() {
    for (const a of [currentVoiceAudio, currentSkillAudio]) {
      if (a) {
        try { a.pause(); a.currentTime = 0; } catch (_) {}
      }
    }
    currentVoiceAudio = null;
    currentSkillAudio = null;
  }

  function pickNonRepeating(key, arr) {
    if (arr.length <= 1) return arr[0];
    const prev = lastPickedMap.get(key);
    let idx = Math.floor(Math.random() * arr.length);
    if (idx === prev) idx = (idx + 1 + Math.floor(Math.random() * (arr.length - 1))) % arr.length;
    lastPickedMap.set(key, idx);
    return arr[idx];
  }

  function playTrainerChime(color) {
    const notes = color === 'w' ? [523.25, 659.25, 1046.5] : [493.88, 622.25, 739.99];
    notes.forEach((f, i) => playTone(f, i * 0.065, 0.16, 'triangle', 0.16));
  }

  function playSelect() {
    playMP3(`sounds/sfx/ui_ding.mp3?${VER}`, {
      volume: 0.42,
      maxMs: 650,
      slot: 'skill',
      onFail: () => playTone(659.25, 0, 0.08, 'sine', 0.14),
    });
  }

  function playMove() {
    playTone(440, 0, 0.07, 'triangle', 0.15);
    playTone(587.33, 0.05, 0.09, 'sine', 0.13);
  }

  function playCapture() {
    playMP3(`sounds/sfx/skill_super.mp3?${VER}`, { volume: 0.78, slot: 'skill' });
  }

  function playGentleBounce() {
    playTone(350, 0, 0.1, 'sine', 0.15);
    playTone(277, 0.08, 0.15, 'sine', 0.15);
  }

  function playHint() {
    playTone(659.25, 0, 0.09, 'sine', 0.15);
    playTone(987.77, 0.07, 0.16, 'sine', 0.15);
  }

  function playWin() {
    const winPool = [
      { url: `sounds/sfx/win_lvlup.mp3?${VER}`, maxMs: 2800 },
      { url: `sounds/sfx/win_heal.mp3?${VER}`, maxMs: 3600 },
    ];
    const chosen = pickNonRepeating('win', winPool);
    playMP3(chosen.url, { volume: 0.76, maxMs: chosen.maxMs, slot: 'skill' });
  }

  function playStickerUnlock() {
    playMP3(`sounds/sfx/win_lvlup.mp3?${VER}`, { volume: 0.76, maxMs: 2800, slot: 'skill' });
  }

  function playPokemonVoice(color, type) {
    if (!soundEnabled) return;
    const key = `${color}_${type}`;
    const pool = VOICE_POOLS[key];

    if (pool && pool.length > 0) {
      const chosen = pickNonRepeating(key, pool);
      playMP3(chosen.url, {
        volume: chosen.volume || 0.88,
        maxMs: chosen.maxMs || 0,
        slot: 'voice',
        onFail: () => playTrainerChime(color),
      });
      return;
    }

    playTrainerChime(color);
  }

  function playCaptureSkill(color, type) {
    const key = `${color}_${type}`;
    const skill = CAPTURE_SKILLS[key] || {
      name: '效果绝佳',
      emoji: '💥',
      color: '#FFD166',
      sound: `sounds/sfx/skill_super.mp3?${VER}`,
      synth: 'spark',
      volume: 0.78,
    };

    if (soundEnabled) {
      if (currentVoiceAudio) {
        try { currentVoiceAudio.pause(); currentVoiceAudio.currentTime = 0; } catch (_) {}
      }
      playElementalLayer(skill.synth);
      playMP3(skill.sound, {
        volume: skill.volume,
        slot: 'skill',
        maxMs: key === 'w_q' ? 4900 : 2000,
      });
    }

    return skill;
  }

  function getCaptureSkill(color, type) {
    return CAPTURE_SKILLS[`${color}_${type}`] || { name: '绝招出击', emoji: '💥', color: '#FFD166' };
  }

  function speak() {}
  function playClip() {}
  function stopSpeech() { stopAudio(); }

  loadSettings();

  root.KidAudio = {
    unlock,
    playSelect,
    playMove,
    playCapture,
    playCaptureSkill,
    getCaptureSkill,
    playGentleBounce,
    playHint,
    playWin,
    playStickerUnlock,
    playPokemonVoice,
    playClip,
    speak,
    stopSpeech,
    isSoundEnabled: () => soundEnabled,
    isVoiceEnabled: () => soundEnabled,
    toggleSound: () => {
      soundEnabled = !soundEnabled;
      saveSettings();
      if (!soundEnabled) stopAudio();
      else playSelect();
      return soundEnabled;
    },
    toggleVoice: () => {
      soundEnabled = !soundEnabled;
      saveSettings();
      if (!soundEnabled) stopAudio();
      else playSelect();
      return soundEnabled;
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
