import assert from 'node:assert/strict';
import test from 'node:test';
import {Icosahedron} from '../dist/icosahedron.js';
import {add,dot,mul,rotate} from '../dist/geometry.js';
import {opposite} from '../dist/moves.js';

const subtract=(a,b)=>add(a,mul(b,-1));
const near=(a,b)=>Math.hypot(...subtract(a,b))<1e-8;

for(const size of [2,3]){
  const puzzle=new Icosahedron(size),{axes,faces,points}=puzzle.shape;
  const fresh=puzzle.fresh(),ids=fresh.map((_,i)=>i);
  const play=(state,move)=>puzzle.turn(state,move);

  test(`icosahedron order ${size}: twenty faces and thirty equally divided edges`,()=>{
    assert.equal(points.length,12);
    assert.equal(faces.length,20);
    assert.equal(new Set(faces.map(f=>f.color)).size,20);
    const edges=new Map();
    for(const [index,face] of faces.entries()){
      const tiles=puzzle.tiles.filter(t=>t.face===index);
      assert.equal(tiles.length,size**2);
      for(const [i,a] of face.corners.entries()){
        const b=face.corners[(i+1)%3],edge=subtract(points[b],points[a]);
        const stops=new Set();
        for(const p of tiles.flatMap(t=>t.points)){
          const t=dot(subtract(p,points[a]),edge)/dot(edge,edge);
          if(!near(p,add(points[a],mul(edge,t))))continue;
          const stop=Math.round(t*size);
          assert(Math.abs(t*size-stop)<1e-8 && stop>=0 && stop<=size);
          stops.add(stop);
        }
        assert.equal(stops.size,size+1);
        const key=[a,b].sort((a,b)=>a-b).join(',');
        edges.set(key,Math.hypot(...edge));
      }
    }
    assert.equal(edges.size,30);
    assert(Math.max(...edges.values())-Math.min(...edges.values())<1e-8);
  });

  test(`icosahedron order ${size}: every layer follows its physical 72-degree rotation`,()=>{
    for(const axis of axes){
      assert.equal(axis.visibleFaces.length,5);
      const neighbourHeight=Math.max(...points.filter(p=>p!==axis.point).map(p=>dot(p,axis.direction)));
      for(let depth=1;depth<=size;depth++){
        const move=puzzle.rules.moveName(axis.key,depth);
        for(const inverse of [false,true]){
          const label=puzzle.rules.moveName(axis.key,depth,inverse);
          assert.deepEqual(puzzle.rules.readMove(label,size),{face:axis.key,axis:axes.indexOf(axis),depth,inverse});
        }
        const threshold=1-(1-neighbourHeight)*depth/size;
        const next=play(ids,move),{cut,moving}=puzzle.moves.get(move).pose;
        assert.equal(cut.length,5);
        assert(cut.every(p=>Math.abs(dot(p,axis.direction)-threshold)<1e-8));
        assert.equal(moving.size,5*depth**2);
        assert.equal(new Set(next).size,ids.length);
        for(const [to,from] of next.entries()){
          const source=puzzle.tiles[from].points,destination=puzzle.tiles[to].points;
          const heights=source.map(p=>dot(p,axis.direction)-threshold);
          assert(Math.min(...heights)>-1e-8 || Math.max(...heights)<1e-8);
          const above=Math.max(...heights)>1e-8;
          assert.equal(moving.has(from),above);
          for(const p of source){
            const expected=above?rotate(p,axis.direction,-2*Math.PI/5):p;
            assert(destination.some(q=>near(q,expected)));
          }
        }
        const turned=play(fresh,move);
        assert.notDeepEqual(turned,fresh);
        // The widest turn permutes five whole faces. Starting from solid
        // colours, those faces stay monochrome even though their colours move.
        assert.equal(puzzle.solved(turned),depth===size);
        assert.deepEqual(play(next,opposite(move)),ids);
        assert.deepEqual(Array(5).fill(move).reduce(play,ids),ids);
      }
    }
    const mix=puzzle.rules.scramble(size);
    assert(mix.every(move=>puzzle.rules.readMove(move,size)));
    assert.deepEqual(mix.toReversed().map(opposite).reduce(play,mix.reduce(play,ids)),ids);
    assert.equal(puzzle.rules.readMove('m',size),null);
    assert.equal(puzzle.rules.readMove('a',size).depth,1);
    assert.equal(puzzle.rules.readMove('A',size).depth,2);
    assert.equal(puzzle.rules.readMove("3A'",size)?.depth??null,size===3?3:null);
    for(const invalid of ['3a','4A','2A','3M'])assert.equal(puzzle.rules.readMove(invalid,size),null);
    const a=puzzle.rules.moveName('A',size),b=puzzle.rules.moveName('B',size);
    assert.notDeepEqual([a,b].reduce(play,ids),[b,a].reduce(play,ids));
  });
}
