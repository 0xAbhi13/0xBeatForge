/**
 * app.js — bootstrap for 0xBeatForge — Built by Abhishek Jadhav (0xAbhi13)
 */
import { AudioEngine } from './audio-engine.js';
import { Visualizer } from './visualizer.js';
import { Sequencer } from './sequencer.js';
import { LayerManager } from './layers.js';
import { UI } from './ui.js';
import { initHeroAnimations, animateAppEntrance, toast } from './animations.js';
import { saveLocal, loadLocal, apiList, apiCreate, apiGet, apiDelete, calcDurationSec, formatDuration, formatElapsed, nowLabel, listLocal, removeLocalEntry } from './storage.js';
import { HOOK_PRESETS, applyHook, HOOK_RANDOM_TIPS } from './hooks.js';

const engine = new AudioEngine();
const vizCanvas = document.getElementById('viz');
const viz = new Visualizer(vizCanvas, engine);

const seqContainer = document.getElementById('sequencer');
const sequencer = new Sequencer(seqContainer, engine);

const layersContainer = document.getElementById('layers');
const layerMgr = new LayerManager(layersContainer, engine, sequencer);

const ui = new UI(engine, sequencer, layerMgr, viz);

// wiring callbacks
layerMgr.onChange = () => {
  persist();
  updateSaveHint();
};
layerMgr.onPrompt = (line, sub, ms)=> ui.showPrompt(line, sub, ms);
sequencer.onPatternChange = () => {
  layerMgr.refresh();
  persist();
  updateSaveHint();
};

function persist(){
  try{
    const data=engine.toJSON();
    // enrich with time info for local mirror
    data.duration_sec = calcDurationSec(engine.bpm);
    data.bar_position = engine.bar;
    data.saved_elapsed = formatElapsed(engine.bar, engine.beat, engine.bpm);
    saveLocal(data);
  }catch{}
}
function updateSaveHint(){
  layerMgr.updateIntensityUI(document.getElementById('intensityFill'), document.getElementById('meterFill'));
}

// load local if exists
(function initLoad(){
  const local = loadLocal();
  if(local){
    try{ engine.fromJSON(local); }catch(e){ console.warn(e); }
  } else {
    engine.activeLayers = new Set(['kick']);
  }
  sequencer.refresh();
  layerMgr.refresh();
  ui.syncBpmUI();
  ui.updateBeat(1,1);
})();

// visualizer attach after context creation
let vizAttached=false;
function ensureViz(){
  if(vizAttached) return;
  const analyser = engine.getAnalyser();
  if(analyser){
    viz.attachAnalyser(analyser);
    vizAttached=true;
  }
}

// Hero — FIXED: robust START FORGING button
initHeroAnimations();
const hero=document.getElementById('hero');
const appEl=document.getElementById('app');
const btnStart = document.getElementById('btnStartForge') || document.getElementById('btnStartSpark');
let isForging = false;

async function startForge(e){
  if(e) e.preventDefault();
  if(isForging) return;
  isForging = true;
  // disable button to prevent double-trigger
  if(btnStart){ btnStart.disabled = true; btnStart.setAttribute('aria-busy','true'); }
  try{
    await engine.resume();
  }catch(err){
    console.warn('AudioContext resume failed', err);
    toast('Tap again to enable audio — browser blocked autoplay');
    if(btnStart){ btnStart.disabled=false; btnStart.removeAttribute('aria-busy'); }
    isForging=false;
    return;
  }
  ensureViz();
  viz.start();
  if(engine.activeLayers.size===0) engine.activateLayer('kick');
  sequencer.refresh();
  layerMgr.refresh();
  // ensure hero transition works even if GSAP CDN fails
  const doShowApp = () => {
    hero.style.display='none';
    appEl.classList.remove('is-hidden');
    appEl.classList.add('is-visible');
    appEl.style.display='flex';
    appEl.setAttribute('aria-hidden','false');
    document.getElementById('topbar')?.classList.add('is-visible');
    refreshShelf();
    animateAppEntrance();
  };
  if(window.gsap){
    const g=window.gsap;
    g.to(hero, {y:-40, opacity:0, duration:0.55, ease:'power2.inOut', overwrite:true, onComplete:doShowApp});
    g.to('.ambient .blob', {opacity:0.18, duration:0.6}, 0);
  } else {
    doShowApp();
  }
  appEl.classList.add('is-visible');
  setTimeout(()=>{
    engine.play();
    document.getElementById('btnPlay')?.classList.add('is-playing');
    ui.statusText.textContent='FORGING — LAYERS LOOPING';
    ui.showPrompt('START WITH THE PULSE', 'KICK is live — now ADD THE BACKBEAT (SNARE).', 3000);
    isForging=false;
    if(btnStart){ btnStart.disabled=false; btnStart.removeAttribute('aria-busy'); }
  }, 480);
}
// keep legacy alias for backwards compat
const startSpark = startForge;

