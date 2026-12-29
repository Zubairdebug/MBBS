/* The slide tray. Local WebGL 2, no imports, fetches or image decoders.
   X runs across a slide, Y is height, +Z points from hinges to clasp.
   One unit is approximately one inch. */
(() => {
  'use strict';
  const { sin, cos, PI, abs, min, max, hypot } = Math;
  const clamp = (x, lo, hi) => min(hi, max(lo, x));
  const add = (a,b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
  const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
  const mul = (a,s) => [a[0]*s, a[1]*s, a[2]*s];
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const unit = a => mul(a, 1/hypot(...a));
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const X = [1,0,0], Y = [0,1,0], Z = [0,0,1], zero = [0,0,0];
  const frame = (p, x=X, y=Y, z=Z) => [...x,0, ...y,0, ...z,0, ...p,1];
  const point = (m,[x,y,z]) => [0,1,2].map(i => x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]);
  const identity = frame(zero);
  const halfWidth=1.74, end=5.7, rim=.91, pivot=[0,rim,-end];
  const lidHeight=.745, lining=.52;
  const foot=[1.62,.955,5.353], socket=[1.62,.093,10.685], clasp=[0,.393,5.936];
  const paneWidth=2.97, paneHeight=1.16, stockHeight=.81, floor=.235;
  // Sight down the exposed ends so both serial digits clear the next tab.
  const home = { yaw:.91, tilt:.298, zoom:1 };
  const smooth=(lo,hi,x)=>{
    const t=clamp((x-lo)/(hi-lo),0,1);
    return t*t*(3-2*t);
  };
  const WOOD=0, END=1, TAIL=2, MAPLE=3, FELT=4, BRASS=5, PATINA=6, SLOT=7,
    GLASS=8, STOCK=9, SHADOW=10, RULE=11, STAY=12;

  // Convex, closed solids. Each rounded box face has a central quad, four
  // bevels and corner patches. Adjacent patches share normals at the joins.
  class Geometry {
    data = [];
    triangle(a,b,c) { this.data.push(...a,...b,...c); }
    quad(a,b,c,d) { this.triangle(a,b,c); this.triangle(a,c,d); }
    box(mat, centre, size, bevel=.012, taper=0) {
      const half = mul(size,.5), b = min(bevel, ...half.map(h => h*.9));
      for (let axis=0;axis<3;axis++) for (const sign of [-1,1]) {
        const u=(axis+(sign>0?1:2))%3, v=3-axis-u, grid=[];
        for (let j=0;j<4;j++) for (let i=0;i<4;i++) {
          const p=[0,0,0], n=[0,0,0];
          p[axis]=sign*(half[axis]-b);
          n[axis]=sign;
          p[u]=(i<2?-1:1)*(half[u]-b);
          p[v]=(j<2?-1:1)*(half[v]-b);
          n[u]=i===0?-1:i===3?1:0;
          n[v]=j===0?-1:j===3?1:0;
          const normal=unit(n), q=add(p,mul(normal,b));
          q[1]*=1+taper*q[2]/half[2];
          grid.push([...add(centre,q),mat,...normal]);
          const k=grid.length-1;
          if (i && j) this.quad(grid[k-5],grid[k-4],grid[k],grid[k-1]);
        }
      }
    }
    shaft(mat, a, b, radius, segments=20) {
      const dir=unit(sub(b,a)), u=unit(cross(dir,abs(dir[0])<.9?X:Y)), v=cross(dir,u);
      const chamfer=min(radius*.17,hypot(...sub(a,b))*.22);
      const ring=(i)=>{
        const t=i*2*PI/segments, n=add(mul(u,cos(t)),mul(v,sin(t)));
        const vertex=(p,r,normal)=>[...add(p,mul(n,r)),mat,...normal];
        return [vertex(a,radius-chamfer,mul(dir,-1)),vertex(add(a,mul(dir,chamfer)),radius,n),
          vertex(sub(b,mul(dir,chamfer)),radius,n),vertex(b,radius-chamfer,dir)];
      };
      let prev=ring(0);
      for(let i=1;i<=segments;i++) {
        const next=ring(i);
        this.triangle([...a,mat,...mul(dir,-1)],next[0],prev[0]);
        this.triangle([...b,mat,...dir],prev[3],next[3]);
        for(let j=0;j<3;j++) this.quad(prev[j],next[j],next[j+1],prev[j+1]);
        prev=next;
      }
    }
    screw(x,y,z,r=.073) {
      this.shaft(PATINA,[x,y,z-.018],[x,y,z+.01],r*1.16);
      this.shaft(BRASS,[x,y,z],[x,y,z+.035],r);
      this.box(SLOT,[x,y,z+.035],[1.38*r,.018,.005],.002);
      this.box(SLOT,[x,y,z+.035],[.018,1.13*r,.006],.002);
    }
  }

  function carpentry(count,pitch) {
    const base=new Geometry(), lid=new Geometry(), stay=new Geometry(), bail=new Geometry();
    base.box(MAPLE,[0,.086,0],[3.478,.172,11.395],.033);
    base.box(MAPLE,[0,.201,0],[2.76,.068,11.06]);
    // The rails have continuous soles and individual teeth on both sides.
    for (const s of [-1,1]) {
      base.box(WOOD,[s*1.645,.54,0],[.19,.74,11.4],.026);
      base.box(RULE,[s*1.62,.912,0],[.13,.012,10.04],.004);
      base.box(END,[0,.54,s*5.605],[3.112,.74,.19],.018);
      // A dark bed shows between the rounded maple teeth. Both share the
      // pane pitch, with the centre of each groove half a pitch from a tooth.
      base.box(SLOT,[s*1.462,.228,0],[.182,.01,11.04],.003);
      for(let j=0;j<=count;j++) {
        base.box(MAPLE,[s*1.462,.519,(j-count/2)*pitch],[.184,.568,pitch*.36],.011);
      }
      // Tapered end grain keys wrapping each corner of the two boards.
      for(const side of [-1,1]) for (const y of [.27,.635]) {
        base.box(TAIL,[side*1.64,y,s*5.60],[.211,.18,.211],.004,.14*s);
      }
      // Knuckles on the same axis as the moving lid, with fixed and moving leaves.
      const x=s*1.023;
      base.box(PATINA,[x,.916,-5.54],[.88,.03,.29]);
      lid.box(BRASS,[x,.133,.162],[.88,.033,.33]);
      base.shaft(PATINA,[x-.47,rim,-end],[x+.47,rim,-end],.049);
      for(let k=-2;k<=2;k++) {
        const g=k%2===0?base:lid, a=x+.18*k;
        const y=g===base?pivot[1]:0, z=g===base?pivot[2]:0;
        g.shaft(BRASS,[a-.088,y,z],[a+.088,y,z],.071);
        g.box(BRASS,[a,g===base?y-.059:.083,z+.025],[.156,.144,.056]);
      }
      base.box(BRASS,[x,.778,-5.702],[.83,.231,.027]);
      for (const d of [-.29,.29]) {
        base.shaft(BRASS,[x+d,.904,-5.44],[x+d,.942,-5.44],.05);
        base.shaft(PATINA,[x+d,.791,-5.706],[x+d,.791,-5.742],.046);
      }
      // The outer lip seats on the rim. Its inner rebate clears the brass
      // rule, folded stay and hinge leaves without raising the closed lid.
      lid.box(WOOD,[s*1.645,.44,end],[.19,.61,11.4],.032);
      lid.box(WOOD,[s*1.714,.086,end],[.05,.172,11.39],.012);
      lid.box(END,[0,.44,end+s*5.604],[3.116,.61,.192],.022);
      lid.box(END,[s*1.578,.08,.065],[.236,.16,.104],.01);
    }
    lid.box(END,[0,.08,.065],[1.16,.16,.104],.01);
    lid.box(END,[0,.08,11.335],[3.4,.16,.104],.01);
    lid.box(WOOD,[0,.658,end],[3.22,.146,11.12],.033);
    lid.box(FELT,[0,lining+.04,end],[3.1,.08,11.02],.032);

    // Two clasp plates, slotted jaws, screws, pivot, open bail and tongue.
    base.box(PATINA,[0,.544,5.73],[.882,.728,.071],.029);
    base.box(BRASS,[0,.544,5.775],[.845,.706,.05],.021);
    base.box(SLOT,[0,.65,5.81],[.245,.56,.048]);
    for(const s of [-1,1]) {
      base.screw(s*.288,.637,5.81);
      base.box(BRASS,[s*.142,.651,5.907],[.042,.498,.233]);
      base.shaft(PATINA,[s*.236,clasp[1],5.786],[s*.236,clasp[1],clasp[2]],.078);
      base.shaft(BRASS,[s*.18,clasp[1],clasp[2]],[s*.30,clasp[1],clasp[2]],.057);
      bail.shaft(BRASS,[s*.236,0,0],[s*.236,.725,0],.053,8);
      lid.screw(s*.241,.382,11.468,.066);
    }
    base.box(BRASS,[0,.653,6.005],[.31,.509,.063],.024);
    bail.box(BRASS,[0,.725,.043],[.584,.08,.196],.016);
    lid.box(PATINA,[0,.342,11.424],[.711,.395,.083],.024);
    lid.box(BRASS,[0,.345,11.473],[.676,.364,.03]);
    lid.shaft(BRASS,[-.12,.317,11.525],[.12,.317,11.525],.092);
    lid.box(BRASS,[0,.184,11.544],[.142,.247,.07],.021);
    lid.shaft(BRASS,[-.088,.099,11.591],[.088,.099,11.591],.069);

    base.shaft(PATINA,[foot[0],rim,foot[2]],foot,.066);
    lid.shaft(BRASS,socket,add(socket,[0,.058,0]),.066);
    // Nested sections of the telescoping stay. Local Y spans the two sockets.
    for (let i=0;i<4;i++) {
      const r=.062-i*.004;
      stay.shaft(STAY,[0,i/4,0],[0,(i+1)/4,0],r);
      stay.shaft(BRASS,[0,i/4-.004,0],[0,i/4+.004,0],r+.009);
    }
    stay.shaft(BRASS,[0,.994,0],[0,1.006,0],.061);
    return {base,lid,stay,bail};
  }

  // Eight bits each for the grain, roughness, displaced fibre slope and fine
  // pores. Long, drifting fibres share the same bump and colour coordinates.
  function timberTexture() {
    const w=1024,h=512, pixels=new Uint8ClampedArray(w*h*4);
    let seed=9531;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    const noise=Float32Array.from({length:w*h},rand);
    function sample(x,y,s) {
      const a=x/s|0, f=x/s-a, start=(y&511)*1024;
      return noise[start+a]*(1-f)+noise[start+((a+1)%(w/s))]*f;
    }
    for(let x=0;x<w;x++) {
      const t=x*(2*PI/w);
      for(let y=0;y<h;y++) {
        const v=y+5*sin(t+y*.05)+1.6*cos(t*3-y*.036)+.7*sin(t*12+y*.012);
        const row=Math.floor(v),f=v-row;
        const line=(s)=>sample(x,row,s)*(1-f)+sample(x,row+1,s)*f;
        const grain=9*sin(v*.21)+7*sin(v*.53)+88*(line(64)-.5)+132*(line(8)-.5)
          +23*cos(v*.041+sin(t*2+.3)*.6);
        const pores=rand(), slit=line(4)<.235?76:0;
        const k=(y*w+x)*4;
        pixels[k]=129+grain+(pores-.5)*105-slit;
        pixels[k+1]=60+line(4)*113+74*pores;
        pixels[k+2]=128+(sample(x,row+1,8)-sample(x,row-1,8))*105-slit;
        pixels[k+3]=pores*255;
      }
    }
    return new Uint8Array(pixels.buffer);
  }

  const vertex = `#version 300 es
    layout(location=0) in vec4 vertex;
    layout(location=1) in vec3 normal;
    uniform mat4 model;
    uniform vec3 eye, rightAxis, upAxis, back;
    uniform vec4 lens;
    out vec3 pos, local, norm, face;
    flat out int mat;
    void main() {
      local=vertex.xyz; mat=int(vertex.w);
      pos=(model*vec4(local,1.)).xyz;
      face=normal;
      norm=mat3(model)*normal;
      vec3 v=pos-eye;
      float d=-dot(back,v);
      vec2 screen=vec2(dot(v,rightAxis),dot(v,upAxis));
      // The entire swept volume lies between 35 and 78 units from the eye.
      gl_Position=vec4(screen*lens.xy+d*lens.zw,1.5*d-50.,d);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    precision highp int;
    in vec3 pos, local, norm, face;
    flat in int mat;
    uniform sampler2D timber, ink;
    uniform vec3 eye;
    uniform mat4 model;
    uniform vec2 exposure;
    uniform vec4 specimen;
    uniform vec2 spacing;
    out vec4 frag;
    float glint(vec3 r,vec3 dir,float gloss) {
      return pow(max(0.,dot(r,normalize(dir))),gloss);
    }
    float band(float v,float w) { return 1.-smoothstep(0.,w,abs(v)); }
    const vec3 key=vec3(.411,.703,.58);
    const vec3 cool=vec3(-.48,.601,-.637);
    const vec3 gold=vec3(1.,.811,.535);
    const vec3 sky=vec3(.747,.898,1.);
    vec4 label(vec2 uv) {
      return texture(ink,vec2(uv.x,(uv.y+specimen.x)*specimen.y));
    }
    vec4 glass(vec3 n,vec3 v,vec3 r,vec4 grain) {
      bool indexCard=mat==8;
      float fromTop=(indexCard ? .58 : .465)-local.y;
      float x=local.x+1.485;
      float edge=1.-abs(normalize(face).z);
      float fresnel=pow(max(0.,1.-abs(dot(n,v))),3.2);
      float flash=glint(r,key,150.)+.86*glint(r,cool,95.);
      float diagonal=r.x+.26*r.y+.54+.18*local.x-.094*local.y;
      float stripe=.52*band(diagonal,.118)+.61*band(diagonal+.061,.012)
                  +.42*band(r.x+.31*r.z-.43+.087*local.x-.052*local.y,.031);
      float br=grain.a-.5;
      vec3 color=mix(vec3(.78,.93,.91),vec3(.88,.98,.99),.5+.32*sin(6.*x+2.*r.y));
      float opacity=(indexCard ? .135 : .075)+.37*fresnel+.13*stripe+.49*flash;
      color+=sky*(stripe*.24+fresnel*.43+flash*.72);
      if (edge>.015) {
        float chamfer=1.-smoothstep(.72,.96,edge);
        float f=.19+.12*sin(12.*r.z+3.*r.x)+.06*cos(11.*x+3.*local.y);
        f+=.5*band(r.y-.75,.16)+.51*fresnel+.62*chamfer+.54*flash;
        color=mix(vec3(.16,.46,.42),vec3(.88,1.,.99),min(f,1.));
        color+=sky*(.25*stripe+.32*glint(r,cool,26.));
        opacity=(indexCard ? .81 : .57)+.16*chamfer;
      }
      // The frosted tab leaves a clear hairline around the cut glass.
      if(indexCard) {
        float z=local.z/specimen.w+.5;
        vec2 uv=vec2((x-.018)/.542,(fromTop-.018)/.414);
        if (face.z<-.94) uv.x=1.-uv.x;
        if (abs(face.z)>.985 && x>.018 && x<.56 && abs(local.y)<.562) {
          color=mix(vec3(.975,.958,.894),vec3(.76,.72,.64),min(1.,fromTop*.91));
          opacity=.99;
          if(uv.y<1.) color*=label(vec2(uv.x*.414,uv.y)).rgb;
          if(specimen.z>.5 && fromTop<.047) color=vec3(.02,.37,.35);
        } else if ((face.y>.94 && x<.88) || (face.x<-.94 && fromTop<.36)) {
          bool top=face.y>.94;
          vec2 st=top?vec2(x/.88,z):vec2(fromTop/.36,1.-z);
          color=label(vec2(.42+st.x*(top ? .578 : .21),.03+st.y*.34)).rgb*vec3(.954,.923,.829);
          opacity=1.;
          if(specimen.z>.5 && (!top || st.x>.94)) color*=vec3(.24,.68,.65);
        }

        // Intersect the eye ray with a thin ellipsoid inside the glass.
        // Its curved surface carries the stain and highlight, including
        // through the cut edges. No coplanar decal or extra depth pass.
        vec2 offset=local.xy-vec2(.881,.251);
        vec3 invRadius=1./vec3(.269,.269,specimen.w*.38);
        // The ellipsoid lives in the slide, even when turned toward the eye.
        vec3 q=vec3(offset,local.z)*invRadius, dir=normalize((v*mat3(model))*invRadius);
        vec3 closest=q-dir*dot(q,dir);
        float depth=1.-dot(closest,closest);
        if(depth>0.) {
          vec3 surface=closest+dir*sqrt(depth);
          vec4 drop=texture(ink,vec2(.699+surface.x*.099,(specimen.x+.69-surface.y*.296)*specimen.y));
          // Steepen the optical normal at the meniscus so the key light
          // catches the wet edge before the stain fades to clear glass.
          vec3 meniscus=normalize(mat3(model)*(surface*invRadius*vec3(1.85,1.85,1.)));
          vec3 ray=reflect(-v,meniscus);
          vec3 crimson=drop.rgb*vec3(1.09,.81,1.34)+.026*br;
          crimson+=gold*(.56*glint(ray,key,110.)+.12*band(ray.y-.78,.065)+.27*glint(ray,vec3(.73,.34,.61),75.))
            +sky*.38*glint(ray,cool,45.);
          color=mix(color,crimson,min(1.,drop.a*1.39));
          opacity=mix(opacity,.96,drop.a);
        }
        float square=max(abs(offset.x),abs(offset.y))-.296;
        float width=max(.003,fwidth(square));
        float line=band(square,width+.003)*min(1.,.009/width)*step(.985,abs(face.z));
        float gleam=line*(.36+.33*stripe+.26*fresnel+.2*abs(r.y));
        color=mix(color,vec3(.91,1.,1.),gleam);
        opacity+=gleam*(1.-opacity);
      }
      color*=.63+.37*smoothstep(.32,1.38,pos.y);
      return vec4(color+br*.021,min(1.,opacity));
    }
    void material() {
      if(mat==10) {
        // Ground contact falls off independently along each edge of the footprint.
        vec2 d=abs(pos.xz)-vec2(1.71,5.65);
        vec2 delta=max(vec2(0.),d);
        vec2 soft=max(vec2(0.),abs(pos.xz+vec2(.12,.25))-vec2(1.8,5.74));
        frag=vec4(.006,.004,.002,.51*exp(-dot(delta,delta)*21.)+.37*exp(-dot(soft,soft)*2.6));
        return;
      }
      vec3 n=normalize(norm), v=normalize(eye-pos), r=reflect(-v,n);
      bool lengthwise=mat==0 || mat==3 || mat==4;
      vec2 board=vec2(lengthwise?local.z:local.x,abs(face.y)>.6?(lengthwise?local.x:local.z):local.y);
      vec4 grain=texture(timber,board*vec2(.182,.463)+.37);
      if(mat==8 || mat==9) {
        frag=glass(n,v,r,texture(timber,local.xy*.35+local.zz*.7));
        return;
      }
      vec4 fleck=texture(timber,local.xy*.74+local.zz*.35);
      if(mat==7) {frag=vec4(.096,.048,.02,1.);return;}
      if(mat==11) {
        float index=(spacing.x-pos.z)/spacing.y;
        float i=floor(index+.5);
        vec2 st=vec2(.5+(i-index)*spacing.y/.24,.5+(abs(pos.x)-1.62)/.132);
        vec3 c=vec3(.88,.77,.609);
        if(i>=0. && i<1./specimen.y && st.x>0. && st.x<1. && n.y>.9)
          c*=texture(ink,vec2(.42+st.x*.21,(i+.03+st.y*.34)*specimen.y)).rgb;
        frag=vec4(c,1.);
        return;
      }
      if(mat==12) {
        float h=band(r.x-.25*r.z+.55,.7);
        frag=vec4(vec3(.48,.27,.085)+gold*(.4+.52*h+.35*band(r.x-.32,.48))+.07*(fleck.a-.5),1.);
        return;
      }
      if(mat==5 || mat==6) {
        // Polished edges and a darker, irregular oxide layer in the brass.
        float f=fleck.a-.5, rough=fleck.g;
        float highlight=glint(r,key,19.)+glint(r,cool,29.);
        float strip=band(r.x+.25*r.z-.24,.24)+.8*band(r.z+.24,.16)+.7*band(r.y-.52,.21);
        float reflection=.12+.27*(r.y+.5)+.36*max(0.,dot(n,key))+.19*max(0.,dot(n,cool));
        float edge=pow(max(0.,1.-abs(dot(n,v))),3.);
        vec3 c=vec3(.82,.521,.217)*clamp(reflection,.12,.93);
        c+=(gold*(.69*strip+.89*highlight+.43*edge)+.13*sky*band(r.y+.64,.14))*(1.13-.38*rough);
        c+=gold*.32*f+vec3(.31,.191,.104)*(fleck.r-.5);
        c*=.91-.23*band(rough-.3,.19);
        // Alternating reflections of the tabletop and the tall softbox on
        // the plates. Recesses around the fasteners retain darker patina.
        c*=.89+.14*sin(8.*local.y+1.8*local.x);
        c+=gold*.18*band(r.z-.81,.18);
        c+=sky*(.18*glint(r,cool,70.)+.19*edge*max(0.,dot(n,cool)));
        if(local.z>5.7 && local.z<5.82) {
          float screw=length(vec2(abs(local.x)-.288,local.y-.637));
          c*=1.-.47*band(screw-.086,.058);
        }
        if(mat==6) c*=vec3(.63,.59,.52);
        frag=vec4(c,1.);
        return;
      }
      float side=min(1.55-abs(local.x),5.50-abs(local.z-5.7));
      if(mat==4) {
        float ao=.62+.38*smoothstep(-.03,.25,side);
        frag=vec4(vec3(.949,.819,.66)*ao*(.93+.06*local.z/11.+.08*(fleck.a-.5)),1.);
        return;
      }
      // Varnish and open pores share the same grain direction.
      float rough=grain.g;
      vec3 bump=vec3(grain.a-.5,grain.b-.5,grain.g-.5);
      n=normalize(n+bump*.24);
      r=reflect(-v,n);
      float warm=max(0.,dot(n,key)), rim=max(0.,dot(n,cool));
      float light=.56+.82*warm+.16*rim;
      float reflection=glint(r,key,22.+rough*44.)+.55*glint(r,cool,48.);
      float stripe=band(r.y-.83,.14)*.088+band(r.y+.48,.065)*.051;
      float grazing=pow(max(0.,1.-abs(dot(v,n))),4.);
      vec3 wood=mat==3?vec3(.88,.636,.418):vec3(.422,.126,.045);
      float grainLevel=(grain.r-.5)*.64+(grain.a-.5)*.32;
      wood*=light+grainLevel*(mat==3 ? .42 : 1.);
      if(mat==2) wood*=.59;
      if(mat==3 && local.y<.19) wood*=vec3(.785,.706,.609);
      if(mat==3 && local.y>.19) {
        float ao=min(1.54-abs(local.x),5.49-abs(local.z));
        wood*=(.51+.49*smoothstep(.01,.68,ao))*(.54+.46*smoothstep(.21,.85,local.y));
      }
      wood+=(gold*(reflection*.36+stripe)+sky*(grazing*.11+rim*.031))*(1.33-.9*rough);
      if(mat<3) wood+=gold*.67*band(dot(normalize(norm),key)-.94,.075)*max(0.,1.-rough);
      if(mat<3) wood*=.92+.08*sin(local.z*.47+1.27);
      frag=vec4(wood,1.);
    }
    void main() {
      material();
      frag*=vec4(vec3(exposure.x),exposure.y);
    }`;

  function program(gl) {
    const p=gl.createProgram();
    for (const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    gl.useProgram(p);
    const uniforms={};
    for(const name of ['model','eye','rightAxis','upAxis','back','lens','specimen','spacing','timber','ink','exposure'])
      uniforms[name]=gl.getUniformLocation(p,name);
    return uniforms;
  }

  // Mipmapped paper and stain atlas. Only chapter or progress changes repaint it.
  function printTabs(maxSize,items,shaky,stains) {
    const c=document.createElement('canvas');
    c.width=768;
    c.height=min(maxSize,256*items.length);
    const ctx=c.getContext('2d');
    ctx.scale(1,c.height/(256*items.length));
    items.forEach(({serial,code,path},i)=>{
      ctx.save();
      ctx.translate(0,i*256);
      ctx.fillStyle='#fff';
      ctx.fillRect(0,0,321,256);
      ctx.fillRect(321,0,447,100);
      ctx.fillStyle='#241808';
      const print=(str,x,y,size,width)=> {
        ctx.font=`650 ${size}px "Geist Mono", Consolas, monospace`;
        ctx.fillText(str,x,y,width);
      };
      print(serial,31,114,94,207);
      print(code,57,193,48,220);
      print(serial,365,74,62,111);
      print(code,532,70,48,213);
      ctx.fillStyle=path?'#971324':'#006b64';
      ctx.beginPath(); ctx.arc(31,176,9,0,PI*2); ctx.fill();
      if(shaky[i]) {
        ctx.fillStyle='#e38a12';
        ctx.beginPath();ctx.arc(260,77,15,0,PI*2);ctx.fill();
      }
      const stain=stains[Number(serial)%4]||stains[0];
      if(stain) ctx.drawImage(stain,461,101,152,152);
      ctx.restore();
    });
    return c;
  }

  // Ray/mesh intersection in part coordinates. The cheap slab test rejects
  // most panes. The final distance includes bevels, joints and opaque hardware.
  function hit(mesh, model, origin, dir, limit) {
    const v=sub(origin,model.slice(12,15));
    const o=[], d=[];
    let near=0,far=limit;
    for(let i=0;i<3;i++) {
      const axis=model.slice(i*4,i*4+3), inv=1/dot(axis,axis);
      o[i]=dot(v,axis)*inv;
      d[i]=dot(dir,axis)*inv;
      if(abs(d[i])<1e-9) {
        if(o[i]<mesh.lo[i] || o[i]>mesh.hi[i]) return limit;
      } else {
        const a=(mesh.lo[i]-o[i])/d[i], b=(mesh.hi[i]-o[i])/d[i];
        near=max(near,min(a,b));
        far=min(far,max(a,b));
        if(near>far) return limit;
      }
    }
    const p=mesh.data;
    for(let i=0;i<p.length;i+=21) {
      const ax=p[i],ay=p[i+1],az=p[i+2];
      const bx=p[i+7]-ax,by=p[i+8]-ay,bz=p[i+9]-az;
      const cx=p[i+14]-ax,cy=p[i+15]-ay,cz=p[i+16]-az;
      const px=d[1]*cz-d[2]*cy,py=d[2]*cx-d[0]*cz,pz=d[0]*cy-d[1]*cx;
      const det=bx*px+by*py+bz*pz;
      if(det<=1e-11) continue;
      const x=o[0]-ax,y=o[1]-ay,z=o[2]-az;
      const u=x*px+y*py+z*pz;
      if(u<0 || u>det) continue;
      const qx=y*bz-z*by,qy=z*bx-x*bz,qz=x*by-y*bx;
      const w=d[0]*qx+d[1]*qy+d[2]*qz;
      if(w<0 || u+w>det) continue;
      const t=(cx*qx+cy*qy+cz*qz)/det;
      if(t>0 && t<limit) limit=t;
    }
    return limit;
  }

  function camera({yaw,tilt,zoom},focus,lidOpen,bailOpen,baseWidth,width,height,pan,offset) {
    const back=[-sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt)];
    const level=[cos(yaw),0,sin(yaw)], roll=.016*cos(tilt)*sin(2*yaw);
    const right=add(mul(level,cos(roll)),mul(cross(back,level),sin(roll))), up=cross(back,right);
    const distance=56.5, eye=mul(back,distance);
    // Keep the original shallow opening at rest. As the eye rises, hinge
    // the lid up so a straight-down inspection reaches every channel.
    const t=clamp((tilt-home.tilt)/(PI/2-home.tilt),0,1);
    const angle=(.37+(PI/2-.37)*t)*lidOpen;
    const lid=frame(pivot,X,[0,cos(angle),-sin(angle)],[0,sin(angle),cos(angle)]);
    const turn=1.97*bailOpen;
    const bail=frame(clasp,X,[0,cos(turn),sin(turn)],[0,-sin(turn),cos(turn)]);
    // The socket follows the lid. The last section nests in the side
    // channel before the lip seats, so there is no rod across the seam.
    let stay=null;
    if(lidOpen>=.06) {
      const delta=sub(point(lid,socket),foot);
      const radius=smooth(.06,.23,lidOpen);
      if(radius>0) stay=frame(foot,mul(X,radius),delta,mul(unit(cross(X,delta)),radius));
    }
    const project=p=>{
      const m=distance/(distance-dot(p,back));
      return [dot(p,right)*m,dot(p,up)*m];
    };
    // Bound both halves and the moving hardware in the current orbit.
    let l=Infinity,r=-Infinity,b=Infinity,h=-Infinity;
    function include(p) {
      const [x,y]=project(p);
      l=min(l,x); r=max(r,x); b=min(b,y); h=max(h,y);
    }
    for(const side of [-1,1]) {
      for(const z of [-end,end]) {
        for(const y of [0,rim]) include([side*halfWidth,y,z]);
        for(const y of [0,lidHeight]) include(point(lid,[side*halfWidth,y,z+end]));
      }
      for(const z of [-.055,.141]) for(const y of [.685,.765]) include(point(bail,[side*.292,y,z]));
      include([side*.16,.39,6.04]);
      include(point(lid,[side*.09,.03,11.66]));
    }
    // The original 1536 × 1024 tray defines 1×. Enlarging the viewport
    // exposes more of the scene without changing its pixels per unit.
    const fit=min(1496/(r-l),986/(h-b))*baseWidth/1536;
    const scale=fit*zoom, ox=(l+r)/2, oy=(b+h)/2;
    const [fx,fy]=project(focus);
    // Keep the box centred while it fits. At detail magnifications allow
    // either end to be brought fully into view with a little breathing room.
    function panRange(span,size) {
      const extra=max(0,(span*scale-size)/2);
      return extra+min(16,extra);
    }
    const range=[panRange(r-l,width),panRange(h-b,height)];
    const bias=[(ox-fx)*(scale-fit),(fy-oy)*(scale-fit)];
    const shift=range.map((limit,i)=>clamp(bias[i]+pan[i],-limit,limit)+offset[i]);
    const sx=2*scale/width, sy=2*scale/height;
    const lens=[distance*sx,distance*sy,-ox*sx+2*shift[0]/width,-oy*sy-2*shift[1]/height];
    function screen(p) {
      const [x,y]=project(p);
      return [.5+(x*sx+lens[2])*.5,.5-(y*sy+lens[3])*.5];
    }
    function ray(x,y) {
      return unit(sub(add(mul(right,(x*2-1-lens[2])/lens[0]),mul(up,(1-y*2-lens[3])/lens[1])),back));
    }
    return {back,right,up,eye,lens,lid,stay,bail,screen,ray,range,bias};
  }

  function renderer(gl) {
    const u=program(gl);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic');
    const maxSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    function texture(slot,uniform,wrap) {
      gl.activeTexture(gl.TEXTURE0+slot);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      if(anisotropy) gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
        min(4,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      gl.uniform1i(uniform,slot);
    }
    texture(0,u.timber,gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,512,0,gl.RGBA,gl.UNSIGNED_BYTE,timberTexture());
    gl.generateMipmap(gl.TEXTURE_2D);
    texture(1,u.ink,gl.CLAMP_TO_EDGE);
    function print(...args) {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,printTabs(maxSize,...args));
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);
    gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    let meshes, channels;
    function build(count,pitch,thickness) {
      if(count===channels) return meshes;
      channels=count;
      meshes=carpentry(count,pitch);
      const addBox=(name,mat,centre,size,b)=>{
        meshes[name]=new Geometry();
        meshes[name].box(mat,centre,size,b);
      };
      addBox('shadow',SHADOW,[0,-.024,0],[8,.042,16],.01);
      addBox('slide',GLASS,zero,[paneWidth,paneHeight,thickness],.011);
      addBox('stock',STOCK,zero,[paneWidth,stockHeight,thickness*.48],.006);
      const parts=Object.values(meshes);
      const all=new Float32Array(parts.reduce((sum,g)=>sum+g.data.length,0));
      let offset=0;
      for(const g of parts) {
        all.set(g.data,offset);
        g.start=offset/7;
        g.count=g.data.length/7;
        g.data=all.subarray(offset,offset+g.data.length);
        offset+=g.data.length;
        g.lo=[Infinity,Infinity,Infinity];g.hi=[-Infinity,-Infinity,-Infinity];
        for(let i=0;i<g.data.length;i+=7) for(let j=0;j<3;j++) {
          g.lo[j]=min(g.lo[j],g.data[i+j]);
          g.hi[j]=max(g.hi[j],g.data[i+j]);
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER,all,gl.STATIC_DRAW);
      return meshes;
    }
    function draw(mesh,model) {
      gl.uniformMatrix4fv(u.model,false,model);
      gl.drawArrays(gl.TRIANGLES,mesh.start,mesh.count);
    }
    function render(cam,panes,total,active,spacing,pull) {
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(u.eye,cam.eye);
      gl.uniform3fv(u.rightAxis,cam.right);
      gl.uniform3fv(u.upAxis,cam.up);
      gl.uniform3fv(u.back,cam.back);
      gl.uniform4fv(u.lens,cam.lens);
      gl.uniform2f(u.exposure,pull ? 1-.66*pull.turn : 1,1);
      gl.uniform2fv(u.spacing,spacing);
      gl.uniform4f(u.specimen,0,1/total,0,0);
      gl.disable(gl.BLEND);
      draw(meshes.base,identity);
      draw(meshes.lid,cam.lid);
      draw(meshes.bail,cam.bail);
      if(cam.stay) draw(meshes.stay,cam.stay);
      gl.enable(gl.BLEND);
      draw(meshes.shadow,identity);
      // Parallel convex prisms cannot intersect. Sort by the eye's absolute
      // distance along Z, including when the eye sits between two panes.
      panes.sort((a,b)=>abs(cam.eye[2]-b.z)-abs(cam.eye[2]-a.z));
      function drawSlide(pane) {
        gl.uniform4f(u.specimen,pane.i,1/total,Number(pane.id===active),pane.thickness);
        draw(pane.mesh,pane.model);
      }
      const free=pull?.turn>0 ? pull.pane : null;
      for(const pane of panes) if(pane!==free) drawSlide(pane);
      if(free && pull.opacity>0) {
        gl.uniform2f(u.exposure,1,pull.opacity);
        drawSlide(free);
      }
    }
    return {render,print,build};
  }

  // Lift straight out of the groove before turning the specimen to face
  // the reader. Interpolate in screen space so an end-on view works too.
  function liftSlide(pull,cam,pose,rect) {
    const {pane,amount}=pull, {width,height}=rect;
    const rise=smooth(0,.45,amount), t=pull.turn=smooth(.45,1,amount);
    const at=[0,floor+paneHeight/2+pane.lift*(1-rise)+1.22*rise,pane.z];
    if(!t) {pane.model=frame(at);return;}
    const [u,v]=cam.screen(at);
    const depth=dot(sub(cam.eye,at),cam.back);
    const d=depth+(44-depth)*t, focal=cam.lens[0]*width/2;
    const span=min(width*.72,height*1.26,440);
    const ray=cam.ray(u+(.5-u)*t,v+(.40-v)*t);
    const centre=sub(cam.eye,mul(ray,d/dot(ray,cam.back)));
    const size=d*((1-t)/depth+t*span/(paneWidth*focal));
    const a=Math.atan2(sin(pose.yaw),cos(pose.yaw))*t, b=pose.tilt*t;
    const normal=[-sin(a)*cos(b),sin(b),cos(a)*cos(b)];
    const level=[cos(a),0,sin(a)], roll=.016*cos(pose.tilt)*sin(2*pose.yaw)*t;
    const across=add(mul(level,cos(roll)),mul(cross(normal,level),sin(roll)));
    pane.model=frame(centre,mul(across,size),mul(cross(normal,across),size),mul(normal,size));
    const h=span*paneHeight/paneWidth;
    pull.source=new DOMRect(rect.left+(width-span)/2,rect.top+height*.40-h/2,span,h);
  }

  window.createSlideCase=function(canvas,reset,{calm,hold,select,preview,inspectSlide,lidButton,doneButton,scaleLabel}) {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
    if(!gl) return null;
    const stage=canvas.parentElement;
    const host=stage.closest('.case-stage') || stage, view=stage.parentElement;
    const pan=[0,0];
    let expanded=false, expansion=0;
    const pointers=new Map();
    const pose={...home}, goal={...home};
    const lidTarget=Symbol('lid');
    let closed=false, travel=1, lidOpen=1;
    let gpu,meshes,items=[],stains=[],panes=[],shaky=[],active,hover,cam,raf=0,last=0;
    let focus=[0,1,0], gesture, scrub, spacing, over=false, visible=true, dirty=true;
    let gripTimer, pull=null;
    function expand(enabled) {
      if(expanded===enabled) return;
      expanded=enabled;
      document.documentElement.classList.toggle('case-zoom',enabled);
      if(!enabled) {
        pan.fill(0);
        view.removeAttribute('data-pan');
        if(document.activeElement===doneButton) reset.focus({preventScroll:true});
      }
    }
    function exitZoom() {
      if(!expanded) return;
      cancel();
      goal.zoom=pose.zoom=1;
      expansion=0;
      expand(false);
      request();
    }
    function ready(enabled) {
      if(!enabled) exitZoom();
      stage.classList.toggle('model-ready',enabled);
      reset.hidden=canvas.hidden=!enabled;
      if(lidButton) lidButton.hidden=!enabled;
    }
    function setClosed(value) {
      if(closed===!!value) return;
      cancel();
      closed=!!value;
      highlight(null);
      hold();
      if(lidButton) {
        lidButton.textContent=closed?'Open lid':'Close lid';
        lidButton.setAttribute('aria-pressed',String(closed));
      }
      request();
    }
    const toggleLid=()=>setClosed(!closed);
    function load(chapters,drops) {
      cancel();
      pull=null;
      items=chapters; stains=drops; dirty=true;
      if(!gpu) return;
      // One archival slip between chapters. Outside the indexed set,
      // leave alternate grooves empty so the milled rails remain visible.
      const stride=2, count=max(55,(items.length-1)*stride+1);
      const pitch=min(.18,9.72/(count-1)), thickness=pitch*.52;
      meshes=gpu.build(count,pitch,thickness);
      const centre=(items.length-1)/2;
      const first=(count-1)/2+centre*stride, lastSlot=count-1-first;
      spacing=[centre*stride*pitch,stride*pitch];
      panes=[];
      for(let j=0;j<count;j++) {
        const spare=j<lastSlot || j>first;
        if(spare && (first-j)%stride) continue;
        const i=clamp(Math.round((first-j)/stride),0,items.length-1);
        const primary=first-i*stride===j;
        const z=(j-(count-1)/2)*pitch;
        panes.push({id:spare?null:items[i].id,i,z,primary,thickness:primary?thickness:thickness*.48,
          mesh:primary?meshes.slide:meshes.stock,lift:0});
      }
      request();
    }
    function update(id,flags) {
      if(id!==active && pull && id!==pull.pane.id) {
        // Paging within a report changes which specimen returns to the rack.
        const next=panes.find(p=>p.primary && p.id===id);
        if(pull.phase==='report' && next) pull.pane=next;
        else cancel();
      }
      if(scrub && id!==active && id!==items[scrub.index].id) scrub=null;
      if(flags.some((flag,i)=>shaky[i]!==flag)) dirty=true;
      shaky=flags;
      active=id;
      request();
    }
    function request() {
      if(!raf && visible && gpu && items.length) raf=requestAnimationFrame(paint);
    }
    function paint(time) {
      raf=0;
      if(!visible || !gpu) return;
      if(!host.clientWidth) return;
      if(scrub?.started) advanceScrub(time);
      if(dirty) {gpu.print(items,shaky,stains);dirty=false;}
      const dt=last?clamp(time-last,1,68):16;
      const instant=calm();
      let moving=false;
      function ease(x,y,k,epsilon=.00018) {
        if(instant || abs(x-y)<epsilon) return y;
        moving=true;
        return y+(x-y)*Math.exp(-dt/k);
      }
      for(const key of ['yaw','tilt','zoom']) pose[key]=ease(pose[key],goal[key],gesture?36:112);
      // A single reversible stroke keeps the bail clear of the tongue.
      // Limit angular speed, then damp the final approach at either stop.
      const step=instant?1:dt/620;
      travel=clamp(ease(travel,closed?0:1,55,.005),travel-step,travel+step);
      lidOpen=smooth(.24,1,travel);
      const inspect=goal.zoom>(expanded?1.001:1.01);
      expansion=ease(expansion,inspect?1:0,68,.002);
      expand(inspect || expansion>0);
      const slot=host.getBoundingClientRect(), rect=canvas.getBoundingClientRect();
      const {width,height}=rect;
      if(!width || !height) return;
      // Ease the centre from the original slot to the larger canvas. The
      // same lens drives rendering, touch rays and the scrub positions.
      const offset=expanded?[(slot.left+slot.width/2-rect.left-width/2)*(1-expansion),
        (slot.top+slot.width/3-rect.top-height/2)*(1-expansion)]:[0,0];
      cam=camera(pose,focus,lidOpen,smooth(0,.24,travel),slot.width,width,height,pan,offset);
      if(expanded) {
        view.toggleAttribute('data-pan',cam.range.some(r=>r>0));
        const label=pose.zoom.toFixed(2)+'×';
        if(scaleLabel && scaleLabel.textContent!==label) scaleLabel.textContent=label;
      }
      const density=min(3,max(1.6,devicePixelRatio),2304/max(width,height));
      const pixels=Math.round(width*density), rows=Math.round(height*density);
      if(canvas.width!==pixels) canvas.width=pixels;
      if(canvas.height!==rows) canvas.height=rows;
      for(const p of panes) {
        if(p.primary) {
          const lift=(active===p.id ? paneHeight*.2 : 0)+(hover===p.id ? .175 : 0);
          // Check the rear top corner against the actual rotated lining.
          const gap=(lining+cam.lid[9]*(p.z-pivot[2]-p.thickness/2))/max(.001,cam.lid[10]);
          const limit=min(max(0,rim+gap-floor-paneHeight-.012),.42*lidOpen);
          p.lift=min(ease(p.lift,min(lift*lidOpen,limit),72),limit);
        }
        p.model=frame([0,floor+(p.primary?paneHeight:stockHeight)*.5+p.lift,p.z]);
      }
      if(pull) {
        // The letterhead and prism share the same animation clock, including
        // reverse playback. Leave an empty slot while the report is open.
        pull.opacity=pull.phase==='report'?0:1;
        if(pull.phase==='report' && pull.blend) {
          const {animation,overlap}=pull.blend;
          const progress=animation.effect.getComputedTiming().progress;
          if(progress!==null) pull.opacity=1-smooth(0,overlap,progress);
          if(animation.playState==='running') moving=true;
          else pull.blend=null;
        }
        const speed=instant || pull.phase==='drag'?1:dt/360;
        pull.amount=clamp(ease(pull.amount,pull.target,42,.003),pull.amount-speed,pull.amount+speed);
        if(pull.phase==='return' && !pull.amount) pull=null;
        else liftSlide(pull,cam,pose,rect);
      }
      gpu.render(cam,panes,items.length,active,spacing,pull);
      // Hand the face-on glass to the report, leaving its slot empty.
      if(pull?.phase==='open' && pull.amount===1) {
        pull.phase='report';
        if(!inspectSlide(pull.pane.id)) returnSlide();
        request();
      }
      last=moving?time:0;
      if(moving) request();
    }
    function pick(x,y) {
      if(!cam || !gpu) return null;
      const box=canvas.getBoundingClientRect();
      const dir=cam.ray((x-box.left)/box.width,(y-box.top)/box.height);
      // While shut (including the closing stroke) only the lid and bail
      // are actionable. A nearer wall still occludes either hit.
      if(closed) {
        const lid=hit(meshes.lid,cam.lid,cam.eye,dir,Infinity);
        const d=hit(meshes.bail,cam.bail,cam.eye,dir,lid);
        if(d===Infinity || hit(meshes.base,identity,cam.eye,dir,d)<d ||
          (cam.stay && hit(meshes.stay,cam.stay,cam.eye,dir,d)<d)) return null;
        return {id:lidTarget,point:add(cam.eye,mul(dir,d))};
      }
      let closest=Infinity, selected=null;
      for(const p of panes) {
        if(!p.id || !p.model) continue;
        const d=hit(p.mesh,p.model,cam.eye,dir,closest);
        if(d<closest) {closest=d;selected=p;}
      }
      if(!selected) return null;
      for(const [mesh,m] of [[meshes.base,identity],[meshes.lid,cam.lid],[meshes.bail,cam.bail],[meshes.stay,cam.stay]]) {
        if(m && hit(mesh,m,cam.eye,dir,closest)<closest) return null;
      }
      return {id:selected.id,point:add(cam.eye,mul(dir,closest))};
    }
    function bounds(id) {
      const p=panes.find(p=>p.id===id && p.primary);
      if(!p?.model || !cam || !gpu) return null;
      const rect=canvas.getBoundingClientRect();
      const [x,y]=cam.screen(p.model.slice(12,15));
      const width=rect.width*.18,height=rect.width*.09;
      return new DOMRect(rect.left+x*rect.width-width/2,rect.top+y*rect.height-height/2,width,height);
    }
    function highlight(id) {
      if(hover===id) return;
      hover=id;
      canvas.toggleAttribute('data-over',!!id);
      request();
    }
    // Measure the rack once at the grabbed point. Raised tabs can hide
    // several neighbours, so never use their moving faces as drag targets.
    function startScrub(hit) {
      const index=items.findIndex(item=>item.id===hit.id);
      const {width,height}=canvas.getBoundingClientRect();
      const [x,y,z]=hit.point;
      const stops=items.map((_,i)=>{
        const [u,v]=cam.screen([x,y,z+(index-i)*spacing[1]]);
        return [u*width,v*height];
      });
      const [x0,y0]=stops[0], [x1,y1]=stops[stops.length-1];
      const length=hypot(x1-x0,y1-y0);
      const ux=length>1?(x1-x0)/length:0, uy=length>1?(y1-y0)/length:-1;
      // At a nearly end-on angle, reserve enough travel for a fingertip.
      const marks=stops.map(([u,v],i)=>max(i*5,hypot(u-x0,v-y0)));
      return {origin:index,index,target:index,marks,ux,uy,tolerance:max(8,length/items.length),next:0,started:false};
    }
    function trackScrub(g,e) {
      if(!scrub) return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      const s=scrub, {marks,ux,uy}=s;
      // Ignore sideways detours onto wood. A hit here only checks that
      // we're still on glass, never which moving slide happens to be on top.
      if(abs(dx*uy-dy*ux)>s.tolerance && !pick(e.clientX,e.clientY)) return;
      s.cursor=coords(e);
      const pos=marks[s.origin]+dx*ux+dy*uy;
      // A little hysteresis prevents chatter at a slot boundary.
      while(s.target+1<marks.length && pos>marks[s.target]*.4+marks[s.target+1]*.6) s.target++;
      while(s.target>0 && pos<marks[s.target]*.4+marks[s.target-1]*.6) s.target--;
      s.started=true;
      request();
    }
    function advanceScrub(time) {
      const s=scrub;
      // A fast swipe can span many slots in a single pointer event. Paint
      // every intermediate selection, paced to the hub's 44 ms glass tick.
      if(time>=s.next) {
        const startHere=!s.next && active!==items[s.index].id;
        const step=Math.sign(s.target-s.index);
        if(!startHere) s.index+=step;
        const id=items[s.index].id;
        if(gesture?.mode==='scrub') highlight(id);
        if(startHere || step) {
          s.next=time+45;
          select(id);
        }
        if(startHere || step || !gesture) preview?.(id,s.cursor,null,!gesture);
      }
      if(s.index!==s.target) request();
      else if(!gesture) scrub=null;
    }
    function grip(g) {
      if(gesture!==g || g.moved || closed || lidOpen<.99 || !scrub || pointers.size!==1) return;
      const pane=panes.find(p=>p.primary && p.id===g.tap);
      if(!pane || document.querySelector('dialog[open]')) return;
      scrub=null;
      if(active!==g.tap) select(g.tap);
      highlight(null);
      g.mode='pull';
      g.distance=min(clamp(canvas.clientHeight*.22,56,112),max(32,g.y*.75));
      pull={pane,phase:'drag',amount:0,target:.12,turn:0};
      canvas.classList.add('dragging');
      preview?.(g.tap,g,0);
      request();
    }
    function pullAmount(g,e) {
      return clamp((g.y-e.clientY)/g.distance,0,1);
    }
    function returnSlide() {
      if(!pull) return;
      pull.phase='return';
      pull.target=0;
      request();
    }
    function cancel() {
      clearTimeout(gripTimer);
      preview?.();
      if(pull && pull.phase!=='report') returnSlide();
      for(const id of pointers.keys()) if(canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      pointers.clear();
      gesture=null;
      scrub=null;
      over=false;
      canvas.classList.remove('dragging');
      highlight(null);
    }
    function restore() {
      cancel();
      hold();
      const turn=2*PI*Math.round((pose.yaw-home.yaw)/(2*PI));
      pose.yaw-=turn;
      Object.assign(goal,home);
      request();
    }
    function focusAt(x,y) {
      if(goal.zoom>1 || pose.zoom>1.02) return;
      focus=pick(x,y)?.point || [0,1,0];
    }
    function pair() {
      const [a,b]=pointers.values();
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:max(1,hypot(a.x-b.x,a.y-b.y))};
    }
    function panBy(dx,dy) {
      if(!expanded || !cam) return;
      const {range,bias}=cam;
      for(const [i,delta] of [dx,dy].entries()) {
        if(!range[i]) {pan[i]=0;continue;}
        const here=clamp(bias[i]+pan[i],-range[i],range[i]);
        pan[i]=clamp(here+delta,-range[i],range[i])-bias[i];
      }
    }
    const coords=e=>({x:e.clientX,y:e.clientY});
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0 || pointers.size===2) return;
      if(pull?.phase==='open' || pull?.phase==='report') return;
      clearTimeout(gripTimer);
      preview?.();
      if(pull) returnSlide();
      hold();
      scrub=null;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,coords(e));
      if(pointers.size===1) {
        const panning=expanded && e.altKey;
        const hit=panning?null:pick(e.clientX,e.clientY);
        // Lock the stroke to its starting surface, even across gaps in the rack.
        if(!closed && hit?.id && hit.id!==lidTarget && !e.shiftKey) {
          goal.zoom=pose.zoom;
          scrub=startScrub(hit);
        }
        gesture={...coords(e),start:coords(e),tap:hit?.id,time:e.timeStamp,moved:false,
          mode:panning?'pan':scrub?'scrub':'orbit'};
        goal.yaw=pose.yaw;goal.tilt=pose.tilt;
        if(scrub) {
          preview?.(hit.id,gesture);
          if(inspectSlide) gripTimer=setTimeout(grip,340,gesture);
        }
      } else {
        const {x,y,gap}=pair();
        focusAt(x,y);
        gesture={mode:'pinch',x,y,gap,zoom:goal.zoom,moved:true};
        highlight(null);
      }
    });
    canvas.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId)) {
        if(!gesture && !pull && e.pointerType!=='touch' && !e.buttons) {
          over=true;
          const id=pick(e.clientX,e.clientY)?.id;
          highlight(id);
          preview?.(id===lidTarget?null:id,coords(e));
        }
        return;
      }
      pointers.set(e.pointerId,coords(e));
      if(pointers.size===2) {
        const {x,y,gap}=pair();
        panBy(x-gesture.x,y-gesture.y);
        gesture.x=x;gesture.y=y;
        goal.zoom=clamp(gesture.zoom*gap/gesture.gap,.65,3.2);
        request();
        return;
      }
      const g=gesture;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(!g.moved && hypot(dx,dy)<=5) return;
      clearTimeout(gripTimer);
      g.moved=true;
      if(g.mode==='pull') {
        const amount=pullAmount(g,e);
        pull.target=.12+.88*amount;
        preview?.(g.tap,coords(e),amount);
        request();
        return;
      }
      if(g.mode==='scrub') {
        trackScrub(g,e);
        return;
      }
      highlight(null);
      canvas.classList.add('dragging');
      if(g.mode==='pan') {
        panBy(dx,dy);
        Object.assign(g,coords(e));
        request();
        return;
      }
      const k=2*PI/canvas.getBoundingClientRect().width;
      const elapsed=max(9,e.timeStamp-g.time);
      g.vx=clamp(dx*k/elapsed,-.015,.015);
      g.vy=clamp(dy*k*.56/elapsed,-.008,.008);
      goal.yaw+=dx*k;
      goal.tilt=clamp(goal.tilt+dy*k*.56,.025,PI/2);
      Object.assign(g,coords(e),{time:e.timeStamp});
      request();
    });
    function finish(e) {
      if(!pointers.delete(e.pointerId)) return;
      clearTimeout(gripTimer);
      if(pointers.size) {
        const [p]=pointers.values();
        gesture={mode:'orbit',...p,time:e.timeStamp,moved:true};
        return;
      }
      const g=gesture;
      gesture=null;
      highlight(null);
      canvas.classList.remove('dragging');
      if(e.type!=='pointerup') {cancel();return;}
      if(g.mode==='pull') {
        preview?.();
        if(pullAmount(g,e)<1) returnSlide();
        else {
          pull.phase='open';
          pull.target=1;
          request();
        }
        return;
      }
      if(g.mode==='scrub') {
        if(g.moved) {
          trackScrub(g,e);
          if(!scrub?.started) {scrub=null;preview?.();}
          else preview?.(active,coords(e),null,true);
          return;
        }
        scrub=null;
        preview?.(g.tap,coords(e),null,true);
      }
      if(!g.moved && hypot(e.clientX-g.start.x,e.clientY-g.start.y)<=5) {
        if(g.tap===lidTarget) setClosed(false);
        else if(g.tap && !closed) select(g.tap);
      } else if(g.mode==='orbit' && !calm() && e.timeStamp-g.time<60 && g.vx!=null) {
        goal.yaw+=g.vx*45;
        goal.tilt=clamp(goal.tilt+g.vy*45,.025,PI/2);
        request();
      }
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,finish);
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('pointerleave',()=>{
      over=false;
      if(!gesture) {
        highlight(null);
        if(!scrub) preview?.();
      }
    });
    canvas.addEventListener('wheel',e=>{
      if(gesture || !e.deltaY) return;
      preview?.();
      scrub=null;
      e.preventDefault();
      const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
      focusAt(e.clientX,e.clientY);
      highlight(null);
      goal.zoom=clamp(goal.zoom*Math.exp(-e.deltaY*unit*(e.ctrlKey ? .008 : .0016)),.65,3.2);
      request();
    },{passive:false});
    canvas.addEventListener('dblclick',restore);
    reset.addEventListener('click',restore);
    lidButton?.addEventListener('click',toggleLid);
    doneButton?.addEventListener('click',exitZoom);
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && (gesture || pull?.phase==='open')) {
        e.preventDefault();
        cancel();
        return;
      }
      if(expanded && e.key==='Escape' && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        exitZoom();
      }
    });
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();
      gpu=null;
      pull=null;
      cancel();
      ready(false);
    });
    function init() {
      try {
        gpu=renderer(gl);
        ready(true);
        if(items.length) load(items,stains);
      } catch (error) {
        gpu=null;
        ready(false);
        console.warn('3D slide case unavailable',error);
      }
    }
    canvas.addEventListener('webglcontextrestored',init);
    window.addEventListener('blur',cancel);
    new ResizeObserver(request).observe(stage);
    window.addEventListener('resize',request);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible) request();}).observe(stage);
    const reprint=()=>{dirty=true;request();};
    document.fonts.ready.then(reprint);
    init();
    return {load,update,bounds,cancel,reprint,toggleLid,setClosed,exitZoom,returnSlide,
      blendReport(animation,overlap) {
        if(pull?.phase==='report') {
          pull.blend={animation,overlap};
          request();
        }
      },
      get extractedBounds(){return pull?.phase==='report'?pull.source:null;},
      get busy(){return (closed && !!gpu) || over || !!gesture || !!scrub || !!pull;}};
  };
})();
