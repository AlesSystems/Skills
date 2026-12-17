// Fixed architectural lighting study. The direct light uses a real shadow map.
// Approximate the soft skylight falloff and contact shade in world metres.
export function studioLight(shader) {
  const varying = 'varying vec3 studioPoint;\n'
  shader.vertexShader = varying + shader.vertexShader.replace(
    '#include <worldpos_vertex>',
    '#include <worldpos_vertex>\n studioPoint = (modelMatrix * vec4(transformed, 1.)).xyz;'
  )
  shader.fragmentShader = varying + shader.fragmentShader.replace('#include <opaque_fragment>', `
    vec3 p = studioPoint;
    vec3 n = inverseTransformDirection(normal, viewMatrix);

    float window = smoothstep(1.7, 7.6, -p.z);
    float entry = 1.0 - smoothstep(0., 1.3, abs(p.z + 0.85));
    float bounce = 0.5 + window * 1.17 + 0.22 * n.x;
    bounce *= 1. - 0.58 * entry;
    bounce *= 1. - 0.5 * (1.-abs(n.y)) * exp(-4. * max(p.y, 0.));
    if (p.z >= 0.0 && n.z > 0.97) {
      // Raking light under the canopy and the diagonal cut of the court wall.
      float edge = p.y + p.x * 0.62 - 1.86;
      bounce = 0.36 + 0.22 * p.y + 1.85 * smoothstep(-0.02,0.02,edge);
      bounce *= 1.0 - 0.56 * exp(-2. * abs(2.91 - p.y));
    }
    if (p.z < 0. && p.z > -1.8 && n.x > .97) {
      // The light reflected from the court runs diagonally into the reveal.
      bounce *= .75 + .95 * smoothstep(1.63, 1.73, p.y + p.z * .57);
    }
    if (p.y < 0.01) {
      vec2 d = p.xz - vec2(.18,-4.28);
      float shade = 0.56 * exp(-dot(d*d, vec2(.5, 1.8)));
      vec2 foot = abs(d) - vec2(.96,.447);
      shade += .75 * exp(-length(foot) * 11.);
      shade += .52 * exp(-length(p.xz - vec2(1.32,-3.37)) * 4.);
      shade += .8 * exp(-length(p.xz - vec2(2.44,-5.65)) * 2.8);
      shade += .7 * exp(-abs(p.z + 7.675) * 4.);
      float wall = min(p.x + .66, 1.60-p.x);
      float door = length(max(vec2(wall,abs(p.z + .9)-.9),0.));
      shade += .9 * exp(-door * 4.);
      bounce *= 1. - min(.92,shade);
    }
    if (p.y > 0.01 && p.y < .8 && p.z < -2. && p.z > -5.) {
      bounce *= .73 + .33 * n.x;
    }
    if (p.y > 0.85 && p.y < 1.68 && p.z < -3.55 && p.z > -5.) {
      // Side light on the lamp, pencils and rolled sheets.
      bounce *= .92 + .55 * n.x + .26 * n.y;
    }
    if (p.y > 0. && p.y < .5 && p.z < -5. && p.z > -6. && p.x > 2.) {
      bounce *= .7 + .28 * n.x;
    }
    vec3 fill = reflectedLight.indirectDiffuse * bounce;
    fill *= mix(vec3(.86,.95,1.08),vec3(1.1,.94,.79),window);
    outgoingLight = reflectedLight.directDiffuse + fill;
    #include <opaque_fragment>
  `)
}
