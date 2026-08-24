/**
 * audio-engine.js — Web Audio core for 0xBeatForge
 * Scheduling via lookahead + AudioContext.currentTime (not setInterval drift)
 * Master → (Filter → Delay → Reverb →) Analyser → destination
 * Each layer has its own GainNode for volume/mute/solo.
 */
export const LAYERS = [
  { id:'kick',    name:'KICK',        group:'DRUMS', color:'#FF3B30' },
  { id:'snare',   name:'SNARE',       group:'DRUMS', color:'#7B5CFF' },
  { id:'hihat',   name:'HI-HAT',      group:'DRUMS', color:'#FFE600' },
  { id:'openhat', name:'OPEN HAT',    group:'DRUMS', color:'#FF8A00' },
  { id:'clap',    name:'CLAP',        group:'DRUMS', color:'#00E5FF' },
  { id:'tom',     name:'TOM',         group:'PERC',  color:'#FF2E93' },
  { id:'bass',    name:'BASS',        group:'BASS',  color:'#C8FF00' },
  { id:'synth',   name:'SYNTH',       group:'SYNTH', color:'#8A7DFF' },
  { id:'fx',      name:'FX · NOISE',  group:'FX',    color:'#FF6B35' },
  // --- HOOK layers (new) ---
  { id:'lead',    name:'LEAD HOOK',   group:'HOOK',  color:'#FF4D6A' },
  { id:'arp',     name:'ARP HOOK',    group:'HOOK',  color:'#00FFC2' },
  { id:'pad',     name:'PAD HOOK',    group:'HOOK',  color:'#A78BFA' },
  { id:'pluck',   name:'PLUCK HOOK',  group:'HOOK',  color:'#FFB800' },
  { id:'vocal',   name:'VOCAL CHOP',  group:'HOOK',  color:'#00D4FF' },
];

export class AudioEngine {
  constructor(){
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.filter = null;
    this.delay = null;
    this.delayGain = null;
    this.reverbGain = null;
    this.layerGains = new Map();
    this.bpm = 120;
    this.isPlaying = false;

    // scheduler
    this.lookahead = 0.025; // 25ms
    this.scheduleAheadTime = 0.12; // seconds
    this.timer = null;
    this.currentStep = 0;
    this.nextNoteTime = 0;
    this.bar = 1;
    this.beat = 1;
    this.stepCallback = null; // (step, time) => void
    this.noteCallback = null; // (layerId, step, time) => void

    this.patterns = {};
    this.activeLayers = new Set();
    this.volumes = {};
    this.soloSet = new Set();
    this.muted = new Set();

    // effects state
    this.fx = { filter:false, reverb:false, delay:false };

    // init default patterns
    for(const l of LAYERS){
      this.patterns[l.id] = new Array(16).fill(0);
      this.volumes[l.id] = 0.85;
    }
    // beginner-friendly defaults
    this.patterns.kick   = [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0];
    this.patterns.snare  = [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0];
    this.patterns.hihat  = [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1];
    this.patterns.bass   = [1,0,0,1, 0,0,1,0, 1,0,0,0, 0,1,0,0];
  }

