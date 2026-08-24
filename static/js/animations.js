/**
 * animations.js — GSAP cinematic transitions
 */
export function initHeroAnimations(){
  // fallback: ensure hero is visible even if GSAP fails to load
  const ensureVisible = () => {
    document.querySelectorAll('.t-line span').forEach(el=> el.style.transform='translateY(0%)');
    const cta=document.querySelector('.hero .cta');
    if(cta) cta.style.opacity='1';
  };
  if(!window.gsap){
    ensureVisible();
    return;
  }
  try{
    const g=window.gsap;
    g.registerPlugin?.(window.ScrollTrigger);
    const tl=g.timeline({defaults:{ease:'power3.out'}});
    tl.to('.t-line span', {y:'0%', duration:1.05, stagger:0.12, delay:0.12})
      .from('.hero__subtitle', {y:18, opacity:0, duration:0.7}, '-=0.45')
      .from('.hero__alt', {y:12, opacity:0, duration:0.6}, '-=0.45')
      .from('.cta', {y:14, opacity:0, duration:0.6}, '-=0.45')
      .from('.hero__creator', {opacity:0, duration:0.5}, '-=0.35')
      .from('.hero__meta', {opacity:0, duration:0.6}, '-=0.35')
      .from('.marquee', {y:20, opacity:0, duration:0.6}, '-=0.6');
    // ensure CTA stays interactive after animation
    tl.call(()=>{ const c=document.querySelector('.hero .cta'); if(c) c.style.pointerEvents='auto'; });
  }catch(e){
    console.warn('hero anim failed', e);
    ensureVisible();
  }
}

export function animateAppEntrance(){
  if(!window.gsap) return;
  const g=window.gsap;
  g.fromTo('#app', {y:24, opacity:0}, {y:0, opacity:1, duration:0.7, ease:'power3.out'});
  g.fromTo('.composition', {y:18, opacity:0}, {y:0, opacity:1, duration:0.6, delay:0.08, ease:'power2.out'});
  g.fromTo('.stage__viz', {y:16, opacity:0}, {y:0, opacity:1, duration:0.6, delay:0.14});
  g.fromTo('.stage__seq', {y:16, opacity:0}, {y:0, opacity:1, duration:0.6, delay:0.2});
  g.fromTo('.layer', {y:12, opacity:0}, {y:0, opacity:1, duration:0.5, stagger:0.06, delay:0.26});
  // topbar
  document.getElementById('topbar')?.classList.add('is-visible');
}

export function pulseElement(el, strength=1){
  if(!el) return;
  if(window.gsap){
    window.gsap.fromTo(el, {scale:1}, {scale:1+0.06*strength, duration:0.08, yoyo:true, repeat:1, ease:'power2.out'});
  }
}

export function showBanger(){
  const el=document.getElementById('banger');
  if(!el) return;
  el.classList.add('is-visible');
  if(window.gsap){
    window.gsap.fromTo(el, {y:24, opacity:0, scale:0.98}, {y:0, opacity:1, scale:1, duration:0.7, ease:'power3.out'});
    window.gsap.fromTo('.banger__title', {y:18, opacity:0}, {y:0, opacity:1, duration:0.6, delay:0.14});
    window.gsap.fromTo('.banger__stats span', {y:10, opacity:0}, {y:0, opacity:1, duration:0.5, stagger:0.07, delay:0.22});
  }
}
export function hideBanger(){
  const el=document.getElementById('banger');
  if(!el) return;
  el.classList.remove('is-visible');
}

export function toast(msg){
  const el=document.getElementById('toast');
  if(!el) return;
  el.textContent=msg;
  el.classList.add('is-visible');
  clearTimeout(el._t);
  el._t=setTimeout(()=>el.classList.remove('is-visible'), 2200);
}
