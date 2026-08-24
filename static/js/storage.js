/**
 * storage.js — localStorage + backend persistence for compositions
 * Now supports duration_sec, time_label, bar_position, saved_elapsed
 */
const LS_KEY='0xBeatForge:current';
const LS_LIST='0xBeatForge:list';
// legacy fallbacks
const LS_KEY_LEGACY='museSpark:current';
const LS_LIST_LEGACY='museSpark:list';

export function saveLocal(data){
  try{
    localStorage.setItem(LS_KEY, JSON.stringify({...data, savedAt:new Date().toISOString()}));
  }catch(e){ console.warn('local save failed', e); }
}
export function loadLocal(){
  try{
    let v=localStorage.getItem(LS_KEY);
    if(!v) v=localStorage.getItem(LS_KEY_LEGACY);
    return v? JSON.parse(v):null;
  }catch{ return null; }
}
export function listLocal(){
  try{
    let v=localStorage.getItem(LS_LIST);
    if(!v) v=localStorage.getItem(LS_LIST_LEGACY);
    const parsed=v? JSON.parse(v):[];
    return Array.isArray(parsed)? parsed:[];
  }catch{ return []; }
}
export function pushLocalList(entry){
  const arr=listLocal();
  arr.unshift(entry);
  localStorage.setItem(LS_LIST, JSON.stringify(arr.slice(0,30)));
}
export function updateLocalEntry(id, patch){
  const arr=listLocal();
  const idx=arr.findIndex(x=> String(x.id)===String(id));
  if(idx>=0){ arr[idx]={...arr[idx], ...patch, updated_at:new Date().toISOString()}; localStorage.setItem(LS_LIST, JSON.stringify(arr)); }
}
export function removeLocalEntry(id){
  const arr=listLocal().filter(x=> String(x.id)!==String(id));
  localStorage.setItem(LS_LIST, JSON.stringify(arr));
}

// Backend API
const API='/api/compositions';

export async function apiList(){
  try{
    const r=await fetch(API);
    if(!r.ok) throw new Error('list failed '+r.status);
    return await r.json();
  }catch(e){
    console.warn(e);
    return null;
  }
}
export async function apiCreate(payload){
  const r=await fetch(API, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)});
  if(!r.ok) throw new Error('create failed '+r.status);
  return await r.json();
}
export async function apiUpdate(id, payload){
  const r=await fetch(`${API}/${id}`, {method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)});
  if(!r.ok) throw new Error('update failed');
  return await r.json();
}
export async function apiGet(id){
  const r=await fetch(`${API}/${id}`);
  if(!r.ok) throw new Error('get failed');
  return await r.json();
}
export async function apiDelete(id){
  const r=await fetch(`${API}/${id}`, {method:'DELETE'});
  if(!r.ok) throw new Error('delete failed');
  return await r.json();
}

// helpers for time
export function calcDurationSec(bpm){ return +(60/bpm*4).toFixed(3); } // one 16-step loop = 4 beats
export function formatDuration(sec){
  const m=Math.floor(sec/60); const s=Math.floor(sec%60);
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}
export function formatElapsed(bar, beat, bpm){
  // elapsed = (bar-1)*4 beats + (beat-1) in seconds
  const beats = (bar-1)*4 + (beat-1);
  const sec = beats * 60 / bpm;
  return formatDuration(sec);
}
export function nowLabel(){
  const d=new Date();
  return `${d.toLocaleDateString()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}
