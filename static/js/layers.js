/**
 * layers.js — renders layer strips, handles add/remove, volume, mute/solo
 */
import { LAYERS } from './audio-engine.js';

const DESCRIPTIONS = {
  kick: 'The pulse. Four-on-the-floor heartbeat.',
  snare: 'Backbeat snap. Gives the groove its spine.',
  hihat: 'Movement. Shimmer between the hits.',
  openhat: 'Air. Let it breathe on the off-beat.',
  clap: 'Hands. Human ghost in the machine.',
  tom: 'Tumble. Fill the gaps.',
  bass: 'Weight. Sub that moves the floor.',
  synth: 'Hook. Detuned saws, make it yours.',
  fx: 'Texture. Bit-crushed noise sweep.',
  lead: 'HOOK — bright mono lead, sings on pentatonic.',
  arp: 'HOOK — 3-note arpeggio burst, rolls every step.',
  pad: 'HOOK — lush pad, slow attack, holds the chord.',
  pluck: 'HOOK — karplus pluck, answers the lead.',
  vocal: 'HOOK — vowel chop, stuttered earworm.',
};

export class LayerManager {
  constructor(container, engine, sequencer){
    this.container = container;
    this.engine = engine;
    this.sequencer = sequencer;
    this.onChange = null;
    this.onPrompt = null;
    this.build();
  }

  build(){
    this.container.innerHTML='';
    for(const l of LAYERS){
      const el=document.createElement('div');
      el.className='layer';
      el.dataset.layer=l.id;
      const isActive=this.engine.isLayerActive(l.id);
      if(isActive) el.classList.add('is-active');
      if(this.engine.muted.has(l.id)) el.classList.add('is-muted');

      const vol = this.engine.volumes[l.id] ?? 0.85;
      el.innerHTML = `
        <div class="layer__main">
          <div class="layer__head">
            <span class="layer__title" style="color:${l.color}">${l.name}</span>
            <span class="layer__tag">${l.group}</span>
            <span class="layer__tag">${isActive?'ACTIVE':'IDLE'}</span>
            <div class="layer__vol">
              <input type="range" min="0" max="100" value="${Math.round(vol*100)}" data-vol="${l.id}" aria-label="${l.name} volume">
              <span data-volval="${l.id}">${Math.round(vol*100)}%</span>
            </div>
          </div>
          <div class="layer__strip" data-strip="${l.id}" aria-hidden="true"></div>
          <div class="layer__hint">${DESCRIPTIONS[l.id]||''}</div>
        </div>
        <div class="layer__controls">
          <div class="layer__btns">
            <button class="mini-btn" data-act="mute" data-id="${l.id}">MUTE</button>
            <button class="mini-btn mini-btn--solo" data-act="solo" data-id="${l.id}">SOLO</button>
            <button class="mini-btn" data-act="trigger" data-id="${l.id}">HIT</button>
          </div>
          <button class="layer__add" data-act="toggle" data-id="${l.id}">${isActive?'● ACTIVE — CLICK TO REMOVE':'＋ ADD LAYER'}</button>
          <span class="layer__hint">16-step pattern below. Click steps to compose.</span>
        </div>
      `;
      this.container.appendChild(el);
      this.renderStrip(l.id);
    }

    this.container.addEventListener('click', e=>this.onClick(e));
    this.container.addEventListener('input', e=>this.onInput(e));
  }

  renderStrip(id){
    const pat=this.engine.getPattern(id);
    const strip=this.container.querySelector(`[data-strip="${id}"]`);
    if(!strip) return;
    strip.innerHTML='';
    for(let i=0;i<16;i++){
      const bar=document.createElement('i');
      if(pat[i]) bar.classList.add('is-on');
      bar.dataset.idx=i;
      bar.style.opacity = pat[i]? '1' : '0.35';
      strip.appendChild(bar);
    }
  }