btnStart?.addEventListener('click', startForge);
// hero background click (not button) also starts — but exclude any .cta clicks
hero?.addEventListener('click', (e)=>{
  if(e.target.closest('.cta') || e.target.closest('#btnStartForge') || e.target.closest('#btnStartSpark')) return;
  if(hero.style.display!=='none' && !appEl.classList.contains('is-visible')){
    startForge();
  }
});
window.addEventListener('keydown', (e)=>{
  const tag=(e.target.tagName||'').toLowerCase();
  if(tag==='input' || tag==='textarea' || e.target.isContentEditable) return;
  if((e.code==='Space' || e.code==='Enter') && !appEl.classList.contains('is-visible')){
    e.preventDefault();
    startForge();
  }
});

// Master volume init
document.getElementById('masterVol')?.addEventListener('input', e=>{
  engine.setMasterVolume(e.target.value/100);
});
ui.syncBpmUI();

// Auto persist on BPM/effects
['bpmPlus','bpmMinus','fxFilter','fxReverb','fxDelay'].forEach(id=>{
  document.getElementById(id)?.addEventListener('change', persist);
  document.getElementById(id)?.addEventListener('click', ()=> setTimeout(persist, 80));
});

// -------- SAVE / LOAD --------
const saveDialog=document.getElementById('saveDialog');
const loadDialog=document.getElementById('loadDialog');
const btnSave=document.getElementById('btnSave');
const btnLoad=document.getElementById('btnLoad');
const btnCloseSave=document.getElementById('btnCloseSave');
const btnCloseLoad=document.getElementById('btnCloseLoad');
const saveForm=document.getElementById('saveForm');
const saveName=document.getElementById('saveName');
const saveTimeLabel=document.getElementById('saveTimeLabel');
const saveBarPos=document.getElementById('saveBarPos');
const saveDurationSec=document.getElementById('saveDurationSec');
const saveBpmEl=document.getElementById('saveBpm');
const saveLayersEl=document.getElementById('saveLayers');
const saveDurationEl=document.getElementById('saveDuration');
const saveBarBeatEl=document.getElementById('saveBarBeat');
const btnCaptureTime=document.getElementById('btnCaptureTime');
const loadList=document.getElementById('loadList');
const loadSearch=document.getElementById('loadSearch');

function refreshSaveMeta(){
  const bpm=engine.bpm;
  const layers=[...engine.activeLayers].join(' · ')||'—';
  const dur=calcDurationSec(bpm);
  if(saveBpmEl) saveBpmEl.textContent=bpm;
  if(saveLayersEl) saveLayersEl.textContent=layers;
  if(saveDurationEl) saveDurationEl.textContent=formatDuration(dur);
  if(saveDurationSec) saveDurationSec.value=dur;
  if(saveBarBeatEl) saveBarBeatEl.textContent=`${engine.bar} · ${engine.beat}`;
  if(saveBarPos) saveBarPos.value=engine.bar;
  // time label default: elapsed + wall clock
  if(saveTimeLabel && !saveTimeLabel.value){
    saveTimeLabel.placeholder=`e.g. ${formatElapsed(engine.bar, engine.beat, bpm)} — drop`;
  }
}

