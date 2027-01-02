import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const file = (name) => window.gameFiles?.[name] || './' + name
let panorama
// Share CPU assets between the film and the city. Each WebGL context
// builds its own filtered environment from the radiance texture.
const baseLight = new WeakMap()
export function daylight(scene, renderer, showSky = true) {
  if (!baseLight.has(scene))
    baseLight.set(scene, { background: scene.background, environment: scene.environment })
  if (renderer.filmQuality !== 2) {
    Object.assign(scene, baseLight.get(scene))
    return
  }
  panorama ??= new HDRLoader()
    .loadAsync(file('fairway.hdr'))
    .then((tex) => {
      tex.mapping = T.EquirectangularReflectionMapping
      return tex
    })
    .catch(() => null)
  panorama.then((tex) => {
    if (tex && renderer.filmQuality === 2) {
      scene.environment = tex
      if (showSky) scene.background = tex
    }
  })
}
let maps
export function asphaltMaps() {
  maps ??= ['asphalt-arm.jpg', 'asphalt-disp.jpg'].map((name) => {
    const tex = new T.TextureLoader().load(file(name))
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = 4
    return tex
  })
  return maps
}
export function relief(mat, displace = true) {
  const [arm, height] = asphaltMaps().map((t) => {
    const copy = t.clone()
    copy.repeat.copy(mat.map.repeat)
    return copy
  })
  mat.aoMap = mat.roughnessMap = arm
  mat.aoMapIntensity = 0.92
  mat.bumpMap = height
  mat.bumpScale = 0.008
  if (displace) {
    mat.displacementMap = height
    mat.displacementScale = 0.012
    mat.displacementBias = -0.007
  }
  mat.needsUpdate = true
}

// All effects operate on scene pixels before the browser paints HUD and text.
// Use one depth buffer and one composite to avoid a chain of full-size passes.
const shader = `
varying vec2 v;
uniform sampler2D frame,depthTex;
uniform vec2 pixel, planes, lens;
uniform mat3 orient;
uniform vec3 eye, mist, tint;
uniform float clock, density, focus, strength;

float distanceAt(vec2 uv) {
  float z=texture2D(depthTex,uv).r;
  return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));
}
float fogAlong(vec3 ray,float z){
  float path=min(z,55.);
  float optical=0.;
  for(int i=0;i<6;i++){
    vec3 p=eye+ray*(path*(float(i)+.5)/6.);
    float cloud=.62+.23*sin(p.x*.59+clock*.27+p.z*.19)+.15*sin(p.z*1.24-clock*.34+p.x*.41);
    optical+=cloud*exp(-.54*max(0.,p.y));
  }
  return 1.-exp(-density*optical*path/6.);
}
void main(){
  float z=distanceAt(v);
  vec3 color=texture2D(frame,v).rgb;
  float blur=focus>0.?smoothstep(.14,.74,abs(1.-focus/z))*strength:0.;
  float occ=0.;
  vec3 sum=color;float weight=1.;
  vec2 dir=vec2(1.,0.);
  float disk=clamp(.115*lens.y/(max(z,.5)*pixel.y),2.,18.);
  for(int i=0;i<10;i++){
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    vec2 d=dir*pixel*sqrt((float(i)+.5)*.1);
    if(z<32.){
      float gap=z-distanceAt(v+d*disk);
      occ+=smoothstep(.006,.073,gap)*(1.-smoothstep(.13,.62,gap));
    }
    if(blur>.1){
      vec2 q=v+d*blur;
      float w=smoothstep(-.26,-.04,distanceAt(q)-z);
      sum+=texture2D(frame,q).rgb*w;
      weight+=w;
    }
  }
  color=sum/weight*(1.-occ*.047);
  if(density>0.){
    vec3 ray=orient*vec3((v*2.-1.)*lens,-1.);
    color=mix(color,mist,fogAlong(ray,z));
  }
  // Soft highlight rolloff preserves colour around lamps. Split warm
  // highlights from cool shadows with a different balance per scene.
  float lum=dot(color,vec3(.2126,.7152,.0722));
  color=mix(vec3(lum),color,1.055)*tint;
  color*=mix(vec3(.955,.991,1.06),vec3(1.04,1.01,.966),smoothstep(.016,.64,lum));
  vec3 over=max(color-.72,0.);
  color=min(color,vec3(.72))+over/(1.+3.5*over);
  color*=1.-.26*dot(v-.5,v-.5);
  gl_FragColor=vec4(max(color,0.),1.);
  #include <colorspace_fragment>
}`
const passes = new WeakMap()
function composite(renderer) {
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  })
  const values = {
    frame: target.texture,
    depthTex: target.depthTexture,
    pixel: new T.Vector2(),
    planes: new T.Vector2(),
    lens: new T.Vector2(),
    orient: new T.Matrix3(),
    eye: new T.Vector3(),
    mist: new T.Color(),
    tint: new T.Color(),
    clock: 0,
    density: 0,
    focus: 0,
    strength: 0,
  }
  const uniforms = Object.fromEntries(Object.entries(values).map(([k, value]) => [k, { value }]))
  const quad = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: shader,
    }),
  )
  const size = new T.Vector2()
  return (scene, cam, focus, density, tint) => {
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    renderer.setRenderTarget(target)
    renderer.render(scene, cam)
    renderer.setRenderTarget(null)
    values.pixel.set(1 / size.x, 1 / size.y)
    values.planes.set(cam.near, cam.far)
    values.lens.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5])
    values.orient.setFromMatrix4(cam.matrixWorld)
    values.eye.copy(cam.position)
    values.tint.set(tint)
    if (scene.fog) values.mist.copy(scene.fog.color)
    uniforms.density.value = density
    uniforms.focus.value = focus
    uniforms.strength.value = Math.min(7, size.y * 0.005)
    uniforms.clock.value = performance.now() * 0.001
    quad.render(renderer)
  }
}
export function expose(renderer, scene, camera, focus = 0, density = 0, tint = 0xffffff) {
  if (!renderer.filmQuality) return renderer.render(scene, camera)
  if (!passes.has(renderer)) passes.set(renderer, composite(renderer))
  passes.get(renderer)(scene, camera, focus, density, tint)
}
