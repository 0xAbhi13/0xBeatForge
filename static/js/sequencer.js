/**
 * sequencer.js — renders 16-step grid, handles toggle/paint, playhead
 */
import { LAYERS } from './audio-engine.js';

export class Sequencer {
  constructor(container, engine){
    this.container = container;
    this.engine = engine;
    this.onPatternChange = null;
    this.isPainting = false;
    this.paintValue = 1;
    this.build();
    this.bindGlobalPaint();
  }

  build(){
    this.container.innerHTML='';
    for(const layer of LAYERS){
      const row = document.createElement('div');
      row.className='seq-row';
      row.dataset.layer=layer.id;
      if(!this.engine.isLayerActive(layer.id)) row.classList.add('is-muted');

      const label = document.createElement('div');
      label.className='seq-row__label';
      label.innerHTML = `
        <strong style="color:${layer.color}">${layer.name}</strong>
        <span>${layer.group} · ${layer.id}</span>
        <div class="row-actions">
          <button class="mini-btn mini-btn--mute" data-act="mute" aria-label="Mute ${layer.name}">MUTE</button>
          <button class="mini-btn mini-btn--solo" data-act="solo" aria-label="Solo ${layer.name}">SOLO</button>
        </div>
      `;
      const stepsWrap = document.createElement('div');
      stepsWrap.className='seq-steps';
      for(let i=0;i<16;i++){
        const btn=document.createElement('button');
        btn.className='step';
        if(i%4===0) btn.classList.add('step--accent');
        btn.dataset.step=i;
        btn.dataset.layer=layer.id;
        btn.setAttribute('role','gridcell');
        btn.setAttribute('aria-label', `${layer.name} step ${i+1}`);
        btn.setAttribute('aria-pressed','false');
        stepsWrap.appendChild(btn);
      }
      row.appendChild(label);
      row.appendChild(stepsWrap);
      this.container.appendChild(row);
    }
    this.refresh();
    this.container.addEventListener('pointerdown', e=>this.onPointerDown(e));
    this.container.addEventListener('pointerenter', e=>this.onPointerEnter(e), true);
    this.container.addEventListener('click', e=>this.onClick(e));
  }

  bindGlobalPaint(){
    window.addEventListener('pointerup', ()=>{ this.isPainting=false; });
    // keyboard paint handled elsewhere
  }

  refresh(){
    for(const layer of LAYERS){
      const pat=this.engine.getPattern(layer.id);
      const row=this.container.querySelector(`.seq-row[data-layer="${layer.id}"]`);
      if(!row) continue;
      // active vs muted visuals
      row.classList.toggle('is-muted', !this.engine.isLayerActive(layer.id));
      const steps=row.querySelectorAll('.step');
      steps.forEach((el,i)=>{
        const on = !!pat[i];
        el.classList.toggle('is-active', on);
        el.setAttribute('aria-pressed', on?'true':'false');
      });
      // mute/solo states
      const muteBtn=row.querySelector('[data-act="mute"]');
      const soloBtn=row.querySelector('[data-act="solo"]');
      if(muteBtn) muteBtn.classList.toggle('is-active', this.engine.muted.has(layer.id));
      if(soloBtn) soloBtn.classList.toggle('is-active', this.engine.soloSet.has(layer.id));
    }
  }

  onClick(e){
    const actBtn=e.target.closest('[data-act]');
    if(actBtn){
      const row=actBtn.closest('.seq-row');
      const id=row.dataset.layer;
      if(actBtn.dataset.act==='mute'){ this.engine.toggleMute(id); }
      if(actBtn.dataset.act==='solo'){ this.engine.toggleSolo(id); }
      this.refresh();
      this.onPatternChange?.();
      return;
    }
  }

  onPointerDown(e){
    const el=e.target.closest('.step');
    if(!el) return;
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    this.isPainting=true;
    const layer=el.dataset.layer;
    const idx=+el.dataset.step;
    const pat=this.engine.getPattern(layer);
    const next = pat[idx]?0:1;
    this.paintValue=next;
    this.setStep(layer, idx, next);
  }
  onPointerEnter(e){
    if(!this.isPainting) return;
    const el=e.target.closest('.step');
    if(!el) return;
    const layer=el.dataset.layer;
    const idx=+el.dataset.step;
    this.setStep(layer, idx, this.paintValue);
  }
  setStep(layer, idx, val){
    const pat=this.engine.getPattern(layer);
    pat[idx]=val?1:0;
    this.engine.setPattern(layer, pat);
    // auto-activate layer if user edits
    if(val && !this.engine.isLayerActive(layer)){
      this.engine.activateLayer(layer);
    }
    this.refresh();
    this.onPatternChange?.(layer, idx, val);
    // animate
    const el=this.container.querySelector(`.step[data-layer="${layer}"][data-step="${idx}"]`);
    if(el){ el.animate([{transform:'scale(0.88)'},{transform:'scale(1)'}],{duration:140,easing:'ease-out'}); }
  }

  setPlayhead(step){
    this.container.querySelectorAll('.step.is-current').forEach(el=>el.classList.remove('is-current'));
    this.container.querySelectorAll(`.step[data-step="${step}"]`).forEach(el=>el.classList.add('is-current'));
  }

  flashStep(layer, step){
    const el=this.container.querySelector(`.step[data-layer="${layer}"][data-step="${step}"]`);
    if(!el) return;
    el.classList.add('is-hit');
    setTimeout(()=>el.classList.remove('is-hit'), 120);
  }

  randomize(){
    for(const l of LAYERS){
      if(!this.engine.isLayerActive(l.id)) continue;
      const pat=new Array(16).fill(0).map(()=> Math.random()<0.28?1:0);
      // keep sparsity for bass/synth
      if(l.id==='bass' || l.id==='synth') for(let i=0;i<16;i++) if(Math.random()<0.6) pat[i]=0;
      this.engine.setPattern(l.id, pat);
    }
    this.refresh();
    this.onPatternChange?.();
  }
  clear(){
    for(const l of LAYERS) this.engine.setPattern(l.id, new Array(16).fill(0));
    this.refresh();
    this.onPatternChange?.();
  }
}
