/**
 * ui.js — transport, prompts, dialogs, keyboard shortcuts
 */
import { toast } from './animations.js';

export class UI {
  constructor(engine, sequencer, layerMgr, viz){
    this.engine=engine; this.sequencer=sequencer; this.layerMgr=layerMgr; this.viz=viz;
    this.promptEl=document.getElementById('prompt');
    this.promptLine=this.promptEl?.querySelector('.prompt__line');
    this.promptSub=this.promptEl?.querySelector('.prompt__sub');
    this.bpmDisplay=document.getElementById('bpmDisplay');
    this.beatDisplay=document.getElementById('beatDisplay');
    this.vizBpm=document.getElementById('vizBpm');
    this.meterFill=document.getElementById('meterFill');
    this.intensityFill=document.getElementById('intensityFill');
    this.statusText=document.getElementById('statusText');
    this.vizPulse=document.getElementById('vizPulse');
    this._promptTimer=null;
    this._tickRaf=null;
    this.bind();
    this.startTicker();
  }

  bind(){
    const btnPlay=document.getElementById('btnPlay');
    const btnStop=document.getElementById('btnStop');
    const bpmMinus=document.getElementById('bpmMinus');
    const bpmPlus=document.getElementById('bpmPlus');
    const masterVol=document.getElementById('masterVol');
    const btnReset=document.getElementById('btnReset');
    const btnSoloClear=document.getElementById('btnSoloClear');
    const btnRandom=document.getElementById('btnRandomize');
    const btnClearPat=document.getElementById('btnClearPattern');
    const fxFilter=document.getElementById('fxFilter');
    const fxReverb=document.getElementById('fxReverb');
    const fxDelay=document.getElementById('fxDelay');

    btnPlay?.addEventListener('click', ()=>this.togglePlay());
    btnStop?.addEventListener('click', ()=>this.stop());
    bpmMinus?.addEventListener('click', ()=>this.changeBpm(-1));
    bpmPlus?.addEventListener('click', ()=>this.changeBpm(1));
    masterVol?.addEventListener('input', e=>this.engine.setMasterVolume(e.target.value/100));
    btnReset?.addEventListener('click', ()=>this.reset());
    btnSoloClear?.addEventListener('click', ()=>{ this.engine.clearSolo(); this.layerMgr.refresh(); this.sequencer.refresh(); toast('Solos cleared');});
    btnRandom?.addEventListener('click', ()=>{ this.sequencer.randomize(); this.layerMgr.refresh(); toast('Pattern randomized');});
    btnClearPat?.addEventListener('click', ()=>{ this.sequencer.clear(); this.layerMgr.refresh(); toast('Pattern cleared');});
    fxFilter?.addEventListener('change', e=>this.engine.setFX('filter', e.target.checked));
    fxReverb?.addEventListener('change', e=>this.engine.setFX('reverb', e.target.checked));
    fxDelay?.addEventListener('change', e=>this.engine.setFX('delay', e.target.checked));

    // banger buttons
    document.getElementById('btnReplay')?.addEventListener('click', ()=>this.togglePlay(true));
    document.getElementById('btnBangerReset')?.addEventListener('click', ()=>this.reset());
    document.getElementById('btnSaveBanger')?.addEventListener('click', ()=>document.getElementById('btnSave')?.click());

    // keyboard
    window.addEventListener('keydown', e=>this.onKey(e));

    // engine callbacks
    this.engine.stepCallback = (step,time)=>{
      // schedule visual update at audio time
      const delay = Math.max(0, (time - this.engine.getTime())*1000);
      setTimeout(()=>this.onStep(step), delay);
    };
    this.engine.noteCallback = (layer, step)=>{
      this.viz?.bump(layer==='kick'?1.2: layer==='bass'?0.9:0.55);
      // pulse center
      if(this.vizPulse){
        const s = layer==='kick'?1.22:1.12;
        this.vizPulse.animate([{transform:'scale(1)'},{transform:`scale(${s})`}],{duration:110, easing:'ease-out'});
      }
      this.sequencer.flashStep(layer, step);
      this.layerMgr.flash(layer, step);
    };
  }

