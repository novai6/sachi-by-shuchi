/* The cloth: one film is lifted off the next like a sheet of fabric.
   p = 0  the top sheet lies flat.   p = 1  it has been lifted away.
   The loose edge has soft folds, a turned hem and a silver running stitch. */
window.makeCloth = function (canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' })
  if (!gl) return null

  const vs = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'
  const fs = `
  precision highp float;
  varying vec2 v;
  uniform sampler2D A,B;
  uniform vec2 res;        // css pixels
  uniform float p,t,vel,edge;
  uniform vec2 ratio,kind;  // for the top and the bottom sheet. kind: 0 = clip, 1 = photo sewn on cloth
  vec2 cover(vec2 u,float ratio){
    float c=res.x/res.y;
    if(c<ratio) u.x=.5+(u.x-.5)*c/ratio; else u.y=.5+(u.y-.5)*ratio/c;
    return vec2(u.x,1.-u.y);
  }
  vec3 dress(vec3 c,float y,float k){    // darker foot and head so the words stay readable
    c*=1.-mix(.66,.46,k)*smoothstep(.56,.02,y);
    c*=1.-.34*smoothstep(.84,1.,y);
    return c;
  }
  vec3 look(sampler2D s,vec2 u,float ratio,float k){ // sewn cloth hangs and breathes a little
    float a=u.x*8.+1.5*sin(u.y*2.7+t*.42)+t*.30,b=u.x*17.-1.1*sin(u.y*3.9-t*.33)-t*.21;
    vec2 w=u+k*vec2(.0042*sin(a)+.0016*sin(b),.0022*cos(a));
    vec3 c=texture2D(s,cover(clamp(w,.001,.999),ratio)).rgb;
    return c*(1.+k*(.085*cos(a)+.045*cos(b)));
  }
  void main(){
    float amp=smoothstep(0.,.10,p)*smoothstep(1.,.80,p);
    float h=mix(-.02,1.06,p)
      +amp*(.030*sin(v.x*4.6+t*.9+p*5.)+.013*sin(v.x*11.-t*1.2+p*3.))
      +amp*clamp(vel,-1.,1.)*.07*sin(v.x*3.1416);
    float d=(v.y-h)*res.y;               // px above the hem

    // the sheet underneath
    vec2 ub=(v-.5)*(1.+.0*p)/(1.+.13*(1.-p))+.5;
    vec3 under=dress(look(B,ub,ratio.y,kind.y),v.y,kind.y);
    under*=mix(.62,1.,smoothstep(0.,.9,p));
    under*=1.-.62*amp*exp(min(d,0.)/58.);

    // the sheet being lifted
    float y=v.y-p*1.06;                  // where we are on the flat sheet
    float loose=amp*exp(-max(d,0.)/(res.y*.30));
    float ph=v.x*19.+2.4*sin(v.x*6.+.7)+1.7*sin(v.y*3.2-t*.7)+p*2.5;
    float f=sin(ph),g=cos(ph);
    vec2 ua=vec2(v.x+f*.013*loose,y+.02*p+g*.010*loose);
    ua=(ua-.5)*(1.-.03*loose)+.5;
    vec3 over=dress(look(A,ua,ratio.x,kind.x),clamp(y+.02*p,0.,1.),kind.x);
    float shade=1.+.34*g*loose-.12*loose;
    over*=shade;
    over+=vec3(.95,.96,1.)*.13*pow(max(g,0.),7.)*loose;

    // hem: turned edge, fold line, running stitch
    float hem=smoothstep(0.,.06,p)*smoothstep(1.,.94,p);
    float band=smoothstep(17.,16.,d);
    over*=1.-hem*band*.16;
    over*=1.-hem*.45*exp(-pow((d-17.)/1.5,2.));
    float along=fract((v.x*res.x+f*2.)/15.);
    float dash=smoothstep(.04,.12,along)*smoothstep(.68,.60,along);
    float st=dash*smoothstep(1.5,.7,abs(d-9.));
    float stShadow=dash*smoothstep(3.2,.8,abs(d-7.6));
    over*=1.-hem*.40*stShadow;
    over=mix(over,vec3(.90,.90,.93)*(.86+.22*g),hem*st);
    over+=hem*.22*smoothstep(1.8,0.,abs(d-1.));

    float m=smoothstep(-edge,edge,d);
    if(p<=.0005) m=1.;
    if(p>=.9995) m=0.;
    gl_FragColor=vec4(mix(under,over,m),1.);
  }`

  const make = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    return s
  }
  let prog, U
  const setup = () => {
    prog = gl.createProgram()
    gl.attachShader(prog, make(gl.VERTEX_SHADER, vs))
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, fs))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error('link')
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(prog, 'a')
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    U = {}
    for (const n of ['A', 'B', 'res', 'p', 't', 'vel', 'ratio', 'kind', 'edge']) U[n] = gl.getUniformLocation(prog, n)
    gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1)
  }
  try { setup() } catch (e) { console.warn('cloth off:', e.message); return null }

  const sheet = () => {
    const x = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, x)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([43, 42, 40]))
    for (const [k, w] of [['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR']])
      gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[w])
    return x
  }
  let w = 1, h = 1, dpr = 1
  return {
    gl, sheet,
    paint(tex, source) {
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source)
    },
    size(cw, ch) {
      dpr = Math.min(devicePixelRatio || 1, 1.75)
      w = cw; h = ch
      const W = Math.round(cw * dpr), H = Math.round(ch * dpr)
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H }
      gl.viewport(0, 0, W, H)
    },
    draw(a, b, p, t, vel, ratio, kind) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a)
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b)
      gl.uniform2f(U.res, w, h)
      gl.uniform1f(U.p, p); gl.uniform1f(U.t, t); gl.uniform1f(U.vel, vel)
      gl.uniform2f(U.ratio, ratio[0], ratio[1]); gl.uniform2f(U.kind, kind[0], kind[1]); gl.uniform1f(U.edge, .8 / dpr)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
}
