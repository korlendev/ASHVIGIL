export type MusicScene = 'title' | 'combat' | 'intense' | 'boss' | 'silent';

export type ImpactMaterial =
  | 'flesh'
  | 'armor'
  | 'slime'
  | 'wasp'
  | 'spirit'
  | 'stone'
  | 'wood'
  | 'boss';

export type ImpactChannel = 'light' | 'heavy' | 'blocked' | 'synergy' | 'kill';

export interface ImpactSoundOptions {
  material?: ImpactMaterial;
  weaponId?:
    | 'pulse'
    | 'blades'
    | 'arc'
    | 'nova'
    | 'seeker'
    | 'cleaver'
    | 'mine'
    | 'lance'
    | 'flail'
    | 'lamp';
  heavy?: boolean;
  isCrit?: boolean;
  isKill?: boolean;
  isBoss?: boolean;
  isSynergy?: boolean;
  /** Optional normalized horizontal offset [-1, 1] for stereo panning */
  pan?: number;
}

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private echoSend: GainNode | null = null;
  private musicVerbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private autoMutedHidden = false;
  private musicEnabled = true;
  private sfxEnabled = true;
  private musicVolume = 1;
  private sfxVolume = 1;
  private initialized = false;
  private unlocked = false;
  private startupPlayed = false;

  // Per-channel rate limiters & polyphony tracking so horde combat stays clean and never clips
  private lastShotAt = 0;
  private lastBlockAt = 0;
  private lastGemAt = 0;
  private lastHoverAt = 0;
  private lastExplosionAt = 0;
  private lastLowHpBeatAt = 0;
  private lastPillarHitAt = 0;
  private lastDashDodgeAt = 0;
  private lastChestAt = 0;
  private lastImpactAt: Record<ImpactChannel, number> = {
    light: 0,
    heavy: 0,
    blocked: 0,
    synergy: 0,
    kill: 0,
  };
  private activeSfxVoices = 0;
  private readonly maxSfxVoices = 16;

  private sceneCrossfadeTimer: number | null = null;
  private musicScene: MusicScene = 'title';
  private musicTimerId: number | null = null;
  private musicStep = 0;
  private musicDuckedUntil = 0;

  initAutoAudio(): void {
    if (typeof window === 'undefined' || this.initialized) return;
    this.initialized = true;
    this.ensureContext();

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.autoMutedHidden = document.hidden;
        if (this.masterGain && this.ctx) {
          this.masterGain.gain.setTargetAtTime(
            this.computeMasterGainValue(),
            this.ctx.currentTime,
            0.03
          );
        }
      });
    }

    if (this.ctx && this.ctx.state === 'running') {
      this.onAudioUnlocked();
      return;
    }

    const tryWake = () => {
      this.unlock();
    };

    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'pointermove',
      'keydown',
      'touchstart',
      'wheel',
      'mousedown',
    ];
    for (const ev of events) {
      window.addEventListener(ev, tryWake, { passive: true, capture: true });
    }
  }

  private ensureContext(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      this.ctx = ctx;

      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 16;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.12;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.computeMasterGainValue();
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = this.computeMusicGainValue();
      this.musicGain.connect(this.compressor);

      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = this.computeSfxGainValue();
      this.sfxGain.connect(this.compressor);

      // Subtle SFX dungeon echo bus
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.22;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.22;
      const dampFilter = ctx.createBiquadFilter();
      dampFilter.type = 'lowpass';
      dampFilter.frequency.value = 1750;

      this.echoSend = ctx.createGain();
      this.echoSend.gain.value = 0.16;
      this.echoSend.connect(delay);
      delay.connect(dampFilter);
      dampFilter.connect(feedback);
      feedback.connect(delay);
      dampFilter.connect(this.compressor);

      // Stereo cathedral reverb bus dedicated to mystical music voices
      const musicVerbSend = ctx.createGain();
      musicVerbSend.gain.value = 0.42;
      const delayL = ctx.createDelay(1.0);
      delayL.delayTime.value = 0.31;
      const delayR = ctx.createDelay(1.0);
      delayR.delayTime.value = 0.47;
      const fbL = ctx.createGain();
      fbL.gain.value = 0.32;
      const fbR = ctx.createGain();
      fbR.gain.value = 0.32;
      const lpL = ctx.createBiquadFilter();
      lpL.type = 'lowpass';
      lpL.frequency.value = 1450;
      const lpR = ctx.createBiquadFilter();
      lpR.type = 'lowpass';
      lpR.frequency.value = 1320;

      musicVerbSend.connect(delayL);
      musicVerbSend.connect(delayR);
      delayL.connect(lpL);
      delayR.connect(lpR);
      lpL.connect(fbR);
      fbR.connect(delayR);
      lpR.connect(fbL);
      fbL.connect(delayL);

      if (typeof ctx.createStereoPanner === 'function') {
        const panL = ctx.createStereoPanner();
        panL.pan.value = -0.58;
        const panR = ctx.createStereoPanner();
        panR.pan.value = 0.58;
        lpL.connect(panL);
        lpR.connect(panR);
        panL.connect(this.musicGain);
        panR.connect(this.musicGain);
      } else {
        lpL.connect(this.musicGain);
        lpR.connect(this.musicGain);
      }
      this.musicVerbSend = musicVerbSend;

      // Reusable 1.2s white-noise buffer
      const len = Math.floor(ctx.sampleRate * 1.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
  }

  private onAudioUnlocked(): void {
    if (!this.ctx) return;
    this.unlocked = true;
    if (!this.startupPlayed) {
      this.startupPlayed = true;
      this.playStartupChime();
    }
    this.scheduleNextMusicTick();
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    this.ensureContext();
    if (!this.ctx) return;

    if (this.ctx.state === 'running') {
      if (!this.unlocked) {
        this.onAudioUnlocked();
      }
      return;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx
        .resume()
        .then(() => {
          if (this.ctx?.state === 'running' && !this.unlocked) {
            this.onAudioUnlocked();
          }
        })
        .catch(() => {
          // Ignore autoplay restriction until user gesture arrives
        });
    }
  }

  private computeMasterGainValue(): number {
    return this.muted || this.autoMutedHidden ? 0 : 0.94;
  }

  private computeMusicGainValue(): number {
    return this.musicEnabled ? 0.34 * this.musicVolume : 0;
  }

  private computeSfxGainValue(): number {
    return this.sfxEnabled ? 0.54 * this.sfxVolume : 0;
  }

  setMuted(next: boolean): void {
    this.muted = next;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.computeMasterGainValue(),
        this.ctx.currentTime,
        0.03
      );
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMusicEnabled(next: boolean): void {
    this.musicEnabled = next;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        this.computeMusicGainValue(),
        this.ctx.currentTime,
        0.04
      );
    }
  }

  isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        this.computeMusicGainValue(),
        this.ctx.currentTime,
        0.04
      );
    }
  }

  getMusicVolume(): number {
    return this.musicVolume;
  }

  setSfxEnabled(next: boolean): void {
    this.sfxEnabled = next;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(
        this.computeSfxGainValue(),
        this.ctx.currentTime,
        0.03
      );
    }
  }

  isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(
        this.computeSfxGainValue(),
        this.ctx.currentTime,
        0.03
      );
    }
  }

  getSfxVolume(): number {
    return this.sfxVolume;
  }

  setMusicScene(scene: MusicScene): void {
    if (this.musicScene === scene) return;
    if (typeof window !== 'undefined' && this.sceneCrossfadeTimer !== null) {
      window.clearTimeout(this.sceneCrossfadeTimer);
      this.sceneCrossfadeTimer = null;
    }

    if (
      typeof window !== 'undefined' &&
      this.ctx &&
      this.musicGain &&
      this.musicEnabled &&
      !this.muted &&
      !this.autoMutedHidden &&
      scene !== 'silent'
    ) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(0.015, now, 0.045);
      this.sceneCrossfadeTimer = window.setTimeout(() => {
        this.sceneCrossfadeTimer = null;
        this.musicScene = scene;
        this.musicStep = 0;
        if (this.ctx && this.musicGain) {
          this.musicGain.gain.setTargetAtTime(
            this.computeMusicGainValue(),
            this.ctx.currentTime,
            0.09
          );
        }
      }, 125);
      return;
    }

    this.musicScene = scene;
    this.musicStep = 0;
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(
        scene === 'silent' ? 0 : this.computeMusicGainValue(),
        this.ctx.currentTime,
        0.06
      );
    }
  }

  /** Briefly ducks background music so explosions, level-ups, and boss slams punch through */
  private duckMusic(durationSec = 0.24, targetGain = 0.14): void {
    if (!this.ctx || !this.musicGain || this.muted || this.autoMutedHidden || !this.musicEnabled) {
      return;
    }
    const baseGain = this.computeMusicGainValue();
    if (baseGain <= 0.01) return;
    const now = this.ctx.currentTime;
    this.musicDuckedUntil = Math.max(this.musicDuckedUntil, now + durationSec);
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(Math.min(targetGain, baseGain * 0.45), now, 0.015);
    this.musicGain.gain.setTargetAtTime(baseGain, now + durationSec, 0.09);
  }

  private getStepIntervalMs(): number {
    switch (this.musicScene) {
      case 'title':
        return 190;
      case 'combat':
        return 128;
      case 'intense':
        return 108;
      case 'boss':
        return 116;
      default:
        return 220;
    }
  }

  private scheduleNextMusicTick(): void {
    if (typeof window === 'undefined' || this.musicTimerId !== null) return;
    const run = () => {
      this.musicTimerId = null;
      this.tickMusicSequencer();
      if (this.unlocked) {
        this.musicTimerId = window.setTimeout(run, this.getStepIntervalMs());
      }
    };
    this.musicTimerId = window.setTimeout(run, this.getStepIntervalMs());
  }

  private tickMusicSequencer(): void {
    if (
      this.muted ||
      this.autoMutedHidden ||
      !this.musicEnabled ||
      this.musicVolume <= 0.001 ||
      !this.ctx ||
      !this.musicGain ||
      this.ctx.state !== 'running'
    ) {
      return;
    }
    if (this.musicScene === 'silent') return;

    const step = this.musicStep++;
    const now = this.ctx.currentTime;

    // 1. TITLE: Dark Astral Sanctum (D Phrygian / Minor 9th ethereal choir + celesta + lute)
    if (this.musicScene === 'title') {
      const bar = Math.floor(step / 16) % 4;
      const s = step % 16;
      // Dm9 -> Bbmaj7 -> Gm9 -> A7sus4(b9)
      const roots = [73.42, 58.27, 98.0, 55.0];
      const choirNotes = [
        [220.0, 261.63, 329.63], // A3 C4 E4 over D2
        [174.61, 220.0, 293.66], // F3 A3 D4 over Bb1
        [196.0, 233.08, 349.23], // G3 Bb3 F4 over G2
        [164.81, 220.0, 277.18], // E3 A3 C#4 over A1
      ];

      if (s === 0) {
        this.playMusicPad(roots[bar], 2.95, 0.145, now);
        for (let i = 0; i < choirNotes[bar].length; i++) {
          this.playEtherealChoir(
            choirNotes[bar][i],
            2.85,
            0.032,
            now + i * 0.04,
            i === 0 ? -0.35 : i === 2 ? 0.35 : 0
          );
        }
      }

      // Mystical plucked dark harp arpeggio rolling softly in 16ths
      const harpRoll = [
        [293.66, 0, 440.0, 523.25, 0, 349.23, 440.0, 0, 329.63, 0, 440.0, 587.33, 523.25, 0, 440.0, 0],
        [233.08, 0, 349.23, 440.0, 0, 293.66, 349.23, 0, 293.66, 0, 466.16, 440.0, 349.23, 0, 293.66, 0],
        [293.66, 0, 392.0, 466.16, 0, 587.33, 466.16, 0, 349.23, 0, 466.16, 523.25, 440.0, 0, 392.0, 0],
        [277.18, 0, 329.63, 440.0, 0, 554.37, 440.0, 0, 329.63, 0, 440.0, 523.25, 440.0, 0, 329.63, 0],
      ];
      const lute = harpRoll[bar][s];
      if (lute > 0) {
        this.playMysticHarp(lute, 0.65, 0.056, now, s % 4 < 2 ? -0.25 : 0.25);
      }

      // Crystalline nocturnal bell shimmer answering on ethereal intervals
      const chimeMotif = [
        [880.0, 0, 0, 0, 0, 0, 698.46, 0, 0, 0, 659.25, 0, 0, 0, 587.33, 0],
        [0, 0, 783.99, 0, 0, 0, 0, 0, 698.46, 0, 0, 0, 587.33, 0, 0, 0],
        [932.33, 0, 0, 0, 0, 0, 783.99, 0, 0, 0, 698.46, 0, 0, 0, 587.33, 0],
        [880.0, 0, 0, 0, 0, 0, 830.61, 0, 0, 0, 659.25, 0, 554.37, 0, 0, 0],
      ];
      const chime = chimeMotif[bar][s];
      if (chime > 0) {
        this.playMysticalChime(chime, 1.35, 0.036, now, s % 8 === 0 ? -0.4 : 0.42);
      }

      if (s === 0 || s === 10) {
        this.playRitualDrum(now, s === 0 ? 0.11 : 0.065, 82);
      }
      return;
    }

    // 2. COMBAT: Nocturnal Hunt (D Harmonic Minor pulsing cello + enchanted harp + ritual drums)
    if (this.musicScene === 'combat') {
      const s = step % 16;
      const bar = Math.floor(step / 16) % 4;
      const bassRoots = [73.42, 73.42, 58.27, 55.0]; // D2, D2, Bb1, A1
      const padChords = [
        [220.0, 349.23],
        [261.63, 392.0],
        [233.08, 349.23],
        [220.0, 277.18],
      ];

      if (s === 0) {
        this.playMusicPad(bassRoots[bar], 1.95, 0.11, now);
        this.playEtherealChoir(padChords[bar][0], 1.85, 0.028, now, -0.3);
        this.playEtherealChoir(padChords[bar][1], 1.85, 0.025, now, 0.3);
      }

      if (s === 0 || s === 6 || s === 10) {
        this.playRitualDrum(now, s === 0 ? 0.17 : 0.11, 108);
      }
      if (s === 4 || s === 12) {
        this.playDrumSnare(now, 0.095);
      }
      if (s % 2 === 1) {
        this.playDrumHat(now, s === 7 || s === 15 ? 0.032 : 0.018, s === 15);
      }

      // Warm bowed/plucked bass ostinato (smooth filtered triangle+saw)
      const bassMult = s % 4 === 2 ? 2 : s % 4 === 3 ? 1.5 : 1;
      if (s % 2 === 0 || s === 15) {
        this.playMusicVoice({
          type: 'triangle',
          freq: bassRoots[bar] * bassMult,
          duration: 0.19,
          gain: 0.11,
          startTime: now,
          cutoff: 520,
          echo: false,
        });
      }

      // Mysterious D Harmonic Minor twin harp & crystal-bell melody
      const mysticLead = [
        [293.66, 0, 349.23, 440.0, 0, 466.16, 440.0, 0, 349.23, 0, 329.63, 293.66, 0, 277.18, 293.66, 0],
        [293.66, 0, 440.0, 587.33, 0, 554.37, 466.16, 0, 440.0, 0, 392.0, 349.23, 0, 329.63, 349.23, 0],
        [233.08, 0, 293.66, 349.23, 0, 466.16, 440.0, 0, 349.23, 0, 329.63, 293.66, 0, 233.08, 261.63, 0],
        [277.18, 0, 329.63, 440.0, 0, 554.37, 440.0, 0, 392.0, 0, 349.23, 329.63, 0, 277.18, 220.0, 0],
      ];
      const mel = mysticLead[bar][s];
      if (mel > 0) {
        this.playMysticHarp(mel, 0.42, 0.068, now, s < 8 ? -0.18 : 0.18);
        if (s === 3 || s === 13) {
          this.playMysticalChime(mel * 2, 0.9, 0.032, now, 0.35);
        }
      }
      return;
    }

    // 3. INTENSE: Astral Tempest (driving 16th-note harp ostinato + soaring ghostly choir + chimes)
    if (this.musicScene === 'intense') {
      const s = step % 16;
      const bar = Math.floor(step / 16) % 4;
      const roots = [73.42, 65.41, 58.27, 55.0]; // Dm -> Cm -> Bb -> A
      const choirRoots = [440.0, 392.0, 349.23, 329.63];

      if (s === 0) {
        this.playMusicPad(roots[bar], 1.65, 0.13, now);
        this.playEtherealChoir(choirRoots[bar], 1.6, 0.034, now, bar % 2 === 0 ? -0.35 : 0.35);
        this.playEtherealChoir(choirRoots[bar] * 1.498, 1.5, 0.022, now, bar % 2 === 0 ? 0.35 : -0.35);
      }

      if (s % 4 === 0 || s === 14) {
        this.playRitualDrum(now, s % 8 === 0 ? 0.19 : 0.13, 125);
      }
      if (s === 4 || s === 12) {
        this.playDrumSnare(now, 0.115);
      }
      if (s % 2 === 1) {
        this.playDrumHat(now, 0.026, s === 7 || s === 15);
      }

      // Driving warm sub bass pulse
      this.playMusicVoice({
        type: 'triangle',
        freq: roots[bar] * (s % 4 === 2 ? 2 : 1),
        duration: 0.14,
        gain: 0.115,
        startTime: now,
        cutoff: 580,
      });

      // Swirling enchanted 16th-note crystal harp pattern
      const tempestArps = [
        [293.66, 349.23, 440.0, 587.33, 554.37, 440.0, 349.23, 440.0],
        [261.63, 311.13, 392.0, 523.25, 466.16, 392.0, 311.13, 392.0],
        [233.08, 293.66, 349.23, 466.16, 440.0, 349.23, 293.66, 349.23],
        [220.0, 277.18, 329.63, 440.0, 554.37, 440.0, 329.63, 277.18],
      ];
      const arpNote = tempestArps[bar][s % 8];
      this.playMysticHarp(arpNote, 0.28, 0.056, now, ((s % 4) - 1.5) * 0.25);

      if (s === 0 || s === 6 || s === 12) {
        this.playMysticalChime(arpNote * 2, 0.85, 0.034, now, s === 6 ? -0.45 : 0.45);
      }
      return;
    }

    // 4. BOSS: Sovereign Requiem (dark cathedral organ + haunting choir + dramatic ritual cadence)
    if (this.musicScene === 'boss') {
      const s = step % 16;
      const bar = Math.floor(step / 16) % 4;
      const roots = [65.41, 61.74, 51.91, 49.0]; // C2 -> B1 -> Ab1 -> G1 (C Phrygian/Harmonic dark cadence)
      const choirTriads = [
        [261.63, 311.13, 392.0], // Cm
        [246.94, 293.66, 369.99], // Bdim/Bm
        [207.65, 261.63, 311.13], // Ab
        [196.0, 246.94, 349.23], // G7
      ];

      if (s === 0) {
        this.playMusicPad(roots[bar], 1.85, 0.16, now);
        for (let i = 0; i < choirTriads[bar].length; i++) {
          this.playEtherealChoir(
            choirTriads[bar][i],
            1.75,
            0.036,
            now,
            i === 0 ? -0.42 : i === 2 ? 0.42 : 0
          );
        }
      }

      if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14) {
        this.playRitualDrum(now, s === 0 || s === 8 ? 0.21 : 0.14, 132);
      }
      if (s === 4 || s === 12) {
        this.playDrumSnare(now, 0.125);
      }
      if (s % 2 === 0) {
        this.playDrumHat(now, 0.028, s === 10);
      }

      // Heavy ominous low cello/organ bass
      this.playMusicVoice({
        type: 'sawtooth',
        freq: roots[bar],
        duration: 0.16,
        gain: 0.11,
        startTime: now,
        cutoff: 430,
      });

      const requiemRiff = [
        [523.25, 0, 622.25, 587.33, 523.25, 0, 493.88, 0, 523.25, 0, 622.25, 0, 783.99, 0, 622.25, 0],
        [493.88, 0, 587.33, 523.25, 493.88, 0, 440.0, 0, 493.88, 0, 587.33, 0, 739.99, 0, 587.33, 0],
        [415.3, 0, 523.25, 493.88, 415.3, 0, 392.0, 0, 415.3, 0, 523.25, 0, 622.25, 0, 493.88, 0],
        [392.0, 493.88, 587.33, 0, 698.46, 0, 622.25, 587.33, 523.25, 0, 493.88, 440.0, 392.0, 0, 493.88, 0],
      ];
      const note = requiemRiff[bar][s];
      if (note > 0) {
        this.playMysticHarp(note, 0.34, 0.06, now, s % 4 < 2 ? -0.22 : 0.22);
        if (s === 0 || s === 12) {
          this.playMysticalChime(note * 2, 1.05, 0.04, now, s === 0 ? -0.4 : 0.4);
        }
      }
    }
  }

  private playMusicPad(freq: number, duration: number, gain: number, startTime: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const amp = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * 1.004, startTime);
    sub.frequency.setValueAtTime(freq * 0.5, startTime);

    filter.type = 'lowpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(220, startTime);
    filter.frequency.linearRampToValueAtTime(460, startTime + duration * 0.45);
    filter.frequency.linearRampToValueAtTime(200, startTime + duration);

    amp.gain.setValueAtTime(0.001, startTime);
    amp.gain.linearRampToValueAtTime(gain, startTime + 0.32);
    amp.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(filter);
    osc2.connect(filter);
    sub.connect(filter);
    filter.connect(amp);
    amp.connect(this.musicGain);

    osc.start(startTime);
    osc2.start(startTime);
    sub.start(startTime);
    osc.stop(startTime + duration + 0.04);
    osc2.stop(startTime + duration + 0.04);
    sub.stop(startTime + duration + 0.04);
  }

  private playEtherealChoir(
    freq: number,
    duration: number,
    gain: number,
    startTime: number,
    pan = 0
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const formant = this.ctx.createBiquadFilter();
    const amp = this.ctx.createGain();

    oscA.type = 'triangle';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(freq * 0.996, startTime);
    oscB.frequency.setValueAtTime(freq * 1.004, startTime);

    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(Math.min(1400, freq * 2.2), startTime);
    formant.Q.value = 1.1;

    amp.gain.setValueAtTime(0.0008, startTime);
    amp.gain.linearRampToValueAtTime(gain, startTime + Math.min(0.45, duration * 0.28));
    amp.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    oscA.connect(formant);
    oscB.connect(formant);
    formant.connect(amp);

    if (Math.abs(pan) > 0.02 && typeof this.ctx.createStereoPanner === 'function') {
      const p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      amp.connect(p);
      p.connect(this.musicGain);
      if (this.musicVerbSend) p.connect(this.musicVerbSend);
    } else {
      amp.connect(this.musicGain);
      if (this.musicVerbSend) amp.connect(this.musicVerbSend);
    }

    oscA.start(startTime);
    oscB.start(startTime);
    oscA.stop(startTime + duration + 0.04);
    oscB.stop(startTime + duration + 0.04);
  }

  private playMysticHarp(
    freq: number,
    duration: number,
    gain: number,
    startTime: number,
    pan = 0
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const amp = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3400, freq * 4.5), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.25), startTime + duration);

    amp.gain.setValueAtTime(0.0008, startTime);
    amp.gain.linearRampToValueAtTime(gain, startTime + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(filter);
    filter.connect(amp);

    if (Math.abs(pan) > 0.02 && typeof this.ctx.createStereoPanner === 'function') {
      const p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      amp.connect(p);
      p.connect(this.musicGain);
      if (this.musicVerbSend) p.connect(this.musicVerbSend);
    } else {
      amp.connect(this.musicGain);
      if (this.musicVerbSend) amp.connect(this.musicVerbSend);
    }

    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  private playMysticalChime(
    freq: number,
    duration: number,
    gain: number,
    startTime: number,
    pan = 0
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const fund = this.ctx.createOscillator();
    const over = this.ctx.createOscillator();
    const ampFund = this.ctx.createGain();
    const ampOver = this.ctx.createGain();

    fund.type = 'sine';
    over.type = 'sine';
    fund.frequency.setValueAtTime(freq, startTime);
    over.frequency.setValueAtTime(freq * 2.0, startTime);

    ampFund.gain.setValueAtTime(0.0008, startTime);
    ampFund.gain.linearRampToValueAtTime(gain, startTime + 0.01);
    ampFund.gain.exponentialRampToValueAtTime(0.0006, startTime + duration);

    ampOver.gain.setValueAtTime(0.0006, startTime);
    ampOver.gain.linearRampToValueAtTime(gain * 0.28, startTime + 0.008);
    ampOver.gain.exponentialRampToValueAtTime(0.0006, startTime + duration * 0.42);

    fund.connect(ampFund);
    over.connect(ampOver);

    const route = (node: GainNode) => {
      if (Math.abs(pan) > 0.02 && typeof this.ctx!.createStereoPanner === 'function') {
        const p = this.ctx!.createStereoPanner();
        p.pan.value = pan;
        node.connect(p);
        p.connect(this.musicGain!);
        if (this.musicVerbSend) p.connect(this.musicVerbSend);
      } else {
        node.connect(this.musicGain!);
        if (this.musicVerbSend) node.connect(this.musicVerbSend);
      }
    };
    route(ampFund);
    route(ampOver);

    fund.start(startTime);
    over.start(startTime);
    fund.stop(startTime + duration + 0.03);
    over.stop(startTime + duration * 0.45 + 0.03);
  }

  private playRitualDrum(startTime: number, gain: number, punchFreq = 98): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(punchFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(34, startTime + 0.16);
    amp.gain.setValueAtTime(gain, startTime);
    amp.gain.exponentialRampToValueAtTime(0.001, startTime + 0.22);
    osc.connect(amp);
    amp.connect(this.musicGain);
    if (this.musicVerbSend) amp.connect(this.musicVerbSend);
    osc.start(startTime);
    osc.stop(startTime + 0.24);
  }

  private playMusicVoice(params: {
    type: OscillatorType;
    freq: number;
    duration: number;
    gain: number;
    startTime: number;
    cutoff?: number;
    attack?: number;
    echo?: boolean;
    slideTo?: number;
  }): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = params.type;
    osc.frequency.setValueAtTime(params.freq, params.startTime);
    if (params.slideTo) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(24, params.slideTo),
        params.startTime + params.duration
      );
    }

    amp.gain.setValueAtTime(0.001, params.startTime);
    const atk = params.attack ?? Math.min(0.015, params.duration * 0.25);
    amp.gain.linearRampToValueAtTime(params.gain, params.startTime + atk);
    amp.gain.exponentialRampToValueAtTime(0.0008, params.startTime + params.duration);

    if (params.cutoff) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(params.cutoff, params.startTime);
      osc.connect(filter);
      filter.connect(amp);
    } else {
      osc.connect(amp);
    }

    amp.connect(this.musicGain);
    if (params.echo && this.musicVerbSend) {
      amp.connect(this.musicVerbSend);
    }
    osc.start(params.startTime);
    osc.stop(params.startTime + params.duration + 0.03);
  }

  private playDrumKick(startTime: number, gain: number, punchFreq = 135): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(punchFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(38, startTime + 0.11);
    amp.gain.setValueAtTime(gain, startTime);
    amp.gain.exponentialRampToValueAtTime(0.001, startTime + 0.14);
    osc.connect(amp);
    amp.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + 0.15);
  }

  private playDrumSnare(startTime: number, gain: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, startTime);
    filter.Q.value = 0.85;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, startTime);
    amp.gain.exponentialRampToValueAtTime(0.001, startTime + 0.11);
    noise.connect(filter);
    filter.connect(amp);
    amp.connect(this.musicGain);
    noise.start(startTime);
    noise.stop(startTime + 0.12);

    const osc = this.ctx.createOscillator();
    const oAmp = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, startTime);
    osc.frequency.exponentialRampToValueAtTime(95, startTime + 0.07);
    oAmp.gain.setValueAtTime(gain * 0.55, startTime);
    oAmp.gain.exponentialRampToValueAtTime(0.001, startTime + 0.075);
    osc.connect(oAmp);
    oAmp.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + 0.08);
  }

  private playDrumHat(startTime: number, gain: number, open = false): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6400, startTime);
    const amp = this.ctx.createGain();
    const dur = open ? 0.095 : 0.032;
    amp.gain.setValueAtTime(gain, startTime);
    amp.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    noise.connect(hp);
    hp.connect(amp);
    amp.connect(this.musicGain);
    noise.start(startTime);
    noise.stop(startTime + dur + 0.01);
  }

  private connectWithPan(source: AudioNode, pan?: number, echo?: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    let out: AudioNode = source;
    if (typeof pan === 'number' && Math.abs(pan) > 0.02 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      source.connect(panner);
      out = panner;
    }
    out.connect(this.sfxGain);
    if (echo && this.echoSend) {
      out.connect(this.echoSend);
    }
  }

  private playNoiseBurst(params: {
    duration: number;
    gain: number;
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd: number;
    q?: number;
    delay?: number;
    echo?: boolean;
    pan?: number;
  }): void {
    if (
      this.muted ||
      !this.sfxEnabled ||
      !this.ctx ||
      !this.sfxGain ||
      !this.noiseBuffer ||
      this.ctx.state !== 'running'
    ) {
      return;
    }
    if (this.activeSfxVoices >= this.maxSfxVoices) return;

    const now = this.ctx.currentTime + (params.delay ?? 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = params.filterType;
    filter.frequency.setValueAtTime(params.freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, params.freqEnd), now + params.duration);
    if (params.q) filter.Q.value = params.q;

    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(params.gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + params.duration);

    src.connect(filter);
    filter.connect(amp);
    this.connectWithPan(amp, params.pan, params.echo);

    this.activeSfxVoices += 1;
    src.onended = () => {
      this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
    };
    src.start(now);
    src.stop(now + params.duration + 0.02);
  }

  private playTone(params: {
    type: OscillatorType;
    freqStart: number;
    freqEnd: number;
    duration: number;
    gain: number;
    vary?: boolean;
    delay?: number;
    cutoff?: number;
    echo?: boolean;
    pan?: number;
  }): void {
    if (
      this.muted ||
      !this.sfxEnabled ||
      !this.ctx ||
      !this.sfxGain ||
      this.ctx.state !== 'running'
    ) {
      return;
    }
    if (this.activeSfxVoices >= this.maxSfxVoices) return;

    const now = this.ctx.currentTime + (params.delay ?? 0);
    const pitchFactor = params.vary ? 0.91 + Math.random() * 0.18 : 1;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = params.type;
    osc.frequency.setValueAtTime(params.freqStart * pitchFactor, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(26, params.freqEnd * pitchFactor),
      now + params.duration
    );
    amp.gain.setValueAtTime(params.gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + params.duration);

    if (params.cutoff) {
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(params.cutoff, now);
      osc.connect(f);
      f.connect(amp);
    } else {
      osc.connect(amp);
    }

    this.connectWithPan(amp, params.pan, params.echo);

    this.activeSfxVoices += 1;
    osc.onended = () => {
      this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
    };
    osc.start(now);
    osc.stop(now + params.duration + 0.015);
  }

  // =========================================================================
  // UI, BANNER & TRANSITION SFX
  // =========================================================================

  playStartupChime(): void {
    const chord = [293.66, 440.0, 587.33, 880.0];
    chord.forEach((f, idx) => {
      this.playTone({
        type: 'triangle',
        freqStart: f,
        freqEnd: f * 1.005,
        duration: 0.45,
        gain: 0.05,
        delay: idx * 0.055,
        echo: true,
      });
    });
  }

  playUiClick(): void {
    this.unlock();
    this.playTone({ type: 'triangle', freqStart: 560, freqEnd: 260, duration: 0.05, gain: 0.07 });
    this.playNoiseBurst({
      duration: 0.025,
      gain: 0.04,
      filterType: 'bandpass',
      freqStart: 2400,
      freqEnd: 1200,
    });
  }

  playUiHover(): void {
    const now = performance.now();
    if (now - this.lastHoverAt < 65) return;
    this.lastHoverAt = now;
    this.playTone({ type: 'sine', freqStart: 780, freqEnd: 960, duration: 0.032, gain: 0.022 });
  }

  playLogoBurst(): void {
    this.unlock();
    this.playNoiseBurst({
      duration: 0.28,
      gain: 0.14,
      filterType: 'bandpass',
      freqStart: 420,
      freqEnd: 2200,
      echo: true,
    });
    this.playTone({ type: 'sawtooth', freqStart: 220, freqEnd: 68, duration: 0.26, gain: 0.09, cutoff: 950 });
    this.playTone({ type: 'triangle', freqStart: 587, freqEnd: 1174, duration: 0.24, gain: 0.075, delay: 0.02, echo: true });
  }

  playGateSlam(): void {
    this.unlock();
    this.duckMusic(0.28, 0.16);
    this.playNoiseBurst({
      duration: 0.24,
      gain: 0.18,
      filterType: 'lowpass',
      freqStart: 950,
      freqEnd: 120,
      echo: true,
    });
    this.playTone({ type: 'sawtooth', freqStart: 130, freqEnd: 42, duration: 0.34, gain: 0.13, cutoff: 420 });
    this.playTone({ type: 'square', freqStart: 380, freqEnd: 140, duration: 0.16, gain: 0.06, delay: 0.03, echo: true });
  }

  // =========================================================================
  // WEAPON LAUNCH / CAST SFX
  // =========================================================================

  playShot(kind: 'pulse' | 'arc' | 'nova' | 'seeker' | 'cleaver' | 'lance' | 'flail' | 'mine' | 'lamp'): void {
    const now = performance.now();
    if (now - this.lastShotAt < 85) return;
    this.lastShotAt = now;

    if (kind === 'pulse' || kind === 'lance') {
      this.playTone({
        type: 'triangle',
        freqStart: kind === 'lance' ? 620 : 500,
        freqEnd: kind === 'lance' ? 200 : 175,
        duration: 0.06,
        gain: 0.036,
        vary: true,
      });
      this.playNoiseBurst({
        duration: 0.034,
        gain: 0.025,
        filterType: 'bandpass',
        freqStart: 2400,
        freqEnd: 950,
      });
    } else if (kind === 'arc') {
      this.playNoiseBurst({
        duration: 0.075,
        gain: 0.045,
        filterType: 'bandpass',
        freqStart: 3800,
        freqEnd: 880,
        q: 2.1,
        echo: true,
      });
      this.playTone({ type: 'sawtooth', freqStart: 960, freqEnd: 280, duration: 0.078, gain: 0.032, vary: true });
    } else if (kind === 'nova' || kind === 'mine') {
      this.playNoiseBurst({
        duration: 0.2,
        gain: 0.065,
        filterType: 'lowpass',
        freqStart: 1450,
        freqEnd: 160,
        echo: true,
      });
      this.playTone({ type: 'triangle', freqStart: 230, freqEnd: 66, duration: 0.19, gain: 0.056, vary: true });
    } else if (kind === 'cleaver' || kind === 'flail') {
      this.playNoiseBurst({
        duration: 0.13,
        gain: 0.064,
        filterType: 'bandpass',
        freqStart: kind === 'flail' ? 1350 : 1750,
        freqEnd: 340,
        q: 1.4,
      });
      this.playTone({
        type: 'sawtooth',
        freqStart: kind === 'flail' ? 270 : 340,
        freqEnd: 95,
        duration: 0.11,
        gain: 0.042,
        vary: true,
        cutoff: 1100,
      });
    } else {
      this.playTone({ type: 'sine', freqStart: 680, freqEnd: 1080, duration: 0.08, gain: 0.034, vary: true, echo: true });
      this.playNoiseBurst({
        duration: 0.05,
        gain: 0.022,
        filterType: 'highpass',
        freqStart: 2800,
        freqEnd: 1500,
      });
    }
  }

  // =========================================================================
  // COMBAT & MATERIAL COLLISION / IMPACT SFX (BALANCED, NON-FATIGUING)
  // =========================================================================

  playImpact(opts: ImpactSoundOptions = {}): void {
    const now = performance.now();
    const {
      material = 'flesh',
      weaponId,
      heavy = false,
      isCrit = false,
      isKill = false,
      isBoss = false,
      isSynergy = false,
      pan,
    } = opts;

    const channel: ImpactChannel = isSynergy
      ? 'synergy'
      : isKill || isBoss
      ? 'kill'
      : heavy || isCrit
      ? 'heavy'
      : 'light';

    const minGapMs: Record<ImpactChannel, number> = {
      light: 85,
      heavy: 95,
      blocked: 115,
      synergy: 115,
      kill: 78,
    };

    if (now - this.lastImpactAt[channel] < minGapMs[channel]) return;
    this.lastImpactAt[channel] = now;

    // 1. Material-specific collision body & transient (attenuated for clarity)
    if (material === 'armor' || material === 'stone') {
      this.playTone({
        type: 'square',
        freqStart: heavy ? 490 : 620,
        freqEnd: heavy ? 165 : 220,
        duration: heavy ? 0.09 : 0.055,
        gain: heavy ? 0.042 : 0.026,
        vary: true,
        cutoff: 1650,
        pan,
      });
      this.playNoiseBurst({
        duration: heavy ? 0.075 : 0.038,
        gain: heavy ? 0.048 : 0.028,
        filterType: 'bandpass',
        freqStart: 2100,
        freqEnd: 720,
        q: 2.0,
        pan,
      });
    } else if (material === 'slime') {
      this.playTone({
        type: 'sine',
        freqStart: 250,
        freqEnd: 460,
        duration: 0.055,
        gain: 0.032,
        vary: true,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.045,
        gain: 0.026,
        filterType: 'bandpass',
        freqStart: 1200,
        freqEnd: 440,
        q: 2.2,
        pan,
      });
    } else if (material === 'wasp') {
      this.playTone({
        type: 'triangle',
        freqStart: 390,
        freqEnd: 130,
        duration: 0.042,
        gain: 0.03,
        vary: true,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.03,
        gain: 0.028,
        filterType: 'highpass',
        freqStart: 2000,
        freqEnd: 900,
        pan,
      });
    } else if (material === 'spirit') {
      this.playTone({
        type: 'sine',
        freqStart: 580,
        freqEnd: 230,
        duration: 0.075,
        gain: 0.028,
        vary: true,
        echo: true,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.05,
        gain: 0.022,
        filterType: 'bandpass',
        freqStart: 2600,
        freqEnd: 1100,
        q: 1.8,
        pan,
      });
    } else if (material === 'boss') {
      this.playTone({
        type: 'sine',
        freqStart: 140,
        freqEnd: 38,
        duration: 0.14,
        gain: 0.08,
        vary: true,
        pan,
      });
      this.playTone({
        type: 'sawtooth',
        freqStart: 260,
        freqEnd: 86,
        duration: 0.095,
        gain: 0.038,
        cutoff: 950,
        vary: true,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.1,
        gain: 0.06,
        filterType: 'lowpass',
        freqStart: 1300,
        freqEnd: 210,
        pan,
      });
    } else {
      if (heavy) {
        this.playTone({
          type: 'sine',
          freqStart: 165,
          freqEnd: 46,
          duration: 0.115,
          gain: 0.065,
          vary: true,
          pan,
        });
        this.playNoiseBurst({
          duration: 0.09,
          gain: 0.056,
          filterType: 'lowpass',
          freqStart: 1250,
          freqEnd: 220,
          pan,
        });
      } else {
        this.playTone({
          type: 'triangle',
          freqStart: 230,
          freqEnd: 82,
          duration: 0.045,
          gain: 0.032,
          vary: true,
          pan,
        });
        this.playNoiseBurst({
          duration: 0.032,
          gain: 0.025,
          filterType: 'bandpass',
          freqStart: 1650,
          freqEnd: 580,
          pan,
        });
      }
    }

    // 2. Subtle weapon contact accent
    if (weaponId === 'blades' || weaponId === 'cleaver' || weaponId === 'flail' || weaponId === 'lance') {
      this.playNoiseBurst({
        duration: 0.036,
        gain: 0.022,
        filterType: 'highpass',
        freqStart: 2900,
        freqEnd: 1400,
        pan,
      });
    } else if (weaponId === 'arc') {
      this.playNoiseBurst({
        duration: 0.042,
        gain: 0.026,
        filterType: 'bandpass',
        freqStart: 4400,
        freqEnd: 1400,
        q: 2.3,
        pan,
      });
    }

    // 3. Critical strike harmonic ping
    if (isCrit) {
      this.playTone({
        type: 'triangle',
        freqStart: 1120,
        freqEnd: 1580,
        duration: 0.065,
        gain: 0.028,
        vary: true,
        pan,
      });
    }

    // 4. Elemental synergy burst
    if (isSynergy) {
      this.playNoiseBurst({
        duration: 0.12,
        gain: 0.062,
        filterType: 'bandpass',
        freqStart: 3900,
        freqEnd: 840,
        q: 2.2,
        echo: true,
        pan,
      });
      this.playTone({
        type: 'sawtooth',
        freqStart: 860,
        freqEnd: 240,
        duration: 0.1,
        gain: 0.04,
        echo: true,
        pan,
      });
    }

    // 5. Lethal kill pop / crunch finisher
    if (isKill) {
      if (isBoss) {
        this.duckMusic(0.42, 0.1);
        this.playExplosion(pan);
        this.playTone({
          type: 'sawtooth',
          freqStart: 210,
          freqEnd: 36,
          duration: 0.36,
          gain: 0.095,
          cutoff: 620,
          echo: true,
        });
      } else if (heavy) {
        this.playTone({
          type: 'sine',
          freqStart: 132,
          freqEnd: 36,
          duration: 0.13,
          gain: 0.062,
          pan,
        });
        this.playNoiseBurst({
          duration: 0.09,
          gain: 0.048,
          filterType: 'lowpass',
          freqStart: 1050,
          freqEnd: 170,
          pan,
        });
      } else {
        this.playTone({
          type: 'sine',
          freqStart: 320,
          freqEnd: 120,
          duration: 0.046,
          gain: 0.028,
          vary: true,
          pan,
        });
      }
    }
  }

  /** Backward-compatible wrapper */
  playHit(heavy = false, isCrit = false): void {
    this.playImpact({ heavy, isCrit });
  }

  /** Projectile or slash colliding with stone pillar / ancient tree obstacle */
  playObstacleHit(kind: 'torch' | 'tree' = 'torch', pan?: number): void {
    const now = performance.now();
    if (now - this.lastPillarHitAt < 120) return;
    this.lastPillarHitAt = now;

    if (kind === 'tree') {
      this.playTone({
        type: 'triangle',
        freqStart: 200,
        freqEnd: 84,
        duration: 0.055,
        gain: 0.028,
        vary: true,
        cutoff: 680,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.034,
        gain: 0.022,
        filterType: 'bandpass',
        freqStart: 900,
        freqEnd: 360,
        pan,
      });
    } else {
      this.playTone({
        type: 'triangle',
        freqStart: 1320,
        freqEnd: 680,
        duration: 0.048,
        gain: 0.024,
        vary: true,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.032,
        gain: 0.024,
        filterType: 'highpass',
        freqStart: 2400,
        freqEnd: 1000,
        pan,
      });
    }
  }

  /** Close-call dash whoosh + temporal glint when dashing through enemies */
  playDashEvade(pan?: number): void {
    const now = performance.now();
    if (now - this.lastDashDodgeAt < 200) return;
    this.lastDashDodgeAt = now;

    this.playTone({
      type: 'sine',
      freqStart: 620,
      freqEnd: 1220,
      duration: 0.1,
      gain: 0.038,
      echo: true,
      pan,
    });
    this.playNoiseBurst({
      duration: 0.08,
      gain: 0.04,
      filterType: 'bandpass',
      freqStart: 2100,
      freqEnd: 850,
      q: 1.8,
      pan,
    });
  }

  /** Metallic shield deflection clang (Shieldman frontal block) */
  playShieldBlock(pan?: number): void {
    const now = performance.now();
    if (now - this.lastBlockAt < 115) return;
    this.lastBlockAt = now;
    this.playTone({
      type: 'square',
      freqStart: 860,
      freqEnd: 560,
      duration: 0.065,
      gain: 0.03,
      vary: true,
      cutoff: 1900,
      pan,
    });
    this.playTone({
      type: 'triangle',
      freqStart: 1260,
      freqEnd: 860,
      duration: 0.08,
      gain: 0.028,
      vary: true,
      pan,
    });
    this.playNoiseBurst({
      duration: 0.035,
      gain: 0.025,
      filterType: 'highpass',
      freqStart: 2800,
      freqEnd: 1300,
      pan,
    });
  }

  /** Crystalline barrier shatter when Mender shield breaks */
  playShieldBreak(pan?: number): void {
    this.playNoiseBurst({
      duration: 0.16,
      gain: 0.065,
      filterType: 'highpass',
      freqStart: 2400,
      freqEnd: 640,
      echo: true,
      pan,
    });
    this.playTone({
      type: 'triangle',
      freqStart: 980,
      freqEnd: 290,
      duration: 0.14,
      gain: 0.045,
      pan,
    });
  }

  /** Heavy detonation (Bomber self-destruct, barrel/trap blast, boss death) */
  playExplosion(pan?: number): void {
    const now = performance.now();
    if (now - this.lastExplosionAt < 105) return;
    this.lastExplosionAt = now;
    this.duckMusic(0.22, 0.18);
    this.playTone({ type: 'sine', freqStart: 120, freqEnd: 32, duration: 0.26, gain: 0.095, pan });
    this.playTone({
      type: 'sawtooth',
      freqStart: 90,
      freqEnd: 28,
      duration: 0.22,
      gain: 0.052,
      cutoff: 340,
      pan,
    });
    this.playNoiseBurst({
      duration: 0.26,
      gain: 0.105,
      filterType: 'lowpass',
      freqStart: 1050,
      freqEnd: 105,
      echo: true,
      pan,
    });
  }

  // =========================================================================
  // LANDMARKS, PICKUPS & MOVEMENT SFX
  // =========================================================================

  playMenderCast(): void {
    this.playTone({ type: 'sine', freqStart: 523.25, freqEnd: 783.99, duration: 0.16, gain: 0.04, echo: true });
  }

  playBellRing(): void {
    this.duckMusic(0.32, 0.16);
    const partials = [440, 882, 1318];
    partials.forEach((f, idx) => {
      this.playTone({
        type: 'sine',
        freqStart: f,
        freqEnd: f * 0.994,
        duration: 0.72 - idx * 0.14,
        gain: 0.088 - idx * 0.02,
        echo: true,
      });
    });
  }

  playCrystalZap(): void {
    this.playNoiseBurst({
      duration: 0.18,
      gain: 0.12,
      filterType: 'bandpass',
      freqStart: 4800,
      freqEnd: 1200,
      q: 2.6,
      echo: true,
    });
    this.playTone({ type: 'sawtooth', freqStart: 1480, freqEnd: 460, duration: 0.16, gain: 0.07, echo: true });
  }

  playGem(comboIndex = 0): void {
    const now = performance.now();
    if (now - this.lastGemAt < 34) return;
    this.lastGemAt = now;
    const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51];
    const base = scale[comboIndex % scale.length];
    this.playTone({ type: 'sine', freqStart: base, freqEnd: base * 1.25, duration: 0.08, gain: 0.052, echo: true });
  }

  playCoin(): void {
    this.playTone({ type: 'triangle', freqStart: 987.77, freqEnd: 1318.51, duration: 0.08, gain: 0.06, echo: true });
    this.playTone({ type: 'sine', freqStart: 1318.51, freqEnd: 1567.98, duration: 0.11, gain: 0.05, delay: 0.04, echo: true });
  }

  playChestOpen(): void {
    const now = performance.now();
    if (now - this.lastChestAt < 180) return;
    this.lastChestAt = now;
    this.duckMusic(0.35, 0.12);
    this.playNoiseBurst({
      duration: 0.05,
      gain: 0.09,
      filterType: 'bandpass',
      freqStart: 1800,
      freqEnd: 700,
    });
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    fanfare.forEach((f, idx) => {
      this.playTone({
        type: 'triangle',
        freqStart: f,
        freqEnd: f * 1.01,
        duration: 0.16,
        gain: 0.072,
        delay: 0.03 + idx * 0.045,
        echo: true,
      });
    });
  }

  playHeart(): void {
    this.playTone({ type: 'sine', freqStart: 440, freqEnd: 659.25, duration: 0.14, gain: 0.07, echo: true });
    this.playTone({ type: 'triangle', freqStart: 659.25, freqEnd: 880, duration: 0.18, gain: 0.06, delay: 0.06, echo: true });
  }

  playDash(): void {
    this.playNoiseBurst({
      duration: 0.18,
      gain: 0.13,
      filterType: 'bandpass',
      freqStart: 1600,
      freqEnd: 280,
      q: 1.2,
    });
    this.playTone({ type: 'triangle', freqStart: 320, freqEnd: 110, duration: 0.12, gain: 0.08, vary: true });
  }

  playSprintStep(): void {
    this.playNoiseBurst({
      duration: 0.045,
      gain: 0.042,
      filterType: 'bandpass',
      freqStart: 750,
      freqEnd: 320,
      q: 1.6,
    });
  }

  playPlayerHurt(): void {
    this.duckMusic(0.28, 0.12);
    this.playTone({ type: 'sawtooth', freqStart: 155, freqEnd: 46, duration: 0.24, gain: 0.14, cutoff: 620 });
    this.playNoiseBurst({
      duration: 0.18,
      gain: 0.16,
      filterType: 'lowpass',
      freqStart: 1100,
      freqEnd: 160,
    });
  }

  playLowHpBeat(): void {
    const now = performance.now();
    if (now - this.lastLowHpBeatAt < 780) return;
    this.lastLowHpBeatAt = now;
    this.playTone({ type: 'sine', freqStart: 68, freqEnd: 42, duration: 0.12, gain: 0.14 });
    this.playTone({ type: 'sine', freqStart: 58, freqEnd: 38, duration: 0.14, gain: 0.1, delay: 0.16 });
  }

  playTelegraph(): void {
    this.playTone({ type: 'triangle', freqStart: 460, freqEnd: 740, duration: 0.11, gain: 0.04, echo: true });
  }

  playBossSiren(): void {
    this.duckMusic(0.55, 0.1);
    this.playTone({ type: 'sawtooth', freqStart: 196, freqEnd: 98, duration: 0.32, gain: 0.11, cutoff: 780, echo: true });
    this.playTone({ type: 'sawtooth', freqStart: 246.94, freqEnd: 110, duration: 0.38, gain: 0.11, delay: 0.24, cutoff: 920, echo: true });
    this.playNoiseBurst({
      duration: 0.35,
      gain: 0.12,
      filterType: 'lowpass',
      freqStart: 680,
      freqEnd: 120,
      delay: 0.05,
    });
  }

  playLevelUp(): void {
    this.duckMusic(0.32, 0.12);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone({
        type: 'triangle',
        freqStart: n,
        freqEnd: n * 1.02,
        duration: 0.18,
        gain: 0.075,
        delay: idx * 0.065,
        echo: true,
      });
    });
  }

  playVictory(): void {
    this.duckMusic(0.6, 0.08);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone({
        type: 'triangle',
        freqStart: n,
        freqEnd: n,
        duration: 0.28,
        gain: 0.09,
        delay: idx * 0.095,
        echo: true,
      });
    });
  }

  playDefeat(): void {
    this.duckMusic(0.6, 0.08);
    const notes = [329.63, 261.63, 196.0, 130.81];
    notes.forEach((n, idx) => {
      this.playTone({
        type: 'sawtooth',
        freqStart: n,
        freqEnd: n * 0.9,
        duration: 0.24,
        gain: 0.085,
        delay: idx * 0.12,
        cutoff: 720,
        echo: true,
      });
    });
  }

  playSkillUnlock(): void {
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((n, idx) => {
      this.playTone({
        type: 'triangle',
        freqStart: n,
        freqEnd: n * 1.015,
        duration: 0.14,
        gain: 0.068,
        delay: idx * 0.055,
        echo: true,
      });
    });
  }

  playSkillReady(): void {
    this.playTone({
      type: 'sine',
      freqStart: 987.77,
      freqEnd: 1318.51,
      duration: 0.11,
      gain: 0.048,
      echo: true,
    });
  }

  playComboBurst(): void {
    this.playTone({
      type: 'triangle',
      freqStart: 659.25,
      freqEnd: 1318.51,
      duration: 0.16,
      gain: 0.082,
      echo: true,
    });
    this.playNoiseBurst({
      duration: 0.12,
      gain: 0.085,
      filterType: 'bandpass',
      freqStart: 2800,
      freqEnd: 900,
      q: 2.0,
      echo: true,
    });
  }

  playHeroSkillCast(heroId: 'volt' | 'paladin' | 'ranger' | 'pyro' | 'reaper', slot: 'skill1' | 'skill2' | 'ultimate'): void {
    if (heroId === 'volt') {
      if (slot === 'skill1') {
        this.playNoiseBurst({
          duration: 0.14,
          gain: 0.11,
          filterType: 'bandpass',
          freqStart: 3600,
          freqEnd: 1100,
          q: 2.2,
          echo: true,
        });
        this.playTone({ type: 'sawtooth', freqStart: 980, freqEnd: 320, duration: 0.14, gain: 0.075, cutoff: 2600 });
      } else if (slot === 'skill2') {
        this.playNoiseBurst({
          duration: 0.18,
          gain: 0.12,
          filterType: 'bandpass',
          freqStart: 4200,
          freqEnd: 700,
          q: 2.0,
          echo: true,
        });
        this.playTone({ type: 'triangle', freqStart: 740, freqEnd: 1480, duration: 0.16, gain: 0.08, echo: true });
      } else {
        this.duckMusic(0.35, 0.14);
        this.playNoiseBurst({
          duration: 0.34,
          gain: 0.16,
          filterType: 'bandpass',
          freqStart: 3800,
          freqEnd: 420,
          q: 1.8,
          echo: true,
        });
        this.playTone({ type: 'sawtooth', freqStart: 520, freqEnd: 110, duration: 0.34, gain: 0.1, cutoff: 1900, echo: true });
      }
      return;
    }

    if (heroId === 'paladin') {
      if (slot === 'skill1') {
        this.playTone({ type: 'triangle', freqStart: 260, freqEnd: 88, duration: 0.16, gain: 0.11 });
        this.playNoiseBurst({
          duration: 0.12,
          gain: 0.12,
          filterType: 'lowpass',
          freqStart: 1400,
          freqEnd: 320,
        });
      } else if (slot === 'skill2') {
        const chord = [392.0, 493.88, 587.33];
        chord.forEach((f, idx) => {
          this.playTone({
            type: 'sine',
            freqStart: f,
            freqEnd: f * 1.01,
            duration: 0.32,
            gain: 0.06,
            delay: idx * 0.04,
            echo: true,
          });
        });
      } else {
        this.duckMusic(0.38, 0.12);
        this.playTone({ type: 'triangle', freqStart: 329.63, freqEnd: 659.25, duration: 0.28, gain: 0.095, echo: true });
        this.playTone({ type: 'sine', freqStart: 493.88, freqEnd: 987.77, duration: 0.32, gain: 0.08, delay: 0.06, echo: true });
        this.playNoiseBurst({
          duration: 0.22,
          gain: 0.12,
          filterType: 'lowpass',
          freqStart: 1800,
          freqEnd: 280,
        });
      }
      return;
    }

    if (heroId === 'ranger') {
      if (slot === 'skill1') {
        this.playNoiseBurst({
          duration: 0.13,
          gain: 0.1,
          filterType: 'bandpass',
          freqStart: 2800,
          freqEnd: 1200,
          q: 2.4,
        });
        this.playTone({ type: 'triangle', freqStart: 780, freqEnd: 340, duration: 0.11, gain: 0.08 });
      } else if (slot === 'skill2') {
        this.playNoiseBurst({
          duration: 0.22,
          gain: 0.13,
          filterType: 'lowpass',
          freqStart: 900,
          freqEnd: 220,
        });
        this.playTone({ type: 'sawtooth', freqStart: 195, freqEnd: 92, duration: 0.24, gain: 0.075, cutoff: 640 });
      } else {
        this.duckMusic(0.35, 0.14);
        this.playTone({ type: 'triangle', freqStart: 440, freqEnd: 659.25, duration: 0.24, gain: 0.09, echo: true });
        this.playTone({ type: 'sine', freqStart: 659.25, freqEnd: 880, duration: 0.26, gain: 0.075, delay: 0.06, echo: true });
        this.playNoiseBurst({
          duration: 0.28,
          gain: 0.11,
          filterType: 'bandpass',
          freqStart: 3200,
          freqEnd: 1400,
          q: 2.0,
          echo: true,
        });
      }
      return;
    }

    if (heroId === 'pyro') {
      if (slot === 'skill1') {
        this.playNoiseBurst({
          duration: 0.2,
          gain: 0.13,
          filterType: 'bandpass',
          freqStart: 1400,
          freqEnd: 360,
          q: 1.3,
        });
        this.playTone({ type: 'sawtooth', freqStart: 280, freqEnd: 110, duration: 0.18, gain: 0.075, cutoff: 900 });
      } else if (slot === 'skill2') {
        this.playTone({ type: 'triangle', freqStart: 220, freqEnd: 440, duration: 0.22, gain: 0.085, echo: true });
        this.playNoiseBurst({
          duration: 0.18,
          gain: 0.12,
          filterType: 'lowpass',
          freqStart: 1600,
          freqEnd: 420,
        });
      } else {
        this.duckMusic(0.4, 0.12);
        this.playNoiseBurst({
          duration: 0.36,
          gain: 0.16,
          filterType: 'lowpass',
          freqStart: 1200,
          freqEnd: 180,
          echo: true,
        });
        this.playTone({ type: 'sawtooth', freqStart: 160, freqEnd: 58, duration: 0.36, gain: 0.105, cutoff: 760, echo: true });
      }
      return;
    }

    if (heroId === 'reaper') {
      if (slot === 'skill1') {
        this.playTone({ type: 'sine', freqStart: 698.46, freqEnd: 523.25, duration: 0.22, gain: 0.08, echo: true });
        this.playTone({ type: 'triangle', freqStart: 349.23, freqEnd: 261.63, duration: 0.24, gain: 0.06, delay: 0.04, echo: true });
      } else if (slot === 'skill2') {
        this.playNoiseBurst({
          duration: 0.2,
          gain: 0.12,
          filterType: 'bandpass',
          freqStart: 600,
          freqEnd: 2200,
          q: 1.8,
          echo: true,
        });
        this.playTone({ type: 'sawtooth', freqStart: 380, freqEnd: 145, duration: 0.22, gain: 0.085, cutoff: 1300, echo: true });
      } else {
        this.duckMusic(0.4, 0.12);
        this.playTone({ type: 'sawtooth', freqStart: 293.66, freqEnd: 110, duration: 0.34, gain: 0.095, cutoff: 1100, echo: true });
        this.playTone({ type: 'sine', freqStart: 587.33, freqEnd: 440, duration: 0.34, gain: 0.075, delay: 0.05, echo: true });
        this.playNoiseBurst({
          duration: 0.28,
          gain: 0.14,
          filterType: 'bandpass',
          freqStart: 2600,
          freqEnd: 520,
          q: 1.6,
          echo: true,
        });
      }
      return;
    }

    this.playTone({ type: 'triangle', freqStart: 520, freqEnd: 240, duration: 0.16, gain: 0.075, echo: true });
  }
}

export const retroAudio = new RetroAudioEngine();
