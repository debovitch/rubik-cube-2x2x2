import {faces,fresh,belongsAt,cornerTwistAtHome,add,mul,dot,cross,rotate} from './cube.js';

const all=Object.entries(faces), X=[1,0,0], Y=[0,1,0];
const norm=v=>mul(v,1/Math.hypot(...v));
const tint=(hex,k)=>{const s=parseInt(hex.slice(1),16); return 'rgb('+[s>>16,(s>>8)&255,s&255].map(n=>Math.min(255,Math.round(n*k))).join(',')+')';};
const axes=[X,Y,[0,0,1]], light=norm([-.22,.91,.36]);
function plasticFill(kind,lit){
  const gray=Math.round((kind==='edge'?40:31)+lit*15);
  return 'rgb('+[gray,gray,gray+5].join(',')+')';
}
function roundPath(points,fraction){
  const path=new Path2D(),between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  points.forEach((p,i)=>{
    const prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length];
    const a=between(p,prev,fraction),b=between(p,next,fraction);
    if(i===0)path.moveTo(...a);else path.lineTo(...a);
    path.quadraticCurveTo(...p,...b);
  });
  path.closePath();return path;
}
const h=.494,edge=.443;
function makeShell(){
  const shapes=[];
  for(const [, {n}] of all){
    const u=n[1]===0?Y:X, v=cross(n,u);
    const square=(depth,half)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>add(mul(n,depth),add(mul(u,i*half),mul(v,j*half))));
    shapes.push({n,vertices:square(h,edge),kind:'base',decal:square(h+.001,.428)});
  }
  for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){
    const k=3-i-j;
    for(const a of [-1,1])for(const b of [-1,1]){
      const n=add(mul(axes[i],a),mul(axes[j],b));
      const pt=(side,end)=>add(add(mul(axes[i],a*(side?h:edge)),mul(axes[j],b*(side?edge:h))),mul(axes[k],end*edge));
      shapes.push({n:norm(n),vertices:[pt(0,-1),pt(1,-1),pt(1,1),pt(0,1)],kind:'edge'});
    }
  }
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
    const n=[x,y,z];shapes.push({n:norm(n),kind:'edge',vertices:axes.map((_,i)=>n.map((f,j)=>f*(i===j?h:edge)))});
  }
  return shapes;
}
const shell=makeShell();
const markerFaces=all.map(([,face])=>{
  const {n,color}=face,u=n[1]===0?Y:X,v=cross(n,u);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>mul(add(n,add(mul(u,a),mul(v,b))),.1548));
  return {n,corners,fill:tint(color,.96+Math.max(0,dot(n,light))*.07)};
});
const gold={colors:['#dcaa48','#ffe5a0','#cc912e'],edge:'#866127'};
const silver={colors:['#acb6c2','#f4f6f8','#94a0ae'],edge:'#596473'};
function twistArrow(center,axis,sign){
  const vertical=[0,center[1],0];
  const u=norm(add(vertical,mul(axis,-dot(axis,vertical)))),v=cross(axis,u);
  const tip=2*Math.PI/3,base=tip-.52,radius=.32;
  const point=(angle,r)=>add(center,add(mul(u,r*Math.cos(angle)),mul(v,r*Math.sin(angle)*sign)));
  const outer=[],inner=[];
  for(let i=0;i<=18;i++){
    const angle=base*i/18;
    outer.push(point(angle,radius+.023));inner.push(point(angle,radius-.023));
  }
  return [...outer,point(base,radius+.077),point(tip,radius),point(base,radius-.077),...inner.reverse()];
}
const cornerMarkers=fresh().map(({p})=>{
  const axis=norm(p);
  return {center:p,axis,arrows:{1:twistArrow(p,axis,1),[-1]:twistArrow(p,axis,-1)},
    faces:markerFaces.map(({n,fill,corners})=>{
      const exterior=dot(n,p)===1;
      return {n,exterior,fill:exterior?fill:plasticFill('base',dot(n,light)),
        corners:corners.map(point=>add(p,point))};
    })
  };
});
function bounds(points){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  return {left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
}
// Keep the half-space opposite a hidden layer, including the cutting plane.
function clipLayer(points,n,crossings,offset=0){
  if(!points.length)return points;
  const result=[];
  let prev=points.at(-1),prevD=dot(prev,n)-offset;
  for(const p of points){
    const d=dot(p,n)-offset;
    if((d>0)!==(prevD>0)){
      const intersection=add(prev,mul(add(p,mul(prev,-1)),prevD/(prevD-d)));
      result.push(intersection);
      crossings?.push(intersection);
    }
    if(d<=0)result.push(p);
    prev=p;prevD=d;
  }
  return result;
}
function cutMovingPiece(polygons,cuts){
  for(const n of cuts){
    const crossings=[],kept=[];
    for(const polygon of polygons){
      const vertices=clipLayer(polygon.vertices,n,crossings);
      if(vertices.length<3)continue;
      kept.push({...polygon,vertices,decal:polygon.decal && clipLayer(polygon.decal,n)});
    }
    if(crossings.length>=3){
      const center=mul(crossings.reduce(add),1/crossings.length);
      const u=n[1]===0?Y:X,v=cross(n,u);
      const angle=p=>Math.atan2(dot(p,v)-dot(center,v),dot(p,u)-dot(center,u));
      crossings.sort((a,b)=>angle(a)-angle(b));
      kept.push({n,vertices:crossings,kind:'base'});
    }
    polygons=kept;
  }
  return polygons;
}
const initialView={yaw:-Math.PI/4,pitch:Math.atan(1/Math.sqrt(2))};
const cameraDistance=11;
// The whole camera orbit fits inside the room, including at the poles.
const roomHalfSize=cameraDistance+5;
const nearLimit=cameraDistance-.5;
const roomSurfaces=all.map(([,face])=>{
  const n=face.n,u=n[1]===0?Y:X,v=cross(n,u);
  const center=mul(n,roomHalfSize);
  const point=(x,y)=>add(center,add(mul(u,x),mul(v,y)));
  const r=roomHalfSize;
  const corners=[point(-r,-r),point(r,-r),point(r,r),point(-r,r)];
  const grid=[];
  for(let i=-r+2;i<r;i+=2){
    grid.push([point(-r,i),point(r,i)],[point(i,-r),point(i,r)]);
  }
  return {corners,grid,color:face.color,floor:face===faces.D};
});
function nearIntersection(a,b,za,zb){
  return add(a,mul(add(b,mul(a,-1)),(nearLimit-za)/(zb-za)));
}
function clipNear(points,eye){
  const result=[];
  let prev=points.at(-1),prevZ=dot(prev,eye);
  for(const point of points){
    const z=dot(point,eye);
    if((prevZ<nearLimit)!==(z<nearLimit))result.push(nearIntersection(prev,point,prevZ,z));
    if(z<nearLimit)result.push(point);
    prev=point;prevZ=z;
  }
  return result;
}
const quarterTurn=Math.PI/2;
const horizontalFaces=['F','R','B','L'];
const horizontalFrames=horizontalFaces.map((front,i)=>({
  F:front,R:horizontalFaces[(i+1)%4],B:horizontalFaces[(i+2)%4],L:horizontalFaces[(i+3)%4],U:'U',D:'D'
}));
const initialFrame=horizontalFrames[0];
// A half turn about the R–L axis preserves handedness and exchanges U/D and F/B.
const flippedFace={U:'D',D:'U',F:'B',B:'F',R:'R',L:'L'};
const flippedFrames=horizontalFrames.map(frame=>Object.fromEntries(
  Object.entries(frame).map(([key,face])=>[key,flippedFace[face]])
));
function observerFrame(yaw,current){
  // Give exact diagonal views the same clockwise tie-break in every quadrant.
  // A one-degree dead band avoids flicker during slow drags along a boundary.
  const heading=yaw+2*Math.PI/180;
  const currentYaw=horizontalFaces.indexOf(current.F)*quarterTurn;
  if(Math.cos(heading-currentYaw)>=Math.cos(quarterTurn/2+Math.PI/180))return current;
  const quadrant=Math.round(heading/quarterTurn);
  return horizontalFrames[(quadrant%4+4)%4];
}
export class CubeView{
  constructor(canvas,onTurn,onFrameChange,flipped=false){
    this.flipped=flipped;this.flipAngle=flipped?Math.PI:0;
    this.headingFrame=initialFrame;
    this.onFrameChange=onFrameChange;this.controlFrame=flipped?flippedFrames[0]:initialFrame;
    this.hiddenFaces=new Set();
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.onTurn=onTurn;this.yaw=initialView.yaw;this.pitch=initialView.pitch;this.pick=[];this.state=[];this.animation=null;
    this.basis();
    this.observer=new ResizeObserver(()=>this.draw());this.observer.observe(canvas);
    canvas.addEventListener('pointerdown',e=>this.down(e));
    canvas.addEventListener('pointermove',e=>this.move(e));canvas.addEventListener('pointerup',e=>this.up(e));
    canvas.addEventListener('pointercancel',e=>this.endDrag(e.pointerId));
    canvas.addEventListener('lostpointercapture',e=>this.endDrag(e.pointerId));
    canvas.addEventListener('contextmenu',e=>{if(this.drag?.marker || this.drag?.piece)e.preventDefault();});
    this.cancelHold=()=>{if(this.drag)this.endDrag(this.drag.id);};
  }
  show(state,before,move,duration=205){
    const animate=before && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    return this.showSteps(animate?[{before,move}]:[],state,duration);
  }
  showSteps(steps,state,duration,{elapsed=0,travel=1,reduced=false,onStep}={}){
    cancelAnimationFrame(this.frame);
    this.animation?.complete();
    this.animation=null;
    this.state=state;
    if(!steps.length || elapsed>=duration){
      this.draw();
      return Promise.resolve();
    }
    // One clock for the whole movement avoids accumulating a frame of delay at each turn.
    const slot=duration/steps.length;
    return new Promise(complete=>{
      this.animation={steps,duration,slot,travel,reduced,onStep,index:-1,start:performance.now()-elapsed,complete};
      this.draw();
    });
  }
  center(){
    this.yaw=initialView.yaw;this.pitch=initialView.pitch;
    this.headingFrame=initialFrame;
    this.basis();
    this.draw();
  }
  setFlipped(flipped,animate=true){
    if(this.drag)this.endDrag(this.drag.id);
    this.flipped=flipped;
    const to=flipped?Math.PI:0;
    if(animate && !matchMedia('(prefers-reduced-motion: reduce)').matches && this.flipAngle!==to){
      this.flipMotion={from:this.flipAngle,to,start:performance.now()};
    }else{
      this.flipMotion=null;this.flipAngle=to;
    }
    this.basis();this.draw();
  }
  orbit(x,y){
    this.yaw-=x;
    this.pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,this.pitch+y));
    this.basis();this.draw();
  }
  basis(){
    const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);
    const toCube=v=>{
      if(this.flipAngle===0)return v;
      if(this.flipAngle===Math.PI)return [v[0],-v[1],-v[2]];
      return rotate(v,X,-this.flipAngle);
    };
    this.right=toCube([cy,0,-sy]);this.upVector=toCube([-sy*sp,cp,-cy*sp]);this.eye=toCube([sy*cp,sp,cy*cp]);
    this.headingFrame=observerFrame(this.yaw,this.headingFrame);
    const frame=this.flipped?flippedFrames[horizontalFaces.indexOf(this.headingFrame.F)]:this.headingFrame;
    if(frame!==this.controlFrame){
      this.controlFrame=frame;
      this.onFrameChange?.(frame);
    }
  }
  project(p){const factor=this.scale*cameraDistance/(cameraDistance-dot(p,this.eye));return [this.width/2+factor*dot(p,this.right),this.height*.482-factor*dot(p,this.upVector)];}
  drawRoom(ctx){
    for(const {corners,grid,color,floor} of roomSurfaces){
      const polygon=clipNear(corners,this.eye);
      if(polygon.length<3)continue;
      const screen=polygon.map(p=>this.project(p));
      if(screen.every(([x])=>x<0)||screen.every(([x])=>x>this.width)||
         screen.every(([,y])=>y<0)||screen.every(([,y])=>y>this.height))continue;

      const outline=new Path2D();
      outline.moveTo(...screen[0]);
      for(let i=1;i<screen.length;i++)outline.lineTo(...screen[i]);
      outline.closePath();
      const gradient=ctx.createLinearGradient(0,0,0,this.height);
      gradient.addColorStop(0,tint(color,floor?.89:1.08));
      gradient.addColorStop(1,tint(color,floor?1.02:.89));
      ctx.fillStyle=gradient;ctx.fill(outline);
      // Cover subpixel gaps where two separately rasterized walls meet.
      ctx.strokeStyle=gradient;ctx.lineWidth=1;ctx.stroke(outline);

      const lines=new Path2D();
      for(const [a,b] of grid){
        const za=dot(a,this.eye),zb=dot(b,this.eye);
        if(za>=nearLimit && zb>=nearLimit)continue;
        const start=za>=nearLimit?nearIntersection(a,b,za,zb):a;
        const end=zb>=nearLimit?nearIntersection(a,b,za,zb):b;
        lines.moveTo(...this.project(start));lines.lineTo(...this.project(end));
      }
      ctx.strokeStyle=floor?'rgba(82,86,103,.105)':'rgba(255,255,255,.14)';
      ctx.lineWidth=.85;ctx.stroke(lines);
    }
  }
  clipOccluders(ctx,occluders,box,n,offset){
    const blockers=[],inward=mul(n,-1);
    // A piece can cross a marker during a turn. Clip only what is in front of the plane.
    for(const {world,box:other} of occluders){
      if(other.right<box.left-1 || other.left>box.right+1 ||
         other.bottom<box.top-1 || other.top>box.bottom+1)continue;
      const closer=clipLayer(world,inward,undefined,-offset);
      if(closer.length<3)continue;
      const blocker=roundPath(closer.map(p=>this.project(p)),0);
      blockers.push(blocker);
      const outside=new Path2D(blocker);
      outside.rect(0,0,this.width,this.height);
      ctx.clip(outside,'evenodd');
    }
    return blockers;
  }
  drawCornerMarkers(ctx,occluders,pose,movingAxis,destinationScale){
    const twists=new Map(pose.map(piece=>[piece.p.join(','),cornerTwistAtHome(piece)]));
    const markers=[...cornerMarkers].sort((a,b)=>dot(a.center,this.eye)-dot(b.center,this.eye));
    const destination=this.drag?.destination;
    // Paint the destination last so a corner at the back is still visible during the hold.
    if(destination){
      markers.splice(markers.indexOf(destination),1);
      markers.push(destination);
    }
    for(const marker of markers){
      const highlighted=marker===destination;
      const blockersInFront=highlighted?[]:occluders;
      const scaleAboutCorner=p=>p.map((value,i)=>marker.center[i]+(value-marker.center[i])*destinationScale);
      const inTransit=movingAxis && dot(marker.center,movingAxis)===1;
      const twist=inTransit?null:twists.get(marker.center.join(','));
      const metal=twist==null?null:twist===0?gold:silver;
      const visibleMarkerFaces=[];
      for(const {n,fill,corners,exterior} of marker.faces){
        const world=highlighted?corners.map(scaleAboutCorner):corners;
        const offset=dot(n,world[0]);
        if(cameraDistance*dot(n,this.eye)<=offset)continue;
        const screen=world.map(p=>this.project(p)),box=bounds(screen),path=roundPath(screen,0);
        ctx.save();
        const blockers=this.clipOccluders(ctx,blockersInFront,box,n,offset);
        ctx.fillStyle=fill;
        ctx.strokeStyle=exterior?'#49424e':fill;
        if(metal){
          const grad=ctx.createLinearGradient(box.left,box.top,box.right,box.bottom);
          const shade=.90+.13*dot(n,light);
          metal.colors.forEach((c,i)=>grad.addColorStop(i/2,tint(c,shade)));
          ctx.fillStyle=grad;
          ctx.strokeStyle=metal.edge;
        }
        ctx.fill(path);
        ctx.lineWidth=1.2;ctx.stroke(path);
        ctx.restore();
        this.pick.push({path,blockers,marker});
        visibleMarkerFaces.push({world,box});
      }
      if(twist){
        const screen=marker.arrows[twist].map(p=>this.project(highlighted?scaleAboutCorner(p):p)),path=roundPath(screen,0);
        const front=cameraDistance*dot(this.eye,marker.axis)>dot(marker.center,marker.axis);
        const n=front?marker.axis:mul(marker.axis,-1);
        ctx.save();
        this.clipOccluders(ctx,[...blockersInFront,...visibleMarkerFaces],bounds(screen),n,dot(marker.center,n));
        ctx.lineJoin='round';ctx.lineWidth=2.4;ctx.strokeStyle='#fffdf8';ctx.stroke(path);
        ctx.fillStyle='#39274b';ctx.fill(path);
        ctx.restore();
      }
    }
  }
  draw(){
    cancelAnimationFrame(this.frame);
    if(this.flipMotion){
      const {from,to,start}=this.flipMotion,t=Math.min(1,(performance.now()-start)/420);
      this.flipAngle=from+(to-from)*t*t*(3-2*t);
      if(t===1){this.flipAngle=to;this.flipMotion=null;}
      this.basis();
    }
    const cv=this.canvas,ctx=this.ctx,w=cv.clientWidth,hgt=cv.clientHeight;if(!w||!hgt)return;
    const d=Math.min(3,window.devicePixelRatio||1);
    if(cv.width!==Math.round(w*d)||cv.height!==Math.round(hgt*d)){cv.width=Math.round(w*d);cv.height=Math.round(hgt*d);}
    this.width=w;this.height=hgt;this.scale=Math.min(w*.29,hgt*(w<420?.235:.250));
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,hgt);
    this.drawRoom(ctx);
    // Leave room around the extreme corners for their larger markers at every camera angle.
    this.scale=Math.min(this.scale,hgt*.235);
    let pose=this.state,animationAxis=null,angle=0;
    if(this.animation){
      const a=this.animation,elapsed=performance.now()-a.start;
      if(elapsed<a.duration){
        const position=elapsed/a.slot;
        const index=Math.min(a.steps.length-1,Math.floor(position));
        const step=a.steps[index];
        if(index!==a.index){a.index=index;a.onStep?.(index,step.move);}
        const progress=a.reduced?1:Math.min(1,(position-index)/a.travel);
        if(progress===1){
          pose=a.steps[index+1]?.before??this.state;
        }else{
          pose=step.before;
          animationAxis=faces[step.move[0]].n;
          angle=(step.move.length===1?-1:1)*Math.PI/2*(progress*progress*(3-2*progress));
        }
      }else{this.animation=null;a.complete();}
    }
    const surfaces=[],occluders=[],cuts=Array.from(this.hiddenFaces,f=>faces[f].n);
    const allLayersHidden=cuts.some(n=>cuts.some(other=>dot(n,other)===-1));
    const hold=this.drag?.marker;
    const pulse=(hold || this.drag?.destination) && !this.drag.reducedMotion;
    const wave=pulse?Math.sin((performance.now()-this.drag.started)*2*Math.PI/1100):0;
    const revealScale=1.12+.09*wave;
    this.pick=[];
    for(const piece of pose){
      const candidate=hold && belongsAt(piece,hold.center);
      const rotating=animationAxis&&dot(piece.p,animationAxis)===1;
      if(!candidate && (allLayersHidden || (!rotating && cuts.some(n=>dot(piece.p,n)>0))))continue;
      const alpha=hold && !candidate ? .08 : 1;
      const transform=v=>rotating?rotate(v,animationAxis,angle):v;
      const c=mul(piece.p,.5),position=v=>transform(add(c,candidate?mul(v,revealScale):v));
      const colors=Object.fromEntries(Object.entries(piece.stickers).map(([f,n])=>[n.join(','),f]));
      let polygons=shell.map(shape=>{
        const f=shape.decal && colors[shape.n.join(',')];
        return {n:transform(shape.n),vertices:shape.vertices.map(position),kind:shape.kind,
          f,decal:f && shape.decal.map(position)};
      });
      if(!candidate && rotating && cuts.length)polygons=cutMovingPiece(polygons,cuts);
      for(const shape of polygons){
        const {n,vertices:world,f}=shape,mid=mul(world.reduce(add),1/world.length);
        if(dot(n,add(mul(this.eye,cameraDistance),mul(mid,-1)))<=0)continue;
        const screen=world.map(v=>this.project(v)),depth=dot(mid,this.eye),path=roundPath(screen,0);
        if(alpha===1)occluders.push({world,box:bounds(screen)});
        const lit=dot(n,light),fill=plasticFill(shape.kind,lit);
        surfaces.push({depth,path,fill,alpha,piece});
        if(!shape.decal || shape.decal.length<3)continue;
        const corners=shape.decal.map(v=>this.project(v));
        const sticker=roundPath(corners,.113),ys=corners.map(p=>p[1]);
        const grad=ctx.createLinearGradient(0,Math.min(...ys),0,Math.max(...ys)+1);
        const k=.98+Math.max(0,lit)*.045;
        grad.addColorStop(0,tint(faces[f].color,k*1.035));grad.addColorStop(1,tint(faces[f].color,k*.96));
        surfaces.push({depth:depth+.002,path:sticker,fill:grad,alpha,piece,hit:{p:piece.p,n,mid},sticker:true});
      }
    }
    surfaces.sort((a,b)=>a.depth-b.depth);
    for(const s of surfaces){
      ctx.globalAlpha=s.alpha;
      ctx.fillStyle=s.fill;ctx.fill(s.path);
      ctx.lineWidth=s.sticker?.85:.6;ctx.strokeStyle=s.sticker?'rgba(255,255,255,.36)':s.fill;ctx.stroke(s.path);
      this.pick.push({path:s.path,hit:s.hit,piece:s.piece});
    }
    ctx.globalAlpha=1;
    this.drawCornerMarkers(ctx,occluders,pose,angle===0?null:animationAxis,1.4+.22*wave);
    this.axisWidget(ctx,w,hgt);
    if(this.animation || this.flipMotion || pulse)this.frame=requestAnimationFrame(()=>this.draw());
  }
  axisWidget(ctx,w,h){
    if(w<420)return;
    const origin=[37,h-38];ctx.save();ctx.lineWidth=1.5;ctx.font='10px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
    for(const axis of axes){
      const n=dot(axis,this.eye)>0?axis:mul(axis,-1);const [label]=all.find(([,v])=>dot(v.n,n)===1);
      const dx=dot(n,this.right),dy=-dot(n,this.upVector);
      ctx.strokeStyle='#756487';ctx.fillStyle='#615271';ctx.beginPath();ctx.moveTo(...origin);ctx.lineTo(origin[0]+dx*18,origin[1]+dy*18);ctx.stroke();ctx.fillText(this.flipped?flippedFace[label]:label,origin[0]+dx*25,origin[1]+dy*25);
    }ctx.restore();
  }
  coords(e){const b=this.canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];}
  down(e){
    if(this.drag||!e.isPrimary||e.button!==0)return;
    const [x,y]=this.coords(e),ctx=this.ctx;
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    const contains=path=>ctx.isPointInPath(path,x,y);
    const picked=[...this.pick].reverse().find(s=>contains(s.path) && !s.blockers?.some(contains));
    ctx.restore();
    const hit=!this.orbitOnly && !this.animation && picked?.hit;
    const drag={id:e.pointerId,x,y,px:x,py:y,hit,marker:picked?.marker,piece:picked?.piece,turned:false};
    this.drag=drag;
    this.canvas.setPointerCapture(e.pointerId);
    if(drag.marker || drag.piece){
      drag.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.addEventListener('blur',this.cancelHold);
      document.addEventListener('visibilitychange',this.cancelHold);
    }
    if(drag.marker){
      drag.started=performance.now();
      this.draw();
    }else if(drag.piece){
      drag.holdTimer=setTimeout(()=>{
        drag.destination=cornerMarkers.find(marker=>belongsAt(drag.piece,marker.center));
        drag.started=performance.now();
        this.draw();
      },180);
    }
  }
  move(e){
    const g=this.drag;if(!g||g.id!==e.pointerId||g.turned||g.marker)return;
    const [x,y]=this.coords(e);
    const dx=x-g.x,dy=y-g.y;
    if(g.piece){
      if(Math.hypot(dx,dy)<13)return;
      clearTimeout(g.holdTimer);
      g.piece=null;
      if(g.destination){g.destination=null;this.draw();}
    }
    if(!g.hit){this.orbit((x-g.px)*.009,(y-g.py)*.009);g.px=x;g.py=y;return;}
    let best=-Infinity,choice=null;
    for(const [f,{n}] of all){
      if(dot(n,g.hit.n)!==0||dot(n,g.hit.p)!==1)continue;
      const a=this.project(g.hit.mid),b=this.project(rotate(g.hit.mid,n,-.025));
      const vx=b[0]-a[0],vy=b[1]-a[1],score=(dx*vx+dy*vy)/(Math.hypot(vx,vy)||1);
      if(Math.abs(score)>best){best=Math.abs(score);choice=score>=0?f:f+"'";}
    }
    if(choice){g.turned=true;this.onTurn(choice);}
  }
  up(e){this.move(e);this.endDrag(e.pointerId);}
  endDrag(id){
    if(this.drag?.id!==id)return;
    const {marker,destination,holdTimer}=this.drag;this.drag=null;
    clearTimeout(holdTimer);
    if(this.canvas.hasPointerCapture(id))this.canvas.releasePointerCapture(id);
    window.removeEventListener('blur',this.cancelHold);
    document.removeEventListener('visibilitychange',this.cancelHold);
    if(marker || destination)this.draw();
  }
}
