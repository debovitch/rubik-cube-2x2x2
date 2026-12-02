import {add,mul,dot,cross} from './geometry.js';
import {randomMoves} from './moves.js';
export {add,mul,dot,cross,rotate} from './geometry.js';

export const faces = {
  U:{n:[0,1,0],name:'Haut',color:'#ffce46',colorName:'jaune'}, R:{n:[1,0,0],name:'Droite',color:'#477bf5',colorName:'bleue'},
  F:{n:[0,0,1],name:'Avant',color:'#fa8946',colorName:'orange'}, D:{n:[0,-1,0],name:'Bas',color:'#fcfcfb',colorName:'blanche'},
  L:{n:[-1,0,0],name:'Gauche',color:'#42af88',colorName:'verte'}, B:{n:[0,0,-1],name:'Arrière',color:'#eb5357',colorName:'rouge'}
};
export function fresh(size=2){
  const state=[];
  // Keep the outside faces at ±1 for every size, with symmetric inner layers.
  const coordinates=Array.from({length:size},(_,i)=>(2*i-size+1)/(size-1));
  for(const x of coordinates)for(const y of coordinates)for(const z of coordinates){
    const p=[x,y,z], stickers={};
    if(!p.some(value=>Math.abs(value)===1))continue;
    for(const [face,{n}] of Object.entries(faces))if(dot(p,n)===1)stickers[face]=[...n];
    state.push({p,stickers});
  }
  return state;
}
export function moveName(face,depth=1,inverse=false){
  return (depth===1?'':String(depth))+face+(inverse?"'":'');
}
export function readMove(move,size){
  const match=typeof move==='string' && /^(\d*)([URFDLB])('?)$/.exec(move);
  if(!match)return null;
  const [,prefix,face,prime]=match;
  const depth=Number(prefix)||1;
  if(prefix && (String(depth)!==prefix || depth<2 || depth>Math.ceil(size/2)))return null;
  const layer=depth===1?1:(size+1-2*depth)/(size-1);
  return {face,depth,axis:faces[face].n,layer,inverse:!!prime};
}
export function turn(state,move,size=2){
  const {axis,layer,inverse}=readMove(move,size),direction=inverse?1:-1;
  const rotated=v=>add(mul(axis,dot(axis,v)),mul(cross(axis,v),direction));
  return state.map(c=>dot(c.p,axis)===layer?{p:rotated(c.p),stickers:Object.fromEntries(Object.entries(c.stickers).map(([f,n])=>[f,rotated(n)]))}:c);
}
export {opposite,scrambleLength} from './moves.js';
export function belongsAt(piece,corner){
  const colors=Object.keys(piece.stickers);
  return colors.length===3 && colors.every(face=>dot(faces[face].n,corner)===1);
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
export function scramble(size=2){
  return randomMoves(Object.keys(faces),Math.ceil(size/2),moveName);
}
