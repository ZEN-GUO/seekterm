import * as T from 'three';
import {GLTFLoader} from '/deepseek/assets/whale/source/vendor/loaders/GLTFLoader.js';
import {DRACOLoader} from '/deepseek/assets/whale/source/vendor/loaders/DRACOLoader.js';
const C=42,R=42,SX=2,SY=4,W=C*SX,H=R*SY,N=72,CC=60,CR=60,CW=CC*SX,CH=CR*SY;
const ramp=' .,:;=+*ox%#@', blocks=' ░▒▓█', colors=':░░▒▒▓▓█', alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const bayer=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]],dots=[[1,2,4,64],[8,16,32,128]];
try {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(CW,CH,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene();scene.add(new T.AmbientLight(0xffffff,2));const light=new T.DirectionalLight(0xffffff,2);light.position.set(2,4,5);scene.add(light);const fill=new T.DirectionalLight(0xa5c4ff,1);fill.position.set(-3,2,-3);scene.add(fill);
  const sample=document.createElement('canvas');sample.width=W;sample.height=H;const ctx=sample.getContext('2d',{willReadFrequently:true});
  const colorSample=document.createElement('canvas');colorSample.width=CW;colorSample.height=CH;const colorCtx=colorSample.getContext('2d',{willReadFrequently:true});
  const draco=new DRACOLoader();draco.setDecoderPath('/deepseek/assets/whale/source/vendor/draco/');const loader=new GLTFLoader();loader.setDRACOLoader(draco);const gltf=await loader.loadAsync('/deepseek/assets/whale/source/whale.glb');const model=gltf.scene;scene.add(model);
  const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());scene.remove(model);const pivot=new T.Group();scene.add(pivot);model.position.sub(center);pivot.add(model);
  const aspect=C*.60/R,height=Math.max(size.y*1.16,Math.hypot(size.x,size.z)*1.12/aspect),width=height*aspect;
  const camera=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,0.01,Math.max(size.length()*10,100));camera.position.set(0,0,Math.max(size.length()*3,5));camera.lookAt(0,0,0);
  function frame(angle){
    pivot.rotation.y=angle*Math.PI/180;renderer.render(scene,camera);ctx.clearRect(0,0,W,H);ctx.drawImage(renderer.domElement,0,0,W,H);const p=ctx.getImageData(0,0,W,H).data;
    const out={inverted:[],ansi:[],braille:[],color:[],rgb:[]};
    for(let row=6;row<R-6;row++){let a='',b='',c='',d='',rgb='';
      for(let col=0;col<C;col++){
        let sum=0,mask=0,count=0,sr=0,sg=0,sb=0;
        for(let dy=0;dy<SY;dy++)for(let dx=0;dx<SX;dx++){
          const x=col*SX+dx,y=row*SY+dy,i=(y*W+x)*4;if(p[i+3]<96)continue;
          let lum=(p[i]*.2126+p[i+1]*.7152+p[i+2]*.0722)/255;
          const darkness=Math.max(0,Math.min(1,(1-lum)*1.18));sum+=darkness;count++;sr+=p[i];sg+=p[i+1];sb+=p[i+2];
          if(darkness>(bayer[y%4][x%4]+.5)/16)mask|=dots[dx][dy];
        }
        if(count<2){a+=' ';b+=' ';c+=' ';d+=' ';rgb+='AA';continue;}
        const dark=sum/(SX*SY);a+=ramp[Math.min(ramp.length-1,Math.floor(dark*ramp.length))];b+=blocks[Math.min(blocks.length-1,Math.floor(dark*blocks.length))];c+=mask?String.fromCharCode(0x2800+mask):' ';
        const lum=1-(sum/count)/1.18;d+=colors[Math.min(colors.length-1,Math.floor(lum*colors.length))];
        const q=v=>Math.max(0,Math.min(15,Math.round((65+.82*v/count)/17)));const code=(q(sr)<<8)|(q(sg)<<4)|q(sb);rgb+=alphabet[code>>6]+alphabet[code&63];
      }
      out.inverted.push(a);out.ansi.push(b);out.braille.push(c);out.color.push(d);out.rgb.push(rgb);
    }
    // Color retains more source detail than the monochrome 42-column variants.
    colorCtx.clearRect(0,0,CW,CH);colorCtx.drawImage(renderer.domElement,0,0,CW,CH);const cp=colorCtx.getImageData(0,0,CW,CH).data;
    out.color=[];out.rgb=[];
    for(let row=9;row<CR-9;row++){let text='',codes='';
      for(let col=0;col<CC;col++){
        let count=0,sr=0,sg=0,sb=0;
        for(let dy=0;dy<SY;dy++)for(let dx=0;dx<SX;dx++){
          const i=((row*SY+dy)*CW+col*SX+dx)*4;if(cp[i+3]<96)continue;
          count++;sr+=cp[i];sg+=cp[i+1];sb+=cp[i+2];
        }
        if(count<2){text+=' ';codes+='AA';continue;}
        const lum=(sr*.2126+sg*.7152+sb*.0722)/(count*255);
        text+=colors[Math.min(colors.length-1,Math.floor(lum*colors.length))];
        const q=v=>Math.max(0,Math.min(15,Math.round((65+.82*v/count)/17)));
        const code=(q(sr)<<8)|(q(sg)<<4)|q(sb);codes+=alphabet[code>>6]+alphabet[code&63];
      }
      out.color.push(text);out.rgb.push(codes);
    }
    return Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.join('\n')]));
  }
  window.renderWhaleFrames=()=>Array.from({length:N},(_,i)=>frame(i*360/N));window.whaleReady=true;
} catch(e){console.error(e);window.whaleError=String(e)}
