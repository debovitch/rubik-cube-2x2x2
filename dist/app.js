import './dev-navigation.js';
import {mountCommands} from './command-ui.js?v=commands-3';
import {maxMoves,commandLibrary} from './commands.js?v=commands-3';
import * as cube from './cube.js';
import {opposite,scrambleLength} from './moves.js';
import {CubeView} from './view.js?v=commands-3';
import {PolyhedronView} from './polyhedron-view.js?v=commands-3';
import {mountGame} from './game-ui.js?v=commands-3';
import {catalogs} from './models.js';

const el=id=>document.getElementById(id);
const gameRoot=el('game');
const size=Number(gameRoot.dataset.size);
const catalog=catalogs[gameRoot.dataset.catalog??'platon'];
const family=catalog.series.find(group=>group.id===(gameRoot.dataset.family??'cubic'));
const model=family.models.find(entry=>entry.size===size);
const puzzle=family.Puzzle?new family.Puzzle(size):null;
const cubic=!puzzle;
const vertexTurns=puzzle && !puzzle.shape.faceTurns;
const solid=cubic?'Cube':model.name;
mountGame(gameRoot,model,family.id,puzzle,catalog);
const storageKey=model.slug==='2x2x2'?'atelier-cube.game.v1':`atelier-cube.${model.slug}.game.v1`;
const {readMove,moveName,scramble}=puzzle?.rules??cube;
const fresh=()=>puzzle?puzzle.fresh():cube.fresh(size);
const turn=(state,move)=>puzzle?puzzle.turn(state,move):cube.turn(state,move,size);
const solved=state=>puzzle?puzzle.solved(state):cube.solved(state);
const controls=puzzle?Object.fromEntries(puzzle.shape.axes.map(a=>[a.key,a])):cube.faces;
const depthPicker=el('layer-depth');
const initialDepth=depthPicker?.value;
const selectedDepth=()=>Number(depthPicker?.value??1);
const library=commandLibrary(model,puzzle);
const {notation,validName}=library;
const powerLabels={1:'T',5:'T⁵',15:'T¹⁵'};
const plainMove=m=>readMove(m,size)!==null;
const validPower=p=>cubic && [1,5,15].includes(p);
const powerEntry=e=>e && validPower(e.power) && Array.isArray(e.word) && e.word.length===3 && e.word.every(plainMove);
const commandEntry=e=>e && validName(e.name) && Array.isArray(e.moves) &&
  e.moves.length>0 && e.moves.length<=maxMoves && e.moves.every(plainMove);
