/**
 * visualizer.js — Canvas audio-reactive visuals
 * Circular waveform + radial bars + particles, driven by AnalyserNode
 */
export class Visualizer {
  constructor(canvas, engine){
    this.canvas = canvas;
    this.engine = engine;
    this.ctx = canvas.getContext('2d');
    this.analyser = null;
    this.data = null;
    this.timeData = null;
    this.running = false;
    this.raf = 0;
    this.particles = [];
    this.energy = 0;
    this.stepEnergy = 0; // bump on trigger

    this.resize();
    window.addEventListener('resize', ()=>this.resize());

    // particles
    for(let i=0;i<64;i++){
      this.particles.push({
        a: Math.random()*Math.PI*2,
        r: 90 + Math.random()*140,
        s: 0.4 + Math.random()*1.2,
        sz: 1+Math.random()*2.2,
        hue: 8 + Math.random()*32
      });
    }
  }

  resize(){
    const dpr = Math.min(2, window.devicePixelRatio||1);
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.setTransform(dpr,0,0,dpr,0,0);
    this.w = rect.width;
    this.h = rect.height;
  }

  attachAnalyser(analyser){
    this.analyser = analyser;
    if(analyser){
      this.data = new Uint8Array(analyser.frequencyBinCount);
      this.timeData = new Uint8Array(analyser.fftSize);
    }
  }

  bump(strength=1){
    this.stepEnergy = Math.min(1, this.stepEnergy + 0.55*strength);
  }

  start(){
    if(this.running) return;
    this.running=true;
    const loop = ()=>{
      if(!this.running) return;
      this.draw();
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  }
  stop(){
    this.running=false;
    cancelAnimationFrame(this.raf);
  }

  draw(){
    const ctx=this.ctx, w=this.w, h=this.h;
    const cx=w/2, cy=h/2 - 6;
    ctx.clearRect(0,0,w,h);

    // background subtle grid
    ctx.save();
    ctx.globalAlpha=0.06;
    ctx.strokeStyle='#FFFFFF';
    ctx.lineWidth=1;
    for(let x=0;x<w;x+=32){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,h); ctx.stroke(); }
    for(let y=0;y<h;y+=32){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke(); }
    ctx.restore();

    let bass=0, mids=0, level=0;
    if(this.analyser && this.data){
      this.analyser.getByteFrequencyData(this.data);
      this.analyser.getByteTimeDomainData(this.timeData);
      // compute bands
      let sum=0;
      for(let i=0;i<this.data.length;i++) sum+=this.data[i];
      level=sum/this.data.length/255;
      // bass 0-10%, mids
      let b=0; for(let i=0;i<Math.floor(this.data.length*0.08);i++) b+=this.data[i];
      bass=b/(this.data.length*0.08)/255;
      let m=0; for(let i=Math.floor(this.data.length*0.08); i<Math.floor(this.data.length*0.35); i++) m+=this.data[i];
      mids=m/(this.data.length*0.27)/255;
    } else {
      // idle animation
      const t=Date.now()*0.001;
      bass=0.15+Math.sin(t*1.2)*0.08;
      level=0.18;
    }

    // decay stepEnergy
    this.stepEnergy *= 0.92;
    this.energy = this.energy*0.86 + level*0.14 + this.stepEnergy*0.12;

    const intensity = Math.min(1, this.energy*1.25 + bass*0.35);

    // outer glow
    const glowR = 86 + intensity*28 + this.stepEnergy*22;
    const grad = ctx.createRadialGradient(cx,cy, glowR*0.5, cx,cy, glowR*1.8);
    grad.addColorStop(0, `hsla(12,100%,58%,${0.18+intensity*0.12})`);
    grad.addColorStop(1, 'hsla(12,100%,58%,0)');
    ctx.fillStyle=grad;
    ctx.beginPath(); ctx.arc(cx,cy, glowR*1.8,0,Math.PI*2); ctx.fill();

    // particles orbit
    for(const p of this.particles){
      p.a += 0.002 * p.s * (1+intensity*1.2);
      const rr = p.r + Math.sin(Date.now()*0.001*p.s + p.a)*8*intensity;
      const x = cx + Math.cos(p.a)*rr;
      const y = cy + Math.sin(p.a)*rr*0.72;
      ctx.globalAlpha = 0.16 + intensity*0.35;
      ctx.fillStyle = `hsl(${p.hue} 100% 60%)`;
      ctx.beginPath(); ctx.arc(x,y, p.sz + intensity*1.6, 0, Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha=1;

    // circular bars
    if(this.data){
      const N=96;
      const radius= 78;
      ctx.save();
      ctx.translate(cx,cy);
      for(let i=0;i<N;i++){
        const idx = Math.floor(i/N * this.data.length * 0.55);
        const v = this.data[idx]/255;
        const ang = (i/N)*Math.PI*2 - Math.PI/2;
        const len = 10 + v* (44 + intensity*28);
        const inner = radius + (v>0.6? this.stepEnergy*6:0);
        const outer = inner + len;
        ctx.strokeStyle = `hsla(${8+v*28} 100% ${62+v*18}% / ${0.55+v*0.45})`;
        ctx.lineWidth = 2.1;
        ctx.lineCap='round';
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang)*inner, Math.sin(ang)*inner);
        ctx.lineTo(Math.cos(ang)*outer, Math.sin(ang)*outer);
        ctx.stroke();
      }
      ctx.restore();
    }

    // inner ring waveform
    ctx.save();
    ctx.translate(cx,cy);
    ctx.lineWidth=2;
    ctx.strokeStyle='rgba(255,255,255,0.92)';
    ctx.shadowColor='rgba(255,59,48,0.5)'; ctx.shadowBlur=12;
    ctx.beginPath();
    const R= 92 + this.stepEnergy*10;
    if(this.timeData){
      for(let i=0;i<256;i++){
        const t = i/256 * Math.PI*2;
        const v = (this.timeData[i]-128)/128; // -1..1
        const rr = R + v*14* (0.7+intensity*0.6);
        const x=Math.cos(t)*rr, y=Math.sin(t)*rr*0.92;
        if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0,0,R,0,Math.PI*2); ctx.stroke();
    }
    // second thin ring
    ctx.shadowBlur=0;
    ctx.strokeStyle='rgba(255,255,255,0.14)';
    ctx.lineWidth=1;
    ctx.beginPath(); ctx.arc(0,0, R+18,0,Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0,0, R+28,0,Math.PI*2); ctx.stroke();
    ctx.restore();

    // bottom spectrum line
    if(this.data){
      const y0 = h - 18;
      ctx.strokeStyle='rgba(255,255,255,0.16)';
      ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(18,y0); ctx.lineTo(w-18,y0); ctx.stroke();
      // filled spectrum
      ctx.fillStyle='rgba(255,59,48,0.9)';
      const barW = (w-36)/64;
      for(let i=0;i<64;i++){
        const idx=Math.floor(i/64* this.data.length*0.6);
        const v=this.data[idx]/255;
        const bh= 12 + v*42;
        const x=18 + i*barW;
        ctx.globalAlpha=0.92;
        ctx.fillRect(x, y0 - bh, barW-2, bh);
      }
      ctx.globalAlpha=1;
    }

    // vignette
    const vig = ctx.createRadialGradient(cx,cy, Math.max(w,h)*0.35, cx,cy, Math.max(w,h)*0.75);
    vig.addColorStop(0,'transparent');
    vig.addColorStop(1,'rgba(0,0,0,0.42)');
    ctx.fillStyle=vig;
    ctx.fillRect(0,0,w,h);
  }
}