btnCaptureTime?.addEventListener('click', ()=>{
  const elapsed=formatElapsed(engine.bar, engine.beat, engine.bpm);
  const bar=engine.bar;
  if(saveTimeLabel) saveTimeLabel.value=`${elapsed} — Bar ${bar} · Beat ${engine.beat}`;
  if(saveBarPos) saveBarPos.value=bar;
  if(saveDurationSec) saveDurationSec.value=calcDurationSec(engine.bpm);
  if(saveBarBeatEl) saveBarBeatEl.textContent=`${engine.bar} · ${engine.beat}`;
  toast(`Captured time ${elapsed} at Bar ${bar}`);
});

btnSave?.addEventListener('click', ()=>{
  refreshSaveMeta();
  saveName.value = `Forge ${new Date().toLocaleDateString()} ${String(new Date().getHours()).padStart(2,'0')}:${String(new Date().getMinutes()).padStart(2,'0')}`;
  // keep previous label if user edited
  if(typeof saveDialog.showModal==='function') saveDialog.showModal(); else saveDialog.setAttribute('open','');
});
btnCloseSave?.addEventListener('click', ()=> saveDialog.close?.() || saveDialog.removeAttribute('open'));
btnCloseLoad?.addEventListener('click', ()=> loadDialog.close?.() || loadDialog.removeAttribute('open'));

saveForm?.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const name=saveName.value.trim()||'Untitled Forge';
  const time_label=(saveTimeLabel?.value||'').trim() || formatElapsed(engine.bar, engine.beat, engine.bpm);
  const bar_position=parseInt(saveBarPos?.value||engine.bar,10)||engine.bar;
  const duration_sec=parseFloat(saveDurationSec?.value||calcDurationSec(engine.bpm))||calcDurationSec(engine.bpm);
  const saved_elapsed=time_label;
  const payload={ name, ...engine.toJSON(), duration_sec, time_label, bar_position, saved_elapsed };
  try{
    const res=await apiCreate(payload);
    toast(`Saved “${res.name}” at ${res.time_label||res.saved_elapsed||time_label} · ${formatDuration(res.duration_sec||duration_sec)}`);
    saveDialog.close?.();
    refreshShelf();
  }catch(err){
    console.warn(err);
    const entry={ id:Date.now(), name, ...payload, created_at:new Date().toISOString(), updated_at:new Date().toISOString() };
    const { pushLocalList } = await import('./storage.js');
    pushLocalList(entry);
    toast(`Saved locally “${name}” at ${time_label} (backend unavailable)`);
    saveDialog.close?.();
    refreshShelf();
  }
});

// shelf + load store
let cachedItems=[];
async function fetchItems(){
  let items = await apiList();
  if(!items || !Array.isArray(items)){
    items=listLocal();
    // mark local-only
    items = items.map(x=> ({...x, _local:true}));
  }
  // if backend items but also local extras, merge local that aren't in backend by id
  if(items && Array.isArray(items)){
    const local=listLocal();
    for(const l of local){
      if(!items.find(x=> String(x.id)===String(l.id))){
        items.push({...l, _local:true});
      }
    }
  }
  // sort by updated_at desc
  items.sort((a,b)=> (b.updated_at||b.created_at||'').localeCompare(a.updated_at||a.created_at||''));
  cachedItems=items;
  return items;
}