  refresh(){
    for(const l of LAYERS){
      const el=this.container.querySelector(`.layer[data-layer="${l.id}"]`);
      if(!el) continue;
      const isActive=this.engine.isLayerActive(l.id);
      el.classList.toggle('is-active', isActive);
      el.classList.toggle('is-muted', this.engine.muted.has(l.id));
      const tag=el.querySelectorAll('.layer__tag')[1];
      if(tag) tag.textContent = isActive?'ACTIVE':'IDLE';
      const addBtn=el.querySelector('[data-act="toggle"]');
      if(addBtn) addBtn.textContent = isActive?'● ACTIVE — CLICK TO REMOVE':'＋ ADD LAYER';
      const muteBtn=el.querySelector('[data-act="mute"]');
      const soloBtn=el.querySelector('[data-act="solo"]');
      if(muteBtn) muteBtn.classList.toggle('is-active', this.engine.muted.has(l.id));
      if(soloBtn) soloBtn.classList.toggle('is-active', this.engine.soloSet.has(l.id));
      const volInput=el.querySelector(`[data-vol="${l.id}"]`);
      if(volInput){
        const v=Math.round((this.engine.volumes[l.id]??0.85)*100);
        volInput.value=v;
        const valEl=el.querySelector(`[data-volval="${l.id}"]`);
        if(valEl) valEl.textContent=v+'%';
      }
      this.renderStrip(l.id);
    }
    this.sequencer?.refresh();
  }

  setPlayhead(step){
    this.container.querySelectorAll('.layer__strip i.is-current').forEach(el=>el.classList.remove('is-current'));
    this.container.querySelectorAll(`.layer__strip i:nth-child(${step+1})`).forEach(el=>el.classList.add('is-current'));
  }
  flash(layer, step){
    const strip=this.container.querySelector(`[data-strip="${layer}"]`);
    if(!strip) return;
    const el=strip.children[step];
    if(!el) return;
    el.classList.add('is-hit');
    setTimeout(()=>el.classList.remove('is-hit'), 140);
  }

  onClick(e){
    const btn=e.target.closest('[data-act]');
    if(!btn) return;
    const act=btn.dataset.act;
    const id=btn.dataset.id;
    if(act==='toggle'){
      const nowOn=this.engine.toggleLayer(id);
      // prompt progression
      if(nowOn) this.handleActivationPrompt(id);
      this.refresh();
      this.onChange?.();
      // subtle gsap if available
      const row=this.container.querySelector(`.layer[data-layer="${id}"]`);
      if(window.gsap && row) window.gsap.fromTo(row, {scale:0.99},{scale:1,duration:0.4,ease:'power2.out'});
    } else if(act==='mute'){
      this.engine.toggleMute(id); this.refresh(); this.onChange?.();
    } else if(act==='solo'){
      this.engine.toggleSolo(id); this.refresh(); this.onChange?.();
    } else if(act==='trigger'){
      // audition
      this.engine.ensureContext();
      this.engine.resume();
      const g=this.engine.layerGains.get(id);
      if(g) this.engine.trigger(id, this.engine.ctx.currentTime+0.01);
      this.flash(id, this.engine.currentStep);
    }
  }

  onInput(e){
    const inp=e.target.closest('input[data-vol]');
    if(!inp) return;
    const id=inp.dataset.vol;
    const v= +inp.value /100;
    this.engine.setLayerVolume(id, v);
    const valEl=this.container.querySelector(`[data-volval="${id}"]`);
    if(valEl) valEl.textContent=Math.round(v*100)+'%';
    this.onChange?.();
  }

  activeCount(){
    return [...this.engine.activeLayers].length;
  }

  handleActivationPrompt(id){
    const count=this.activeCount();
    const prompts=[
      { c:1, line:'START WITH THE PULSE', sub:'KICK is live — now add the backbeat.'},
      { c:2, line:'ADD THE BACKBEAT', sub:'SNARE gives the groove its spine.'},
      { c:3, line:'ADD MOVEMENT', sub:'HI-HAT shimmers between the hits.'},
      { c:4, line:'GIVE IT WEIGHT', sub:'BASS — let the floor feel it.'},
      { c:5, line:'MAKE IT YOURS', sub:'MELODY / HOOK — forge your identity.'},
      { c:7, line:'THE FORGE IS ALIVE', sub:'You built a groove. Keep layering.'},
    ];
    const p=prompts.find(x=>x.c===count);
    if(p && this.onPrompt) this.onPrompt(p.line, p.sub, 2600);
    if(count>=6) {
      // reveal banger soon handled by app.js
    }
  }

  updateIntensityUI(fillEl, meterFill){
    const count=this.activeCount();
    const pct=Math.min(100, 14 + count*13 + Math.random()*4);
    if(fillEl) fillEl.style.width=pct+'%';
    if(meterFill) meterFill.style.width=pct+'%';
  }
}
