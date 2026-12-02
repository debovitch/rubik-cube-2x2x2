import {TriangularPuzzle,thirdTurn} from './triangular-puzzle.js';
import {makeFace} from './polyhedral-puzzle.js';
import {vertexTurnRules} from './moves.js';

export const vertices=[
  {key:'U',name:'Haut',point:[0,1,0],color:'#ffce46'},
  {key:'L',name:'Gauche',point:[-Math.sqrt(2/3),-1/3,Math.SQRT2/3],color:'#ee655f'},
  {key:'R',name:'Droite',point:[Math.sqrt(2/3),-1/3,Math.SQRT2/3],color:'#5689ed'},
  {key:'B',name:'Arrière',point:[0,-1/3,-2*Math.SQRT2/3],color:'#42b692'}
];
const keys=vertices.map(vertex=>vertex.key);
const otherIndices=axis=>vertices.map((_,i)=>i).filter(i=>i!==axis);
const rules=vertexTurnRules(keys);
export const {moveName,readMove,scramble}=rules;

const points=vertices.map(v=>v.point);
const faces=vertices.map((v,i)=>makeFace(points,otherIndices(i),v.color));
const axes=vertices.map((v,i)=>({
  key:v.key,name:v.name,direction:v.point,point:v.point,cap:[i],visibleFaces:otherIndices(i)
}));
const shape={points,faces,axes,turnAngle:thirdTurn,faceTurns:false,pitch:.16,verticalOffset:.15,centerY:.55,
  previewFit:[.49,.51]};
export class Tetrahedron extends TriangularPuzzle{
  constructor(size){super(size,shape,rules);}
}
