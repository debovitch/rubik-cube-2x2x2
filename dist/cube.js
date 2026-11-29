export const faces = {
  U:{n:[0,1,0],name:'Haut',color:'#ffce46',colorName:'jaune'}, R:{n:[1,0,0],name:'Droite',color:'#477bf5',colorName:'bleue'},
  F:{n:[0,0,1],name:'Avant',color:'#fa8946',colorName:'orange'}, D:{n:[0,-1,0],name:'Bas',color:'#fcfcfb',colorName:'blanche'},
  L:{n:[-1,0,0],name:'Gauche',color:'#42af88',colorName:'verte'}, B:{n:[0,0,-1],name:'Arrière',color:'#eb5357',colorName:'rouge'}
};
export const add=(a,b)=>a.map((v,i)=>v+b[i]);
export const mul=(a,s)=>a.map(v=>v*s);
export const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
export const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
export function rotate(v,axis,angle){
  return add(add(mul(v,Math.cos(angle)),mul(cross(axis,v),Math.sin(angle))),mul(axis,dot(v,axis)*(1-Math.cos(angle))));
}
export function fresh(){
  const state=[];
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
    const p=[x,y,z], stickers={};
    for(const [face,{n}] of Object.entries(faces))if(dot(p,n)===1)stickers[face]=[...n];
    state.push({p,stickers});
  }
  return state;
}
export function turn(state,move){
  const axis=faces[move[0]].n,angle=(move.length===1?-1:1)*Math.PI/2;
  const rotated=v=>rotate(v,axis,angle).map(Math.round);
  return state.map(c=>dot(c.p,axis)===1?{p:rotated(c.p),stickers:Object.fromEntries(Object.entries(c.stickers).map(([f,n])=>[f,rotated(n)]))}:c);
}
export const opposite=move=>move.length===1?move+"'":move[0];
export function belongsAt(piece,corner){
  return Object.keys(piece.stickers).every(face=>dot(faces[face].n,corner)===1);
}
// A corner at home can only be aligned or twisted by ±120° about its outward diagonal.
export function cornerTwistAtHome(piece){
  if(!belongsAt(piece,piece.p))return null;
  const [face,current]=Object.entries(piece.stickers).find(([face])=>faces[face].n[1]!==0);
  return Math.sign(dot(piece.p,cross(faces[face].n,current)));
}
export function solved(state){
  const directions={};
  for(const c of state)for(const [face,n] of Object.entries(c.stickers)){
    const side=n.join(',');
    if(directions[side] && directions[side]!==face)return false;
    directions[side]=face;
  }
  return true;
}
export function scramble(){
  const options=Object.keys(faces), sequence=[];
  for(let i=0;i<18;i++){
    const allowed=options.filter(f=>f!==sequence.at(-1)?.[0]);
    const f=allowed[Math.floor(Math.random()*allowed.length)];
    sequence.push(Math.random()<.5?f:f+"'");
  }
  return sequence;
}
