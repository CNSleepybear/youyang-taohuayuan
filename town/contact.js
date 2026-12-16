// The two paving materials meet behind the south gate. Use the same
// projected contact texture on both sides, including the finer shoe pass.
export const contactGLSL=`
uniform sampler2D movingLights,shoes;
uniform vec2 shoeOrigin;
uniform float patchS,patchX;
vec4 streetContact(vec3 worldPoint){
  vec2 at=(vec2(worldPoint.x-patchX+98.,-worldPoint.z-patchS+73.)*2.+.5)/vec2(434.,292.);
  vec4 gl=vec4(0.,0.,0.,1.);
  if(all(greaterThan(at,vec2(0.)))&&all(lessThan(at,vec2(1.)))){
    vec4 mobile=texture(movingLights,at);
    gl.a=1.-mobile.a;
    gl.rgb=mobile.rgb*1.47;
  }
  vec2 under=(vec2(worldPoint.x,-worldPoint.z)-shoeOrigin)*(12./512.)+vec2(256.5/512.);
  if(max(abs(under.x-.5),abs(under.y-.5))<.49)gl.a*=1.-texture(shoes,under).r;
  return gl;
}
`;
