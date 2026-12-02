import assert from 'node:assert/strict';
import test from 'node:test';
import {add,dot,mul,rotate} from '../dist/geometry.js';
import {opposite} from '../dist/moves.js';
import {Octahedron,moveName,readMove} from '../dist/octahedron.js';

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