  togglePlay(forcePlay=false){
    if(forcePlay || !this.engine.isPlaying){
      this.engine.play();
      this.statusText.textContent='FORGING — LAYERS LOOPING';
      document.getElementById('btnPlay')?.classList.add('is-playing');
      toast('▶ Forging');
    } else {
      this.engine.pause();
      this.statusText.textContent='PAUSED';
      document.getElementById('btnPlay')?.classList.remove('is-playing');
      toast('⏸ Paused');
    }
  }
  stop(){
    this.engine.stop();
    document.getElementById('btnPlay')?.classList.remove('is-playing');
    this.statusText.textContent='STOPPED — PRESS PLAY';
    this.updateBeat(1,1);
    this.sequencer.setPlayhead(0);
    this.layerMgr.setPlayhead(0);
    toast('■ Stopped');
  }
  changeBpm(delta){
    const step = delta > 0 ? 1 : -1;
    let v=this.engine.bpm + step;
    if(v < 60) v=60;
    if(v > 200) v=200;
    this.engine.setBPM(v);
    this.syncBpmUI();
  }
  syncBpmUI(){
    if(this.bpmDisplay) this.bpmDisplay.textContent=this.engine.bpm;
    if(this.vizBpm) this.vizBpm.textContent=this.engine.bpm;
  }
  updateBeat(bar, beat){
    if(this.beatDisplay) this.beatDisplay.textContent=`${bar} · ${beat}`;
  }
  onStep(step){
    this.sequencer.setPlayhead(step);
    this.layerMgr.setPlayhead(step);
    this.updateBeat(this.engine.bar, this.engine.beat);
    if(this.meterFill) this.meterFill.style.width=((step+1)/16*100)+'%';
    this.layerMgr.updateIntensityUI(this.intensityFill, null);
    this.checkBanger();
  }

  checkBanger(){
    const active=this.layerMgr.activeCount();
    const bangerEl=document.getElementById('banger');
    const stats=document.getElementById('bangerStats');
    if(active>=6 && this.engine.isPlaying){
      if(bangerEl && !bangerEl.classList.contains('is-visible')){
        // show after a short delay
        import('./animations.js').then(m=>m.showBanger());
        if(stats){
          stats.innerHTML=`
            <span>${active} LAYERS ACTIVE</span>
            <span>${this.engine.bpm} BPM</span>
            <span>16-STEP · 4/4</span>
            <span>BAR ${this.engine.bar}</span>
          `;
        }
        this.showPrompt('BANGER COMPLETE.', 'The forge is alive — save it or keep building.', 3000);
      }
    }
  }

  showPrompt(line, sub='', ms=2200){
    if(!this.promptEl) return;
    if(this.promptLine) this.promptLine.textContent=line;
    if(this.promptSub) this.promptSub.textContent=sub;
    this.promptEl.classList.add('is-visible');
    if(window.gsap){
      window.gsap.fromTo(this.promptEl, {y:10, opacity:0},{y:0, opacity:1, duration:0.5, ease:'power2.out'});
    }
    clearTimeout(this._promptTimer);
    this._promptTimer=setTimeout(()=>{
      if(window.gsap){
        window.gsap.to(this.promptEl, {opacity:0, duration:0.45, onComplete:()=>this.promptEl.classList.remove('is-visible')});
      } else this.promptEl.classList.remove('is-visible');
    }, ms);
  }

  reset(){
    this.engine.stop();
    // clear patterns? keep but deactivate extra
    // For UX: keep kick active, others idle, reset BPM? keep
    // We'll deactivate all except kick, clear patterns partially
    const keep=['kick'];
    for(const l of this.engine.activeLayers){
      if(!keep.includes(l)) this.engine.deactivateLayer(l);
    }
    // reset patterns to initial minimal
    import('./audio-engine.js').then(m=>{
      // keep kick pattern but reset others to empty or light
      for(const layer of m.LAYERS){
        if(layer.id==='kick') this.engine.setPattern('kick', [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0]);
        else if(layer.id==='snare') this.engine.setPattern('snare', [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0]);
        else if(layer.id==='hihat') this.engine.setPattern('hihat', [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1]);
        else this.engine.setPattern(layer.id, new Array(16).fill(0));
      }
      this.sequencer.refresh();
      this.layerMgr.refresh();
    });
    document.getElementById('banger')?.classList.remove('is-visible');
    this.engine.clearSolo();
    this.engine.muted.clear();
    this.engine._refreshGains?.();
    this.statusText.textContent='RESET — START WITH THE PULSE';
    this.showPrompt('START WITH THE PULSE', 'Add KICK to begin.', 2400);
    document.getElementById('btnPlay')?.classList.remove('is-playing');
    this.updateBeat(1,1);
    toast('Reset');
  }

  onKey(e){
    // ignore when typing in inputs
    const tag=(e.target.tagName||'').toLowerCase();
    if(tag==='input' || tag==='textarea') return;
    if(e.code==='Space'){
      e.preventDefault();
      this.togglePlay();
    } else if(e.code==='KeyR' && (e.ctrlKey||e.metaKey)){
      // allow reload
    } else if(e.key==='r' || e.key==='R'){
      if(!e.ctrlKey && !e.metaKey) this.reset();
    } else if(e.key==='ArrowUp'){
      e.preventDefault(); this.changeBpm(1);
    } else if(e.key==='ArrowDown'){
      e.preventDefault(); this.changeBpm(-1);
    }
  }

  startTicker(){
    const loop=()=>{
      // sync BPM display if changed elsewhere
      this.syncBpmUI();
      this._tickRaf=requestAnimationFrame(loop);
    };
    loop();
  }
}