function renderLoadList(filter=''){
  const q=filter.trim().toLowerCase();
  let items=cachedItems;
  if(q){
    items=items.filter(it=>{
      const hay=[it.name, it.bpm, (it.layers||[]).join(' '), it.time_label, it.saved_elapsed, it.duration_sec, it.bar_position, it.created_at].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }
  if(items.length===0){
    loadList.innerHTML='<span class="muted">No matches. Try another search or save your first forge with the SAVE button.</span>';
    return;
  }
  loadList.innerHTML='';
  for(const it of items){
    const row=document.createElement('div');
    row.className='load-item';
    const layers = Array.isArray(it.layers)? it.layers.join(' · ') : '';
    const dur = it.duration_sec ? formatDuration(it.duration_sec) : formatDuration(calcDurationSec(it.bpm||120));
    const timeLabel = it.time_label || it.saved_elapsed || '—';
    const when = (it.updated_at||it.created_at||'').replace('T',' ').slice(0,16);
    const localBadge = it._local ? ' · LOCAL' : '';
    row.innerHTML=`
      <div style="min-width:0; flex:1">
        <strong>${it.name||'Untitled'}</strong> ${it._local?'<span style="font:10px JetBrains Mono; border:1px solid var(--line2); padding:2px 6px; border-radius:999px; color:var(--muted)">LOCAL</span>':''}<br>
        <span>${it.bpm||120} BPM · ${layers||'no layers'} · LOOP ${dur}${localBadge}</span>
        <div class="load-item__meta">
          ⏱ Saved time: <b style="color:var(--text)">${timeLabel}</b> · Bar ${it.bar_position||1} · Duration ${dur}<br>
          📅 ${when} · ID ${it.id}
        </div>
      </div>
      <div class="load-item__actions">
        <button class="ghost-btn" data-load="${it.id}">LOAD</button>
        <button class="ghost-btn ghost-btn--muted" data-del="${it.id}">DELETE</button>
      </div>
    `;
    loadList.appendChild(row);
  }
  // bind
  loadList.querySelectorAll('[data-load]').forEach(b=>{
    b.addEventListener('click', async ()=>{
      const id=b.getAttribute('data-load');
      try{
        let data=cachedItems.find(x=> String(x.id)===String(id));
        if(!data) throw new Error('not found');
        if(!data._local && !isNaN(+id)){
          // fetch fresh from backend
          try{ data=await apiGet(+id); }catch{ /* use cached */ }
        }
        engine.fromJSON(data);
        // restore bar position if desired: set engine.bar to saved
        if(data.bar_position) engine.bar = data.bar_position;
        sequencer.refresh(); layerMgr.refresh(); ui.syncBpmUI();
        ui.updateBeat(engine.bar, engine.beat);
        ensureViz();
        toast(`Loaded “${data.name||'Spark'}” at ${data.time_label||data.saved_elapsed||'—'} · Bar ${data.bar_position||1}`);
        loadDialog.close?.();
        if(!appEl.classList.contains('is-visible')) await startSpark();
      }catch(err){
        console.error(err);
        toast('Load failed');
      }
    });
  });
  loadList.querySelectorAll('[data-del]').forEach(b=>{
    b.addEventListener('click', async ()=>{
      const id=b.getAttribute('data-del');
      if(!confirm('Delete this composition?')) return;
      try{
        const item=cachedItems.find(x=> String(x.id)===String(id));
        if(item && !item._local && !isNaN(+id)) await apiDelete(+id);
        removeLocalEntry(id);
        // also remove from backend cache
        cachedItems=cachedItems.filter(x=> String(x.id)!==String(id));
        renderLoadList(loadSearch?.value||'');
        refreshShelf();
        toast('Deleted');
      }catch{
        toast('Delete failed');
      }
    });
  });
}

btnLoad?.addEventListener('click', async ()=>{
  if(typeof loadDialog.showModal==='function') loadDialog.showModal(); else loadDialog.setAttribute('open','');
  loadList.innerHTML='<span class="muted">Loading your music store…</span>';
  await fetchItems();
  renderLoadList(loadSearch?.value||'');
});
document.getElementById('btnRefreshStore')?.addEventListener('click', async ()=>{
  loadList.innerHTML='<span class="muted">Refreshing…</span>';
  await fetchItems();
  renderLoadList(loadSearch?.value||'');
});
document.getElementById('btnClearLocal')?.addEventListener('click', ()=>{
  if(!confirm('Clear local browser cache (0xBeatForge:list)? Backend saves stay.')) return;
  localStorage.removeItem('0xBeatForge:list');
  toast('Local cache cleared');
  fetchItems().then(()=> renderLoadList(loadSearch?.value||''));
});
loadSearch?.addEventListener('input', ()=> renderLoadList(loadSearch.value));

// shelf
const shelfList=document.getElementById('shelfList');
const shelfCount=document.getElementById('shelfCount');
async function refreshShelf(){
  const items=await fetchItems();
  if(shelfCount) shelfCount.textContent=`${items.length} SAVES · SQLite + localStorage`;
  if(!shelfList) return;
  if(items.length===0){
    shelfList.innerHTML='<span class="muted" style="font:11px JetBrains Mono; color:var(--muted)">No saves yet. Hit SAVE, add a time label (e.g. 00:42), and your music appears here and in LOAD.</span>';
    return;
  }
  shelfList.innerHTML='';
  for(const it of items.slice(0,8)){
    const card=document.createElement('div');
    card.className='shelf-card';
    const dur=it.duration_sec? formatDuration(it.duration_sec): formatDuration(calcDurationSec(it.bpm||120));
    const label=it.time_label||it.saved_elapsed||'—';
    card.innerHTML=`
      <strong>${it.name}</strong>
      <span>${it.bpm} BPM · ${Array.isArray(it.layers)? it.layers.slice(0,3).join(' · '):''} · ${dur}</span><br>
      <span style="color:var(--accent)">⏱ ${label}</span> <span>· Bar ${it.bar_position||1}</span><br>
      <span style="opacity:.7">${(it.updated_at||it.created_at||'').slice(0,16).replace('T',' ')}</span>
      <div style="margin-top:8px; display:flex; gap:6px">
        <button class="ghost-btn ghost-btn--small" data-shelf-load="${it.id}">LOAD</button>
        <button class="ghost-btn ghost-btn--small ghost-btn--muted" data-shelf-del="${it.id}">DEL</button>
      </div>
    `;
    shelfList.appendChild(card);
  }
  shelfList.querySelectorAll('[data-shelf-load]').forEach(b=>{
    b.addEventListener('click', ()=>{
      // delegate to load dialog logic
      const id=b.getAttribute('data-shelf-load');
      let data=cachedItems.find(x=> String(x.id)===String(id));
      if(data){
        engine.fromJSON(data);
        if(data.bar_position) engine.bar=data.bar_position;
        sequencer.refresh(); layerMgr.refresh(); ui.syncBpmUI();
        ensureViz();
        toast(`Loaded shelf “${data.name}” at ${data.time_label||'—'}`);
      }
    });
  });
  shelfList.querySelectorAll('[data-shelf-del]').forEach(b=>{
    b.addEventListener('click', async ()=>{
      const id=b.getAttribute('data-shelf-del');
      if(!confirm('Delete?')) return;
      const item=cachedItems.find(x=> String(x.id)===String(id));
      if(item && !item._local && !isNaN(+id)) try{ await apiDelete(+id);}catch{}
      removeLocalEntry(id);
      cachedItems=cachedItems.filter(x=> String(x.id)!==String(id));
      refreshShelf();
      renderLoadList(loadSearch?.value||'');
      toast('Deleted');
    });
  });
}
document.getElementById('btnShelfLoad')?.addEventListener('click', ()=> btnLoad?.click());
document.getElementById('btnShelfRefresh')?.addEventListener('click', refreshShelf);
// initial shelf load after a tick
setTimeout(refreshShelf, 600);

// Reduced motion
if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.documentElement.style.setProperty('--anim','none');
}

// Visibility: pause viz when hidden to save CPU
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden) viz.stop(); else if(engine.ctx) { viz.start(); }
});

