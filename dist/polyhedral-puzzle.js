import {add,mul,rotate} from './geometry.js';

export function polygonCenter(points){
  return mul(points.reduce(add),1/points.length);
}

export function makeFace(points,corners,color){
  const center=polygonCenter(corners.map(i=>points[i]));
  return {corners,color,center,normal:mul(center,1/Math.hypot(...center))};
}

// Identify the symmetry once, then replay moves entirely with integer indices.
export function vertexPermutation(points,axis,angle){
  return points.map(point=>{
    const rotated=rotate(point,axis,angle);
    const destination=points.findIndex(p=>Math.hypot(...add(p,mul(rotated,-1)))<1e-8);
    if(destination<0)throw new Error('Rotation does not preserve the solid');
    return destination;
  });
}

export class PolyhedralPuzzle{
  constructor(size,shape,rules,tiles){
    this.size=size;
    this.shape=shape;
    this.rules=rules;
    this.tiles=tiles;
    this.moves=new Map();
  }
  registerTurn(key,depth,pairs,direction,cut,turnAngle=this.shape.turnAngle){
    const moving=new Set(pairs.map(([from])=>from));
    const pose={direction,cut,moving,turnAngle};
    this.moves.set(this.rules.moveName(key,depth),{pairs,pose});
    this.moves.set(this.rules.moveName(key,depth,true),{pairs:pairs.map(([a,b])=>[b,a]),pose});
  }
  fresh(){return this.tiles.map(tile=>tile.face);}
  turn(state,move){
    const result=[...state];
    for(const [from,to] of this.moves.get(move).pairs)result[to]=state[from];
    return result;
  }
  solved(state){
    const colors=[];
    return state.every((color,i)=>{
      const face=this.tiles[i].face;
      colors[face]??=color;
      return colors[face]===color;
    });
  }
}
