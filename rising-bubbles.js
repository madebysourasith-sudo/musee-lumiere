import * as THREE from 'three';

// Both sides of the waterline use the same air bubbles. Dimensions are in
// rotunda metres; the deeper basin uses a larger instance of the group.
export function createRisingBubbles(){
  const count = 16;
  const material = new THREE.ShaderMaterial({
    uniforms:{ strength:{ value:0 } }, transparent:true, depthWrite:false,
    vertexShader:`varying vec3 vNormal, vEye;
      void main(){
        vec4 eye = modelViewMatrix * instanceMatrix * vec4(position, 1.);
        vNormal = normalMatrix * normal;
        vEye = -eye.xyz;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader:`uniform float strength; varying vec3 vNormal, vEye;
      void main(){
        vec3 n = normalize(vNormal);
        float rim = pow(1. - max(dot(n, normalize(vEye)), 0.), 2.);
        float glint = smoothstep(.89, .985, dot(n, normalize(vec3(-.46,.65,.7))));
        float lower = smoothstep(.75,.98,dot(n,normalize(vec3(.35,-.8,.4))));
        vec3 tint = mix(vec3(.38,.54,.68), vec3(.90,.96,1.), glint + .22 * lower);
        gl_FragColor = vec4(tint, strength * (.035 + .70 * rim + .67 * glint + .14 * lower));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), material, count);
  mesh.name = 'Rising air bubbles';
  mesh.visible = false;
  mesh.frustumCulled = false;
  const pose = new THREE.Object3D();
  const paths = Array.from({length:count}, (_, i) => {
    const angle = i * 2.39996;
    return { x:Math.cos(angle) * (.18 + .30 * ((i * .61) % 1)),
      z:Math.sin(angle) * .35, phase:(.22 + i * .618) % 1,
      radius:.008 + .016 * ((i * .37) % 1), speed:.14 + .09 * ((i * .71) % 1) };
  });
  function update(time, strength){
    mesh.visible = strength > .001;
    if (!mesh.visible) return;
    material.uniforms.strength.value = strength;
    paths.forEach((path, i) => {
      const t = (path.phase + time * path.speed) % 1;
      const radius = path.radius * THREE.MathUtils.smoothstep(t, 0, .06)
        * (1 - THREE.MathUtils.smoothstep(t, .92, 1));
      pose.position.set(path.x + .036 * Math.sin(t * 9 + i), 2.2 * t,
        path.z + .024 * Math.cos(t * 7 + i));
      pose.scale.set(radius, radius * .95, radius);
      pose.updateMatrix(); mesh.setMatrixAt(i, pose.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  return {mesh, update};
}