// Error handling
window.addEventListener('unhandledrejection', e=>{
  console.warn('Unhandled', e.reason);
  toast('Something hiccupped — but the forge is still alive.');
});

// -------- HOOK BANK --------
const hookGrid=document.getElementById('hookGrid');
const hookTip=document.getElementById('hookTip');
function renderHooks(){
  if(!hookGrid) return;
  hookGrid.innerHTML='';
  for(const p of HOOK_PRESETS){
    const card=document.createElement('div');
    card.className='hook-card';
    card.style.setProperty('--hook-color', p.color);
    // mini pattern preview: take first pattern (lead or arp ...)
    const patKey= Object.keys(p.patterns).find(k=>['lead','arp','pad','pluck','vocal'].includes(k)) || Object.keys(p.patterns)[0];
    const pat=p.patterns[patKey]||[];
    const patHtml=pat.map(v=>`<i class="${v?'is-on':''}"></i>`).join('');
    card.innerHTML=`
      <div class="hook-card__tag">${p.tag} · ${p.bpm} BPM</div>
      <strong>${p.name}</strong>
      <div class="hook-card__desc">${p.desc}</div>
      <div class="hook-card__pat" style="--hook-color:${p.color}">${patHtml}</div>
      <div class="hook-card__actions">
        <button class="ghost-btn ghost-btn--small" data-hook-load="${p.id}">DROP HOOK</button>
        <button class="ghost-btn ghost-btn--small ghost-btn--muted" data-hook-preview="${p.id}">PREVIEW</button>
      </div>
    `;
    hookGrid.appendChild(card);
  }
  hookGrid.querySelectorAll('[data-hook-load]').forEach(b=>{
    b.addEventListener('click', async ()=>{
      const id=b.getAttribute('data-hook-load');
      const preset=HOOK_PRESETS.find(x=>x.id===id);
      if(!preset) return;
      applyHook(engine, preset);
      sequencer.refresh(); layerMgr.refresh(); ui.syncBpmUI(); ui.updateBeat(engine.bar, engine.beat);
      ensureViz();
      // auto play if not playing
      if(!engine.isPlaying){ engine.play(); document.getElementById('btnPlay')?.classList.add('is-playing'); }
      toast(`Hook dropped: ${preset.name} at ${preset.bpm} BPM`);
      persist();
      if(hookTip) hookTip.textContent=preset.desc + ' — ' + HOOK_RANDOM_TIPS[Math.floor(Math.random()*HOOK_RANDOM_TIPS.length)];
      if(window.gsap){
        const card=b.closest('.hook-card');
        window.gsap.fromTo(card,{scale:0.97},{scale:1,duration:0.35,ease:'back.out(1.7)'});
      }
      if(!appEl.classList.contains('is-visible')) await startSpark();
    });
  });
  hookGrid.querySelectorAll('[data-hook-preview]').forEach(b=>{
    b.addEventListener('click', async()=>{
      const id=b.getAttribute('data-hook-preview');
      const preset=HOOK_PRESETS.find(x=>x.id===id);
      if(!preset) return;
      // preview: trigger each hook layer once without changing patterns
      await engine.resume(); ensureViz();
      const gIds=preset.layers.filter(l=>['lead','arp','pad','pluck','vocal'].includes(l));
      for(let i=0;i<gIds.length;i++){
        setTimeout(()=> engine.trigger(gIds[i], engine.ctx.currentTime+0.01), i*120);
      }
      toast(`Preview: ${preset.name}`);
    });
  });
}
renderHooks();

