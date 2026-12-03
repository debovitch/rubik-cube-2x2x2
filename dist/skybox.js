import {add,cross,dot,mul} from './geometry.js';
import {faces} from './cube.js';
import {tint} from './canvas.js';

export const cubeHomeView={yaw:-Math.PI/4,pitch:Math.atan(1/Math.sqrt(2))};
export const cameraDistance=11;
// The whole camera orbit fits inside the room, including at the poles.
const roomHalfSize=cameraDistance+5;
const nearLimit=cameraDistance-.5;
const roomSurfaces=Object.values(faces).map(face=>{
  const n=face.n,u=n[1]===0?[0,1,0]:[1,0,0],v=cross(n,u);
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

export function octahedralRoom(points,faces){
  // A unit octahedron has inradius 1/√3. Keep the camera inside every wall.
  const radius=roomHalfSize*Math.sqrt(3);
  return faces.map(face=>{
    const corners=face.corners.map(i=>mul(points[i],radius));
    const grid=[];
    for(let i=0;i<3;i++){
      const a=corners[i],b=corners[(i+1)%3],c=corners[(i+2)%3];
      for(let step=1;step<16;step++){
        const t=step/16;
        grid.push([add(mul(a,1-t),mul(b,t)),add(mul(a,1-t),mul(c,t))]);
      }
    }
    return {corners,grid,color:face.color};
  });
}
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

export function projectPerspective(p,{width,height,scale,eye,right,upVector}){
  const factor=scale*cameraDistance/(cameraDistance-dot(p,eye));
  return [width/2+factor*dot(p,right),height*.482-factor*dot(p,upVector)];
}

export function drawSkybox(ctx,{width,height,eye,right,upVector},surfaces=roomSurfaces){
  const scale=Math.min(width*.29,height*(width<420?.235:.250));
  const camera={width,height,eye,right,upVector,scale};
  const project=p=>projectPerspective(p,camera);
  for(const {corners,grid,color,floor} of surfaces){
    const polygon=clipNear(corners,eye);
    if(polygon.length<3)continue;
    const screen=polygon.map(p=>project(p));
    if(screen.every(([x])=>x<0)||screen.every(([x])=>x>width)||
       screen.every(([,y])=>y<0)||screen.every(([,y])=>y>height))continue;

    const outline=new Path2D();
    outline.moveTo(...screen[0]);
    for(let i=1;i<screen.length;i++)outline.lineTo(...screen[i]);
    outline.closePath();
    const gradient=ctx.createLinearGradient(0,0,0,height);
    gradient.addColorStop(0,tint(color,floor?.89:1.08));
    gradient.addColorStop(1,tint(color,floor?1.02:.89));
    ctx.fillStyle=gradient;ctx.fill(outline);
    // Cover subpixel gaps where two separately rasterized walls meet.
    ctx.strokeStyle=gradient;ctx.lineWidth=1;ctx.stroke(outline);

    const lines=new Path2D();
    for(const [a,b] of grid){
      const za=dot(a,eye),zb=dot(b,eye);
      if(za>=nearLimit && zb>=nearLimit)continue;
      const start=za>=nearLimit?nearIntersection(a,b,za,zb):a;
      const end=zb>=nearLimit?nearIntersection(a,b,za,zb):b;
      lines.moveTo(...project(start));lines.lineTo(...project(end));
    }
    ctx.strokeStyle=floor?'rgba(82,86,103,.105)':'rgba(255,255,255,.14)';
    ctx.lineWidth=.85;ctx.stroke(lines);
  }
}
