import assert from 'node:assert/strict';
import test from 'node:test';
import {Dodecahedron} from '../dist/dodecahedron.js';
import {add,dot,mul,rotate} from '../dist/geometry.js';
import {opposite} from '../dist/moves.js';

const subtract=(a,b)=>add(a,mul(b,-1));
const near=(a,b)=>Math.hypot(...subtract(a,b))<1e-8;

for(const size of [2,3]){
  const puzzle=new Dodecahedron(size);
  const {faces,points,axes}=puzzle.shape;
  const fresh=puzzle.fresh(),ids=fresh.map((_,i)=>i);
  const play=(state,move)=>puzzle.turn(state,move);

  test(`dodecahedron order ${size}: twelve pentagons and thirty edges split equally`,()=>{
    assert.equal(points.length,20);
    assert.equal(new Set(fresh).size,12);
    const edges=new Map();
    for(const [index,face] of faces.entries()){
      assert.equal(face.corners.length,5);
      const tiles=puzzle.tiles.filter(tile=>tile.face===index);
      assert.equal(tiles.length,size===2?5:11);
      for(const [i,a] of face.corners.entries()){
        const b=face.corners[(i+1)%5],edge=subtract(points[b],points[a]);
        const stops=new Set();
        for(const p of tiles.flatMap(tile=>tile.points)){
          const t=dot(subtract(p,points[a]),edge)/dot(edge,edge);
          if(!near(p,add(points[a],mul(edge,t))))continue;
          assert(Math.abs(t*size-Math.round(t*size))<1e-8);
          stops.add(Math.abs(Math.round(t*size)));
        }
        assert.deepEqual(stops,new Set(size===2?[0,1,2]:[0,1,2,3]));
        const key=[a,b].sort((a,b)=>a-b).join(',');
        edges.set(key,(edges.get(key)??0)+1);
      }
    }
    assert.equal(edges.size,30);
    assert([...edges.values()].every(count=>count===2));
  });

  test(`dodecahedron order ${size}: all twelve turns carry the cut pieces through 72 degrees`,()=>{
    for(const {key,direction} of axes){
      const {pairs,pose}=puzzle.moves.get(key);
      assert.equal(pairs.length,size===2?15:26);
      const next=play(ids,key);
      assert.equal(new Set(next).size,ids.length);
      for(const [to,from] of next.entries()){
        const dest=puzzle.tiles[to].points;
        const start=puzzle.tiles[from].points;
        for(const p of start){
          const expected=pose.moving.has(from)?rotate(p,direction,-2*Math.PI/5):p;
          assert(dest.some(point=>near(point,expected)));
        }
      }
      assert.equal(puzzle.solved(play(fresh,key)),false);
      assert.deepEqual(play(next,opposite(key)),ids);
      assert.deepEqual(Array(5).fill(key).reduce(play,ids),ids);
    }
    assert.equal(puzzle.rules.readMove('2A',size),null);
    assert.equal(puzzle.rules.readMove('M',size),null);
    assert.notDeepEqual(['A','B'].reduce(play,ids),['B','A'].reduce(play,ids));
    const mix=puzzle.rules.scramble(size);
    assert(mix.every(move=>puzzle.rules.readMove(move,size)));
    assert.deepEqual(mix.toReversed().map(opposite).reduce(play,mix.reduce(play,ids)),ids);
  });
}
