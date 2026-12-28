import * as T from 'three';
import {buildWhaleRig} from './art-models/ventus-whale.js';

const N = 72, alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const blocks = ' ░▒▓█', colors = ':░░▒▒▓▓█';
try {
  const renderer = new T.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true});
  renderer.setPixelRatio(1); renderer.setSize(120, 240, false);
  renderer.setClearColor(0, 0); renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.add(new T.AmbientLight(0xffffff, 2));
  const light = new T.DirectionalLight(0xffffff, 2); light.position.set(2, 4, 5); scene.add(light);
  const fill = new T.DirectionalLight(0xa5c4ff, 1); fill.position.set(-3, 2, -3); scene.add(fill);
  const sample = document.createElement('canvas');
  const ctx = sample.getContext('2d', {willReadFrequently:true});
  function createSubject(name) {
    if (name !== 'logo') throw new Error('Unsupported art subject: ' + name);
    const model = buildWhaleRig().model;
    const bounds = new T.Box3().setFromObject(model), size = bounds.getSize(new T.Vector3());
    const center = bounds.getCenter(new T.Vector3()), pivot = new T.Group();
    model.position.sub(center); pivot.add(model); scene.add(pivot);
    // Retain the existing animation's generous blank rows and fixed panel footprint.
    const aspect = .6, height = Math.max(size.y * 1.55, Math.hypot(size.x, size.z) * 1.32 / aspect);
    const camera = new T.OrthographicCamera(-height*aspect/2, height*aspect/2, height/2, -height/2, .01, 100);
    camera.position.set(0, 0, 20); camera.lookAt(0, 0, 0);
    return {pivot, camera, height};
  }
  function pixels(w, h) {
    sample.width = w; sample.height = h; ctx.clearRect(0,0,w,h);
    ctx.drawImage(renderer.domElement,0,0,w,h);
    return ctx.getImageData(0,0,w,h).data;
  }
  function sampleCells(p, cols, rows, first, last, color) {
    const texts=[], rgbs=[];
    for (let row=first; row<last; row++) {
      let text='', codes='';
      for (let col=0; col<cols; col++) {
        let count=0, r=0, g=0, b=0;
        for(let y=0;y<4;y++) for(let x=0;x<2;x++) {
          const i=((row*4+y)*cols*2+col*2+x)*4;
          if(p[i+3]<96) continue;
          count++; r+=p[i]; g+=p[i+1]; b+=p[i+2];
        }
        if(count<2){text+=' '; if(color) codes+='AA'; continue;}
        const lum=(r*.2126+g*.7152+b*.0722)/(count*255);
        if(color) {
          text+=colors[Math.min(colors.length-1, Math.floor(lum*colors.length))];
          const q=v=>Math.max(0,Math.min(15,Math.round(v/count/17)));
          const code=(q(r)<<8)|(q(g)<<4)|q(b); codes+=alphabet[code>>6]+alphabet[code&63];
        } else {
          // Dark accents remain distinct, while white surfaces remain visible.
          const coverage=count/8;
          const saturation=(Math.max(r,g,b)-Math.min(r,g,b))/Math.max(1,Math.max(r,g,b));
          const value=(.25+.75*lum)*(1-.65*saturation)*coverage;
          text+=blocks[Math.max(1,Math.min(4,Math.floor(value*5)))];
        }
      }
      texts.push(text); if(color) rgbs.push(codes);
    }
    return {text:texts.join('\n'), rgb:rgbs.join('\n')};
  }
  window.renderArtFrames = (name) => {
    const {pivot,camera}=createSubject(name), frames=[];
    for(let i=0;i<N;i++) {
      pivot.rotation.y=i*2*Math.PI/N;
      renderer.render(scene,camera);
      const mono=sampleCells(pixels(84,168),42,42,6,36,false);
      const color=sampleCells(pixels(120,240),60,60,9,51,true);
      frames.push({ansi:mono.text,color:color.text,rgb:color.rgb});
    }
    scene.remove(pivot);
    return {version:1,cols:42,rows:30,colorCols:60,colorRows:42,frames};
  };
  let bobSubject;
  window.renderArtBobAngle = (name, index) => {
    bobSubject ||= createSubject(name);
    const {pivot, camera, height}=bobSubject;
    pivot.rotation.y=index*2*Math.PI/N;
    const frames=[-.65,-.325,.325,.65].map(offset=>{
      pivot.position.y=offset*height/60;
      renderer.render(scene,camera);
      const mono=sampleCells(pixels(84,168),42,42,6,36,false);
      const color=sampleCells(pixels(120,240),60,60,9,51,true);
      return {ansi:mono.text,color:color.text,rgb:color.rgb};
    });
    return frames;
  };
  window.artReady=true;
} catch(e) { console.error(e); window.artError=String(e); }
