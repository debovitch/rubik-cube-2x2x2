import {add,cross,dot,mul} from './geometry.js';
import {PolyhedralPuzzle,vertexPermutation} from './polyhedral-puzzle.js';

export const thirdTurn=2*Math.PI/3;

// The weights of each triangle's centroid sum to 3 × size. Keeping them
// integral makes a turn an exact permutation, even for thirds of an edge.
function makeTiles(size,shape){
  const tiles=[];
  for(const [face,{corners:[a,b,c]}] of shape.faces.entries()){
    const lattice=(i,j)=>{
      const weights=shape.points.map(()=>0);
      weights[a]=size-i-j; weights[b]=i; weights[c]=j;
      return weights;
    };
    const triangle=(...corners)=>{
      const center=corners.reduce(add);
      const points=corners.map(weights=>shape.points.reduce((sum,p,i)=>add(sum,mul(p,weights[i]/size)),[0,0,0]));
      const control=shape.faceTurns?face:center.indexOf(3*size-2);
      tiles.push({face,center,points,control});
    };
    for(let i=0;i<size;i++)for(let j=0;j<size-i;j++){
      triangle(lattice(i,j),lattice(i+1,j),lattice(i,j+1));
      if(i+j+1<size)triangle(lattice(i+1,j),lattice(i+1,j+1),lattice(i,j+1));
    }
  }
  return tiles;
}

function section(shape,axis,fraction){
  // Edges leaving the cap reach its first ring of neighbours at the same
  // height. The plane of the cut intersects each at the same fraction.
  const points=new Map();
  for(const {corners} of shape.faces){
    for(const high of corners.filter(i=>axis.cap.includes(i))){
      for(const low of corners.filter(i=>!axis.cap.includes(i))){
        points.set(high+','+low,add(mul(shape.points[high],1-fraction),mul(shape.points[low],fraction)));
      }
    }
  }
  const polygon=[...points.values()];
  const center=mul(polygon.reduce(add),1/polygon.length);
  const x=add(polygon[0],mul(center,-1)),y=cross(axis.direction,x);
  const angle=p=>Math.atan2(dot(p,y)-dot(center,y),dot(p,x)-dot(center,x));
  return polygon.sort((a,b)=>angle(a)-angle(b));
}

export class TriangularPuzzle extends PolyhedralPuzzle{
  constructor(size,shape,rules){
    super(size,shape,rules,makeTiles(size,shape));
    const byCenter=new Map(this.tiles.map((tile,i)=>[tile.center.join(','),i]));
    for(const axis of shape.axes){
      const permutation=vertexPermutation(shape.points,axis.direction,-shape.turnAngle);
      for(let depth=1;depth<=rules.maxDepth(size);depth++){
        const pairs=[];
        for(const [from,{center}] of this.tiles.entries()){
          const height=axis.cap.reduce((sum,i)=>sum+center[i],0);
          if(height<=3*(size-depth))continue;
          const destination=[];
          permutation.forEach((to,i)=>{destination[to]=center[i];});
          pairs.push([from,byCenter.get(destination.join(','))]);
        }
        this.registerTurn(axis.key,depth,pairs,axis.direction,section(shape,axis,depth/size));
      }
    }
  }
}
