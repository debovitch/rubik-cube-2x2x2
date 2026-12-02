import {add,dot,mul,rotate} from './geometry.js';
import {roundPath,tint} from './canvas.js';
import {polygonCenter} from './polyhedral-puzzle.js';

function initialYaw(puzzle){
  if(puzzle.shape.faceTurns)return puzzle.size===2?-.40:.43;
  return puzzle.size===2?-.68:.72;
}
const light=[-.32,.78,.48];

function render(canvas,puzzle,state,yaw,pitch,{labels=false,motion=null,lift=0}={}){
  const {shape}=puzzle;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w || !h)return [];
  const dpr=Math.min(window.devicePixelRatio||1,3);
  if(canvas.width!==Math.round(w*dpr) || canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
  }
  const ctx=canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,w,h);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const right=[cy,0,-sy],up=[-sy*sp,cp,-cy*sp],eye=[sy*cp,sp,cy*cp];
  const [fitWidth,fitHeight]=shape.previewFit??[.4,.4];
  const previewScale=Math.min(w*fitWidth,h*fitHeight);
  const scale=labels?Math.min(w*.43,h*.42):previewScale;
  const project=p=>[w/2+scale*dot(p,right),h*shape.centerY+scale*(shape.verticalOffset-lift-dot(p,up))];
  const hits=[];
  const sides=[[],[]];
  const axis=motion?.direction;
  const transform=p=>rotate(p,axis,motion.angle);
  for(const [i,tile] of puzzle.tiles.entries()){
    const moving=motion?.moving.has(i);
    const normal=shape.faces[tile.face].normal;
    const n=moving?transform(normal):normal;
    if(dot(n,eye)<=0)continue;
    const points=tile.points.map(p=>project(moving?transform(p):p));
    sides[moving?1:0].push({i,n,points});
  }
  const cut=motion?.cut;
  // Draw the far side of the turning layer first.
  const order=motion && dot(eye,axis)<0?[1,0]:[0,1];
  for(const half of order){
    if(cut && (half?-1:1)*dot(eye,axis)>0){
      const section=cut.map(p=>project(half?transform(p):p));
      ctx.fillStyle='#35323d'; ctx.fill(roundPath(section,0));
    }
    for(const {i,n,points} of sides[half]){
      const center=polygonCenter(points);
      const shell=roundPath(points,.014);
      ctx.fillStyle='#2c2b35'; ctx.strokeStyle='#2c2b35'; ctx.lineWidth=Math.max(.65,scale*.008);
      ctx.lineJoin='round'; ctx.fill(shell); ctx.stroke(shell);
      const inset=points.map(p=>add(mul(p,.942),mul(center,.058)));
      const sticker=roundPath(inset,.085);
      const color=shape.faces[state[i]].color,k=.94+.10*dot(n,light);
      const ys=inset.map(p=>p[1]);
      const fill=ctx.createLinearGradient(0,Math.min(...ys),0,Math.max(...ys)+.1);
      fill.addColorStop(0,tint(color,k*1.08)); fill.addColorStop(1,tint(color,k));
      ctx.fillStyle=fill; ctx.fill(sticker);
      ctx.strokeStyle='rgba(255,255,255,.32)'; ctx.lineWidth=.65; ctx.stroke(sticker);
      const control=puzzle.tiles[i].control;
      if(control>=0)hits.push({key:shape.axes[control].key,path:shell});
    }
  }
  if(labels){
    for(const v of shape.axes){
      if(!v.visibleFaces.some(i=>dot(shape.faces[i].normal,eye)>0))continue;
      const [x,y]=project(v.point);
      const dx=x-w/2,dy=y-project([0,0,0])[1],length=Math.hypot(dx,dy)||1;
      const offset=shape.faceTurns?0:14;
      const bx=x+dx/length*offset,by=y+dy/length*offset;
      const badge=new Path2D(); badge.arc(bx,by,11,0,Math.PI*2);
      ctx.fillStyle='#fffdf8'; ctx.fill(badge); ctx.lineWidth=1; ctx.strokeStyle='#b8adbd'; ctx.stroke(badge);
      ctx.fillStyle='#493d56'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.font='600 12px monospace'; ctx.fillText(v.key,bx,by);
      const target=new Path2D(); target.arc(bx,by,17,0,Math.PI*2);
      hits.push({key:v.key,path:target});
    }
  }
  return hits;
}