const movesOf=e=>typeof e==='string'?[e]:e.moves??Array.from({length:e.power},()=>e.word).flat();
const inverseMoves=moves=>[...moves].reverse().map(opposite);
const entryLabel=e=>typeof e==='string'?e.replace("'",'′'):e.name?notation(e.name):powerLabels[e.power];
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const powerDuration=(power,reduced=reducedMotion())=>{
  const turnDuration=reduced?220:360;
  const speed=power===1?1:2;
  return 3*power*turnDuration/speed;
};
function durationOf(entry,reduced=reducedMotion()){
  if(!entry.name)return powerDuration(entry.power,reduced);
  return entry.moves.length*(reduced?220:360)/(entry.moves.length>3?2:1);
}
function validMotion({entry,duration}){
  if(commandEntry(entry))return [durationOf(entry,true),durationOf(entry,false)].includes(duration);
  return powerEntry(entry) && [660,1080,1100,1800,1980,3240,powerDuration(entry.power,true),powerDuration(entry.power,false)].includes(duration);
}
const blank=()=>({base:[],history:[],pending:[],motion:null,started:0,finished:0});
function restore(){
  try{
    const g=JSON.parse(localStorage.getItem(storageKey));
    if(!g || !Array.isArray(g.base) || !g.base.every(plainMove) ||
       !Array.isArray(g.history) || !g.history.every(e=>plainMove(e)||powerEntry(e)||commandEntry(e)) ||
       ![g.started,g.finished].every(t=>Number.isFinite(t)&&t>=0))return blank();
    g.pending??=[];
    if(!Array.isArray(g.pending) || !g.pending.every(plainMove))return blank();
    // Earlier versions saved each completed quarter turn of an in-flight power.
    // Only that pending operation has enough information to recover the button press.
    if(g.power){
      if(!validPower(g.power) || g.pending.length>3*g.power)return blank();
      const done=3*g.power-g.pending.length,first=g.history.length-done;
      if(first<0)return blank();
      const moves=[...g.history.slice(first),...g.pending];
      const entry={power:g.power,word:moves.slice(0,3)};
      if(!powerEntry(entry) || !movesOf(entry).every((m,i)=>m===moves[i]))return blank();
      const duration=powerDuration(entry.power);
      g.motion={entry,undo:false,start:Date.now()-duration*done/moves.length,duration};
      g.history.splice(first,done,entry);
      g.pending=[];
    }
    delete g.power;
    if(g.pending.length>scrambleLength)return blank();
    if(g.motion && (!validMotion(g.motion) || typeof g.motion.undo!=='boolean' ||
       !Number.isFinite(g.motion.start) || g.pending.length))return blank();
    return g;
  }catch{return blank();}
}
const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(puzzle?game:{...game,hiddenFaces:[...view.hiddenFaces],flipped:view.flipped}));}catch{}};
let game=restore(),state=[...game.base,...game.history.flatMap(movesOf)].reduce(turn,fresh()),reverse=false;
let playback=null;
const view=puzzle?new PolyhedronView(el('board'),puzzle,key=>playControl(key,reverse)):
  new CubeView(el('board'),play,updateFaceButtons,game.flipped===true,size);
