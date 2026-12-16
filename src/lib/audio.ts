/* Motor de audio sintetizado en tiempo real. Sin archivos externos. */

export type ColorRuido = "blanco" | "rosa" | "marron";
export type Capa = "ruido" | "lluvia" | "fogata" | "viento" | "binaural";

export interface CapaActiva {
  ganancia: GainNode;
  nodos: AudioNode[];
  stop: () => void;
}

export class MotorAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private buffers: Partial<Record<ColorRuido, AudioBuffer>> = {};
  private activas: Partial<Record<Capa, CapaActiva>> = {};
  private crackles: number | null = null;
  private binaural: { o1: OscillatorNode; o2: OscillatorNode; g1: GainNode; g2: GainNode } | null = null;

  asegurar(): AudioContext {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  setVolumen(v: number) {
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  private bufferRuido(color: ColorRuido): AudioBuffer {
    const ctx = this.asegurar();
    const cacheado = this.buffers[color];
    if (cacheado) return cacheado;
    const largo = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, largo, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    if (color === "blanco") {
      for (let i = 0; i < largo; i++) data[i] = Math.random() * 2 - 1;
    } else if (color === "rosa") {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < largo; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    } else {
      let ultimo = 0;
      for (let i = 0; i < largo; i++) {
        const w = Math.random() * 2 - 1;
        ultimo = (ultimo + 0.02 * w) / 1.02;
        data[i] = ultimo * 3.5;
      }
    }
    this.buffers[color] = buffer;
    return buffer;
  }

  private fuenteRuido(color: ColorRuido): AudioBufferSourceNode {
    const ctx = this.asegurar();
    const src = ctx.createBufferSource();
    src.buffer = this.bufferRuido(color);
    src.loop = true;
    return src;
  }

  encender(capa: Capa, volumen: number, extra?: { base?: number; beat?: number }): void {
    this.apagar(capa);
    const ctx = this.asegurar();
    const ganancia = ctx.createGain();
    ganancia.gain.value = 0;
    ganancia.connect(this.master!);
    ganancia.gain.setTargetAtTime(volumen, ctx.currentTime, 0.3);
    const nodos: AudioNode[] = [];

    if (capa === "ruido") {
      const src = this.fuenteRuido("blanco");
      src.connect(ganancia);
      src.start();
      nodos.push(src);
      this.activas[capa] = { ganancia, nodos, stop: () => src.stop() };
      return;
    }

    if (capa === "lluvia" || capa === "viento") {
      const color: ColorRuido = capa === "lluvia" ? "blanco" : "rosa";
      const src = this.fuenteRuido(color);
      const filtro = ctx.createBiquadFilter();
      filtro.type = capa === "lluvia" ? "bandpass" : "lowpass";
      filtro.frequency.value = capa === "lluvia" ? 1800 : 500;
      filtro.Q.value = capa === "lluvia" ? 0.6 : 0.8;
      if (capa === "viento") {
        const lfo = ctx.createOscillator();
        const lfoG = ctx.createGain();
        lfo.frequency.value = 0.13;
        lfoG.gain.value = 220;
        lfo.connect(lfoG).connect(filtro.frequency);
        lfo.start();
        nodos.push(lfo, lfoG);
      }
      const envolvente = ctx.createGain();
      envolvente.gain.value = 1;
      if (capa === "lluvia") {
        const lfo = ctx.createOscillator();
        const lfoG = ctx.createGain();
        lfo.frequency.value = 0.4;
        lfoG.gain.value = 0.25;
        lfo.connect(lfoG).connect(envolvente.gain);
        lfo.start();
        nodos.push(lfo, lfoG);
      }
      src.connect(filtro).connect(envolvente).connect(ganancia);
      src.start();
      nodos.push(src, filtro, envolvente);
      this.activas[capa] = { ganancia, nodos, stop: () => src.stop() };
      return;
    }

    if (capa === "fogata") {
      const src = this.fuenteRuido("marron");
      const filtro = ctx.createBiquadFilter();
      filtro.type = "lowpass";
      filtro.frequency.value = 400;
      src.connect(filtro).connect(ganancia);
      src.start();
      nodos.push(src, filtro);
      const cracklear = () => {
        if (!this.ctx || !this.activas["fogata"]) return;
        const c = ctx.createBufferSource();
        c.buffer = this.bufferRuido("blanco");
        const g = ctx.createGain();
        const t = ctx.currentTime;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.12 + Math.random() * 0.2, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06 + Math.random() * 0.1);
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 1500;
        c.connect(hp).connect(g).connect(this.master!);
        c.start(t);
        c.stop(t + 0.25);
        this.crackles = window.setTimeout(cracklear, 150 + Math.random() * 900);
      };
      this.crackles = window.setTimeout(cracklear, 400);
      this.activas[capa] = { ganancia, nodos, stop: () => src.stop() };
      return;
    }

    if (capa === "binaural") {
      const base = extra?.base ?? 200;
      const beat = extra?.beat ?? 6;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = "sine";
      o2.type = "sine";
      o1.frequency.value = base - beat / 2;
      o2.frequency.value = base + beat / 2;
      const p1 = ctx.createStereoPanner();
      const p2 = ctx.createStereoPanner();
      p1.pan.value = -1;
      p2.pan.value = 1;
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      g1.gain.value = 0.5;
      g2.gain.value = 0.5;
      o1.connect(g1).connect(p1).connect(ganancia);
      o2.connect(g2).connect(p2).connect(ganancia);
      o1.start();
      o2.start();
      nodos.push(o1, o2, p1, p2, g1, g2);
      this.binaural = { o1, o2, g1, g2 };
      this.activas[capa] = {
        ganancia,
        nodos,
        stop: () => {
          o1.stop();
          o2.stop();
        },
      };
    }
  }

  ajustarBinaural(base: number, beat: number) {
    if (!this.binaural || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.binaural.o1.frequency.setTargetAtTime(base - beat / 2, t, 0.1);
    this.binaural.o2.frequency.setTargetAtTime(base + beat / 2, t, 0.1);
  }

  ajustarVolumen(capa: Capa, volumen: number) {
    const a = this.activas[capa];
    if (a && this.ctx) a.ganancia.gain.setTargetAtTime(volumen, this.ctx.currentTime, 0.05);
  }

  apagar(capa: Capa) {
    const a = this.activas[capa];
    if (!a || !this.ctx) return;
    a.ganancia.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
    const stop = a.stop;
    window.setTimeout(() => {
      try {
        stop();
      } catch {
        /* ya estaba parado */
      }
    }, 600);
    delete this.activas[capa];
    if (capa === "fogata" && this.crackles !== null) {
      clearTimeout(this.crackles);
      this.crackles = null;
    }
    if (capa === "binaural") this.binaural = null;
  }

  apagarTodo() {
    (Object.keys(this.activas) as Capa[]).forEach((c) => this.apagar(c));
  }

  hayAlgoActivo(): boolean {
    return Object.keys(this.activas).length > 0;
  }

  campanita() {
    const ctx = this.asegurar();
    const notas = [523.25, 659.25, 783.99];
    notas.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t = ctx.currentTime + i * 0.45;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      o.connect(g).connect(this.master!);
      o.start(t);
      o.stop(t + 2);
    });
  }
}

export const motor = new MotorAudio();
