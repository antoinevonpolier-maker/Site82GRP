// Logo de la Garde en pièce 3D, dessiné en direct (WebGL2).
// Sans WebGL2, l'ancienne animation img/garde.webp prend le relais.
{
  const TOUR = 8; // secondes pour un tour complet
  const SOMMET = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
  const DESSIN = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 taille; uniform float th, refletPos, refletAmp, etoile;
uniform sampler2D aigleC, aigleM, nC, nM;
out vec4 sortie;
const float HH = .045, D = 7., MARGE = 1.05;
const vec3 L = vec3(-.451,.551,.702), H = vec3(-.244,.299,.923);
const vec3 OR = vec3(1.,.79,.22), CLAIR = vec3(1.,.93,.68);

// studio imaginaire qui se reflète dans l'or
float studio(vec3 r){
  float e = .20 + .62*smoothstep(-.55,.95, r.y*.62 - r.x*.22 + r.z*.42);
  e += 1.15*smoothstep(.80,.985, dot(r, vec3(-.50,.60,.624)));
  e += .60*exp(-pow((r.x-.62)/.11,2.))*smoothstep(-.7,.3,r.y);
  e += .35*exp(-pow((r.x+.80)/.09,2.));
  e *= 1. - .38*exp(-pow((r.y+.30)/.16,2.));
  return e;
}
vec3 metal(vec3 base, vec3 n){
  vec3 r = vec3(2.*n.z*n.x, 2.*n.z*n.y, 2.*n.z*n.z-1.);
  float e = studio(r), h = clamp(dot(n,H),0.,1.);
  vec3 c = base*(.10+e*1.16);
  return c + CLAIR*(.50*pow(h,60.) + .10*pow(h,10.)) + CLAIR*max(e-1.,0.)*.35;
}
vec4 rayon(vec2 q, float px){
  float c = cos(th), s = sin(th);
  vec3 o = vec3(-s*D, 0., c*D), d = vec3(c*q.x + s*D, q.y, s*q.x - c*D);
  float t = 1e9; int quoi = 0; vec2 h = vec2(0.); float hz = 0.;
  for (int k = 0; k < 2; k++){
    float z = k == 0 ? HH : -HH, tt = (z-o.z)/(abs(d.z) < 1e-5 ? 1e-5 : d.z);
    vec2 p = o.xy + tt*d.xy;
    if (tt > 0. && tt < t && dot(p,p) <= 1.){ t = tt; quoi = k+1; h = p; }
  }
  float a = dot(d.xy,d.xy), b = dot(o.xy,d.xy), e = dot(o.xy,o.xy)-1., disc = b*b-a*e;
  if (disc > 0.){
    float tt = (-b-sqrt(disc))/a, z = o.z+tt*d.z;
    if (tt > 0. && tt < t && abs(z) <= HH){ t = tt; quoi = 3; h = o.xy+tt*d.xy; hz = z; }
  }
  if (quoi == 0) return vec4(0.);
  if (quoi == 3){
    // tranche cannelée, avec une arête adoucie
    float ang = atan(h.y,h.x), net = 1.-smoothstep(.10,.42, 110.*px/max(abs(-s*h.x),.08)/6.283);
    vec2 tg = vec2(-h.y,h.x)*cos(ang*110.)*.75*net;
    float ch = smoothstep(.62,1.,abs(hz)/HH)*sign(hz);
    vec3 n = normalize(vec3(h+tg, ch*.9));
    n = vec3(c*n.x+s*n.z, n.y, -s*n.x+c*n.z);
    float creux = mix(1., .72+.28*smoothstep(-1.,.4,sin(ang*110.)), net);
    return vec4(metal(OR*.92, n)*creux, 1.);
  }
  float sg = quoi == 1 ? 1. : -1.;
  vec2 uv = vec2(sg*h.x, -h.y)*.5+.5, gx = vec2(px*.5/max(abs(c),.04),0.), gy = vec2(0.,px*.5);
  vec3 col = quoi == 1 ? textureGrad(aigleC,uv,gx,gy).rgb : textureGrad(nC,uv,gx,gy).rgb;
  vec4 m = quoi == 1 ? textureGrad(aigleM,uv,gx,gy) : textureGrad(nM,uv,gx,gy);
  vec2 nt = (m.xy*255.-128.)/127.; float g = m.z, ombre = m.w, r = length(h);
  vec3 nl = vec3(nt, 1.); nl.xy += vec2(sg*h.x,h.y)*smoothstep(.988,1.,r)*.9; nl = normalize(nl);
  vec3 n = vec3(sg*nl.x, nl.y, sg*nl.z);
  n = vec3(c*n.x+s*n.z, n.y, -s*n.x+c*n.z);
  float ndl = clamp(dot(n,L),0.,1.), ndh = clamp(dot(n,H),0.,1.);
  vec3 dore = metal(mix(col+vec3(0.,0.,.12), OR, .22), n);
  vec3 n0 = vec3(sg*s, 0., sg*c); float d0 = clamp(dot(n0,L),0.,1.), h0 = clamp(dot(n0,H),0.,1.);
  vec3 email = col*(.74+.33*d0)*(1.-.42*ombre) + vec3(.13)*pow(h0,50.);
  vec3 f = mix(email, dore, g);
  if (refletAmp > .001){
    float pr = sg*h.x*.80+h.y*.60, w = exp(-pow(pr-refletPos,2.)/.0288)*refletAmp;
    float pente = clamp((nl.x*.80+nl.y*.60)*3.,0.,1.);
    f = mix(f, vec3(1.,.86,.52), clamp(w*mix(.24, .24+1.1*pente, g),0.,1.));
  }
  return vec4(f, 1.);
}
void main(){
  float px = 2.*MARGE/taille.y; vec2 q = (gl_FragCoord.xy/taille*2.-1.)*MARGE; vec4 c = vec4(0.);
  vec2 k[4] = vec2[4](vec2(.125,.375),vec2(-.375,.125),vec2(.375,-.125),vec2(-.125,-.375));
  for (int i = 0; i < 4; i++) c += rayon(q+k[i]*px, px);
  c = clamp(c*.25,0.,1.);
  if (etoile > .01){
    vec2 z = q-vec2(.712,.712); float r = length(z), e = max(px*.7,.0045);
    float b = exp(-abs(z.y)/e)*exp(-abs(z.x)/.095)+exp(-abs(z.x)/e)*exp(-abs(z.y)/.095);
    b += .4*(exp(-abs(z.x-z.y)/e)+exp(-abs(z.x+z.y)/e))*exp(-r/.07) + exp(-r*r/.0007);
    b = clamp(b,0.,1.)*etoile; c = c*(1.-b)+vec4(1.,.88,.58,1.)*b;
  }
  sortie = c;
}`;
  // passer par fetch rend l'image utilisable même quand le site est affiché dans un cadre isolé
  const image = src => fetch(src).then(r => r.ok ? r.blob() : Promise.reject(new Error(src))).then(b => createImageBitmap(b));
  let toile, gl, U, pret, visible = true, demande = 0, temps = 0, avant = 0;

  const monter = async () => {
    toile = document.createElement('canvas'); toile.className = 'hero-emblem libre garde'; toile.setAttribute('aria-hidden', 'true');
    gl = toile.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error('WebGL2 absent');
    const morceau = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, morceau(gl.VERTEX_SHADER, SOMMET)); gl.attachShader(prog, morceau(gl.FRAGMENT_SHADER, DESSIN)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['taille', 'th', 'refletPos', 'refletAmp', 'etoile', 'aigleC', 'aigleM', 'nC', 'nM'].map(n => [n, gl.getUniformLocation(prog, n)]));
    const [ac, am, nc, nm] = await Promise.all(['aigle', 'aigle_relief', 'n', 'n_relief'].map(n => image(`img/piece_${n}.webp`)));
    const filtre = gl.getExtension('EXT_texture_filter_anisotropic');
    const texture = (place, nom, remplir) => {
      gl.activeTexture(gl.TEXTURE0 + place); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); remplir(); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (filtre) gl.texParameterf(gl.TEXTURE_2D, filtre.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(filtre.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      gl.uniform1i(U[nom], place);
    };
    const couleur = i => () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, i);
    // relief : quatre cartes grises rangées dans une image, réunies en un seul pixel
    const relief = i => () => {
      const N = i.width / 2, c = document.createElement('canvas'); c.width = c.height = N * 2;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0);
      const s = [[0, 0], [N, 0], [0, N], [N, N]].map(([a, b]) => x.getImageData(a, b, N, N).data), r = new Uint8Array(N * N * 4);
      for (let j = 0; j < N * N * 4; j += 4) { r[j] = s[0][j]; r[j + 1] = s[1][j]; r[j + 2] = s[2][j]; r[j + 3] = s[3][j]; }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, r);
    };
    texture(0, 'aigleC', couleur(ac)); texture(1, 'aigleM', relief(am)); texture(2, 'nC', couleur(nc)); texture(3, 'nM', relief(nm));
    new IntersectionObserver(l => { visible = l.at(-1).isIntersecting; relancer(); }).observe(toile);
    toile.addEventListener('webglcontextlost', () => { pret = null; toile.replaceWith(secours()); });
  };
  const secours = () => { const i = new Image(); i.src = 'img/garde.webp'; i.alt = 'Emblème Garde Impériale'; i.className = 'hero-emblem libre garde'; return i; };

  const dessiner = u => {
    const cote = Math.round(toile.clientWidth * Math.min(Math.max(devicePixelRatio || 1, 1.5), 2.5));
    if (!cote) return;
    if (toile.width !== cote) { toile.width = toile.height = cote; gl.viewport(0, 0, cote, cote); }
    let pos = 0, amp = 0, et = 0;
    for (const fin of [1, .5]) { const w = (u - fin + .18) / .18; if (w >= 0 && w <= 1) { pos = -1.5 + 3 * w; amp = Math.sin(Math.PI * w) ** 2 * .95; et = w > .55 ? Math.sin(Math.PI * (w - .55) / .45) * .9 : 0; } }
    gl.uniform2f(U.taille, cote, cote);
    gl.uniform1f(U.th, 2 * Math.PI * u - .33 * Math.sin(4 * Math.PI * u)); // ralentit quand une face se présente
    gl.uniform1f(U.refletPos, pos); gl.uniform1f(U.refletAmp, amp); gl.uniform1f(U.etoile, et);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const boucle = t => {
    demande = 0;
    if (!toile.isConnected || !visible) { avant = 0; return; }
    if (avant) temps += Math.min(t - avant, 100) / 1000;
    avant = t; dessiner(temps / TOUR % 1); relancer();
  };
  const relancer = () => { if (!demande && toile.isConnected && visible) demande = requestAnimationFrame(boucle); };

  // remplace l'image fixe de la page affichée par la pièce
  window.poserPiece = async () => {
    const img = document.querySelector('img[data-piece]');
    if (!img) return;
    try {
      await (pret ??= monter());
      if (!img.isConnected) return;
      img.replaceWith(toile); avant = 0; dessiner(temps / TOUR % 1); relancer();
    } catch (e) { console.warn('Pièce 3D :', e.message); if (img.isConnected) img.replaceWith(secours()); }
  };
  window.dessinerPiece = u => dessiner(u); // pour les essais
}
