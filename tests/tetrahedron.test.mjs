import assert from 'node:assert/strict';
import test from 'node:test';
import {add,dot,mul,rotate} from '../dist/geometry.js';
import {opposite} from '../dist/moves.js';
import {Tetrahedron,moveName,vertices,scramble} from '../dist/tetrahedron.js';

for(const size of [2,3]){
  test(`order ${size} has the requested subdivisions and physical 120-degree turns`,()=>{
    const puzzle=new Tetrahedron(size);
    const start=puzzle.fresh();
    for(let i=0;i<4;i++){
      const side=puzzle.tiles.filter(tile=>tile.face===i);
      assert.equal(side.length,size**2);
      for(let j=0;j<i;j++){
        const edgePoints=side.flatMap(tile=>tile.points).filter(p=>
          Math.abs(dot(p,vertices[j].point)+1/3)<1e-8);
        assert.equal(new Set(edgePoints.map(p=>p.join(','))).size,size+1);
      }
    }
    const ids=puzzle.tiles.map((_,i)=>i);
    for(const vertex of vertices)for(let depth=1;depth<size;depth++){
      const move=moveName(vertex.key,depth);
      const next=puzzle.turn(ids,move);
      assert.equal(next.filter((v,i)=>v!==i).length,3*depth**2);
      assert.equal(new Set(next).size,ids.length);
      assert.deepEqual(puzzle.turn(next,opposite(move)),ids);
      assert.deepEqual(puzzle.turn(puzzle.turn(next,move),move),ids);
      assert.equal(puzzle.solved(puzzle.turn(start,move)),false);
      for(const [to,from] of next.entries()){
        if(to===from)continue;
        const centroid=index=>mul(puzzle.tiles[index].points.reduce(add),1/3);
        const rotated=rotate(centroid(from),vertex.point,-2*Math.PI/3);
        assert(Math.hypot(...rotated.map((x,k)=>x-centroid(to)[k]))<1e-8);
      }
    }
    const apply=(s,m)=>puzzle.turn(s,m);
    const moves=scramble(size);
    const inverse=[...moves].reverse().map(opposite);
    assert.deepEqual([...moves,...inverse].reduce(apply,start),start);
  });
}
