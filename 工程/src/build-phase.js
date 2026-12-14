// Release lexical references only after the world, its static batches
// and the first frame exist. JS modules are singletons. On WebGL context
// loss the offline document is reloaded and starts a new construction phase.
const finish=[];
export function onBuilt(f){finish.push(f);}
export function finishBuild(){
 for(const f of finish)f();
 finish.length=0;
}
