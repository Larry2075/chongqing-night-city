// Project sediment and seepage patterns in world space across adjoining rock
// meshes. One procedural material avoids per-rock textures and UV seams.
export function riverCliff(material) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 bankPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 bankVertex=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        bankVertex=instanceMatrix*bankVertex;
      #endif
      bankPoint=(modelMatrix*bankVertex).xyz;
      #include <project_vertex>
    `);
    shader.fragmentShader=`
      varying vec3 bankPoint;
      float hashRock(vec2 x){
        vec3 q=fract(vec3(x.xyx)*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float layerRock(vec2 p){
        vec2 i=floor(p), f=fract(p);f*=f*(3.-2.*f);
        return mix(mix(hashRock(i),hashRock(i+vec2(1,0)),f.x),
          mix(hashRock(i+vec2(0,1)),hashRock(i+vec2(1)),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 q=vec2(bankPoint.x+.54*bankPoint.z,bankPoint.y);
      float worn=layerRock(q*.56);
      float crack=layerRock(q*vec2(.95,.126));
      q.y+=worn*.18+q.x*.038+layerRock(q*.21)*.46;
      float beds=layerRock(q*vec2(.28,3.2));
      float cut=layerRock(q*vec2(1.41,14.))*smoothstep(.32,.57,beds);
      float moss=smoothstep(.45,.79,crack*.65+layerRock(q*1.9)*.35);
      diffuseColor.rgb*=mix(vec3(1.26,1.14,.96),vec3(.43,.95,.5),moss)
          *(.21+.83*beds+.53*cut+.31*worn)*(.49+crack);
    `);
  };
  return material;
}
