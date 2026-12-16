import assert from 'node:assert/strict';
import test from 'node:test';
import {commandLibrary,maxMoves} from '../dist/commands.js';
import {catalogs} from '../dist/models.js';
import * as cube from '../dist/cube.js';
import {opposite} from '../dist/moves.js';

const {addCommand,loadCommands,saveCommands,removeCommand,notation}=commandLibrary({slug:'2x2x2',size:2});

const t=['U',"F'","L'"];
const repeat=(moves,n)=>Array(n).fill(moves).flat();
const library=()=>addCommand(addCommand(loadCommands(),'A','T^5 R'),'C','A^2 T');

test('examples, superscripts and nested powers',()=>{
  const [base,five,fifteen,a,c]=library();
  assert.deepEqual(base.moves,t);
  assert.deepEqual(five.moves,repeat(t,5));
  assert.deepEqual(fifteen.moves,repeat(t,15));
  assert.deepEqual(a.moves,[...five.moves,'R']);
  assert.deepEqual(c.moves,[...a.moves,...a.moves,...t]);
  assert.equal(notation("t^15 f'"),'T¹⁵ F′');
  assert.deepEqual(addCommand(library(),'','C³').at(-1).moves,repeat(c.moves,3));
  assert.deepEqual(addCommand(library(),'X',"t’ F′^2").at(-1).moves,['L','F',"U'","F'","F'"]);
});

test('deletion expands direct calls only, including after reload and name reuse',context=>{
  const data=new Map();
  globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  context.after(()=>delete globalThis.localStorage);
  const original=addCommand(library(),'TT',"T T' A");
  const remaining=removeCommand(original,'T');
  assert.equal(remaining.find(c=>c.name==='A').source,[...repeat(t,5),'R'].join(' '));
  assert.equal(remaining.find(c=>c.name==='C').source,"A^2 U F' L'");
  assert.equal(remaining.at(-1).source,"U F' L' L F U' A");
  saveCommands(addCommand(remaining,'T','D'));
  const restored=loadCommands();
  assert.deepEqual(restored.slice(0,-1).map(c=>c.moves),original.slice(1).map(c=>c.moves));
  assert.deepEqual(restored.at(-1).moves,['D']);
  saveCommands([]);
  assert.deepEqual(loadCommands(),[]);
});

test('removing a composite fully expands its own dependencies only at call sites',()=>{
  const commands=library();
  const c=removeCommand(commands,'A').at(-1);
  assert.equal(c.source,[...repeat(commands[3].moves,2),'T'].join(' '));
  assert.deepEqual(c.moves,commands[4].moves);
});

test('unknown, reserved, duplicate, malformed and oversized definitions are rejected',()=>{
  const commands=library();
  for(const [name,source] of [['R','U'],['A','U'],['X','X'],['X',''],['X','T^0'],['X','U^'],['X','Q'],['X','C^999999999'],['X','U^'+maxMoves+' R']]){
    assert.throws(()=>addCommand(commands,name,source));
  }
});

const games=Object.values(catalogs).flatMap(c=>c.series.flatMap(({Puzzle,models})=>
  models.map(model=>({model,puzzle:Puzzle?new Puzzle(model.size):null}))));

for(const {model,puzzle} of games){
  test(model.slug+' supports all its layers, inverse calls and isolated storage',context=>{
    const data=new Map();
    globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
    context.after(()=>delete globalThis.localStorage);
    const lib=commandLibrary(model,puzzle);
    const {size}=model;
    const commands=lib.loadCommands();
    assert.deepEqual(commands.map(c=>c.moves.length),[3,15,45]);
    const initial=puzzle?puzzle.fresh():cube.fresh(size);
    const turn=(s,m)=>puzzle?puzzle.turn(s,m):cube.turn(s,m,size);
    const moves=lib.layers.flatMap(layer=>layer.flatMap(m=>[m,opposite(m)]));
    if(puzzle)assert.deepEqual(new Set(moves),new Set(puzzle.moves.keys()));
    for(const move of moves){
      assert.deepEqual(lib.addCommand(commands,'P',move).at(-1).moves,[move]);
      assert.throws(()=>lib.addCommand(commands,move,commands[0].source));
    }
    const source=lib.layers.map((layer,i)=>i%2?opposite(layer.at(-1)):layer[0]).join(' ');
    const withP=lib.addCommand(commands,'P',source);
    const withQ=lib.addCommand(withP,'Q',"P^2 T'");
    const nested=lib.addCommand(withQ,'Z',"Q^2 P");
    assert.equal(lib.notation(source),source.replaceAll("'",'′'));
    const expanded=nested.at(-1).moves;
    const back=expanded.slice().reverse().map(opposite);
    const restored=back.reduce(turn,expanded.reduce(turn,initial));
    // Coordinates may have signed zero after rotation, as in cube.test.mjs.
    const snapshot=pieces=>pieces.map(({p,stickers})=>[p.join(','),...Object.values(stickers).map(n=>n.join(','))]);
    if(puzzle)assert.deepEqual(restored,initial);
    else assert.deepEqual(snapshot(restored),snapshot(initial));
    const remaining=lib.removeCommand(nested,'P');
    assert.equal(remaining.at(-1).source,'Q^2 '+source);
    lib.saveCommands(lib.addCommand(remaining,'P','T'));
    assert.deepEqual(lib.loadCommands().find(c=>c.name==='Z').moves,expanded);
    assert.deepEqual([...data.keys()],[model.slug==='2x2x2'?'atelier-cube.commands.v1':'atelier-cube.'+model.slug+'.commands.v1']);
    assert.throws(()=>lib.addCommand(commands,'P','4A'));
  });
}

test('existing Pocket Cube definitions survive opening every other game',context=>{
  const key='atelier-cube.commands.v1';
  const saved=JSON.stringify([['T',"U F' L'"],['P',"T^5 R'"]]);
  const data=new Map([[key,saved]]);
  globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  context.after(()=>delete globalThis.localStorage);
  for(const {model,puzzle} of games){
    const lib=commandLibrary(model,puzzle);
    if(model.slug!=='2x2x2')lib.saveCommands(lib.addCommand(lib.loadCommands(),'P','T'));
  }
  assert.equal(data.size,games.length);
  assert.equal(data.get(key),saved);
  assert.equal(loadCommands().at(-1).source,"T^5 R'");
});
