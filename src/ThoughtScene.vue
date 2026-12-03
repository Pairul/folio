<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
const host=ref(null), available=ref(false);
let renderer, geometry, material, observer, frame, disposed=false;
let handleVisibility, motion, handleMotion;
onMounted(async () => {
  try {
    const {Scene,PerspectiveCamera,WebGLRenderer,TorusKnotGeometry,MeshPhysicalMaterial,Mesh,DirectionalLight,AmbientLight}=await import('three');
    if(disposed) return;
    const scene=new Scene();
    const camera=new PerspectiveCamera(35,1,.1,100); camera.position.z=7;
    renderer=new WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
    host.value.appendChild(renderer.domElement);
    geometry=new TorusKnotGeometry(1.05,.3,160,24,2,3);
    material=new MeshPhysicalMaterial({color:0x8e90b7,metalness:.7,roughness:.26,clearcoat:1,clearcoatRoughness:.18});
    const sculpture=new Mesh(geometry,material); scene.add(sculpture);
    scene.add(new AmbientLight(0xb7bad9,2));
    const key=new DirectionalLight(0xe9ebff,5); key.position.set(3,4,4);scene.add(key);
    const rim=new DirectionalLight(0x9b83ff,7);rim.position.set(-3,1,-2);scene.add(rim);
    sculpture.rotation.set(.4,-.4,.2);
    const render=()=>renderer?.render(scene,camera);
    observer=new ResizeObserver(entries=>{const {width,height}=entries[0].contentRect;if(!width || !height)return;renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix();render();});
    observer.observe(host.value);
    motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    const animate=time=>{if(disposed)return;sculpture.rotation.y=time*.00012;sculpture.rotation.z=.2+Math.sin(time*.0003)*.08;render();frame=requestAnimationFrame(animate);};
    handleVisibility=()=>{cancelAnimationFrame(frame);if(!document.hidden&&!motion.matches)frame=requestAnimationFrame(animate);else render();};
    handleMotion=handleVisibility; document.addEventListener('visibilitychange',handleVisibility);motion.addEventListener('change',handleMotion);
    available.value=true;handleVisibility();
  } catch { available.value=false; }
});
onBeforeUnmount(()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();document.removeEventListener('visibilitychange',handleVisibility);motion?.removeEventListener('change',handleMotion);geometry?.dispose();material?.dispose();renderer?.dispose();});
</script>
<template><div ref="host" class="thought-scene" aria-hidden="true"><div v-if="!available" class="sculpture-fallback"></div></div></template>
