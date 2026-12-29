// Plates: photos, paintings, paper and grain, drawn as quads in frame pixels.
const VS = `attribute vec2 q; uniform vec4 R; uniform float ROT; uniform vec2 RES; varying vec2 uv;
void main(){ uv=q; vec2 p=(q-.5)*R.zw; float c=cos(ROT),s=sin(ROT);
 p=vec2(c*p.x-s*p.y,s*p.x+c*p.y)+R.xy+R.zw*.5; vec2 k=p/RES*2.-1.; gl_Position=vec4(k.x,-k.y,0,1);}`;
const FS = `precision highp float; varying vec2 uv; uniform sampler2D T; uniform vec4 R,SW;
uniform float A,SAT,EXP,P,TM,BORDER,KIND,SWA; uniform vec2 F,RES;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
void main(){
 float asp=R.z/R.w;
 // Monochrome print over the film paper. F.x is the vertical shutter radius in UV.
 if(KIND>4.5){
  float coverage=0.;
  for(int i=-3;i<=3;i++){
   coverage+=1.-texture2D(T,uv+vec2(0.,float(i)*F.x/3.)).r;
  }
  float y=(R.y+uv.y*R.w)/RES.y;
  float a=A*coverage/7.*smoothstep(.0,.12,min(y,1.-y));
  gl_FragColor=vec4(vec3(.16,.135,.112)*a,a);
  return;
 }
 // The sheet rolls to the left. The underside widens towards the lifted
 // corner, with a rounded lip and a short cast shadow on the new page.
 if(KIND>3.5){
  float d=uv.x-P;
  float rim=.018+.032*(1.-uv.y);
  float span=.121+.073*uv.y;
  float s=(rim-d)/span;
  if(s<0. || s>1.){
   float z=s<0.?-s:s-1.;
   float shadow=(s<0.?.36:.21)*exp(-z*(s<0.?6.:13.));
   gl_FragColor=vec4(.12,.08,.045,1.)*shadow;
   return;
  }
  float roll=sqrt(max(0.,1.-(1.-s)*(1.-s)));
  vec2 q=vec2(P+asin(1.-s)*span,uv.y);
  float f=n(q*vec2(380.,160.))*.04+n(q*vec2(22.,10.))*.025;
  float light=.61+.43*roll-.18*s*s+.09*exp(-25.*(s-.47)*(s-.47));
  gl_FragColor=vec4(vec3(.942,.914,.867)*(light+f),1.);
  return;
 }
 if(KIND>2.5){ vec2 q=uv*vec2(asp,1.);
  float f=fbm(q*70.)*.45+fbm(q*6.)*.55;
  gl_FragColor=vec4(vec3(.936,.906,.855)*(.955+.07*f)*A,A); return; }
 if(KIND>1.5){ float g=h(floor(gl_FragCoord.xy)+fract(TM*7.)*131.)-.5;
  vec2 d=uv-.5; float v=smoothstep(.32,.95,length(d*vec2(1.,.8)))*SAT;
  gl_FragColor=vec4(vec3(max(g,0.))*A, clamp(v+max(-g,0.)*A,0.,1.)); return; }
 if(KIND>.5){ vec2 d=min(uv,1.-uv)*vec2(asp,1.); float e=smoothstep(0.,.07,min(d.x,d.y));
  gl_FragColor=vec4(0,0,0,A*.55*e*e); return; }
 vec2 st=uv;
 if(SWA>0.){ float m=smoothstep(SW.x,SW.x+.05,st.x)*smoothstep(SW.z,SW.z-.05,st.x)*smoothstep(SW.w,SW.w-.1,st.y);
  st.x+=m*SWA*(sin(TM*1.15+st.y*7.)*.0055+sin(TM*.47+st.y*2.6)*.004)*(st.y/SW.w+.15); }
 vec2 b=vec2(BORDER/asp,BORDER);
 vec3 c=vec3(.95,.94,.91);
 if(st.x>b.x&&st.x<1.-b.x&&st.y>b.y&&st.y<1.-b.y) c=texture2D(T,(st-b)/(1.-2.*b)).rgb;
 float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,SAT)*EXP;
 float a=A;
 if(P>-.5){ vec2 q=st*vec2(asp,1.);
  float k=distance(q,F*vec2(asp,1.))/max(asp,1.)*.9+fbm(q*3.2)*.45-.1;
  k+=(fbm(q*38.)-.5)*.05; float x=P*1.45-k; float m=smoothstep(0.,.018,x);
  float edge=smoothstep(0.,.012,x)*(1.-smoothstep(.012,.06,x));
  c=mix(c,c*.82,.5*edge); a*=m; }
 gl_FragColor=vec4(c*a,a);
}`;
export class Plates {
  constructor(canvas) {
    this.gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    this.setup();
  }
  // run again after iOS drops the context under memory pressure and gives it back
  setup() {
    const gl = this.gl;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = (this.p = gl.createProgram());
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0,1,0,0,1,1,1]), gl.STATIC_DRAW);
    const q = gl.getAttribLocation(p, "q"); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (const k of ["T","R","SW","A","SAT","EXP","P","TM","BORDER","KIND","SWA","F","ROT","RES"]) this.u[k] = gl.getUniformLocation(p, k);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.blank = this.texture(null);
  }
  texture(img) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (img) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  begin(w, h, dpr, bg) {
    const gl = this.gl; this.dpr = dpr; gl.viewport(0, 0, Math.round(w * dpr), Math.round(h * dpr));
    gl.uniform2f(this.u.RES, w, h); gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
  }
  draw(o) {
    const gl = this.gl, u = this.u;
    if (!(o.a > 0)) return;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tex || this.blank); gl.uniform1i(u.T, 0);
    gl.uniform4fv(u.R, o.rect); gl.uniform1f(u.ROT, o.rot || 0); gl.uniform1f(u.A, o.a);
    gl.uniform1f(u.SAT, o.sat ?? 1); gl.uniform1f(u.EXP, o.exp ?? 1); gl.uniform1f(u.P, o.p ?? -1);
    gl.uniform2fv(u.F, o.f || [0.5, 0.5]); gl.uniform1f(u.TM, o.tm || 0); gl.uniform1f(u.BORDER, o.border || 0);
    gl.uniform1f(u.KIND, o.kind || 0); gl.uniform1f(u.SWA, o.swa || 0); gl.uniform4fv(u.SW, o.sw || [0,0,0,0]);
    if (o.clip) {
      // Clip in frame coordinates, rounding shared edges once even at fractional device scales.
      const [x, y, w, h] = o.clip, px = (v) => Math.round(v * this.dpr);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(px(x), gl.drawingBufferHeight - px(y + h), px(x + w) - px(x), px(y + h) - px(y));
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (o.clip) gl.disable(gl.SCISSOR_TEST);
  }
}
