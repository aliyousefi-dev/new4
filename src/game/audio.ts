export type MusicMood = 'title' | 'hold' | 'limveld' | 'boss' | 'outcome';

interface ChordSpec {
  bass: number;
  pad: [number, number, number];
  arp: number[];
  melody: number[];
}

// D minor / D harmonic minor progressions evoking Soulsborne dark-fantasy themes
const HOLD_CHORDS: ChordSpec[] = [
  { bass: 73.42, pad: [146.83, 220.0, 261.63], arp: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23], melody: [440.0, 349.23, 329.63, 293.66] }, // Dm7
  { bass: 58.27, pad: [116.54, 174.61, 220.0], arp: [233.08, 293.66, 349.23, 440.0, 349.23, 293.66], melody: [349.23, 329.63, 293.66, 220.0] }, // Bbmaj7
  { bass: 65.41, pad: [130.81, 196.0, 233.08], arp: [261.63, 329.63, 392.0, 466.16, 392.0, 329.63], melody: [392.0, 349.23, 329.63, 261.63] }, // C / Gm9 color
  { bass: 55.0, pad: [110.0, 164.81, 220.0], arp: [220.0, 293.66, 329.63, 440.0, 329.63, 277.18], melody: [329.63, 293.66, 277.18, 220.0] }, // Asus4 -> A
];

const LIMVELD_CHORDS: ChordSpec[] = [
  { bass: 73.42, pad: [146.83, 220.0, 293.66], arp: [293.66, 440.0, 349.23, 523.25], melody: [293.66, 349.23, 329.63, 220.0] }, // Dm open fifth
  { bass: 65.41, pad: [130.81, 196.0, 261.63], arp: [261.63, 392.0, 329.63, 440.0], melody: [261.63, 293.66, 220.0, 196.0] }, // Csus2
  { bass: 58.27, pad: [116.54, 174.61, 293.66], arp: [233.08, 349.23, 293.66, 440.0], melody: [233.08, 261.63, 293.66, 220.0] }, // Bbmaj7
  { bass: 55.0, pad: [110.0, 164.81, 277.18], arp: [220.0, 329.63, 277.18, 440.0], melody: [220.0, 277.18, 329.63, 293.66] }, // A
  { bass: 49.0, pad: [98.0, 146.83, 233.08], arp: [196.0, 293.66, 233.08, 349.23], melody: [233.08, 220.0, 196.0, 174.61] }, // Gm
  { bass: 55.0, pad: [110.0, 164.81, 261.63], arp: [220.0, 329.63, 293.66, 392.0], melody: [261.63, 220.0, 196.0, 164.81] }, // Am / Asus
];

