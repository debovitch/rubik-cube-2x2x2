import {TriangularPuzzle,thirdTurn} from './triangular-puzzle.js';
import {makeFace} from './polyhedral-puzzle.js';
import {faceTurnRules} from './moves.js';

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
export const {moveName,readMove,scramble}=rules;

export class Octahedron extends TriangularPuzzle{
  constructor(size){super(size,shape,rules);}
}
