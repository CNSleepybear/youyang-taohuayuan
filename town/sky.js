// Poly Haven Radiance panoramas are normalised in tools/pack-sky.cjs.
// Each version is a hemisphere, with its brightest azimuth registered
// to the local key light. The same lookup drives the glass and background.
export const daylight=`
uniform sampler2D dome;
uniform float blueHour,skyTurn;
vec3 valleySky(vec3 r,float level){
  // Explicit levels keep the seam clean across the north meridian.
  float alt=asin(clamp(r.y,-1.,1.));
  float lon=atan(r.x,-r.z+1e-7);
  vec2 uv=vec2(skyTurn+lon*.159154943,clamp(alt*.63661977,.014,.999));
  vec3 raw=textureLod(dome,uv,level).rgb;
  vec3 linear=(exp2(raw*5.)-1.)/3.;
  vec3 daylight=linear*vec3(.707,.766,.862);
  vec3 rain=linear*vec3(.135,.181,.239);
  vec3 dusk=linear*vec3(.047,.089,.194);
  dusk+=vec3(.261,.089,.023)*exp(-max(alt,.0)*4.67)*max(.0,-r.x);
  vec3 sky=mix(mix(rain,daylight,cloudDay),dusk,blueHour);
  vec3 mist=mix(mix(vec3(.279,.327,.368),vec3(1.36,1.53,1.64),cloudDay),
                vec3(.188,.204,.261),blueHour);
  return mix(sky,mist,.48*(1.-smoothstep(.015,.337,alt)));
}
`;

