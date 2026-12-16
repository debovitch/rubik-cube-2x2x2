import {opposite} from './moves.js';
import * as cube from './cube.js';

export const maxMoves=4096;
const superscripts='⁰¹²³⁴⁵⁶⁷⁸⁹';
const clean=text=>text.trim().replace(/[’′‘]/g,"'")
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,s=>'^'+[...s].map(c=>superscripts.indexOf(c)).join(''))
  .replace(/\s+/g,' ');
const symbolPattern=/^[A-Z][A-Z0-9]*$/;
const powerPattern=/^([A-Za-z][A-Z0-9]*|[23][A-Z])\^[1-9]\d*$/;

export function commandLibrary({slug,size},puzzle){
  const key=slug==='2x2x2'?'atelier-cube.commands.v1':`atelier-cube.${slug}.commands.v1`;
  const rules=puzzle?.rules??cube;
  const keys=puzzle?puzzle.shape.axes.map(a=>a.key):Object.keys(cube.faces);
  const depths=rules.maxDepth?.(size)??Math.ceil(size/2);
  const layers=Array.from({length:depths},(_,i)=>keys.map(k=>rules.moveName(k,i+1)));
  const moveset=new Set(layers.flat());
  const caseSensitive=layers[0][0]!==keys[0];
  const sample=moveset.has('F') && moveset.has('U') && moveset.has('L') && !caseSensitive
    ?"U F' L'":layers[0].slice(0,3).map((m,i)=>i?opposite(m):m).join(' ');
  const defaults=[['T',sample],['T^5','T^5'],['T^15','T^15']];

  // Lowercase tips and uppercase layers must survive display, storage and deletion.
  const normalize=text=>clean(text).split(' ').map(token=>{
    const base=token.split(/['^]/)[0];
    return moveset.has(base)?token:token.toUpperCase();
  }).join(' ');
  const notation=text=>normalize(text).replaceAll("'",'′')
    .replace(/\^(\d+)/g,(_,digits)=>[...digits].map(d=>superscripts[d]).join(''));
  const validName=name=>typeof name==='string' && (powerPattern.test(name) ||
    (symbolPattern.test(name) && !keys.includes(name)));

  // Only earlier commands can be referenced. Keep source tokens for direct substitution.
  function expand(token,commands){
    const match=/^([a-zA-Z0-9]+)(')?(?:\^([1-9]\d*))?$/.exec(token);
    if(!match)throw Error('Écriture incorrecte pour « '+token+' ».');
    const [,name,prime,power=1]=match;
    let word=moveset.has(name)?[name]:commands.find(c=>c.name===name)?.moves;
    if(!word)throw Error('Mouvement ou commande inconnu : '+name+'.');
    if(word.length*power>maxMoves)throw Error('Maximum de '+maxMoves+' rotations par commande.');
    if(prime)word=[...word].reverse().map(opposite);
    const moves=[];
    for(let i=0;i<power;i++)moves.push(...word);
    return moves;
  }
  function compile(commands,name,source){
    if(!validName(name))throw Error('Choisissez un nom commençant par une lettre, sans espace. Lettres réservées : '+keys.join(', ')+'.');
    if(commands.some(c=>c.name===name))throw Error('Ce nom existe déjà.');
    if(!source)throw Error('Saisissez une séquence.');
    const moves=[];
    for(const token of source.split(' ')){
      const part=expand(token,commands);
      if(moves.length+part.length>maxMoves)throw Error('Maximum de '+maxMoves+' rotations par commande.');
      moves.push(...part);
    }
    return {name,source,moves};
  }
  function addCommand(commands,symbol,sequence){
    const source=normalize(sequence);
    const name=normalize(symbol)||(powerPattern.test(source)?source:'');
    if(name.includes('^') && name!==source)throw Error('Utilisez un nom sans exposant pour une séquence composée.');
    return [...commands,compile(commands,name,source)];
  }
  function decode(rows){
    const commands=[];
    for(const [name,source] of rows)commands.push(compile(commands,name,source));
    return commands;
  }
  function loadCommands(){
    try{return decode(JSON.parse(localStorage.getItem(key))??defaults);}
    catch{return decode(defaults);}
  }
  function saveCommands(commands){
    localStorage.setItem(key,JSON.stringify(commands.map(({name,source})=>[name,source])));
  }
  function removeCommand(commands,name){
    return commands.filter(c=>c.name!==name).map(command=>{
      const source=command.source.split(' ').map(token=>{
        if(token.split(/['^]/)[0]!==name)return token;
        return expand(token,commands).join(' ');
      }).join(' ');
      return {...command,source};
    });
  }
  return {addCommand,loadCommands,saveCommands,removeCommand,notation,validName,layers,caseSensitive};
}
