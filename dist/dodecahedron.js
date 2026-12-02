import {add,cross,dot,mul,rotate} from './geometry.js';
import {faceTurnRules} from './moves.js';
import {makeFace,PolyhedralPuzzle,vertexPermutation} from './polyhedral-puzzle.js';

const phi=(1+Math.sqrt(5))/2;
const keys=Array.from('ABCDEFGHIJKL');
const colors=['#fff5de','#e85168','#39ab76','#f2ca4c','#5985e4','#af74da',
  '#ff994a','#83cdbe','#d5d66b','#e89cbd','#71c4e3','#9998a3'];
const names=['Ivoire','Rouge','Verte','Jaune','Bleue','Violette','Orange','Menthe','Citron','Rose','Azur','Grise'];
const rules=faceTurnRules(keys,()=>1);
const blend=(a,b,t)=>add(mul(a,1-t),mul(b,t));

function makeShape(){
  const points=[],normals=[],signs=[-1,1];
  const upright=v=>rotate(v,[1,0,0],-Math.atan(1/phi));
  for(const a of signs)for(const b of signs){
    for(const c of signs)points.push([a,b,c]);
    // Cyclic coordinate permutations give the other twelve vertices and
    // the twelve outward normals (the vertices of the dual icosahedron).
    points.push([0,a/phi,b*phi],[a/phi,b*phi,0],[b*phi,0,a/phi]);
    normals.push([0,a*phi,b],[a*phi,b,0],[b,0,a*phi]);
  }
  const corners=points.map(p=>upright(mul(p,1/Math.sqrt(3))));
  const directions=normals.map(n=>upright(mul(n,1/Math.hypot(...n))));
  const azimuth=n=>Math.atan2(n[0],n[2]);
  directions.sort((a,b)=>Math.abs(a[1]-b[1])>1e-8?b[1]-a[1]:azimuth(a)-azimuth(b));
  const faces=directions.map((n,i)=>{
    const heights=corners.map(v=>dot(n,v)),top=Math.max(...heights);
    const indices=corners.map((_,j)=>j).filter(j=>top-heights[j]<1e-8);
    const x=add(corners[indices[0]],mul(n,-top)),y=cross(n,x);
    const angle=j=>Math.atan2(dot(corners[j],y),dot(corners[j],x));
    return makeFace(corners,indices.sort((a,b)=>angle(a)-angle(b)),colors[i]);
  });
  const axes=faces.map((face,i)=>({key:keys[i],name:names[i],color:face.color,
    point:face.center,direction:face.normal,visibleFaces:[i]}));
  return {points:corners,faces,axes,turnAngle:2*Math.PI/5,faceTurns:true,
    pitch:.37,verticalOffset:0,centerY:.5};
}
const shape=makeShape();
const keyOf=ids=>[...ids].sort((a,b)=>a-b).join(',');

function faceTiles(size){
  const tiles=[];
  for(const [index,face] of shape.faces.entries()){
    const ids=face.corners,points=ids.map(id=>shape.points[id]),center=face.center;
    const inset=points.map(p=>center);
    if(size===3){
      // A neighbouring face cut meets the two outgoing edges at their thirds.
      // Its line on this face is parallel to the shared pentagon side.
      const outward=add(blend(points[0],points[1],.5),mul(center,-1));
      const cut=blend(points[0],points[4],1/3);
      const ratio=dot(outward,add(cut,mul(center,-1)))/dot(outward,add(points[0],mul(center,-1)));
      points.forEach((v,i)=>{inset[i]=blend(center,v,ratio);});
    }
    const sticker=(piece,polygon)=>tiles.push({face:index,control:index,piece,points:polygon});
    for(let i=0;i<5;i++){
      const prev=(i+4)%5,next=(i+1)%5;
      const after=blend(points[i],points[next],1/size);
      const before=blend(points[i],points[prev],1/size);
      sticker([ids[i]],[points[i],after,inset[i],before]);
      if(size===3){
        sticker([ids[i],ids[next]],[after,blend(points[next],points[i],1/size),inset[next],inset[i]]);
      }
    }
    if(size===3)sticker(ids,inset);
  }
  return tiles;
}

// Follow the actual sticker boundary. On order 2 it passes through the five
// adjacent face centres as well as the five edge midpoints.
function cutBoundary(face,size){
  const boundary=[];
  for(let i=0;i<5;i++){
    const a=face.corners[i],b=face.corners[(i+1)%5];
    const neighbour=shape.faces.find(f=>f!==face && f.corners.includes(a) && f.corners.includes(b));
    const at=neighbour.corners.indexOf(a);
    const away=[neighbour.corners[(at+1)%5],neighbour.corners[(at+4)%5]].find(v=>v!==b);
    boundary.push(blend(shape.points[a],shape.points[away],1/size));
    if(size===2)boundary.push(neighbour.center);
  }
  return boundary;
}

export class Dodecahedron extends PolyhedralPuzzle{
  constructor(size){
    super(size,shape,rules,faceTiles(size));
    const byCorners=new Map(shape.faces.map((f,i)=>[keyOf(f.corners),i]));
    const stickerKey=(face,ids)=>face+':'+keyOf(ids);
    const byPiece=new Map(this.tiles.map((t,i)=>[stickerKey(t.face,t.piece),i]));
    for(const [index,face] of shape.faces.entries()){
      const rotateIds=vertexPermutation(shape.points,face.normal,-shape.turnAngle);
      const faceMap=shape.faces.map(f=>byCorners.get(keyOf(f.corners.map(v=>rotateIds[v]))));
      const pairs=[];
      for(const [from,tile] of this.tiles.entries()){
        if(!tile.piece.every(v=>face.corners.includes(v)))continue;
        const to=byPiece.get(stickerKey(faceMap[tile.face],tile.piece.map(v=>rotateIds[v])));
        pairs.push([from,to]);
      }
      this.registerTurn(keys[index],1,pairs,face.normal,cutBoundary(face,size));
    }
  }
}