  ensureContext(){
    if(this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC({ latencyHint:'interactive' });
    // nodes
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.85;

    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 18000;
    this.filter.Q.value = 0.7;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.82;

    // delay
    this.delay = this.ctx.createDelay(1.0);
    this.delay.delayTime.value = 0.32;
    this.delayGain = this.ctx.createGain();
    this.delayGain.gain.value = 0.0;

    // simple reverb via convolver with generated impulse
    this.reverb = this.ctx.createConvolver();
    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.value = 0.0;
    this._makeImpulse(2.2, 2.0);

    // wiring: master -> filter -> [dry + delay + reverb] -> analyser -> destination
    // We'll do: master -> filter -> analyser -> dest, plus delay/reverb sends
    this.masterGain.connect(this.filter);
    this.filter.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    // delay send: filter -> delay -> delayGain -> analyser
    this.filter.connect(this.delay);
    this.delay.connect(this.delayGain);
    this.delayGain.connect(this.analyser);
    // feedback
    const fb = this.ctx.createGain();
    fb.gain.value = 0.28;
    this.delay.connect(fb);
    fb.connect(this.delay);

    // reverb send
    this.filter.connect(this.reverb);
    this.reverb.connect(this.reverbGain);
    this.reverbGain.connect(this.analyser);

    // per-layer gains
    for(const l of LAYERS){
      if(this.layerGains.has(l.id)) continue;
      const g = this.ctx.createGain();
      g.gain.value = this.volumes[l.id] ?? 0.85;
      g.connect(this.masterGain);
      this.layerGains.set(l.id, g);
    }
    return this.ctx;
  }

  _makeImpulse(seconds, decay){
    if(!this.ctx) return;
    const rate = this.ctx.sampleRate;
    const len = rate * seconds;
    const impulse = this.ctx.createBuffer(2, len, rate);
    for(let c=0;c<2;c++){
      const ch = impulse.getChannelData(c);
      for(let i=0;i<len;i++){
        ch[i] = (Math.random()*2-1) * Math.pow(1 - i/len, decay);
      }
    }
    this.reverb.buffer = impulse;
  }

  async resume(){
    this.ensureContext();
    if(this.ctx.state === 'suspended') await this.ctx.resume();
  }

  secondsPerStep(){
    return 60 / this.bpm / 4; // 16 steps = 4 beats *4
  }

  setBPM(v){
    this.bpm = Math.max(60, Math.min(200, v|0));
  }
  setMasterVolume(v01){
    if(this.masterGain) this.masterGain.gain.setTargetAtTime(v01, this.ctx.currentTime, 0.02);
  }
  setLayerVolume(id, v01){
    this.volumes[id] = v01;
    const g = this.layerGains.get(id);
    if(g && this.ctx) g.gain.setTargetAtTime(this._effectiveGain(id), this.ctx.currentTime, 0.02);
  }
  _effectiveGain(id){
    if(this.soloSet.size>0){
      if(!this.soloSet.has(id)) return 0;
    }
    if(this.muted.has(id)) return 0;
    return this.volumes[id] ?? 0.85;
  }
  toggleMute(id){
    if(this.muted.has(id)) this.muted.delete(id); else this.muted.add(id);
    this._refreshGains();
  }
  toggleSolo(id){
    if(this.soloSet.has(id)) this.soloSet.delete(id); else this.soloSet.add(id);
    this._refreshGains();
  }
  clearSolo(){ this.soloSet.clear(); this._refreshGains(); }
  _refreshGains(){
    if(!this.ctx) return;
    for(const l of LAYERS){
      const g = this.layerGains.get(l.id);
      if(g) g.gain.setTargetAtTime(this._effectiveGain(l.id), this.ctx.currentTime, 0.02);
    }
  }

  setFX(which, on){
    this.fx[which]=on;
    if(!this.ctx) return;
    const t = this.ctx.currentTime;
    if(which==='filter'){
      this.filter.frequency.setTargetAtTime(on? 3200 : 18000, t, 0.08);
      this.filter.Q.setTargetAtTime(on? 1.2:0.7, t, 0.08);
    }
    if(which==='delay'){
      this.delayGain.gain.setTargetAtTime(on? 0.28:0.0, t, 0.08);
    }
    if(which==='reverb'){
      this.reverbGain.gain.setTargetAtTime(on? 0.22:0.0, t, 0.08);
    }
  }

  // --- Synthesis per layer ---
  trigger(id, time, velocity=1){
    if(!this.ctx) return;
    if(!this.activeLayers.has(id) && id!=='kick'){ /* still allow if not active but pattern has it? keep gate */ }
    const g = this.layerGains.get(id);
    if(!g) return;
    // Check mute/solo quickly
    if(this._effectiveGain(id) < 0.001) return;
    const t = time;
    const v = Math.max(0.2, Math.min(1, velocity));

    // lazy-create gain if new hook layer added after context creation
    if(!this.layerGains.has(id)){
      const ng=this.ctx.createGain(); ng.gain.value=this.volumes[id]??0.82; ng.connect(this.masterGain); this.layerGains.set(id, ng);
    }
    switch(id){
      case 'kick': this._kick(t, v, g); break;
      case 'snare': this._snare(t, v, g); break;
      case 'hihat': this._hihat(t, v, g, false); break;
      case 'openhat': this._hihat(t, v, g, true); break;
      case 'clap': this._clap(t, v, g); break;
      case 'tom': this._tom(t, v, g); break;
      case 'bass': this._bass(t, v, g); break;
      case 'synth': this._synth(t, v, g); break;
      case 'fx': this._fx(t, v, g); break;
      case 'lead': this._lead(t, v, g); break;
      case 'arp': this._arp(t, v, g); break;
      case 'pad': this._pad(t, v, g); break;
      case 'pluck': this._pluck(t, v, g); break;
      case 'vocal': this._vocal(t, v, g); break;
    }
    if(this.noteCallback) this.noteCallback(id, this.currentStep, t);
  }

  _kick(t, v, dest){
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type='sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t+0.08);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1.0 * v, t+0.002);
    g.gain.exponentialRampToValueAtTime(0.01, t+0.5);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t+0.6);
    // click
    const o2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    o2.type='square';
    o2.frequency.setValueAtTime(120, t);
    g2.gain.setValueAtTime(0.18*v, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t+0.06);
    o2.connect(g2); g2.connect(dest);
    o2.start(t); o2.stop(t+0.07);
  }
  _snare(t, v, dest){
    // tone
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type='triangle';
    o.frequency.setValueAtTime(180, t);
    g.gain.setValueAtTime(0.5*v, t);
    g.gain.exponentialRampToValueAtTime(0.01, t+0.18);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t+0.2);
    // noise
    const buf = this._noiseBuffer(0.2);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const bp = this.ctx.createBiquadFilter(); bp.type='highpass'; bp.frequency.value=1200;
    const ng = this.ctx.createGain(); ng.gain.setValueAtTime(0.7*v, t); ng.gain.exponentialRampToValueAtTime(0.01, t+0.28);
    src.connect(bp); bp.connect(ng); ng.connect(dest);
    src.start(t); src.stop(t+0.3);
  }
  _hihat(t, v, dest, open){
    const dur = open? 0.45:0.09;
    const buf = this._noiseBuffer(dur);
    const src = this.ctx.createBufferSource(); src.buffer=buf;
    const hp = this.ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=6200;
    const bp = this.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=9000; bp.Q.value=0.7;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.42*v, t); g.gain.exponentialRampToValueAtTime(0.01, t+dur);
    src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(dest);
    src.start(t); src.stop(t+dur+0.02);
    if(!open){
      const o = this.ctx.createOscillator(); o.type='square'; o.frequency.value=320;
      const og=this.ctx.createGain(); og.gain.setValueAtTime(0.08*v,t); og.gain.exponentialRampToValueAtTime(0.001,t+0.06);
      o.connect(og); og.connect(dest); o.start(t); o.stop(t+0.06);
    }
  }
  _clap(t, v, dest){
    for(let i=0;i<3;i++){
      const tm = t + i*0.045;
      const buf=this._noiseBuffer(0.18);
      const src=this.ctx.createBufferSource(); src.buffer=buf;
      const bp=this.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1400; bp.Q.value=1.2;
      const g=this.ctx.createGain(); g.gain.setValueAtTime(0, tm); g.gain.linearRampToValueAtTime(0.55*v,tm+0.005); g.gain.exponentialRampToValueAtTime(0.01,tm+0.18);
      src.connect(bp); bp.connect(g); g.connect(dest);
      src.start(tm); src.stop(tm+0.2);
    }
  }
  _tom(t, v, dest){
    const o=this.ctx.createOscillator();
    const g=this.ctx.createGain();
    o.type='sine';
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(58, t+0.22);
    g.gain.setValueAtTime(0.9*v, t); g.gain.exponentialRampToValueAtTime(0.01, t+0.42);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t+0.45);
  }
  _bass(t, v, dest){
    const o=this.ctx.createOscillator();
    const o2=this.ctx.createOscillator();
    const f=this.ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420; f.Q.value=1.1;
    const g=this.ctx.createGain();
    o.type='sine'; o.frequency.value=55; // A1 pattern base, modulated per step optionally
    o2.type='triangle'; o2.frequency.value=110;
    const g2=this.ctx.createGain(); g2.gain.value=0.28;
    // slight pitch env
    o.frequency.setValueAtTime(75, t); o.frequency.exponentialRampToValueAtTime(54, t+0.12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.92*v, t+0.012); g.gain.exponentialRampToValueAtTime(0.18*v, t+0.26); g.gain.exponentialRampToValueAtTime(0.01, t+0.52);
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(dest);
    o.start(t); o2.start(t); o.stop(t+0.55); o2.stop(t+0.55);
  }
  _synth(t, v, dest){
    const base = 220 * Math.pow(2, (Math.floor(Math.random()*7)-3)/12); // slight variation
    // detuned saws
    const mk = (det)=>{
      const o=this.ctx.createOscillator(); o.type='sawtooth'; o.frequency.value=base; o.detune.value=det;
      const filt=this.ctx.createBiquadFilter(); filt.type='lowpass'; filt.frequency.value=2200; filt.Q.value=0.9;
      filt.frequency.setValueAtTime(2200, t); filt.frequency.exponentialRampToValueAtTime(900, t+0.35);
      const g=this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22*v, t+0.02); g.gain.exponentialRampToValueAtTime(0.01, t+0.62);
      o.connect(filt); filt.connect(g); g.connect(dest);
      o.start(t); o.stop(t+0.66);
    };
    mk(-7); mk(7);
  }
  _lead(t, v, dest){
    // bright mono lead — sine + saw, glide, filtered
    const scale=[0,2,3,7,10]; // minor pentatonic steps
    const step = this.currentStep % 16;
    const degree = scale[step % scale.length] + (Math.floor(step/8)*12);
    const base= 220 * Math.pow(2, degree/12); // A3 base + scale
    const o=this.ctx.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(base, t);
    const o2=this.ctx.createOscillator(); o2.type='sine'; o2.frequency.value=base*2;
    const f=this.ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(1200, t+0.32);
    f.Q.value=0.9;
    const g=this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.48*v, t+0.015); g.gain.exponentialRampToValueAtTime(0.01, t+0.42);
    const g2=this.ctx.createGain(); g2.gain.value=0.22;
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(dest);
    o.start(t); o2.start(t); o.stop(t+0.46); o2.stop(t+0.46);
  }
  _arp(t, v, dest){
    // 3-note arpeggio burst — plucky
    const root= 196 * Math.pow(2, (this.currentStep%4)/12); // slight motion
    const intervals=[0,7,12]; // 1-5-8
    intervals.forEach((iv,i)=>{
      const tm=t+i*0.08;
      const o=this.ctx.createOscillator(); o.type='triangle'; o.frequency.value=root*Math.pow(2,iv/12);
      const f=this.ctx.createBiquadFilter(); f.type='highpass'; f.frequency.value=180;
      const g=this.ctx.createGain(); g.gain.setValueAtTime(0, tm); g.gain.linearRampToValueAtTime(0.38*v, tm+0.008); g.gain.exponentialRampToValueAtTime(0.01, tm+0.28);
      o.connect(f); f.connect(g); g.connect(dest);
      o.start(tm); o.stop(tm+0.32);
    });
  }
  _pad(t, v, dest){
    // lush pad — slow attack, detuned saws, long tail
    const base= 110 * Math.pow(2, ((this.currentStep%8)-4)/12);
    const mk=(det)=>{
      const o=this.ctx.createOscillator(); o.type='sawtooth'; o.frequency.value=base; o.detune.value=det;
      const f=this.ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=1200; f.Q.value=0.8;
      const g=this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18*v, t+0.12); g.gain.setValueAtTime(0.18*v, t+0.25); g.gain.exponentialRampToValueAtTime(0.01, t+1.2);
      o.connect(f); f.connect(g); g.connect(dest);
      o.start(t); o.stop(t+1.25);
    };
    mk(-8); mk(8); mk(0);
  }
  _pluck(t, v, dest){
    // karplus-ish pluck — triangle + burst noise
    const base= 246.94 + (this.currentStep%4)*12; // B3 + variation
    const o=this.ctx.createOscillator(); o.type='triangle'; o.frequency.value=base;
    const f=this.ctx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=1400; f.Q.value=1.2;
    const g=this.ctx.createGain(); g.gain.setValueAtTime(0.55*v, t); g.gain.exponentialRampToValueAtTime(0.01, t+0.38);
    o.connect(f); f.connect(g); g.connect(dest);
    o.start(t); o.stop(t+0.42);
    // transient click
    const buf=this._noiseBuffer(0.04);
    const src=this.ctx.createBufferSource(); src.buffer=buf;
    const hp=this.ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=3200;
    const ng=this.ctx.createGain(); ng.gain.setValueAtTime(0.22*v, t); ng.gain.exponentialRampToValueAtTime(0.01, t+0.08);
    src.connect(hp); hp.connect(ng); ng.connect(dest);
    src.start(t); src.stop(t+0.09);
  }
  _vocal(t, v, dest){
    // vowel-like vocal chop — two formants
    const base= 220 * Math.pow(2, (this.currentStep%6)/12);
    const o=this.ctx.createOscillator(); o.type='sawtooth'; o.frequency.value=base;
    const f1=this.ctx.createBiquadFilter(); f1.type='bandpass'; f1.frequency.value=730; f1.Q.value=4.5; // 'a' vowel
    const f2=this.ctx.createBiquadFilter(); f2.type='bandpass'; f2.frequency.value=1090; f2.Q.value=6;
    const g=this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.42*v, t+0.02); g.gain.exponentialRampToValueAtTime(0.01, t+0.36);
    // pitch envelope for chop feel
    o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base*1.02, t+0.08);
    o.connect(f1); f1.connect(f2); f2.connect(g); g.connect(dest);
    o.start(t); o.stop(t+0.4);
    // breath noise
    const buf=this._noiseBuffer(0.18);
    const src=this.ctx.createBufferSource(); src.buffer=buf;
    const bp=this.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=2200; bp.Q.value=1.1;
    const ng=this.ctx.createGain(); ng.gain.setValueAtTime(0.12*v, t); ng.gain.exponentialRampToValueAtTime(0.01, t+0.18);
    src.connect(bp); bp.connect(ng); ng.connect(dest);
    src.start(t); src.stop(t+0.19);
  }
  _fx(t, v, dest){
    // bit-crushed downsample-ish noise sweep
    const buf=this._noiseBuffer(0.6);
    const src=this.ctx.createBufferSource(); src.buffer=buf; src.playbackRate.value=0.45;
    const bp=this.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1800; bp.Q.value=6;
    bp.frequency.setValueAtTime(600, t); bp.frequency.linearRampToValueAtTime(6200, t+0.4);
    const g=this.ctx.createGain(); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.5*v, t+0.04); g.gain.exponentialRampToValueAtTime(0.01, t+0.7);
    // cheap bitcrush via waveshaper
    const sh=this.ctx.createWaveShaper();
    sh.curve=this._crushCurve(18);
    sh.oversample='none';
    src.connect(bp); bp.connect(sh); sh.connect(g); g.connect(dest);
    src.start(t); src.stop(t+0.72);
  }
  _noiseBuffer(seconds){
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for(let i=0;i<len;i++) ch[i]=Math.random()*2-1;
    return buf;
  }
  _crushCurve(bits){
    const n=256, curve=new Float32Array(n);
    const levels=Math.pow(2,bits);
    for(let i=0;i<n;i++){
      const x=i/n*2-1;
      curve[i]=Math.round(x*levels)/levels;
    }
    return curve;
  }

  // --- Scheduler ---
  _scheduleStep(stepIdx, time){
    // trigger all active layers where pattern step = 1
    for(const l of LAYERS){
      if(!this.activeLayers.has(l.id)) continue;
      const pat = this.patterns[l.id];
      if(pat && pat[stepIdx]) this.trigger(l.id, time);
    }
    if(this.stepCallback) this.stepCallback(stepIdx, time);
  }

  scheduler(){
    if(!this.ctx) return;
    while(this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime){
      this._scheduleStep(this.currentStep, this.nextNoteTime);
      const secPerStep = this.secondsPerStep();
      this.nextNoteTime += secPerStep;
      this.currentStep = (this.currentStep + 1) % 16;
      if(this.currentStep===0) this.bar++;
      // beat is 4 steps per beat
      this.beat = Math.floor(this.currentStep/4)+1;
    }
  }

  play(){
    this.ensureContext();
    if(this.isPlaying) return;
    this.resume();
    this.isPlaying = true;
    this.currentStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.bar = 1; this.beat=1;
    this.timer = setInterval(()=>this.scheduler(), this.lookahead*1000);
  }
  pause(){
    this.isPlaying=false;
    if(this.timer) clearInterval(this.timer);
    this.timer=null;
  }
  stop(){
    this.pause();
    this.currentStep=0; this.bar=1; this.beat=1;
    this.nextNoteTime=0;
    if(this.stepCallback) this.stepCallback(0, this.ctx? this.ctx.currentTime:0);
  }

  // patterns & layers
  setPattern(id, arr){ this.patterns[id]=arr.slice(0,16); }
  getPattern(id){ return this.patterns[id] ? [...this.patterns[id]] : new Array(16).fill(0); }
  activateLayer(id){ this.activeLayers.add(id); }
  deactivateLayer(id){ this.activeLayers.delete(id); }
  toggleLayer(id){
    if(this.activeLayers.has(id)) this.deactivateLayer(id); else this.activateLayer(id);
    return this.activeLayers.has(id);
  }
  isLayerActive(id){ return this.activeLayers.has(id); }

  // serialize
  toJSON(){
    return {
      bpm:this.bpm,
      patterns: {...this.patterns},
      layers:[...this.activeLayers],
      volumes:{...this.volumes},
      effects:{...this.fx}
    };
  }
  fromJSON(data){
    if(!data) return;
    if(data.bpm) this.setBPM(data.bpm);
    if(data.patterns) this.patterns = {...this.patterns, ...data.patterns};
    if(data.layers) this.activeLayers = new Set(data.layers);
    if(data.volumes) this.volumes={...this.volumes, ...data.volumes};
    if(data.effects){ this.fx={...this.fx, ...data.effects}; for(const k in this.fx) this.setFX(k, !!this.fx[k]);}
    // refresh gains
    this._refreshGains();
  }

  getAnalyser(){ return this.analyser; }
  getTime(){ return this.ctx? this.ctx.currentTime:0; }
}