if(cubic && Array.isArray(game.hiddenFaces))view.hiddenFaces=new Set(game.hiddenFaces.filter(f=>Object.hasOwn(controls,f)));
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function formatTime(){
  const elapsed=game.started?Math.max(0,Math.floor(((game.finished||Date.now())-game.started)/1000)):0;
  return [Math.floor(elapsed/60),elapsed%60].map(v=>String(v).padStart(2,'0')).join(':');
}
function updateTime(){const time=formatTime();if(el('timer').textContent!==time)el('timer').textContent=time;}
function refresh(){
  const phase=playback?(game.motion?'sequence':'mixing'):game.finished?'won':game.history.length?'play':game.base.length?'mixed':'ready';
  const labels={sequence:game.motion?(game.motion.undo?'Annulation de ':'')+entryLabel(game.motion.entry)+' en cours':'',mixing:'Mélange en cours',won:solid+' résolu !',play:'En jeu',mixed:solid+' mélangé',ready:'Prêt à jouer'};
  if(el('status').textContent!==labels[phase])el('status').textContent=labels[phase];
  el('status').dataset.phase=phase;
  el('count').textContent=game.history.length;el('undo').disabled=!!playback||!game.history.length;
  for(const btn of document.querySelectorAll('#mix,#reset,.face-btn,[data-command],#manage-commands'))btn.disabled=!!playback;
  for(const btn of document.querySelectorAll('[data-command]')){
    btn.classList.toggle('running',game.motion?.entry.name===btn.dataset.command);
  }
  view.orbitOnly=!!playback;
  const history=el('history');
  if(game.history.length){
    const tags=game.history.map(move=>{const tag=document.createElement('span');tag.textContent=entryLabel(move);return tag;});
    history.replaceChildren(...tags);history.scrollLeft=history.scrollWidth;
  }else history.textContent='Aucun coup joué';
  updateTime();save();
}
function startPlayerClock(){
  const now=Date.now();
  if(!game.started)game.started=now;
  else if(game.finished)game.started+=now-game.finished;
  game.finished=0;
}
function recordPlayerMove(move){
  game.history.push(move);
  if(solved(state))game.finished=Date.now();
  refresh();
}
function play(move){
  if(playback)return;
  startPlayerClock();
  const before=state;state=turn(state,move);
  view.show(state,before,move);
  recordPlayerMove(move);
}
function undo(){
  if(playback||!game.history.length)return;
  const entry=game.history.pop();
  startPlayerClock();
  if(!game.history.length)game.started=0;
  if(typeof entry!=='string'){
    beginSequence(entry,true);
    return;
  }
  const move=opposite(entry),before=state;
  state=turn(state,move);
  if(game.history.length && solved(state))game.finished=Date.now();
  view.show(state,before,move);refresh();
}
function indicateStep(index,move){
  playback.step=index+1;
  playback.move=move;
  updateFaceButtons(view.controlFrame);
}
function finishPlayback(){
  playback=null;
  el('mix-progress').hidden=true;
  updateFaceButtons(view.controlFrame);
  refresh();
}
async function animateMix(){
  playback={total:scrambleLength,step:0,move:''};
  refresh();
  el('mix-progress').hidden=false;
  while(game.pending.length){
    const move=game.pending[0],before=state;
    indicateStep(scrambleLength-game.pending.length,move);
    state=turn(state,move);
    await view.show(state,before,move,275);
    game.base.push(game.pending.shift());
    save();
    await pause(reducedMotion()?220:85);
  }
  finishPlayback();
}
function mix(){
  if(playback)return;
  let sequence;
  do{sequence=scramble(size);}while(solved(sequence.reduce(turn,state)));
  game={...blank(),base:[...game.base,...game.history.flatMap(movesOf)],pending:sequence};
  animateMix();
}
function playSequence(entry){
  if(playback)return;
  startPlayerClock();
  game.history.push(entry);
  beginSequence(entry,false);
}
function beginSequence(entry,undo){
  game.motion={entry,undo,start:Date.now(),duration:durationOf(entry)};
  animateSequence(state);
}
async function animateSequence(before){
  const motion=game.motion;
  const forward=movesOf(motion.entry),moves=motion.undo?inverseMoves(forward):forward;
  // On reload the model already includes the complete history operation.
  let next=before??inverseMoves(moves).reduce(turn,state);
  const steps=moves.map(move=>{
    const step={before:next,move};
    next=turn(next,move);
    return step;
  });
  state=next;
  playback={total:moves.length,step:0,move:''};
  refresh();
  el('mix-progress').hidden=false;
  const reduced=reducedMotion();
  await view.showSteps(steps,state,motion.duration,{
    elapsed:Math.max(0,Date.now()-motion.start),
    travel:reduced?1:275/360,reduced,onStep:indicateStep
  });
  if(game.history.length && solved(state))game.finished=motion.start+motion.duration;
  game.motion=null;
  finishPlayback();
}
function reset(){
  view.hiddenFaces?.clear();
  if(depthPicker)depthPicker.value=initialDepth;
  view.setFlipped?.(false,false);
  game=blank();state=fresh();setDirection(false);view.center();view.show(state);refresh();
  el('reset-dialog').close();
}
function setDirection(inverse){
  reverse=inverse;
  el('forward').setAttribute('aria-pressed',String(!reverse));el('reverse').setAttribute('aria-pressed',String(reverse));
  updateFaceButtons(view.controlFrame);
}
function controlMove(move){
  const {face,depth,inverse}=readMove(move,size);
  return moveName(view.controlFrame?.[face]??face,depth,inverse);
}
function playControl(key,inverse){
  play(controlMove(moveName(key,selectedDepth(),inverse)));
}
function updateFaceButtons(frame){
  if(cubic){
    el('flip').setAttribute('aria-pressed',String(view.flipped));
    el('flip').title=view.flipped?'Remettre la face jaune en haut':'Mettre la face blanche en haut';
  }
  const activeMove=playback?.move?readMove(playback.move,size):null;
  let highlightedKey='';
  for(const button of document.querySelectorAll('.face-btn')){
    const key=button.dataset.face,target=frame?.[key]??key,face=controls[target];
    if(face.color)button.style.setProperty('--swatch',face.color);
    const highlighted=!!activeMove && target===activeMove.face;
    const inverse=highlighted?activeMove.inverse:reverse;
    const label=moveName(key,highlighted?activeMove.depth:selectedDepth(),inverse).replace("'",'′');
    button.querySelector('.key-letter').textContent=label;
    const side=puzzle?(vertexTurns?'Sommet ':'Face ')+face.name:controls[key].name;
    const color=puzzle?'':', face '+face.colorName;
    const description=side+' ('+label+')'+color+', sens '+(inverse?'inverse':'horaire');
    button.setAttribute('aria-label',description);
    button.title=description;
    button.classList.toggle('in-motion',highlighted);
    if(highlighted)highlightedKey=label;
    if(puzzle)continue;
    const toggle=button.nextElementSibling,hidden=view.hiddenFaces.has(target);
    const action=hidden?'Montrer':'Cacher';
    toggle.textContent=action;
    toggle.classList.toggle('layer-hidden',hidden);
    toggle.setAttribute('aria-label',action+' la couche extérieure '+controls[key].name+' ('+key+'), face '+face.colorName);
    toggle.title=toggle.getAttribute('aria-label');
  }
  if(activeMove){
    el('mix-progress').textContent=playback.step+'/'+playback.total+' · '+highlightedKey;
  }
}
for(const f of puzzle?Object.keys(controls):['U','L','F','R','B','D']){
  const face=controls[f];
  const tile=document.createElement('div');tile.className='face-tile';tile.style.gridArea=f;
  const button=document.createElement('button');button.className='face-btn';button.dataset.face=f;
  button.innerHTML='<span class="face-key"><i class="swatch"></i><span class="key-letter"></span></span><span class="face-name"></span>';
  button.querySelector('.face-name').textContent=face.name;
  button.addEventListener('click',()=>playControl(f,reverse));
  tile.append(button);el('face-grid').append(tile);
  if(puzzle)continue;
  const toggle=document.createElement('button');toggle.className='visibility-btn';toggle.dataset.visibility=f;
  toggle.setAttribute('aria-controls','board');
  toggle.addEventListener('click',()=>{
    const target=view.controlFrame[f];
    if(view.hiddenFaces.has(target))view.hiddenFaces.delete(target);
    else view.hiddenFaces.add(target);
    updateFaceButtons(view.controlFrame);
    view.draw();save();
  });
  tile.append(toggle);
}
depthPicker?.addEventListener('change',()=>updateFaceButtons(view.controlFrame));
mountCommands(el('custom-commands'),library,(name,moves)=>{
  playSequence({name,moves:moves.map(controlMove)});
});
el('mix').onclick=mix;el('undo').onclick=undo;el('forward').onclick=()=>setDirection(false);el('reverse').onclick=()=>setDirection(true);el('view').onclick=()=>view.center();
if(cubic)el('flip').onclick=()=>{view.setFlipped(!view.flipped);save();};
el('reset').onclick=()=>{if(game.base.length||game.history.length)el('reset-dialog').showModal();else reset();};
el('confirm-reset').onclick=reset;el('guide').onclick=()=>el('help-dialog').showModal();
for(const dlg of document.querySelectorAll('dialog')){
  for(const button of dlg.querySelectorAll('.close,.dialog-end'))button.onclick=()=>dlg.close();
  dlg.addEventListener('click',e=>{if(e.target!==dlg)return;const b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dlg.close();});
}
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.altKey||e.repeat)return;
  if(e.ctrlKey||e.metaKey){if(e.key.toLowerCase()==='z'&&!e.shiftKey){e.preventDefault();undo();}return;}
  const f=e.key.toUpperCase();
  if(Object.hasOwn(controls,f)){e.preventDefault();playControl(f,reverse!==e.shiftKey);return;}
  const dirs={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,-.14],ArrowDown:[0,.14]};
  if(dirs[e.key] && e.target!==depthPicker){e.preventDefault();view.orbit(...dirs[e.key]);}
});
setDirection(false);view.show(state);
if(game.motion)animateSequence();
else if(game.pending.length)animateMix();
else refresh();
setInterval(updateTime,250);
