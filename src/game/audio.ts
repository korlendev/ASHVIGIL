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
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private initialized = false;
  private unlocked = false;
  private startupPlayed = false;

  // Per-channel rate limiters & polyphony tracking so horde combat stays punchy and never clips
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
  private readonly maxSfxVoices = 26;

  private musicScene: MusicScene = 'title';
  private musicTimerId: number | null = null;
  private musicStep = 0;
  private musicDuckedUntil = 0;

  initAutoAudio(): void {
    if (typeof window === 'undefined' || this.initialized) return;
    this.initialized = true;
    this.ensureContext();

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
      this.masterGain.gain.value = this.muted ? 0 : 0.94;
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0.34;
      this.musicGain.connect(this.compressor);

      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = 0.82;
      this.sfxGain.connect(this.compressor);

      // Warm dark-dungeon stereo echo bus
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.22;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.3;
      const dampFilter = ctx.createBiquadFilter();
      dampFilter.type = 'lowpass';
      dampFilter.frequency.value = 1950;

      this.echoSend = ctx.createGain();
      this.echoSend.gain.value = 0.28;
      this.echoSend.connect(delay);
      delay.connect(dampFilter);
      dampFilter.connect(feedback);
      feedback.connect(delay);
      dampFilter.connect(this.compressor);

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

  setMuted(next: boolean): void {
    this.muted = next;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(next ? 0 : 0.94, this.ctx.currentTime, 0.03);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMusicScene(scene: MusicScene): void {
    if (this.musicScene === scene) return;
    this.musicScene = scene;
    this.musicStep = 0;
  }

  /** Briefly ducks background music so explosions, level-ups, and boss slams punch through */
  private duckMusic(durationSec = 0.24, targetGain = 0.14): void {
    if (!this.ctx || !this.musicGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.musicDuckedUntil = Math.max(this.musicDuckedUntil, now + durationSec);
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(targetGain, now, 0.015);
    this.musicGain.gain.setTargetAtTime(0.34, now + durationSec, 0.09);
  }

  private getStepIntervalMs(): number {
    switch (this.musicScene) {
      case 'title':
        return 215;
      case 'combat':
        return 124;
      case 'intense':
        return 104;
      case 'boss':
        return 112;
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
    if (this.muted || !this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    if (this.musicScene === 'silent') return;

    const step = this.musicStep++;
    const now = this.ctx.currentTime;

    // Preserved Original Main Menu Soundtrack
    if (this.musicScene === 'title') {
      // Dark gothic sanctum atmosphere: 64-step slow progression (Dm -> Bb -> Gm -> A7)
      const bar = Math.floor(step / 16) % 4;
      const s = step % 16;
      const roots = [73.42, 58.27, 98.0, 55.0]; // D2, Bb1, G2, A1
      const pads = [
        [146.83, 174.61, 220.0], // Dm
        [116.54, 146.83, 174.61], // Bb
        [146.83, 196.0, 233.08], // Gm
        [138.59, 164.81, 220.0], // A
      ];

      if (s === 0) {
        this.playMusicPad(roots[bar], 3.1, 0.17, now);
        for (const freq of pads[bar]) {
          this.playMusicVoice({
            freq,
            slideTo: freq * 0.997,
            duration: 2.9,
            type: 'triangle',
            gain: 0.048,
            startTime: now,
            cutoff: 740,
            attack: 0.28,
            echo: true,
          });
        }
      }

      // Sparse lute/bell motif with echo
      const titleNotes = [
        [293.66, 0, 440.0, 0, 349.23, 0, 523.25, 0, 440.0, 0, 329.63, 0, 293.66, 0, 0, 0],
        [233.08, 0, 349.23, 0, 293.66, 0, 466.16, 0, 349.23, 0, 293.66, 0, 0, 0, 0, 0],
        [293.66, 0, 392.0, 0, 466.16, 0, 587.33, 0, 466.16, 0, 392.0, 0, 349.23, 0, 0, 0],
        [277.18, 0, 329.63, 0, 440.0, 0, 554.37, 0, 440.0, 0, 329.63, 0, 293.66, 0, 0, 0],
      ];
      const harp = titleNotes[bar][s];
      if (harp > 0) {
        this.playMusicVoice({
          freq: harp,
          slideTo: harp,
          duration: 0.72,
          type: 'sine',
          gain: 0.072,
          startTime: now,
          attack: 0.012,
          echo: true,
        });
      }
      if (s === 0 || s === 10) {
        this.playDrumKick(now, 0.09, 95);
      }
      return;
    }

    if (this.musicScene === 'combat') {
      const s = step % 16;
      const bar = Math.floor(step / 16) % 4;
      const bassRoots = [73.42, 73.42, 58.27, 65.41];
      const leadPattern = [
        [293.66, 0, 349.23, 440.0, 0, 392.0, 349.23, 0, 293.66, 0, 261.63, 293.66, 0, 349.23, 329.63, 0],
        [293.66, 0, 440.0, 523.25, 0, 440.0, 392.0, 0, 349.23, 0, 329.63, 293.66, 0, 220.0, 261.63, 0],
        [233.08, 0, 293.66, 349.23, 0, 440.0, 392.0, 0, 349.23, 0, 293.66, 233.08, 0, 261.63, 293.66, 0],
        [261.63, 0, 329.63, 392.0, 0, 523.25, 440.0, 0, 392.0, 0, 329.63, 277.18, 0, 220.0, 261.63, 0],
      ];

      if (s % 4 === 0 || s === 14) {
        this.playDrumKick(now, s === 14 ? 0.11 : 0.16, 130);
      }
      if (s === 4 || s === 12) {
        this.playDrumSnare(now, 0.13);
      }
      if (s % 2 === 1) {
        this.playDrumHat(now, s % 4 === 3 ? 0.045 : 0.025, s === 7 || s === 15);
      }

      const bassRoot = bassRoots[bar];
      if (s % 2 === 0) {
        const oct = s % 4 === 2 ? 2 : 1;
        this.playMusicVoice({
          type: 'sawtooth',
          freq: bassRoot * oct,
          duration: 0.14,
          gain: 0.11,
          startTime: now,
          cutoff: 440,
        });
      }

      const lead = leadPattern[bar][s];
      if (lead > 0) {
        this.playMusicVoice({
          type: 'square',
          freq: lead,
          duration: 0.15,
          gain: 0.07,
          startTime: now,
          cutoff: 1850,
          echo: s === 3 || s === 11,
        });
      }
      return;
    }

    if (this.musicScene === 'intense') {
      const s = step % 16;
      const bar = Math.floor(step / 16) % 4;
      const roots = [73.42, 65.41, 58.27, 55.0];
      const arp = [293.66, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 349.23];

      if (s % 2 === 0) {
        this.playDrumKick(now, s % 4 === 0 ? 0.18 : 0.12, 145);
      }
      if (s === 4 || s === 12) {
        this.playDrumSnare(now, 0.16);
      }
      this.playDrumHat(now, s % 2 === 1 ? 0.05 : 0.025, s === 6 || s === 14);

      this.playMusicVoice({
        type: 'sawtooth',
        freq: roots[bar] * (s % 2 === 1 ? 2 : 1),
        duration: 0.11,
        gain: 0.12,
        startTime: now,
        cutoff: 540,
      });

      const note = arp[(s + bar * 2) % arp.length];
      if (s % 2 === 0 || s === 7 || s === 15) {
        this.playMusicVoice({
          type: 'square',
          freq: note,
          duration: 0.11,
          gain: 0.048,
          startTime: now,
          cutoff: 2200,
          echo: s === 15,
        });
      }
      return;
    }

    if (this.musicScene === 'boss') {
      const s = step % 16;
      const bar = Math.floor(step / 16) % 4;
      const roots = [65.41, 61.74, 55.0, 49.0];
      const riff = [
        [261.63, 0, 311.13, 261.63, 392.0, 0, 369.99, 311.13, 261.63, 0, 246.94, 0, 196.0, 246.94, 261.63, 0],
        [246.94, 0, 293.66, 246.94, 369.99, 0, 349.23, 293.66, 246.94, 0, 220.0, 0, 185.0, 220.0, 246.94, 0],
        [220.0, 0, 261.63, 220.0, 329.63, 0, 311.13, 261.63, 220.0, 0, 196.0, 0, 164.81, 196.0, 220.0, 0],
        [196.0, 246.94, 293.66, 392.0, 369.99, 329.63, 293.66, 246.94, 220.0, 196.0, 185.0, 164.81, 146.83, 0, 196.0, 0],
      ];

      if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14) {
        this.playDrumKick(now, s === 0 || s === 8 ? 0.22 : 0.15, 160);
      }
      if (s === 4 || s === 12) {
        this.playDrumSnare(now, 0.18);
      }
      if (s % 2 === 0) {
        this.playDrumHat(now, 0.04, s === 10);
      }

      this.playMusicVoice({
        type: 'sawtooth',
        freq: roots[bar],
        duration: 0.13,
        gain: 0.14,
        startTime: now,
        cutoff: 520,
      });

      const note = riff[bar][s];
      if (note > 0) {
        this.playMusicVoice({
          type: 'square',
          freq: note,
          duration: 0.14,
          gain: 0.045,
          startTime: now,
          cutoff: 2050,
          echo: s === 4 || s === 12,
        });
      }
      if (s === 0) {
        this.playMusicVoice({
          type: 'sawtooth',
          freq: roots[bar] * 3,
          duration: 0.85,
          gain: 0.052,
          startTime: now,
          cutoff: 920,
          echo: true,
        });
      }
    }
  }

  private playMusicPad(freq: number, duration: number, gain: number, startTime: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const amp = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * 1.004, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, startTime);
    filter.frequency.linearRampToValueAtTime(480, startTime + duration * 0.45);
    filter.frequency.linearRampToValueAtTime(240, startTime + duration);

    amp.gain.setValueAtTime(0.001, startTime);
    amp.gain.linearRampToValueAtTime(gain, startTime + 0.35);
    amp.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(amp);
    amp.connect(this.musicGain);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration + 0.04);
    osc2.stop(startTime + duration + 0.04);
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
    if (params.echo && this.echoSend) {
      amp.connect(this.echoSend);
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
    if (this.muted || !this.ctx || !this.sfxGain || !this.noiseBuffer || this.ctx.state !== 'running') {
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
    if (this.muted || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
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
    if (now - this.lastShotAt < 46) return;
    this.lastShotAt = now;

    if (kind === 'pulse' || kind === 'lance') {
      this.playTone({
        type: 'triangle',
        freqStart: kind === 'lance' ? 680 : 540,
        freqEnd: kind === 'lance' ? 210 : 185,
        duration: 0.068,
        gain: 0.058,
        vary: true,
      });
      this.playNoiseBurst({
        duration: 0.04,
        gain: 0.044,
        filterType: 'bandpass',
        freqStart: 2800,
        freqEnd: 1050,
      });
    } else if (kind === 'arc') {
      this.playNoiseBurst({
        duration: 0.085,
        gain: 0.082,
        filterType: 'bandpass',
        freqStart: 4400,
        freqEnd: 920,
        q: 2.3,
        echo: true,
      });
      this.playTone({ type: 'sawtooth', freqStart: 1160, freqEnd: 300, duration: 0.09, gain: 0.055, vary: true });
    } else if (kind === 'nova' || kind === 'mine') {
      this.playNoiseBurst({
        duration: 0.24,
        gain: 0.11,
        filterType: 'lowpass',
        freqStart: 1650,
        freqEnd: 170,
        echo: true,
      });
      this.playTone({ type: 'triangle', freqStart: 245, freqEnd: 68, duration: 0.22, gain: 0.092, vary: true });
    } else if (kind === 'cleaver' || kind === 'flail') {
      this.playNoiseBurst({
        duration: 0.15,
        gain: 0.11,
        filterType: 'bandpass',
        freqStart: kind === 'flail' ? 1450 : 1950,
        freqEnd: 360,
        q: 1.4,
      });
      this.playTone({
        type: 'sawtooth',
        freqStart: kind === 'flail' ? 290 : 370,
        freqEnd: 100,
        duration: 0.13,
        gain: 0.068,
        vary: true,
        cutoff: 1250,
      });
    } else {
      this.playTone({ type: 'sine', freqStart: 720, freqEnd: 1160, duration: 0.09, gain: 0.05, vary: true, echo: true });
      this.playNoiseBurst({
        duration: 0.06,
        gain: 0.035,
        filterType: 'highpass',
        freqStart: 3200,
        freqEnd: 1800,
      });
    }
  }

  // =========================================================================
  // COMBAT & MATERIAL COLLISION / IMPACT SFX (BROTATO / VS PUNCHY LAYERED)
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
      light: 38,
      heavy: 48,
      blocked: 70,
      synergy: 60,
      kill: 44,
    };

    if (now - this.lastImpactAt[channel] < minGapMs[channel]) return;
    this.lastImpactAt[channel] = now;

    // 1. Material-specific collision body & transient
    if (material === 'armor' || material === 'stone') {
      this.playTone({
        type: 'square',
        freqStart: heavy ? 540 : 680,
        freqEnd: heavy ? 175 : 240,
        duration: heavy ? 0.11 : 0.065,
        gain: heavy ? 0.075 : 0.048,
        vary: true,
        cutoff: 1950,
        pan,
      });
      this.playNoiseBurst({
        duration: heavy ? 0.09 : 0.045,
        gain: heavy ? 0.095 : 0.055,
        filterType: 'bandpass',
        freqStart: 2500,
        freqEnd: 780,
        q: 2.1,
        pan,
      });
    } else if (material === 'slime') {
      this.playTone({
        type: 'sine',
        freqStart: 260,
        freqEnd: 520,
        duration: 0.065,
        gain: 0.055,
        vary: true,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.055,
        gain: 0.052,
        filterType: 'bandpass',
        freqStart: 1350,
        freqEnd: 460,
        q: 2.4,
        pan,
      });
    } else if (material === 'wasp') {
      this.playTone({
        type: 'triangle',
        freqStart: 420,
        freqEnd: 135,
        duration: 0.048,
        gain: 0.052,
        vary: true,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.036,
        gain: 0.058,
        filterType: 'highpass',
        freqStart: 2200,
        freqEnd: 950,
        pan,
      });
    } else if (material === 'spirit') {
      this.playTone({
        type: 'sine',
        freqStart: 620,
        freqEnd: 240,
        duration: 0.09,
        gain: 0.048,
        vary: true,
        echo: true,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.06,
        gain: 0.042,
        filterType: 'bandpass',
        freqStart: 3100,
        freqEnd: 1200,
        q: 1.8,
        pan,
      });
    } else if (material === 'boss') {
      this.playTone({
        type: 'sine',
        freqStart: 145,
        freqEnd: 38,
        duration: 0.16,
        gain: 0.135,
        vary: true,
        pan,
      });
      this.playTone({
        type: 'sawtooth',
        freqStart: 290,
        freqEnd: 88,
        duration: 0.11,
        gain: 0.068,
        cutoff: 1100,
        vary: true,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.12,
        gain: 0.115,
        filterType: 'lowpass',
        freqStart: 1550,
        freqEnd: 220,
        pan,
      });
    } else {
      if (heavy) {
        this.playTone({
          type: 'sine',
          freqStart: 175,
          freqEnd: 46,
          duration: 0.135,
          gain: 0.115,
          vary: true,
          pan,
        });
        this.playNoiseBurst({
          duration: 0.11,
          gain: 0.11,
          filterType: 'lowpass',
          freqStart: 1450,
          freqEnd: 240,
          pan,
        });
      } else {
        this.playTone({
          type: 'triangle',
          freqStart: 240,
          freqEnd: 84,
          duration: 0.052,
          gain: 0.055,
          vary: true,
          pan,
        });
        this.playNoiseBurst({
          duration: 0.038,
          gain: 0.048,
          filterType: 'bandpass',
          freqStart: 1850,
          freqEnd: 620,
          pan,
        });
      }
    }

    // 2. Weapon contact signature overlay
    if (weaponId === 'blades' || weaponId === 'cleaver' || weaponId === 'flail' || weaponId === 'lance') {
      this.playNoiseBurst({
        duration: 0.042,
        gain: 0.045,
        filterType: 'highpass',
        freqStart: 3400,
        freqEnd: 1600,
        pan,
      });
    } else if (weaponId === 'arc') {
      this.playNoiseBurst({
        duration: 0.05,
        gain: 0.055,
        filterType: 'bandpass',
        freqStart: 5200,
        freqEnd: 1500,
        q: 2.5,
        pan,
      });
    }

    // 3. Critical strike harmonic ping
    if (isCrit) {
      this.playTone({
        type: 'triangle',
        freqStart: 1240,
        freqEnd: 1760,
        duration: 0.075,
        gain: 0.052,
        vary: true,
        pan,
      });
    }

    // 4. Elemental synergy burst
    if (isSynergy) {
      this.playNoiseBurst({
        duration: 0.14,
        gain: 0.125,
        filterType: 'bandpass',
        freqStart: 4600,
        freqEnd: 880,
        q: 2.4,
        echo: true,
        pan,
      });
      this.playTone({
        type: 'sawtooth',
        freqStart: 920,
        freqEnd: 260,
        duration: 0.12,
        gain: 0.075,
        echo: true,
        pan,
      });
      this.playTone({
        type: 'sine',
        freqStart: 155,
        freqEnd: 44,
        duration: 0.15,
        gain: 0.11,
        pan,
      });
    }

    // 5. Lethal kill pop / crunch finisher
    if (isKill) {
      if (isBoss) {
        this.duckMusic(0.45, 0.08);
        this.playExplosion(pan);
        this.playTone({
          type: 'sawtooth',
          freqStart: 220,
          freqEnd: 36,
          duration: 0.42,
          gain: 0.15,
          cutoff: 680,
          echo: true,
        });
      } else if (heavy) {
        this.playTone({
          type: 'sine',
          freqStart: 135,
          freqEnd: 36,
          duration: 0.16,
          gain: 0.115,
          pan,
        });
        this.playNoiseBurst({
          duration: 0.11,
          gain: 0.095,
          filterType: 'lowpass',
          freqStart: 1200,
          freqEnd: 180,
          pan,
        });
      } else {
        this.playTone({
          type: 'sine',
          freqStart: 340,
          freqEnd: 125,
          duration: 0.052,
          gain: 0.052,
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
    if (now - this.lastPillarHitAt < 65) return;
    this.lastPillarHitAt = now;

    if (kind === 'tree') {
      this.playTone({
        type: 'triangle',
        freqStart: 210,
        freqEnd: 88,
        duration: 0.065,
        gain: 0.055,
        vary: true,
        cutoff: 720,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.04,
        gain: 0.045,
        filterType: 'bandpass',
        freqStart: 950,
        freqEnd: 380,
        pan,
      });
    } else {
      this.playTone({
        type: 'triangle',
        freqStart: 1480,
        freqEnd: 740,
        duration: 0.055,
        gain: 0.042,
        vary: true,
        pan,
      });
      this.playNoiseBurst({
        duration: 0.038,
        gain: 0.048,
        filterType: 'highpass',
        freqStart: 2800,
        freqEnd: 1100,
        pan,
      });
    }
  }

  /** Close-call dash whoosh + temporal glint when dashing through enemies */
  playDashEvade(pan?: number): void {
    const now = performance.now();
    if (now - this.lastDashDodgeAt < 180) return;
    this.lastDashDodgeAt = now;

    this.playTone({
      type: 'sine',
      freqStart: 660,
      freqEnd: 1320,
      duration: 0.11,
      gain: 0.055,
      echo: true,
      pan,
    });
    this.playNoiseBurst({
      duration: 0.09,
      gain: 0.065,
      filterType: 'bandpass',
      freqStart: 2400,
      freqEnd: 900,
      q: 1.8,
      pan,
    });
  }

  /** Metallic shield deflection clang (Shieldman frontal block) */
  playShieldBlock(pan?: number): void {
    const now = performance.now();
    if (now - this.lastBlockAt < 70) return;
    this.lastBlockAt = now;
    this.playTone({
      type: 'square',
      freqStart: 920,
      freqEnd: 610,
      duration: 0.072,
      gain: 0.054,
      vary: true,
      cutoff: 2200,
      pan,
    });
    this.playTone({
      type: 'triangle',
      freqStart: 1380,
      freqEnd: 920,
      duration: 0.095,
      gain: 0.052,
      vary: true,
      pan,
    });
    this.playNoiseBurst({
      duration: 0.04,
      gain: 0.05,
      filterType: 'highpass',
      freqStart: 3200,
      freqEnd: 1400,
      pan,
    });
  }

  /** Crystalline barrier shatter when Mender shield breaks */
  playShieldBreak(pan?: number): void {
    this.playNoiseBurst({
      duration: 0.18,
      gain: 0.12,
      filterType: 'highpass',
      freqStart: 2800,
      freqEnd: 680,
      echo: true,
      pan,
    });
    this.playTone({
      type: 'triangle',
      freqStart: 1040,
      freqEnd: 310,
      duration: 0.16,
      gain: 0.075,
      pan,
    });
    this.playTone({
      type: 'sine',
      freqStart: 1560,
      freqEnd: 620,
      duration: 0.12,
      gain: 0.048,
      delay: 0.025,
      pan,
    });
  }

  /** Heavy detonation (Bomber self-destruct, barrel/trap blast, boss death) */
  playExplosion(pan?: number): void {
    const now = performance.now();
    if (now - this.lastExplosionAt < 65) return;
    this.lastExplosionAt = now;
    this.duckMusic(0.22, 0.18);
    this.playTone({ type: 'sine', freqStart: 128, freqEnd: 32, duration: 0.3, gain: 0.17, pan });
    this.playTone({
      type: 'sawtooth',
      freqStart: 95,
      freqEnd: 28,
      duration: 0.26,
      gain: 0.09,
      cutoff: 360,
      pan,
    });
    this.playNoiseBurst({
      duration: 0.32,
      gain: 0.19,
      filterType: 'lowpass',
      freqStart: 1180,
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
}

export const retroAudio = new RetroAudioEngine();
