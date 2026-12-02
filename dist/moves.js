export const opposite=move=>move.endsWith("'")?move.slice(0,-1):move+"'";
export const scrambleLength=18;

export function randomMoves(options,maxDepth,moveName){
  const sequence=[];
  let previousFace;
  for(let i=0;i<scrambleLength;i++){
    const allowed=options.filter(f=>f!==previousFace);
    const f=allowed[Math.floor(Math.random()*allowed.length)];
    const depth=1+Math.floor(Math.random()*maxDepth);
    sequence.push(moveName(f,depth,Math.random()<.5));
    previousFace=f;
  }
  return sequence;
}

export function faceTurnRules(keys,maxDepth){
  const moveName=(key,depth=1,inverse=false)=>(depth===1?'':String(depth))+key+(inverse?"'":'');
  function readMove(move,size){
    const match=typeof move==='string' && /^(2?)([A-Z])('?)$/.exec(move);
    if(!match || !keys.includes(match[2]))return null;
    const depth=match[1]?2:1;
    return depth<=maxDepth(size)?{face:match[2],depth,inverse:!!match[3]}:null;
  }
  return {maxDepth,moveName,readMove,scramble:size=>randomMoves(keys,maxDepth(size),moveName)};
}

// For vertex turns, a lowercase letter turns the tip and an uppercase
// letter turns it together with the next layer.
export function vertexTurnRules(keys){
  const maxDepth=size=>size-1;
  const moveName=(key,depth,inverse=false)=>(depth===1?key.toLowerCase():key)+(inverse?"'":'');
  function readMove(move,size){
    if(typeof move!=='string' || !/^[a-zA-Z]'?$/.test(move))return null;
    const face=move[0].toUpperCase(),axis=keys.indexOf(face);
    const depth=move[0]===face?2:1;
    return axis>=0 && depth<=maxDepth(size)?{face,axis,depth,inverse:move.endsWith("'")}:null;
  }
  return {maxDepth,moveName,readMove,scramble:size=>randomMoves(keys,maxDepth(size),moveName)};
}
