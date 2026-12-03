import assert from 'node:assert/strict';
import test from 'node:test';
import {Cuboctahedron} from '../dist/cuboctahedron.js';
import {faces as cubeFaces} from '../dist/cube.js';
import {dot,rotate} from '../dist/geometry.js';
import {opposite} from '../dist/moves.js';

const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const tolerance=1e-8;

test('order 1: all 24 edges and all eight triangles stay whole; only square diagonals are cut',()=>{
  const puzzle=new Cuboctahedron(1);
  const {points,faces}=puzzle.shape;
  assert.equal(points.length,12);
  assert.equal(faces.filter(f=>f.corners.length===4).length,6);
  assert.equal(faces.filter(f=>f.corners.length===3).length,8);
  assert.equal(new Set(faces.map(f=>f.color)).size,14);
  const neighbours=new Map();
  assert.equal(puzzle.tiles.length,32);
  for(const [index,{corners,center}] of faces.entries()){
    const tiles=puzzle.tiles.filter(t=>t.face===index);
    assert.equal(tiles.length,corners.length===4?4:1);
    for(const tile of tiles){
      assert.equal(tile.points.length,3);
      if(corners.length===4)assert(tile.points.some(p=>distance(p,center)<tolerance));
    }
    for(const [i,a] of corners.entries()){
      const b=corners[(i+1)%corners.length];
      assert(Math.abs(distance(points[a],points[b])-1)<tolerance);
      const onEdge=tiles.filter(t=>[a,b].every(v=>t.points.some(p=>distance(p,points[v])<tolerance)));
      assert.equal(onEdge.length,1);
      const key=[a,b].sort((a,b)=>a-b).join(',');
      neighbours.set(key,[...(neighbours.get(key)??[]),corners.length]);
    }
  }
  assert.equal(neighbours.size,24);
  for(const sides of neighbours.values())assert.deepEqual(sides.sort(),[3,4]);
});

test('order 2 retains its 80 stickers with a midpoint on every edge',()=>{
  const puzzle=new Cuboctahedron(2);
  const {points,faces}=puzzle.shape;
  assert.equal(puzzle.tiles.length,80);
  for(const [index,{corners}] of faces.entries()){
    const tiles=puzzle.tiles.filter(t=>t.face===index);
    assert.equal(tiles.length,corners.length===4?8:4);
    for(const [i,a] of corners.entries()){
      const b=corners[(i+1)%corners.length];
      const midpoint=points[a].map((v,j)=>(v+points[b][j])/2);
      assert(tiles.some(t=>t.points.some(p=>distance(p,midpoint)<tolerance)));
    }
  }
});

for(const size of [1,2]){
  const puzzle=new Cuboctahedron(size);
  const {points,faces,axes}=puzzle.shape;
  const fresh=puzzle.fresh(),ids=fresh.map((_,i)=>i);
  const play=(state,move)=>puzzle.turn(state,move);
  test(`order ${size}: the six square faces match the cube and its room by direction`,()=>{
    assert.equal(puzzle.shape.skybox,true);
    for(const cubeFace of Object.values(cubeFaces)){
      const index=faces.findIndex(f=>f.corners.length===4 && dot(f.normal,cubeFace.n)>1-tolerance);
      assert(index>=0);
      assert.equal(faces[index].color,cubeFace.color);
      assert.equal(axes[index].color,cubeFace.color);
    }
  });
  test(`order ${size}: each face rotates exactly the selected side of its cut by 90 or 120 degrees`,()=>{
    assert.equal(axes.length,14);
    assert.equal(puzzle.moves.size,28);
    for(const [index,{key,direction}] of axes.entries()){
      const face=faces[index],sides=face.corners.length,angle=2*Math.PI/sides;
      const {pose}=puzzle.moves.get(key);
      assert.equal(pose.turnAngle,angle);
      const height=size===1?0:dot(face.center,direction)/2;
      for(const point of pose.cut)assert(Math.abs(dot(point,direction)-height)<tolerance);
      if(size===2){
        assert.equal(pose.cut.length,2*sides);
        assert.equal(pose.moving.size,sides===4?24:19);
      }else{
        const equator=points.filter(p=>Math.abs(dot(p,direction))<tolerance);
        assert.deepEqual(new Set(pose.cut),new Set(equator));
        assert.equal(pose.moving.size,16);
        const oppositeAxis=axes.find(axis=>dot(axis.direction,direction)<-1+tolerance);
        const oppositeHalf=puzzle.moves.get(oppositeAxis.key).pose.moving;
        for(const id of ids)assert.notEqual(pose.moving.has(id),oppositeHalf.has(id));
      }
      for(const move of [key,opposite(key)]){
        const result=play(ids,move);
        assert.equal(new Set(result).size,ids.length);
        for(const [to,from] of result.entries()){
          const tile=puzzle.tiles[from],moving=pose.moving.has(from);
          for(const p of tile.points){
            const signed=dot(p,direction)-height;
            assert(moving?signed>=-tolerance:signed<=tolerance);
            const end=moving?rotate(p,direction,move===key?-angle:angle):p;
            assert(puzzle.tiles[to].points.some(q=>distance(end,q)<tolerance));
          }
        }
      }
      const next=play(ids,key);
      assert.deepEqual(play(next,opposite(key)),ids);
      assert.deepEqual(Array(sides).fill(key).reduce(play,ids),ids);
      // A turn around a triangle permutes whole faces in a solved puzzle.
      const turned=play(fresh,key);
      assert.notDeepEqual(turned,fresh);
      assert.equal(puzzle.solved(turned),size===1 && sides===3);
    }
  });

  test(`order ${size}: square and triangular moves interact and a reversed scramble restores the game`,()=>{
    assert(puzzle.solved(fresh));
    assert.notDeepEqual(['A','G'].reduce(play,ids),['G','A'].reduce(play,ids));
    const mix=puzzle.rules.scramble(size);
    assert.equal(mix.length,18);
    assert(mix.every(move=>puzzle.rules.readMove(move,size)));
    assert.equal(puzzle.rules.readMove('O',size),null);
    assert.equal(puzzle.rules.readMove('2A',size),null);
    assert.deepEqual(mix.toReversed().map(opposite).reduce(play,mix.reduce(play,ids)),ids);
    // The goal is one colour per face, even when faces have different tile counts.
    assert(puzzle.solved(fresh.map(color=>(color+1)%14)));
    for(const i of ids.filter(i=>size===2 || faces[fresh[i]].corners.length===4)){
      const state=[...fresh];
      state[i]=(state[i]+1)%14;
      assert.equal(puzzle.solved(state),false);
    }
  });
}