const BOSS_CHORDS: ChordSpec[] = [
  { bass: 73.42, pad: [146.83, 174.61, 220.0], arp: [293.66, 349.23, 440.0, 587.33], melody: [440.0, 466.16, 440.0, 349.23] }, // Dm
  { bass: 58.27, pad: [116.54, 146.83, 174.61], arp: [233.08, 293.66, 349.23, 466.16], melody: [466.16, 440.0, 392.0, 349.23] }, // Bb
  { bass: 49.0, pad: [98.0, 116.54, 146.83], arp: [196.0, 233.08, 293.66, 392.0], melody: [392.0, 440.0, 349.23, 329.63] }, // Gm
  { bass: 55.0, pad: [110.0, 138.59, 164.81], arp: [220.0, 277.18, 329.63, 440.0], melody: [440.0, 523.25, 466.16, 440.0] }, // A
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  // Routing buses
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicDryGain: GainNode | null = null;
  private musicWetGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;

  // Persistent ambient bed (drone + distant wind)
  private droneGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;

  // Generative soundtrack scheduler
  private musicMood: MusicMood = 'hold';
  private musicActive = false;
  private musicTimer: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private chordIndex = 0;

  private ensureAudioGraph() {
    if (this.ctx || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Master limiter/compressor so stacked orchestral layers & SFX never clip
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.25;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.muted ? 0 : 1;

    const sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.92;

    const musicDryGain = ctx.createGain();
    musicDryGain.gain.value = 0.26;

    const musicWetGain = ctx.createGain();
    musicWetGain.gain.value = 0.34;

    const reverb = ctx.createConvolver();
    reverb.buffer = this.createCathedralImpulse(ctx, 3.6, 2.8);

    sfxGain.connect(compressor);
    musicDryGain.connect(compressor);
    musicWetGain.connect(reverb);
    reverb.connect(compressor);

    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.masterGain = masterGain;
    this.sfxGain = sfxGain;
    this.musicDryGain = musicDryGain;
    this.musicWetGain = musicWetGain;
    this.reverbNode = reverb;

    this.initAmbientBed(ctx);
  }

  private createCathedralImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Early reflection shimmer + smooth exponential dark stone tail
        const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (rate * 0.018)));
        const white = Math.random() * 2 - 1;
        // One-pole lowpass damping (~2.4kHz feel) so reverb sounds warm & cavernous
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env * 0.55;
      }
    }
    return impulse;
  }

  private initAmbientBed(ctx: AudioContext) {
    if (!this.musicDryGain || !this.musicWetGain) return;

    // 1. Deep continuous Bowed Contrabass / Sub Drone in D
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 210;
    droneFilter.Q.value = 1.1;

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.0001;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.085;
    lfoGain.gain.value = 65;
    lfo.connect(lfoGain);
    lfoGain.connect(droneFilter.frequency);
    lfo.start();

    const droneFreqs = [73.42, 73.68, 110.0]; // D2 detuned pair + A2 fifth
    droneFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 2 ? 'triangle' : 'sawtooth';
      osc.frequency.value = freq;
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = idx === 2 ? 0.14 : 0.19;
      osc.connect(voiceGain);
      voiceGain.connect(droneFilter);
      osc.start();
    });

    droneFilter.connect(droneGain);
    droneGain.connect(this.musicDryGain);
    droneGain.connect(this.musicWetGain);

    // 2. Desolate Limveld Wind Bed (filtered pink-ish noise loop)
    const windLen = ctx.sampleRate * 4;
    const windBuf = ctx.createBuffer(1, windLen, ctx.sampleRate);
    const wData = windBuf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < windLen; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.95 * b2 + w * 0.048;
      wData[i] = (b0 + b1 + b2) * 0.32;
    }
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = windBuf;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 260;
    windFilter.Q.value = 1.4;

    const windLfo = ctx.createOscillator();
    const windLfoGain = ctx.createGain();
    windLfo.frequency.value = 0.055;
    windLfoGain.gain.value = 110;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windLfo.start();

    const windGain = ctx.createGain();
    windGain.gain.value = 0.0001;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.musicWetGain);
    windSrc.start();

    this.droneFilter = droneFilter;
    this.droneGain = droneGain;
    this.windFilter = windFilter;
    this.windGain = windGain;
  }

  private get sfxOutput(): AudioNode | null {
    return this.sfxGain ?? this.ctx?.destination ?? null;
  }

  public unlock() {
    this.ensureAudioGraph();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.musicActive) {
      this.startMusicLoop();
    }
  }

  public setMusicMood(mood: MusicMood) {
    if (this.musicMood === mood) return;
    this.musicMood = mood;
    this.updateMoodBedTargets();
  }

  public stopMusic() {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicActive = false;
    if (this.ctx && this.droneGain && this.windGain) {
      const now = this.ctx.currentTime;
      this.droneGain.gain.setTargetAtTime(0.0001, now, 0.25);
      this.windGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  private updateMoodBedTargets() {
    if (!this.ctx || !this.droneGain || !this.windGain || !this.droneFilter || !this.windFilter) return;
    const now = this.ctx.currentTime;
    const isBoss = this.musicMood === 'boss';
    const isOutcome = this.musicMood === 'outcome';
    const isHold = this.musicMood === 'hold';

    const targetDrone = isOutcome ? 0.04 : isBoss ? 0.22 : isHold ? 0.11 : 0.16;
    const targetWind = isOutcome ? 0.015 : isHold ? 0.035 : isBoss ? 0.09 : 0.085;
    const targetDroneCutoff = isBoss ? 310 : isHold ? 190 : 230;

    this.droneGain.gain.setTargetAtTime(targetDrone, now, 0.9);
    this.windGain.gain.setTargetAtTime(targetWind, now, 1.1);
    this.droneFilter.frequency.setTargetAtTime(targetDroneCutoff, now, 0.8);
    this.windFilter.frequency.setTargetAtTime(isBoss ? 340 : 250, now, 1.0);
  }

  private startMusicLoop() {
    if (!this.ctx || typeof window === 'undefined') return;
    this.musicActive = true;
    this.nextStepTime = this.ctx.currentTime + 0.12;
    this.updateMoodBedTargets();

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      if (typeof document !== 'undefined' && document.hidden) {
        this.nextStepTime = this.ctx.currentTime + 0.2;
        return;
      }

      const stepDur = this.getStepDuration();
      while (this.nextStepTime < this.ctx.currentTime + 0.45) {
        this.scheduleMusicStep(this.nextStepTime, stepDur);
        this.nextStepTime += stepDur;
        this.stepIndex++;
      }
    }, 180);
  }

  private getStepDuration(): number {
    switch (this.musicMood) {
      case 'boss':
        return 0.46; // ~130 bpm eighth-note pulse
      case 'hold':
        return 0.72; // ~83 bpm solemn sanctuary pace
      case 'title':
      case 'outcome':
        return 0.88;
      default:
        return 0.76; // Limveld desolate pace
    }
  }

  private scheduleMusicStep(time: number, stepDur: number) {
    if (!this.ctx || !this.musicDryGain || !this.musicWetGain) return;

    const chords =
      this.musicMood === 'boss'
        ? BOSS_CHORDS
        : this.musicMood === 'hold'
        ? HOLD_CHORDS
        : LIMVELD_CHORDS;

    const stepsPerBar = 8;
    const barStep = this.stepIndex % stepsPerBar;
    if (barStep === 0 && this.stepIndex > 0) {
      this.chordIndex = (this.chordIndex + 1) % chords.length;
    }
    const chord = chords[this.chordIndex % chords.length];
    const barDuration = stepDur * stepsPerBar;

    if (this.musicMood === 'outcome') {
      if (barStep === 0) {
        this.scheduleChoirPad(chord.pad, time, barDuration * 0.95, 0.06);
      }
      return;
    }

    // Bar downbeat: String + Liturgical Choir Pad + Deep Bass Bow
    if (barStep === 0) {
      const padVol = this.musicMood === 'boss' ? 0.14 : this.musicMood === 'hold' ? 0.1 : 0.11;
      this.scheduleChoirPad(chord.pad, time, barDuration * 1.05, padVol);
      this.scheduleBassBow(chord.bass, time, barDuration * 0.95, this.musicMood === 'boss' ? 0.2 : 0.13);
    }

    // Roundtable Hold: Intimate melancholic medieval harp arpeggios + bowed solo cello
    if (this.musicMood === 'hold') {
      if (barStep % 2 === 0 || barStep === 5) {
        const arpNote = chord.arp[(barStep + this.chordIndex) % chord.arp.length];
        this.scheduleHarpPluck(arpNote, time, 1.85, 0.085);
      }
      if (barStep === 1 || barStep === 5) {
        const mNote = chord.melody[((barStep === 1 ? 0 : 1) + this.chordIndex) % chord.melody.length];
        this.scheduleBowedCello(mNote, time, stepDur * 3.4, 0.095);
      }
      if (barStep === 7 && this.chordIndex % 2 === 1) {
        this.scheduleHarpPluck(chord.arp[chord.arp.length - 1] * 2, time, 2.3, 0.045);
      }
      return;
    }

    // Title screen: Ethereal choir + sparse distant bell/harp harmonics
    if (this.musicMood === 'title') {
      if (barStep === 0 || barStep === 4) {
        const mNote = chord.melody[(barStep === 0 ? 0 : 2) % chord.melody.length];
        this.scheduleBowedCello(mNote, time, stepDur * 3.6, 0.075);
      }
      if (barStep === 3 || barStep === 6) {
        this.scheduleHarpPluck(chord.arp[barStep % chord.arp.length], time, 2.2, 0.05);
      }
      return;
    }

    // Limveld Exploration: Haunting sparse cello, distant horn fifths, atmospheric chimes
    if (this.musicMood === 'limveld') {
      if (barStep === 0 && this.chordIndex % 2 === 0) {
        // Distant solemn French Horn fifth call
        this.scheduleLowHorn(chord.bass * 2, time, stepDur * 3.8, 0.085);
      }
      if (barStep === 2 || barStep === 6) {
        const mNote = chord.melody[(barStep === 2 ? 1 : 3) % chord.melody.length];
        this.scheduleBowedCello(mNote, time, stepDur * 2.9, 0.085);
      }
      if (barStep === 1 || barStep === 4 || barStep === 7) {
        const arpNote = chord.arp[barStep % chord.arp.length];
        this.scheduleHarpPluck(arpNote, time, 2.0, 0.045);
      }
      return;
    }

    // Boss / Nightlord Arena: Driving Elden Ring orchestral intensity
    if (this.musicMood === 'boss') {
      // Deep War Timpani heartbeat pulse
      if (barStep === 0 || barStep === 3 || barStep === 4 || barStep === 6) {
        const accent = barStep === 0 ? 0.24 : barStep === 4 ? 0.19 : 0.12;
        this.scheduleTimpani(chord.bass, time, accent);
      }
      // Urgent rhythmic low string ostinato
      const ostNote = chord.arp[barStep % chord.arp.length] * 0.5;
      this.scheduleStringStaccato(ostNote, time, stepDur * 0.85, barStep % 2 === 0 ? 0.11 : 0.075);

      // Soaring dark brass & solo violin/cello theme
      if (barStep === 0 || barStep === 4) {
        const leadNote = chord.melody[(barStep === 0 ? 0 : 2) % chord.melody.length];
        this.scheduleLowHorn(leadNote * 0.5, time, stepDur * 3.2, 0.12);
        this.scheduleBowedCello(leadNote, time, stepDur * 3.2, 0.11);
      }
      if (barStep === 2 || barStep === 6) {
        const leadNote = chord.melody[(barStep === 2 ? 1 : 3) % chord.melody.length];
        this.scheduleBowedCello(leadNote, time, stepDur * 1.9, 0.095);
      }
    }
  }

  private scheduleChoirPad(freqs: [number, number, number], time: number, duration: number, peak: number) {
    if (!this.ctx || !this.musicDryGain || !this.musicWetGain) return;
    const ctx = this.ctx;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, time);
    filter.frequency.linearRampToValueAtTime(980, time + duration * 0.45);
    filter.frequency.linearRampToValueAtTime(480, time + duration);
    filter.Q.value = 1.6;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + Math.min(1.1, duration * 0.35));
    env.gain.setValueAtTime(peak * 0.88, time + duration * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    freqs.forEach((f, idx) => {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscB.type = 'triangle';
      oscA.frequency.setValueAtTime(f * 0.997, time);
      oscB.frequency.setValueAtTime(f * 1.003, time);

      const g = ctx.createGain();
      g.gain.value = idx === 1 ? 0.28 : 0.34;
      oscA.connect(g);
      oscB.connect(g);
      g.connect(filter);

      oscA.start(time);
      oscB.start(time);
      oscA.stop(time + duration + 0.05);
      oscB.stop(time + duration + 0.05);
    });

    filter.connect(env);
    env.connect(this.musicDryGain);
    env.connect(this.musicWetGain);
  }

  private scheduleBassBow(freq: number, time: number, duration: number, peak: number) {
    if (!this.ctx || !this.musicDryGain || !this.musicWetGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, time);
    filter.frequency.linearRampToValueAtTime(340, time + duration * 0.35);
    filter.frequency.linearRampToValueAtTime(140, time + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + Math.min(0.65, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicDryGain);
    env.connect(this.musicWetGain);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  private scheduleBowedCello(freq: number, time: number, duration: number, peak: number) {
    if (!this.ctx || !this.musicDryGain || !this.musicWetGain) return;
    const ctx = this.ctx;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.0025, time);

    // Expressive vibrato
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.frequency.setValueAtTime(4.8, time);
    vibGain.gain.setValueAtTime(0.0, time);
    vibGain.gain.linearRampToValueAtTime(freq * 0.008, time + 0.45);
    vib.connect(vibGain);
    vibGain.connect(osc1.frequency);
    vibGain.connect(osc2.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, time);
    filter.frequency.linearRampToValueAtTime(1650, time + duration * 0.4);
    filter.frequency.linearRampToValueAtTime(680, time + duration);
    filter.Q.value = 1.2;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + Math.min(0.38, duration * 0.28));
    env.gain.setValueAtTime(peak * 0.82, time + duration * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(this.musicDryGain);
    env.connect(this.musicWetGain);

    vib.start(time);
    osc1.start(time);
    osc2.start(time);
    vib.stop(time + duration + 0.06);
    osc1.stop(time + duration + 0.06);
    osc2.stop(time + duration + 0.06);
  }

  private scheduleHarpPluck(freq: number, time: number, duration: number, peak: number) {
    if (!this.ctx || !this.musicDryGain || !this.musicWetGain) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    osc.type = 'triangle';
    harm.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    harm.frequency.setValueAtTime(freq * 2, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, time);
    filter.frequency.exponentialRampToValueAtTime(380, time + duration * 0.8);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.25;

    osc.connect(filter);
    harm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);
    env.connect(this.musicDryGain);
    env.connect(this.musicWetGain);

    osc.start(time);
    harm.start(time);
    osc.stop(time + duration + 0.04);
    harm.stop(time + duration + 0.04);
  }

  private scheduleLowHorn(freq: number, time: number, duration: number, peak: number) {
    if (!this.ctx || !this.musicDryGain || !this.musicWetGain) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.985, time);
    osc.frequency.linearRampToValueAtTime(freq, time + 0.14);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, time);
    filter.frequency.linearRampToValueAtTime(980, time + duration * 0.35);
    filter.frequency.linearRampToValueAtTime(280, time + duration);
    filter.Q.value = 2.0;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + Math.min(0.45, duration * 0.3));
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicDryGain);
    env.connect(this.musicWetGain);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  private scheduleStringStaccato(freq: number, time: number, duration: number, peak: number) {
    if (!this.ctx || !this.musicDryGain || !this.musicWetGain) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, time);
    filter.frequency.exponentialRampToValueAtTime(260, time + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicDryGain);
    env.connect(this.musicWetGain);
    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  private scheduleTimpani(freq: number, time: number, peak: number) {
    if (!this.ctx || !this.musicDryGain || !this.musicWetGain) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.45, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(42, freq * 0.72), time + 0.28);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.55);

    osc.connect(env);
    env.connect(this.musicDryGain);
    env.connect(this.musicWetGain);
    osc.start(time);
    osc.stop(time + 0.58);
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlock();
    }
    return this.muted;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ) {
    const out = this.sfxOutput;
    if (this.muted || !this.ctx || !out) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    const jitter = 0.94 + Math.random() * 0.12;
    osc.frequency.setValueAtTime(freqStart * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd * jitter), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, gainPeak: number, highpassHz = 600) {
    const out = this.sfxOutput;
    if (this.muted || !this.ctx || !out) return;
    const sampleRate = this.ctx.sampleRate;
    const frameCount = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpassHz;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now);
  }

  public playSwing(heavy = false) {
    this.unlock();
    this.playNoise(heavy ? 0.16 : 0.1, heavy ? 0.14 : 0.09, heavy ? 420 : 900);
    this.playTone(heavy ? 240 : 340, heavy ? 90 : 140, heavy ? 0.15 : 0.09, 'triangle', 0.06);
  }

  public playHit(isCrit = false, shieldBlocked = false) {
    this.unlock();
    if (shieldBlocked) {
      this.playTone(760, 420, 0.11, 'square', 0.08);
      this.playTone(1140, 880, 0.09, 'triangle', 0.06);
      return;
    }
    if (isCrit) {
      this.playTone(150, 48, 0.22, 'sawtooth', 0.15);
      this.playTone(980, 1480, 0.18, 'sine', 0.1, 0.02);
      this.playNoise(0.14, 0.16, 300);
    } else {
      this.playTone(180, 62, 0.12, 'sawtooth', 0.11);
      this.playNoise(0.08, 0.1, 500);
    }
  }

  public playPlayerHurt() {
    this.unlock();
    this.playTone(130, 45, 0.24, 'sawtooth', 0.16);
    this.playNoise(0.15, 0.14, 250);
  }

  public playRoll() {
    this.unlock();
    this.playNoise(0.13, 0.08, 350);
    this.playTone(220, 120, 0.12, 'sine', 0.05);
  }

  public playCast() {
    this.unlock();
    this.playTone(540, 1080, 0.16, 'sine', 0.07);
    this.playTone(810, 1320, 0.12, 'triangle', 0.04, 0.02);
  }

  public playBowLoose(heavy = false) {
    this.unlock();
    this.playNoise(heavy ? 0.12 : 0.08, heavy ? 0.12 : 0.08, 1400);
    this.playTone(heavy ? 360 : 440, heavy ? 130 : 185, heavy ? 0.12 : 0.08, 'triangle', heavy ? 0.08 : 0.055);
  }

  public playSkill() {
    this.unlock();
    this.playTone(320, 740, 0.24, 'sawtooth', 0.09);
    this.playNoise(0.18, 0.1, 600);
  }

  public playUltimate() {
    this.unlock();
    this.playTone(110, 440, 0.45, 'sawtooth', 0.14);
    this.playTone(220, 880, 0.4, 'triangle', 0.09, 0.04);
    this.playNoise(0.32, 0.16, 200);
  }

  public playFlask() {
    this.unlock();
    this.playTone(523, 784, 0.22, 'sine', 0.09);
    this.playTone(659, 1046, 0.28, 'sine', 0.08, 0.07);
  }

  public playRunePickup() {
    this.unlock();
    this.playTone(880, 1320, 0.1, 'sine', 0.05);
  }

  public playGraceRest() {
    this.unlock();
    this.playTone(293.66, 293.66, 0.5, 'sine', 0.08);
    this.playTone(440, 440, 0.55, 'sine', 0.07, 0.08);
    this.playTone(587.33, 587.33, 0.65, 'triangle', 0.06, 0.16);
  }

  public playBossAwaken() {
    this.unlock();
    this.playTone(92, 55, 0.85, 'sawtooth', 0.16);
    this.playTone(138, 82, 0.85, 'triangle', 0.12, 0.05);
  }

  public playEnemyTelegraph() {
    this.unlock();
    this.playTone(480, 760, 0.14, 'triangle', 0.045);
  }

  public playVictory() {
    this.unlock();
    const notes = [293.66, 369.99, 440, 587.33];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.55, 'triangle', 0.09, idx * 0.13);
    });
  }

  public playDefeat() {
    this.unlock();
    this.playTone(196, 130.81, 0.7, 'sawtooth', 0.11);
    this.playTone(146.83, 98, 0.9, 'triangle', 0.1, 0.22);
  }

  public playQuickSwitch() {
    this.unlock();
    this.playTone(620, 840, 0.055, 'triangle', 0.045);
  }

  public playItemUse(kind: 'buff' | 'restore' | 'tool') {
    this.unlock();
    if (kind === 'tool') {
      this.playNoise(0.11, 0.11, 1100);
      this.playTone(540, 210, 0.11, 'triangle', 0.075);
    } else if (kind === 'buff') {
      this.playTone(330, 495, 0.18, 'sawtooth', 0.065);
      this.playTone(660, 990, 0.22, 'triangle', 0.06, 0.05);
    } else {
      this.playTone(587.33, 880, 0.2, 'sine', 0.08);
      this.playTone(880, 1174.66, 0.25, 'sine', 0.065, 0.06);
    }
  }

  public playEmptyPouch() {
    this.unlock();
    this.playTone(170, 115, 0.09, 'square', 0.045);
  }
}

export const soundEngine = new SoundEngine();