document.getElementById('btnRandomHook')?.addEventListener('click', ()=>{
  const p=HOOK_PRESETS[Math.floor(Math.random()*HOOK_PRESETS.length)];
  applyHook(engine, p);
  sequencer.refresh(); layerMgr.refresh(); ui.syncBpmUI();
  if(!engine.isPlaying){ engine.play(); document.getElementById('btnPlay')?.classList.add('is-playing'); }
  toast(`Random hook: ${p.name}`);
  persist();
  if(hookTip) hookTip.textContent=p.desc;
});

document.getElementById('btnClearHooks')?.addEventListener('click', ()=>{
  for(const id of ['lead','arp','pad','pluck','vocal']) engine.deactivateLayer(id);
  sequencer.refresh(); layerMgr.refresh();
  // clear their patterns
  for(const id of ['lead','arp','pad','pluck','vocal']) engine.setPattern(id, new Array(16).fill(0));
  sequencer.refresh(); layerMgr.refresh();
  toast('Hooks cleared');
  persist();
});

document.getElementById('btnSaveHookAs')?.addEventListener('click', ()=>{
  btnSave?.click();
  setTimeout(()=>{
    const activeHooks=[...engine.activeLayers].filter(l=>['lead','arp','pad','pluck','vocal'].includes(l));
    if(saveName && activeHooks.length) saveName.value=`Hook ${activeHooks.join('+')} ${engine.bpm}BPM`;
    if(saveTimeLabel) saveTimeLabel.value=`Hook drop — Bar ${engine.bar}`;
  }, 200);
});

// rotate tip
let tipIdx=0;
setInterval(()=>{
  if(!hookTip) return;
  tipIdx=(tipIdx+1)%HOOK_RANDOM_TIPS.length;
  hookTip.textContent=HOOK_RANDOM_TIPS[tipIdx];
}, 6000);

// Expose for debug
window.MuseSpark = { engine, viz, sequencer, layerMgr, ui, refreshShelf, HOOK_PRESETS };
