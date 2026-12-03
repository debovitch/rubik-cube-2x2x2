import {makeFace} from './polyhedral-puzzle.js';
import {TriangularPuzzle} from './triangular-puzzle.js';
import {vertexTurnRules} from './moves.js';

const keys=Array.from('ABCDEFGHIJKL');
const rules=vertexTurnRules(keys,size=>size);
const fifthTurn=2*Math.PI/5;
const colors=[
  '#facd50','#5289e6','#f38655','#a685d5','#52b587',
  '#e75777','#63c7cf','#ebb75b','#7573cd','#a3cc63',
  '#6f9fc0','#e389a1','#00a395','#cb8b5a','#b997cf',
  '#a6dace','#c95f50','#f3e7ba','#688b5c','#d86aa6'
];

// Two staggered pentagons and their poles on the unit sphere. These
// latitudes give every edge the same length, including the polar edges.
const height=1/Math.sqrt(5),radius=2*height;
function ring(y,offset){
  return Array.from({length:5},(_,i)=>{
    const angle=(i+offset)*fifthTurn;
    return [radius*Math.sin(angle),y,radius*Math.cos(angle)];
  });
}
const points=[[0,1,0],...ring(height,0),...ring(-height,.5),[0,-1,0]];
const upper=i=>1+i%5,lower=i=>6+i%5;
const faces=[];
for(let i=0;i<5;i++){
  const a=upper(i),b=upper(i+1),c=lower(i),d=lower(i+1);
  for(const corners of [[0,a,b],[a,c,b],[b,c,d],[11,d,c]]){
    faces.push(makeFace(points,corners,colors[faces.length]));
  }
}
const names=['Nord','Haut 1','Haut 2','Haut 3','Haut 4','Haut 5','Bas 1','Bas 2','Bas 3','Bas 4','Bas 5','Sud'];
const axes=points.map((point,i)=>({
  key:keys[i],name:names[i],point,direction:point,cap:[i],
  visibleFaces:faces.flatMap((face,j)=>face.corners.includes(i)?[j]:[])
}));
const shape={points,faces,axes,turnAngle:fifthTurn,faceTurns:false,pitch:.23,verticalOffset:0,centerY:.5};

export class Icosahedron extends TriangularPuzzle{
  constructor(size){super(size,shape,rules);}
}