export function previewPolyhedron(canvas,puzzle){
  const state=puzzle.fresh(),yaw=initialYaw(puzzle),pitch=puzzle.shape.pitch;
  const card=canvas.closest('.model-card');
  const motion=matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
  let progress=0,frame;
  function draw(){
    const radians=progress*Math.PI/180;
    render(canvas,puzzle,state,yaw+5*radians,pitch+3*radians,{lift:.035*progress});
  }
  function tilt(target){
    cancelAnimationFrame(frame);
    if(!motion.matches){progress=0;draw();return;}
    if(progress===target)return;
    const from=progress,start=performance.now(),duration=300*Math.abs(target-from);
    function tick(now){
      const t=Math.max(0,Math.min(1,(now-start)/duration));
      progress=from+(target-from)*t*t*(3-2*t);
      if(t===1)progress=target;
      draw();
      if(t<1)frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  card.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch' && motion.matches)tilt(1);});
  card.addEventListener('pointerleave',()=>{if(motion.matches)tilt(0);});
  motion.addEventListener('change',()=>tilt(Number(motion.matches && card.matches(':hover'))));
  new ResizeObserver(draw).observe(canvas);
  if(motion.matches && card.matches(':hover'))tilt(1);
}

export class PolyhedronView{
  constructor(canvas,puzzle,onTurn){
    this.canvas=canvas; this.puzzle=puzzle; this.onTurn=onTurn;
    this.state=puzzle.fresh(); this.center();
    new ResizeObserver(()=>this.draw()).observe(canvas);
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0)return;
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,orbit:false};
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
      const g=this.drag;
      if(g?.id!==e.pointerId)return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(!g.orbit && Math.hypot(dx,dy)<6)return;
      g.orbit=true; g.x=e.clientX; g.y=e.clientY; this.orbit(dx*.01,dy*.01);
    });
    canvas.addEventListener('pointerup',e=>{
      const drag=this.drag;
      if(drag?.id!==e.pointerId)return;
      this.drag=null;
      if(drag.orbit || this.orbitOnly || this.animation || Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)return;
      const box=canvas.getBoundingClientRect(),ctx=canvas.getContext('2d');
      ctx.save(); ctx.resetTransform();
      const hit=this.hits.findLast(({path})=>ctx.isPointInPath(path,e.clientX-box.left,e.clientY-box.top));
      ctx.restore();
      if(hit)this.onTurn(hit.key);
    });
    canvas.addEventListener('lostpointercapture',()=>{this.drag=null;});
    canvas.addEventListener('pointercancel',()=>{this.drag=null;});
  }
  center(){this.yaw=initialYaw(this.puzzle); this.pitch=this.puzzle.shape.pitch; this.draw();}
  orbit(dx,dy){
    this.yaw-=dx; this.pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,this.pitch+dy)); this.draw();
  }
  show(state,before,move,duration=230){
    this.animation?.finish();
    this.animation=null; this.state=state;
    if(!before || matchMedia('(prefers-reduced-motion: reduce)').matches){
      this.draw(); return Promise.resolve();
    }
    return new Promise(finish=>{
      this.animation={...this.puzzle.moves.get(move).pose,inverse:move.endsWith("'"),before,finish,start:performance.now(),duration}; this.draw();
    });
  }
  draw(){
    cancelAnimationFrame(this.frame);
    const a=this.animation;
    let state=this.state,motion=null;
    if(a){
      const t=Math.min(1,(performance.now()-a.start)/a.duration);
      if(t===1){this.animation=null; a.finish();}
      else{
        state=a.before; motion={...a,angle:(a.inverse?1:-1)*this.puzzle.shape.turnAngle*t*t*(3-2*t)};
        this.frame=requestAnimationFrame(()=>this.draw());
      }
    }
    this.hits=render(this.canvas,this.puzzle,state,this.yaw,this.pitch,{labels:true,motion});
  }
}
