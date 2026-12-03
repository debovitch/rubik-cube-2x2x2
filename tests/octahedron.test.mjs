import assert from 'node:assert/strict';
import test from 'node:test';
import {add,dot,mul,rotate} from '../dist/geometry.js';
import {opposite} from '../dist/moves.js';
import {Octahedron,moveName,readMove} from '../dist/octahedron.js';
import {cameraDistance} from '../dist/skybox.js';

const first=new Octahedron(1);
const home=first.fresh();
test('order 1: a clockwise or inverse quarter-turn moves exactly one square pyramid',()=>{
  const {axes,faces,points}=first.shape;
  assert.equal(first.tiles.length,8);
  assert.equal(axes.length,6);
  assert.equal(first.moves.size,12);
  assert.equal(readMove('2U',1),null);
  assert.equal(readMove('A',1),null);
  for(const {key,direction} of axes)for(const inverse of [false,true]){
    const move=moveName(key,1,inverse),{pose}=first.moves.get(move);
    assert.equal(readMove(move,1).inverse,inverse);
    assert.equal(pose.turnAngle,Math.PI/2);
    assert.deepEqual(new Set(pose.cut.map(p=>p.join())),new Set(points.filter(p=>dot(p,direction)===0).map(p=>p.join())));
    assert.equal(pose.moving.size,4);
    const next=first.turn(home,move);
    for(const [to,from] of next.entries()){
      const moving=dot(faces[from].center,direction)>0;
      assert.equal(pose.moving.has(from),moving);
      const expected=moving?rotate(faces[from].center,direction,(inverse?1:-1)*Math.PI/2):faces[from].center;
      assert(Math.hypot(...add(faces[to].center,mul(expected,-1)))<1e-8);
    }
    assert(!first.solved(next));
    assert.deepEqual(first.turn(next,opposite(move)),home);
    assert.deepEqual(Array(4).fill(move).reduce((s,m)=>first.turn(s,m),home),home);
  }
});

test('order 1: the six fixed vertex markers compare the four incident colors to their destinations',()=>{
  const {axes}=first.shape;
  assert(axes.every((_,i)=>first.vertexStatus(home,i)==='gold'));
  for(const axis of axes){
    const next=first.turn(home,axis.key);
    for(const [vertex,other] of axes.entries()){
      const alignment=dot(axis.direction,other.direction);
      assert.equal(first.vertexStatus(next,vertex),alignment===1?'silver':alignment===-1?'gold':'misplaced');
    }
  }
  const word=['U','R','F',"L'",'D'];
  const play=(s,m)=>first.turn(s,m);
  const mixed=word.reduce(play,home);
  assert(!first.solved(mixed));
  assert.deepEqual(word.reverse().map(opposite).reduce(play,mixed),home);
});

test('order 1: the octahedral room and square-based pyramids follow the solved face colors',()=>{
  const {room,faces,pyramids,axes,points}=first.shape;
  assert.equal(room.length,8);
  for(const [i,wall] of room.entries()){
    assert.equal(wall.color,faces[i].color);
    assert.equal(wall.corners.length,3);
    for(const [j,p] of wall.corners.entries()){
      assert(dot(p,faces[i].normal)>cameraDistance);
      assert.deepEqual(mul(p,1/Math.hypot(...p)),points[faces[i].corners[j]]);
    }
  }
  assert.equal(pyramids.length,6);
  for(const [i,pyramid] of pyramids.entries()){
    const base=pyramid.find(f=>f.points.length===4),sides=pyramid.filter(f=>f.points.length===3);
    assert.equal(sides.length,4);
    const edges=base.points.map((p,j)=>Math.hypot(...add(p,mul(base.points[(j+1)%4],-1))));
    assert(edges.every(length=>Math.abs(length-edges[0])<1e-8));
    for(const side of sides){
      const face=faces.find(f=>f.color===side.color);
      assert(face.corners.includes(i));
      assert(dot(side.normal,face.normal)>.9);
    }
    assert(base.points.every(p=>dot(p,axes[i].point)>1));
  }
});

for(const size of [2,3]){
  const puzzle=new Octahedron(size);
  const {faces,axes}=puzzle.shape;
  const start=puzzle.fresh();
  const ids=start.map((_,i)=>i);
  const apply=(state,move)=>puzzle.turn(state,move);

  test(`order ${size}: eight faces and twelve equally subdivided edges`,()=>{
    assert.equal(new Set(start).size,8);
    assert.equal(start.length,8*size**2);
    const edges=new Set();
    for(const [index,face] of faces.entries()){
      const tiles=puzzle.tiles.filter(tile=>tile.face===index);
      assert.equal(tiles.length,size**2);
      for(const vertex of face.corners){
        const edge=face.corners.filter(i=>i!==vertex).sort((a,b)=>a-b);
        const coordinate=puzzle.shape.points[vertex].findIndex(x=>x!==0);
        const positions=tiles.flatMap(tile=>tile.points).filter(p=>p[coordinate]===0);
        assert.equal(new Set(positions.map(p=>p.join(','))).size,size+1);
        edges.add(edge.join(','));
      }
    }
    assert.equal(edges.size,12);
  });

  test(`order ${size}: every face and depth performs the physical third-turn`,()=>{
    const centroid=tile=>mul(tile.points.reduce(add),1/3);
    for(const axis of axes)for(let depth=1;depth<size;depth++){
      const move=moveName(axis.key,depth);
      const next=puzzle.turn(ids,move);
      const threshold=(1-2*depth/size)/Math.sqrt(3);
      assert.equal(new Set(next).size,ids.length);
      for(const [to,from] of next.entries()){
        const center=centroid(puzzle.tiles[from]);
        const expected=dot(center,axis.direction)>threshold?rotate(center,axis.direction,-2*Math.PI/3):center;
        const actual=centroid(puzzle.tiles[to]);
        assert(Math.hypot(...add(actual,mul(expected,-1)))<1e-8);
      }
      assert.equal(puzzle.solved(apply(start,move)),false);
      assert.deepEqual(apply(next,opposite(move)),ids);
      assert.deepEqual(apply(apply(next,move),move),ids);
    }
    assert.equal(readMove('2A',size)?.depth??null,size===2?null:2);
    assert.equal(readMove('I',size),null);
    assert.notDeepEqual(['A','B'].reduce(apply,start),['B','A'].reduce(apply,start));
    const moves=puzzle.rules.scramble(size);
    const mixed=moves.reduce(apply,ids);
    assert.deepEqual(moves.reverse().map(opposite).reduce(apply,mixed),ids);
  });
}
