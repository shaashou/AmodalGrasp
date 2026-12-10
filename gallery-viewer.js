const $=id=>document.getElementById(id),viewer=$('scene-viewer');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let scenes=[],current=null,sequence=0,objectURL=null,aborter=null,rotate=!reducedMotion.matches,loading=false,interacting=false,rotationTimer=0,rampId=0,visible=true;
const pointers=new Set();
function setLoading(text,progress=0){$('model-loading').hidden=false;$('model-loading-text').textContent=text;$('model-progress').value=progress;}
function updateRotation(){
 $('rotation-toggle').textContent=rotate?'Pause rotation':'Auto-rotate';$('rotation-toggle').setAttribute('aria-pressed',String(rotate));
 const enabled=rotate&&!loading&&!interacting&&!document.hidden&&visible;
 if(viewer.autoRotate===enabled)return;cancelAnimationFrame(rampId);
 if(!enabled){viewer.autoRotate=false;return;}
 viewer.autoRotateDelay=0;viewer.rotationPerSecond='0deg';viewer.autoRotate=true;const start=performance.now();
 function ramp(t){const a=Math.min(1,(t-start)/1200);viewer.rotationPerSecond=`${6*a*a*(3-2*a)}deg`;if(a<1)rampId=requestAnimationFrame(ramp);}rampId=requestAnimationFrame(ramp);
}
function pauseForInteraction(){clearTimeout(rotationTimer);interacting=true;updateRotation();if(!pointers.size)rotationTimer=setTimeout(()=>{interacting=false;updateRotation();},3000);}
function frameScene(){
 const preset=current.defaultOrbit;
 if(preset?.camera_orbit&&preset?.camera_target){viewer.cameraTarget=preset.camera_target;viewer.cameraOrbit=preset.camera_orbit;}
 else{const c=viewer.getBoundingBoxCenter(),size=viewer.getDimensions(),span=Math.max(size.x,size.y,size.z);let theta=25,phi=65,radius=span*2.5;const M=current.cameraToViewer;
  if(M?.length===4){const d=[M[0][3]-c.x,M[1][3]-c.y,M[2][3]-c.z],r=Math.hypot(...d);theta=Math.atan2(d[0],d[2])*180/Math.PI;phi=Math.acos(Math.max(-1,Math.min(1,d[1]/r)))*180/Math.PI;radius=Math.max(span*1.8,r);}
  viewer.cameraTarget=`${c.x}m ${c.y}m ${c.z}m`;viewer.cameraOrbit=`${theta}deg ${Math.max(15,Math.min(85,phi))}deg ${radius}m`;
 }
 viewer.resetTurntableRotation();viewer.jumpCameraToGoal();
}
async function selectScene(scene){
 if(current?.id===scene.id)return;current=scene;const serial=++sequence;aborter?.abort();aborter=new AbortController();loading=true;interacting=false;pointers.clear();clearTimeout(rotationTimer);updateRotation();
 document.querySelectorAll('.scene-card').forEach(b=>{const active=b.dataset.id===scene.id;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 viewer.alt=scene.title+' interactive reconstructed scene';setLoading('Loading '+scene.title);
 try{
  const response=await fetch(scene.src,{signal:aborter.signal});if(!response.ok)throw new Error(`HTTP ${response.status}`);
  const reader=response.body.getReader(),chunks=[];let received=0;while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);received+=value.length;if(serial===sequence)setLoading('Loading '+scene.title,Math.min(.83,received/scene.bytes*.83));}
  if(serial!==sequence)return;setLoading('Preparing 3D scene',.86);
  let blob=new Blob(chunks,{type:'application/octet-stream'});const head=new Uint8Array(await blob.slice(0,2).arrayBuffer());
  if(head[0]===31&&head[1]===139){if(!('DecompressionStream'in window))throw new Error('Please use a current browser to view this scene');blob=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).blob();}
  if(serial!==sequence)return;const newURL=URL.createObjectURL(new Blob([blob],{type:'model/gltf-binary'}));if(objectURL)URL.revokeObjectURL(objectURL);objectURL=newURL;viewer.src=newURL;
 }catch(e){if(e.name==='AbortError')return;console.error(e);setLoading('Unable to load the scene. Please refresh to retry.');$('model-progress').hidden=true;}
}
viewer.addEventListener('load',event=>{if(event.detail.url!==objectURL)return;frameScene();loading=false;$('model-loading').hidden=true;$('model-progress').hidden=false;updateRotation();});
viewer.addEventListener('error',()=>{setLoading('The 3D viewer could not load this scene.');$('model-progress').hidden=true;});
viewer.addEventListener('pointerdown',e=>{pointers.add(e.pointerId);pauseForInteraction();});
for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>{if(pointers.delete(e.pointerId))pauseForInteraction();});
viewer.addEventListener('wheel',pauseForInteraction,{passive:true});viewer.addEventListener('camera-change',e=>{if(e.detail.source==='user-interaction')pauseForInteraction();});
document.addEventListener('visibilitychange',updateRotation);reducedMotion.addEventListener('change',e=>{rotate=!e.matches;updateRotation();});
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;updateRotation();},{threshold:.05}).observe(viewer);
$('rotation-toggle').addEventListener('click',()=>{rotate=!rotate;updateRotation();});
function step(direction){const i=scenes.indexOf(current),s=scenes[(i+direction+scenes.length)%scenes.length];selectScene(s);const card=document.querySelector(`.scene-card[data-id="${s.id}"]`),strip=$('scene-strip');strip.scrollTo({left:card.offsetLeft-strip.offsetLeft-(strip.clientWidth-card.clientWidth)/2,behavior:reducedMotion.matches?'instant':'smooth'});}
$('scene-prev').addEventListener('click',()=>step(-1));$('scene-next').addEventListener('click',()=>step(1));
async function init(){await customElements.whenDefined('model-viewer');const response=await fetch('gallery.json');if(!response.ok)throw new Error('Gallery unavailable');const data=await response.json();scenes=data.scenes;for(const [i,s]of scenes.entries()){const b=document.createElement('button');b.type='button';b.className='scene-card';b.dataset.id=s.id;b.setAttribute('aria-label',`Scene ${i+1}: ${s.title}`);const im=document.createElement('img');im.src=s.rgb;im.alt=s.title+' original input';im.loading='lazy';const text=document.createElement('span');text.textContent='Scene'+(i+1);b.append(im,text);b.addEventListener('click',()=>selectScene(s));$('scene-strip').append(b);}await selectScene(scenes.find(s=>s.id===data.defaultScene)||scenes[0]);}
init().catch(e=>{console.error(e);setLoading('Unable to load the scene gallery.');});
