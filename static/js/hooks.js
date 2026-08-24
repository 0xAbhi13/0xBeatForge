/**
 * hooks.js — curated hook presets for 0xBeatForge
 * Each preset is a 16-step melodic/rhythmic idea you can drop in one click.
 * Layers: lead, arp, pad, pluck, vocal  + drums/bass/synth for context.
 */
export const HOOK_PRESETS = [
  {
    id:'neon',
    name:'NEON HOOK',
    bpm:126,
    tag:'BRIGHT · LEAD + ARP',
    color:'#FF4D6A',
    desc:'Sunset drive — lead sings, arp rolls.',
    layers:['kick','bass','lead','arp'],
    patterns:{
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
      bass:  [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,1,0,0],
      lead:  [0,0,1,0, 0,0,0,1, 0,1,0,0, 0,0,1,0],
      arp:   [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,1,0,1],
      pad:   [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    }
  },
  {
    id:'afterglow',
    name:'AFTERGLOW',
    bpm:118,
    tag:'WARM · PAD + PLUCK',
    color:'#A78BFA',
    desc:'Hazy chords — pad swells, pluck answers.',
    layers:['kick','snare','hihat','pad','pluck','bass'],
    patterns:{
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
      hihat: [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
      pad:   [1,0,0,0, 0,1,0,0, 1,0,0,0, 0,1,0,0],
      pluck: [0,0,0,1, 0,0,1,0, 0,1,0,0, 1,0,0,0],
      bass:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,1],
    }
  },
  {
    id:'vocal-chop',
    name:'VOCAL CHOP HOOK',
    bpm:122,
    tag:'CHOP · VOCAL LEAD',
    color:'#00D4FF',
    desc:'Stuttered voice — instant earworm.',
    layers:['kick','clap','vocal','bass','lead'],
    patterns:{
      kick:  [1,0,0,1, 0,0,1,0, 1,0,0,0, 1,0,0,0],
      clap:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,0],
      vocal: [1,0,0,1, 0,1,0,0, 1,0,1,0, 0,1,0,1],
      bass:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 0,1,0,0],
      lead:  [0,0,0,0, 0,0,1,0, 0,0,0,0, 1,0,0,0],
    }
  },
  {
    id:'night-drive',
    name:'NIGHT DRIVE',
    bpm:120,
    tag:'DARK · LEAD + PAD',
    color:'#FFB800',
    desc:'Midnight highway — lead + pad tension.',
    layers:['kick','snare','bass','lead','pad','fx'],
    patterns:{
      kick:  [1,0,0,0, 1,0,0,1, 1,0,0,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,0],
      bass:  [1,1,0,0, 0,0,1,0, 1,0,0,1, 0,0,0,0],
      lead:  [0,0,1,0, 0,0,0,0, 1,0,0,1, 0,0,1,0],
      pad:   [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
      fx:    [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,1],
    }
  },
  {
    id:'sugar-rush',
    name:'SUGAR RUSH ARP',
    bpm:132,
    tag:'FAST · ARP + PLUCK',
    color:'#00FFC2',
    desc:'Hyper arp — pluck doubles it.',
    layers:['kick','hihat','arp','pluck','bass'],
    patterns:{
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
      hihat: [0,0,1,1, 0,0,1,1, 0,0,1,1, 0,0,1,1],
      arp:   [1,1,0,1, 1,0,1,1, 0,1,1,0, 1,1,0,1],
      pluck: [0,0,1,0, 0,1,0,0, 0,0,1,0, 0,1,0,0],
      bass:  [1,0,0,0, 0,1,0,0, 1,0,0,0, 0,0,1,0],
    }
  },
  {
    id:'dream-loop',
    name:'DREAM LOOP',
    bpm:100,
    tag:'LO-FI · PAD + VOCAL',
    color:'#A78BFA',
    desc:'Slow burn — vocal + pad float.',
    layers:['kick','snare','pad','vocal','plucks','bass'],
    patterns:{
      kick:  [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
      pad:   [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
      vocal: [0,1,0,0, 0,0,1,0, 0,1,0,0, 0,0,0,1],
      pluck: [0,0,1,0, 0,0,0,0, 1,0,0,0, 0,0,1,0],
      bass:  [1,0,0,1, 0,0,0,0, 1,0,0,1, 0,0,0,0],
    }
  },
  {
    id:'euphoria',
    name:'EUPHORIA LEAD',
    bpm:128,
    tag:'ANTHEM · LEAD + ARP + PAD',
    color:'#FF4D6A',
    desc:'Big room — everything together.',
    layers:['kick','snare','hihat','bass','lead','arp','pad'],
    patterns:{
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      hihat: [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1],
      bass:  [1,0,0,1, 0,0,1,0, 1,0,0,0, 0,1,0,0],
      lead:  [0,0,1,0, 0,1,0,0, 0,0,1,0, 0,1,0,0],
      arp:   [1,0,1,0, 0,1,0,1, 1,0,1,0, 0,1,0,1],
      pad:   [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    }
  },
  {
    id:'midnight-pluck',
    name:'MIDNIGHT PLUCK',
    bpm:110,
    tag:'MINIMAL · PLUCK + VOCAL',
    color:'#FFB800',
    desc:'Sparse pluck answers vocal.',
    layers:['kick','hihat','pluck','vocal','bass'],
    patterns:{
      kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,1],
      hihat: [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
      pluck: [1,0,0,0, 0,1,0,0, 1,0,0,0, 0,0,1,0],
      vocal: [0,0,0,1, 0,0,0,1, 0,1,0,0, 0,0,0,1],
      bass:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0],
    }
  },
];

export const HOOK_RANDOM_TIPS = [
  'Tip: Layer NEON + AFTERGLOW for a verse → chorus.',
  'Tip: Mute ARP, keep LEAD for a breakdown.',
  'Tip: Slow a 132 BPM hook to 100 for lo-fi.',
];

export function applyHook(engine, preset){
  engine.setBPM(preset.bpm);
  // reset all patterns? keep but overlay preset patterns
  for(const [id, pat] of Object.entries(preset.patterns)){
    engine.setPattern(id, pat);
  }
  // activate its layers, keep drums if already active — just ensure preset layers on
  for(const lid of preset.layers) engine.activateLayer(lid);
  // also ensure volumes sane
  for(const lid of preset.layers) if(engine.volumes[lid]===undefined) engine.volumes[lid]=0.82;
}
