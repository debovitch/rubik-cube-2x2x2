import {TriangularPuzzle,thirdTurn} from './triangular-puzzle.js';
import {makeFace} from './polyhedral-puzzle.js';
import {faceTurnRules} from './moves.js';
import {add,cross,dot,mul} from './geometry.js';
import {octahedralRoom} from './skybox.js';

// The first four faces surround the upper vertex, the last four the lower.
const points=[[0,1,0],[0,-1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1]];
const colors=['#ffd05c','#46ba91','#ef665f','#a779de','#5183e9','#ff9b50','#f3f0e9','#48b9ca'];
const names=['Jaune','Verte','Rouge','Violette','Bleue','Orange','Blanche','Turquoise'];
const keys=Array.from('ABCDEFGH');
const faces=colors.map((color,i)=>makeFace(points,[i<4?0:1,2+i%4,2+(i+1)%4],color));
const axes=faces.map((face,i)=>({
  key:keys[i],name:names[i],color:face.color,direction:face.normal,point:face.center,
  cap:face.corners,visibleFaces:[i]
}));
const shape={points,faces,axes,turnAngle:thirdTurn,faceTurns:true,pitch:.26,verticalOffset:0,centerY:.5};

const rules=faceTurnRules(keys,size=>size-1);

const vertexKeys=Array.from('UDRFLB');
const vertexNames=['Haut','Bas','Droite','Avant','Gauche','Arrière'];
const vertexAxes=points.map((point,i)=>({
  key:vertexKeys[i],name:vertexNames[i],direction:point,point,cap:[i],
  visibleFaces:faces.flatMap((face,j)=>face.corners.includes(i)?[j]:[])
}));
const quarterTurn=Math.PI/2;
const vertexRules=faceTurnRules(vertexKeys,()=>1);
const rulesFor=size=>size===1?vertexRules:rules;
export const {moveName}=rules;
export const readMove=(move,size)=>rulesFor(size).readMove(move,size);
export const scramble=size=>rulesFor(size).scramble(size);

function vertexPyramid({point,visibleFaces},vertex){
  const baseCenter=mul(point,1.035),apex=mul(point,1.22);
  const baseCorner=i=>add(baseCenter,mul(points[i],.125));
  const sides=visibleFaces.map(index=>{
    const [a,b]=faces[index].corners.filter(i=>i!==vertex).map(baseCorner);
    const edge=add(b,mul(a,-1)),slope=add(apex,mul(a,-1));
    const normal=cross(edge,slope);
    return {points:[a,b,apex],normal:mul(normal,Math.sign(dot(normal,point))/Math.hypot(...normal)),color:faces[index].color};
  });
  const across=points.filter(p=>dot(p,point)===0);
  const u=across[0],v=cross(point,u);
  const base=[u,v,mul(u,-1),mul(v,-1)].map(p=>add(baseCenter,mul(p,.125)));
  return [...sides,{points:base,normal:mul(point,-1),color:'#393540'}];
}
const vertexShape={...shape,axes:vertexAxes,turnAngle:quarterTurn,faceTurns:false,
  room:octahedralRoom(points,faces),homeView:{yaw:-.16,pitch:.13},pyramids:vertexAxes.map(vertexPyramid)};

export class Octahedron extends TriangularPuzzle{
  constructor(size){
    super(size,size===1?vertexShape:shape,rulesFor(size));
    // Each whole triangle touches three controls. Only its vertices are targets.
    if(size===1)for(const tile of this.tiles)tile.control=-1;
  }
  solved(state){return this.size===1?state.every((face,i)=>face===i):super.solved(state);}
  vertexStatus(state,vertex){
    const incident=vertexAxes[vertex].visibleFaces;
    if(incident.every(i=>state[i]===i))return 'gold';
    return incident.every(i=>incident.includes(state[i]))?'silver':'misplaced';
  }
}
