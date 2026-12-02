export const tint=(hex,k)=>{const s=parseInt(hex.slice(1),16); return 'rgb('+[s>>16,(s>>8)&255,s&255].map(n=>Math.min(255,Math.round(n*k))).join(',')+')';};
export function roundPath(points,fraction){
  const path=new Path2D(),between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  points.forEach((p,i)=>{
    const prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length];
    const a=between(p,prev,fraction),b=between(p,next,fraction);
    if(i===0)path.moveTo(...a);else path.lineTo(...a);
    path.quadraticCurveTo(...p,...b);
  });
  path.closePath();return path;
}
