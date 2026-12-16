// Both renderers use one timeline, including when a saved sequence resumes.
export class TurnAnimation{
  showSteps(steps,state,duration,{elapsed=0,travel=1,reduced=false,onStep}={}){
    cancelAnimationFrame(this.frame);
    this.animation?.complete();
    this.animation=null;
    this.state=state;
    if(!steps.length || elapsed>=duration){
      this.draw();
      return Promise.resolve();
    }
    // One clock for the whole movement avoids accumulating a frame of delay at each turn.
    const slot=duration/steps.length;
    return new Promise(complete=>{
      this.animation={steps,duration,slot,travel,reduced,onStep,index:-1,start:performance.now()-elapsed,complete};
      this.draw();
    });
  }
  currentTurn(){
    const a=this.animation;
    if(!a)return null;
    const elapsed=performance.now()-a.start;
    if(elapsed>=a.duration){
      this.animation=null;
      a.complete();
      return null;
    }
    const position=elapsed/a.slot;
    const index=Math.min(a.steps.length-1,Math.floor(position));
    const step=a.steps[index];
    if(index!==a.index){a.index=index;a.onStep?.(index,step.move);}
    const progress=a.reduced?1:Math.min(1,(position-index)/a.travel);
    if(progress===1)return {state:a.steps[index+1]?.before??this.state};
    return {state:step.before,move:step.move,fraction:progress*progress*(3-2*progress)};
  }
}
