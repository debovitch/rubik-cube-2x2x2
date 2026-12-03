import {add,cross,dot,mul} from './geometry.js';
import {faceTurnRules} from './moves.js';
import {faces as cubeFaces} from './cube.js';
import {makeFace,polygonCenter,PolyhedralPuzzle,vertexPermutation} from './polyhedral-puzzle.js';

// Midpoints of the twelve edges of a cube, on a unit circumsphere.
const points=[];
for(const a of [-1,1])for(const b of [-1,1]){
  for(const p of [[0,a,b],[a,0,b],[a,b,0]])points.push(mul(p,Math.SQRT1_2));
}
// Keep the A–F move keys in their original order, in the cube's world frame.
const squares=['F','U','L','B','D','R'].map(key=>cubeFaces[key]);
const normals=squares.map(face=>face.n);
for(const y of [1,-1])for(const z of [1,-1])for(const x of [-1,1])normals.push([x,y,z]);
const colors=[...squares.map(face=>face.color),
  '#13877f','#825027','#b53072','#a7d978','#8975d4','#58c5e1','#d5a176','#eaaace'];
const keys=Array.from('ABCDEFGHIJKLMN');
const rules=faceTurnRules(keys,()=>1);
const midpoint=(a,b)=>mul(add(a,b),.5);

function inPlaneOrder(polygon,normal){
  const center=polygonCenter(polygon),x=add(polygon[0],mul(center,-1)),y=cross(normal,x);
  const angle=p=>Math.atan2(dot(p,y),dot(p,x));
  // Both basis vectors are perpendicular to the normal through the origin.
  return polygon.sort((a,b)=>angle(a)-angle(b));
}

const faces=normals.map((normal,i)=>{
  const height=Math.max(...points.map(p=>dot(p,normal)));
  const corners=inPlaneOrder(points.filter(p=>dot(p,normal)===height),normal);
  return makeFace(points,corners.map(p=>points.indexOf(p)),colors[i]);
});
const axes=faces.map((face,i)=>({
  key:keys[i],name:face.corners.length===4?'Carrée':'Triangulaire',color:face.color,
  direction:face.normal,point:face.center,visibleFaces:[i],turnAngle:2*Math.PI/face.corners.length
}));
const shape={points,faces,axes,faceTurns:true,skybox:true,pitch:.42,verticalOffset:0,centerY:.5};

function facePolygons(face,size){
  const corners=face.corners.map(id=>points[id]);
  if(size===1){
    // The central planes meet a square along its diagonals and a triangle
    // only along its boundary. Every surface tile retains a whole edge.
    return corners.length===3?[corners]:corners.map((p,i)=>[
      p,corners[(i+1)%corners.length],face.center
    ]);
  }
  const mids=corners.map((p,i)=>midpoint(p,corners[(i+1)%corners.length]));
  const polygons=[];
  for(const [i,p] of corners.entries()){
    const before=mids[(i+mids.length-1)%mids.length],after=mids[i];
    polygons.push([p,after,before]);
    if(corners.length===4)polygons.push([before,after,face.center]);
  }
  if(corners.length===3)polygons.push(mids);
  return polygons;
}

function cutPolygon(face,size){
  const equator=points.filter(p=>Math.abs(dot(p,face.normal))<1e-8);
  if(size===1)return inPlaneOrder(equator,face.normal);
  // On the unit sphere adjacent vertices have dot product 1/2.
  // Order 2 bisects the edges from the selected face to the equator.
  const cut=[];
  for(const id of face.corners){
    for(const p of equator){
      if(Math.abs(dot(points[id],p)-.5)<1e-8)cut.push(midpoint(points[id],p));
    }
  }
  return inPlaneOrder(cut,face.normal);
}

export class Cuboctahedron extends PolyhedralPuzzle{
  constructor(size=2){
    if(size!==1 && size!==2)throw new RangeError('Cuboctahedron supports orders 1 and 2');
    const tiles=faces.flatMap((face,index)=>facePolygons(face,size).map(polygon=>({
      face:index,control:index,points:polygon
    })));
    super(size,shape,rules,tiles);
    const centers=this.tiles.map(tile=>polygonCenter(tile.points));
    for(const [index,axis] of axes.entries()){
      const {key,direction,turnAngle}=axis;
      const destination=vertexPermutation(centers,direction,-turnAngle);
      const cut=cutPolygon(faces[index],size);
      const height=dot(cut[0],direction);
      const pairs=[];
      centers.forEach((p,from)=>{
        if(dot(p,direction)>height)pairs.push([from,destination[from]]);
      });
      this.registerTurn(key,1,pairs,direction,cut,turnAngle);
    }
  }
}
