import assert from 'node:assert/strict';
import test from 'node:test';
import {faces,fresh,moveName,opposite,readMove,solved,turn} from '../dist/cube.js';

// Keep the identity, position and sticker directions of each individual piece.
function snapshot(pieces){
  return pieces.map(({p,stickers})=>[p.join(','),...Object.values(stickers).map(n=>n.join(','))]);
}

for(const size of [2,3,4]){
  test(`every layer of the ${size}×${size}×${size} turns independently and reversibly`,()=>{
    const start=fresh(size);
    const apply=(state,move)=>turn(state,move,size);
    assert.equal(start.length,size**3-(size-2)**3);
    assert.equal(start.flatMap(piece=>Object.keys(piece.stickers)).length,6*size**2);
    for(const face of Object.keys(faces)){
      for(let depth=1;depth<=Math.ceil(size/2);depth++){
        const move=moveName(face,depth);
        const once=apply(start,move);
        assert.equal(once.filter((piece,i)=>piece!==start[i]).length,depth===1?size**2:4*size-4);
        assert.equal(solved(once),false);
        assert.deepEqual(snapshot(apply(once,opposite(move))),snapshot(start));
        assert.deepEqual(snapshot([move,move,move].reduce(apply,once)),snapshot(start));
      }
    }
    assert.equal(readMove(moveName('R',Math.ceil(size/2)+1),size),null);
  });
}

test('the two inside slices of the 4×4×4 complete a whole-cube rotation',()=>{
  const apply=(state,move)=>turn(state,move,4);
  const start=fresh(4);
  const aligned=['R','2R',"2L'","L'"].reduce(apply,start);
  assert(solved(aligned));
  assert.notDeepEqual(snapshot(aligned),snapshot(start));
  assert.deepEqual(snapshot(['L','2L',"2R'","R'"].reduce(apply,aligned)),snapshot(start));
});
