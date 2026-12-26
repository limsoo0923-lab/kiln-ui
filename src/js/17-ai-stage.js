/* OKLab WebGL2 AI Build Stage API (with CSS fallback & lifecycle cleanup) */
const aiStageApi = (() => {
  const activeStages = new Map();

  const AURORA_RAW = [
    [255, 201, 21],
    [126, 196, 255],
    [180, 40, 230],
    [235, 100, 160],
    [255, 176, 122],
    [154, 160, 255],
    [127, 217, 238],
  ];

  const BRAND_FALLBACK_RAW = [
    [59, 91, 219],
    [72, 118, 224],
    [34, 139, 230],
    [92, 134, 235],
    [56, 168, 232],
    [66, 99, 214],
    [138, 174, 240],
  ];

  const VS_SRC = '#version 300 es\n' +
    'in vec2 a_pos;\n' +
    'void main(){gl_Position=vec4(a_pos,0.0,1.0);}';

  const FS_SRC = '#version 300 es\n' +
    'precision highp float;\n' +
    'uniform vec2 uSize;\n' +
    'uniform float uTime;\n' +
    'uniform int uMode;\n' +
    'uniform int uLight;\n' +
    'uniform float uFin;\n' +
    'uniform vec3 uPal[7];\n' +
    'uniform vec3 uAhead;\n' +
    'uniform vec3 uBehind;\n' +
    'out vec4 outColor;\n' +
    'const float PI = 3.14159265;\n' +
    'float hash21(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.5);return fract(p.x*p.y);}\n' +
    'float vnoise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash21(i),hash21(i+vec2(1.0,0.0)),f.x),mix(hash21(i+vec2(0.0,1.0)),hash21(i+vec2(1.0,1.0)),f.x),f.y);}\n' +
    'float fbm(vec2 p){float v=0.0,a=0.54;mat2 rot=mat2(0.8,0.6,-0.6,0.8);for(int i=0;i<4;i++){v+=a*vnoise(p);p=rot*p*2.02+vec2(1.9,7.4);a*=0.48;}return v;}\n' +
    'float dither(vec2 p){return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))))-0.5;}\n' +
    'vec3 paletteAt(float u){float x=fract(u)*7.0;int i=min(int(x),6);int j=(i+1==7)?0:(i+1);float m=fract(x);m=m*m*(3.0-2.0*m);return mix(uPal[i],uPal[j],m);}\n' +
    'vec3 oklabToSRGB(vec3 c){float l=c.x+0.3963377774*c.y+0.2158037573*c.z;float m=c.x-0.1055613458*c.y-0.0638541728*c.z;float s=c.x-0.0894841775*c.y-1.2914855480*c.z;l=l*l*l;m=m*m*m;s=s*s*s;vec3 lin=clamp(vec3(4.0767416621*l-3.3077115913*m+0.2309699292*s,-1.2684380046*l+2.6097574011*m-0.3413193965*s,-0.0041960863*l-0.7034186147*m+1.7076147010*s),0.0,1.0);return mix(12.92*lin,1.055*pow(lin,vec3(1.0/2.4))-0.055,step(vec3(0.0031308),lin));}\n' +
    'float irregularRim(float theta,float time){\n' +
    '  float t=0.08;\n' +
    '  float c0[8]=float[8](0.2,0.95,1.85,2.75,3.6,4.35,5.15,5.9);\n' +
    '  float sp[8]=float[8](0.19,-0.27,0.31,-0.15,0.23,-0.34,0.17,-0.22);\n' +
    '  float wd[8]=float[8](0.58,0.32,0.76,0.36,0.64,0.29,0.72,0.44);\n' +
    '  float wt[8]=float[8](1.35,0.78,1.65,0.65,1.25,0.92,1.50,0.85);\n' +
    '  for(int i=0;i<8;i++){float pos=mod(c0[i]+time*sp[i],2.0*PI);float d=theta-pos;d-=2.0*PI*floor(d/(2.0*PI)+0.5);float k=d/wd[i];t+=wt[i]*exp(-k*k);}\n' +
    '  return clamp(t*0.58,0.08,2.6);\n' +
    '}\n' +
    'float waveField(vec2 p,float radius,float time){\n' +
    '  float ox=uSize.x*(0.5+0.16*sin(time*0.43)+0.07*cos(time*0.79));\n' +
    '  float oy=uSize.y*(1.08+0.05*sin(time*0.37));\n' +
    '  vec2 raw=p-vec2(ox,oy);\n' +
    '  float squash=0.76+0.12*sin(time*0.31);\n' +
    '  vec2 v=vec2(raw.x*squash,raw.y);\n' +
    '  float l=length(v);float a=atan(v.y,v.x);\n' +
    '  float bend=0.48*sin(2.0*a+time*0.95)+0.32*sin(3.0*a-time*1.38+1.4)+0.20*cos(5.0*a+time*0.72);\n' +
    '  float warp=(fbm(p*0.0046+vec2(time*0.15,-time*0.21))-0.5)*76.0;\n' +
    '  return (l-radius)+28.0*bend+warp;\n' +
    '}\n' +
    'void main(){\n' +
    '  if(uMode==0){outColor=vec4(0.0);return;}\n' +
    '  vec2 p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y);\n' +
    '  vec2 c=p-uSize*0.5;\n' +
    '  float dx=max(uSize.x*0.5-abs(c.x),0.0);\n' +
    '  float dy=max(uSize.y*0.5-abs(c.y),0.0);\n' +
    '  float inset=min(dx,dy);\n' +
    '  float theta=mod(atan(c.y/max(uSize.y,1.0),c.x/max(uSize.x,1.0))+2.0*PI,2.0*PI);\n' +
    '  float maxR=length(uSize)*1.14;\n' +
    '  float turb=fbm(p*0.0052+vec2(-uTime*0.14,uTime*0.16));\n' +
    '  float cloud=fbm(p*0.0028+vec2(uTime*0.08,-uTime*0.06));\n' +
    '  float radius=0.0;float bandStrength=0.0;float rimStrength=0.0;\n' +
    '  if(uMode==1){\n' +
    '    float cyc=fract(uTime*0.26);\n' +
    '    radius=pow(cyc,0.86)*maxR;\n' +
    '    bandStrength=0.64*sin(cyc*PI);\n' +
    '    rimStrength=0.72;\n' +
    '  }else{\n' +
    '    float f=clamp(uFin,0.0,1.0);\n' +
    '    if(f<0.18){float s=sin((f/0.18)*PI);radius=-22.0*s;bandStrength=0.45*s;rimStrength=0.80+0.12*s;}\n' +
    '    else{float k=(f-0.18)/0.82;radius=pow(k,0.78)*maxR*1.22;bandStrength=1.02*sin(k*PI);rimStrength=0.85*(1.0-smoothstep(0.35,1.0,k));}\n' +
    '  }\n' +
    '  float d=waveField(p,radius,uTime);\n' +
    '  float lead=92.0+58.0*turb;float tail=175.0+150.0*turb;float bandA=0.0;\n' +
    '  if(d<lead){\n' +
    '    if(d>=0.0){float k=1.0-d/lead;bandA=k*k*k*(k*(k*6.0-15.0)+10.0);}\n' +
    '    else{bandA=pow(1.0-clamp(-d/tail,0.0,1.0),2.15);}\n' +
    '    bandA*=bandStrength*mix(0.46,1.02,exp(-inset/150.0));\n' +
    '  }\n' +
    '  float thick=irregularRim(theta,uTime);\n' +
    '  float spreadX=(uSize.x*0.14+36.0)*(0.75+0.45*thick);\n' +
    '  float spreadY=(uSize.y*0.24+32.0)*(0.75+0.45*thick);\n' +
    '  float edgeX=exp(-pow(dx/spreadX,2.0));\n' +
    '  float edgeY=exp(-pow(dy/spreadY,2.0));\n' +
    '  float rimA=(1.0-(1.0-edgeX)*(1.0-edgeY))*rimStrength*(0.55+0.45*turb);\n' +
    '  float ambientA=(0.18+0.14*cloud)*rimStrength;\n' +
    '  float sparkA=0.0;\n' +
    '  for(int L=0;L<3;L++){\n' +
    '    float cell=L==0?26.0:(L==1?42.0:58.0);\n' +
    '    vec2 sp=p+vec2(sin(uTime*0.22+float(L)*2.1)*12.0,-uTime*(9.0+float(L)*5.0));\n' +
    '    vec2 gid=floor(sp/cell);vec2 gv=fract(sp/cell)-0.5;\n' +
    '    float r1=hash21(gid+float(L)*31.7);float r2=hash21(gid*1.43+11.3);\n' +
    '    vec2 off=(vec2(r1,r2)-0.5)*0.78;\n' +
    '    float tw=pow(0.5+0.5*sin(uTime*(1.8+r1*4.0)+r2*55.0),2.4);\n' +
    '    float radDot=L==0?0.062:(L==1?0.048:0.038);\n' +
    '    float m=step(0.76,r1)*smoothstep(radDot,0.008,length(gv-off));\n' +
    '    sparkA+=m*tw*clamp(bandA*0.95+rimA*0.65,0.0,1.0);\n' +
    '  }\n' +
    '  float a=1.0-(1.0-bandA)*(1.0-rimA)*(1.0-ambientA);\n' +
    '  float total=clamp(a+sparkA*0.55,0.0,1.0);\n' +
    '  if(total<=0.001){outColor=vec4(0.0);return;}\n' +
    '  vec2 uv=c/max(uSize,vec2(1.0));\n' +
    '  float flow=0.48+uv.x*0.56-uv.y*0.36+turb*0.46+cloud*0.32+uTime*0.10+d*0.0010;\n' +
    '  vec3 lab=paletteAt(flow);\n' +
    '  lab=mix(lab,uAhead,0.48*exp(-pow((d-28.0)/54.0,2.0)));\n' +
    '  lab=mix(lab,uBehind,0.48*exp(-pow((d+86.0)/82.0,2.0)));\n' +
    '  lab.yz*=1.12;\n' +
    '  if(uLight==1){\n' +
    '    lab.x=clamp(mix(lab.x,0.90,0.44),0.72,0.96);\n' +
    '    lab.yz*=0.76;\n' +
    '    lab=mix(lab,vec3(0.99,0.0,0.0),0.40*exp(-pow((d+6.0)/28.0,2.0)));\n' +
    '    vec3 rimLab=paletteAt(0.18+uv.x*0.48+uv.y*0.34+turb*0.30+uTime*0.10+cloud*0.18);\n' +
    '    rimLab.x=clamp(mix(rimLab.x,0.88,0.40),0.68,0.95);\n' +
    '    rimLab.yz*=0.80;\n' +
    '    lab=mix(lab,rimLab,rimA/(rimA+bandA+ambientA+1e-4));\n' +
    '    vec3 rgb=oklabToSRGB(lab);\n' +
    '    float n=dither(gl_FragCoord.xy)*2.0/255.0;\n' +
    '    float over=clamp(total*0.64+n,0.0,0.74);\n' +
    '    outColor=vec4(clamp(rgb+n,0.0,1.0)*over,over);\n' +
    '  }else{\n' +
    '    lab=mix(lab,vec3(0.985,0.0,0.0),0.56*exp(-pow((d+6.0)/28.0,2.0)));\n' +
    '    vec3 rimLab=paletteAt(0.18+uv.x*0.48+uv.y*0.34+turb*0.30+uTime*0.10+cloud*0.18);\n' +
    '    rimLab.yz*=1.04;\n' +
    '    lab=mix(lab,rimLab,rimA/(rimA+bandA+ambientA+1e-4));\n' +
    '    vec3 rgb=oklabToSRGB(lab);\n' +
    '    rgb=mix(rgb,vec3(1.0),clamp(sparkA*0.85,0.0,0.95));\n' +
    '    float n=dither(gl_FragCoord.xy)*2.0/255.0;\n' +
    '    float over=clamp(total*0.86+n,0.0,0.92);\n' +
    '    outColor=vec4(clamp(rgb+n,0.0,1.0)*over,over);\n' +
    '  }\n' +
    '}';

  function isElementNode(node) {
    return Boolean(node && (node.nodeType === 1 || (typeof Element !== 'undefined' && node instanceof Element)));
  }

  function nowMs() {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  function srgbToOklab(r, g, b) {
    const toLin = (c) => {
      const n = c / 255;
      return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
    };
    const lr = toLin(r);
    const lg = toLin(g);
    const lb = toLin(b);
    const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
    return [
      0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
    ];
  }

  function parseRgbColor(value) {
    const str = String(value || '').trim();
    if (!str) return null;
    const hex = str.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hex) {
      const raw = hex[1].length === 3
        ? hex[1].split('').map((ch) => ch + ch).join('')
        : hex[1];
      return [
        parseInt(raw.slice(0, 2), 16),
        parseInt(raw.slice(2, 4), 16),
        parseInt(raw.slice(4, 6), 16),
      ];
    }
    const rgb = str.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (rgb) {
      return [
        Math.min(255, Math.max(0, Number(rgb[1]))),
        Math.min(255, Math.max(0, Number(rgb[2]))),
        Math.min(255, Math.max(0, Number(rgb[3]))),
      ];
    }
    return null;
  }

  function toLabArray(raw) {
    return new Float32Array(raw.reduce((acc, c) => acc.concat(srgbToOklab(c[0], c[1], c[2])), []));
  }

  function rotateLab(lab, angleRad, lShift, cScale) {
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    return [
      Math.min(0.95, Math.max(0.32, lab[0] + lShift)),
      (lab[1] * cos - lab[2] * sin) * cScale,
      (lab[1] * sin + lab[2] * cos) * cScale,
    ];
  }

  function parseCssColorFallback(str) {
    if (!str || typeof document === 'undefined') return null;
    try {
      const c = document.createElement('canvas');
      if (typeof c.getContext !== 'function') return null;
      c.width = 1;
      c.height = 1;
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = str;
      ctx.fillRect(0, 0, 1, 1);
      const data = ctx.getImageData?.(0, 0, 1, 1)?.data;
      if (!data || data[3] === 0) return null;
      return [data[0], data[1], data[2]];
    } catch {
      return null;
    }
  }

  function resolvePalette(mode, container, source) {
    if (mode !== 'brand') {
      return {
        pal: toLabArray(AURORA_RAW),
        ahead: new Float32Array(srgbToOklab(255, 122, 182)),
        behind: new Float32Array(srgbToOklab(90, 190, 255)),
      };
    }
    let primaryRgb = null;
    if (typeof window.getComputedStyle === 'function') {
      const raw = (container && window.getComputedStyle(container).getPropertyValue('--kiln-primary')?.trim())
        || (source && window.getComputedStyle(source).getPropertyValue('--kiln-primary')?.trim())
        || '';
      primaryRgb = parseRgbColor(raw) || parseCssColorFallback(raw);
    }
    if (!primaryRgb) {
      return {
        pal: toLabArray(BRAND_FALLBACK_RAW),
        ahead: new Float32Array(srgbToOklab(56, 168, 232)),
        behind: new Float32Array(srgbToOklab(66, 99, 214)),
      };
    }
    const base = srgbToOklab(primaryRgb[0], primaryRgb[1], primaryRgb[2]);
    const stops = [
      rotateLab(base, -0.36, 0.04, 1.04),
      rotateLab(base, -0.14, 0.08, 1.08),
      rotateLab(base, 0.24, 0.14, 1.12),
      rotateLab(base, 0.08, 0.18, 0.92),
      rotateLab(base, 0.42, 0.16, 1.06),
      rotateLab(base, -0.22, 0.02, 1.1),
      rotateLab(base, 0.18, 0.22, 0.78),
    ];
    return {
      pal: new Float32Array(stops.reduce((acc, c) => acc.concat(c), [])),
      ahead: new Float32Array(rotateLab(base, 0.34, 0.18, 1.1)),
      behind: new Float32Array(rotateLab(base, -0.28, 0.06, 1.08)),
    };
  }

  function createWebGLProgram(canvas, paletteData, isLight) {
    if (!canvas || typeof canvas.getContext !== 'function') return null;
    let gl = null;
    try {
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true });
    } catch {
      return null;
    }
    if (!gl || gl.isContextLost?.()) return null;

    const releaseGl = () => {
      try {
        if (!gl.isContextLost?.()) gl.getExtension?.('WEBGL_lose_context')?.loseContext?.();
      } catch {
        // ignore context-loss release errors
      }
    };

    try {
      const compile = (type, src) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vs = compile(gl.VERTEX_SHADER, VS_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FS_SRC);
      const prog = vs && fs ? gl.createProgram() : null;
      if (!vs || !fs || !prog) {
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
        releaseGl();
        return null;
      }

      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        releaseGl();
        return null;
      }

      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      const uSize = gl.getUniformLocation(prog, 'uSize');
      const uTime = gl.getUniformLocation(prog, 'uTime');
      const uMode = gl.getUniformLocation(prog, 'uMode');
      const uLight = gl.getUniformLocation(prog, 'uLight');
      const uFin = gl.getUniformLocation(prog, 'uFin');
      const uPal = gl.getUniformLocation(prog, 'uPal');
      const uAhead = gl.getUniformLocation(prog, 'uAhead');
      const uBehind = gl.getUniformLocation(prog, 'uBehind');

      gl.uniform3fv(uPal, paletteData.pal);
      gl.uniform3fv(uAhead, paletteData.ahead);
      gl.uniform3fv(uBehind, paletteData.behind);
      gl.uniform1i(uLight, isLight ? 1 : 0);

      return { gl, prog, buf, uSize, uTime, uMode, uFin, uPal, uAhead, uBehind };
    } catch {
      releaseGl();
      return null;
    }
  }

  function appendFallbackLayer(overlay) {
    const fb = document.createElement('div');
    fb.className = 'kiln-ai-stage__fallback';
    fb.setAttribute('aria-hidden', 'true');
    overlay.appendChild(fb);
  }

  function mount(container, options = {}) {
    if (!isElementNode(container)) return null;
    const prev = activeStages.get(container);
    if (prev) prev.destroy();

    const opts = options && typeof options === 'object' ? options : {};
    const source = opts.root || sourceRoot(container) || feedbackRoot(null);
    const isLight = opts.theme !== 'dark';
    const isReduced = reducedMotion();
    const showElapsed = opts.elapsed !== false;

    const initialStep = typeof opts.step === 'string' && opts.step.trim()
      ? opts.step.trim()
      : (Array.isArray(opts.steps) && opts.steps.length ? String(opts.steps[0]) : t('aiStageDefaultStep', source));
    const initialTitle = typeof opts.title === 'string' && opts.title.trim()
      ? opts.title.trim()
      : t('aiStageDefaultTitle', source);
    const stopText = typeof opts.stopLabel === 'string' && opts.stopLabel.trim()
      ? opts.stopLabel.trim()
      : t('aiStageStopLabel', source);

    const overlay = document.createElement('div');
    const stageClasses = ['kiln-ai-stage', isLight ? 'kiln-ai-stage--light' : 'kiln-ai-stage--dark'];
    if (opts.palette === 'brand') stageClasses.push('is-brand');
    if (isReduced) stageClasses.push('kiln-ai-stage--static');
    overlay.className = stageClasses.join(' ');

    let glState = null;
    let useFallback = Boolean(opts.forceFallback || isReduced);
    let canvas = null;

    if (!useFallback) {
      canvas = document.createElement('canvas');
      canvas.className = 'kiln-ai-stage__canvas';
      canvas.setAttribute('aria-hidden', 'true');
      const paletteData = resolvePalette(opts.palette, container, source);
      glState = createWebGLProgram(canvas, paletteData, isLight);
      if (glState) {
        canvas.addEventListener('webglcontextlost', (e) => {
          e.preventDefault?.();
          fallbackToCss();
        }, { once: true });
        overlay.appendChild(canvas);
      } else {
        useFallback = true;
        canvas = null;
      }
    }

    if (useFallback) {
      appendFallbackLayer(overlay);
    }

    const copy = document.createElement('div');
    copy.className = 'kiln-ai-stage__copy';

    const pill = document.createElement('div');
    pill.className = 'kiln-ai-stage__pill';
    const dot = document.createElement('span');
    dot.className = 'kiln-ai-stage__dot';
    dot.setAttribute('aria-hidden', 'true');
    const stepEl = document.createElement('span');
    stepEl.setAttribute('role', 'status');
    stepEl.setAttribute('aria-live', 'polite');
    stepEl.textContent = initialStep;
    pill.append(dot, stepEl);

    const titleEl = document.createElement('div');
    titleEl.className = 'kiln-ai-stage__title';
    titleEl.textContent = initialTitle;
    copy.append(pill, titleEl);

    let metaEl = null;
    if (showElapsed) {
      metaEl = document.createElement('p');
      metaEl.className = 'kiln-ai-stage__meta';
      metaEl.setAttribute('aria-live', 'off');
      metaEl.textContent = formatI18n(t('aiStageElapsed', source), { seconds: 0 });
      copy.appendChild(metaEl);
    }

    let stopBtn = null;
    if (typeof opts.onStop === 'function') {
      stopBtn = document.createElement('button');
      stopBtn.type = 'button';
      stopBtn.className = 'kiln-ai-stage__stop';
      const icon = document.createElement('span');
      icon.className = 'kiln-ai-stage__stop-icon';
      icon.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = stopText;
      stopBtn.append(icon, label);
      copy.appendChild(stopBtn);
    }

    overlay.appendChild(copy);

    let savedPosition;
    const computedPos = typeof window.getComputedStyle === 'function'
      ? (window.getComputedStyle(container).position || '')
      : '';
    if (computedPos === 'static') {
      savedPosition = container.style.position || '';
      container.style.position = 'relative';
    }
    const inertSiblings = [];
    Array.from(container.children || []).forEach((child) => {
      if (child && child.nodeType === 1 && typeof child.setAttribute === 'function') {
        inertSiblings.push([child, child.hasAttribute?.('inert') || false]);
        child.setAttribute('inert', '');
      }
    });
    container.appendChild(overlay);

    let maxPillW = 0;
    function lockPillWidth() {
      if (typeof pill.getBoundingClientRect !== 'function') return;
      const w = Math.ceil(pill.getBoundingClientRect().width);
      if (w > maxPillW) {
        maxPillW = w;
        pill.style.minWidth = `${maxPillW}px`;
      }
    }
    lockPillWidth();

    let destroyed = false;
    let state = 'running';
    let stopFired = false;
    let elapsedTimer = null;
    let exitTimer = null;
    let rafId = 0;
    let resizeObserver = null;
    let onMidReveal = null;
    let switched = false;
    let finStart = 0;
    let simTime = 0;
    let lastTime = nowMs();

    function fallbackToCss() {
      if (destroyed) return;
      if (rafId && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      resizeObserver?.disconnect?.();
      resizeObserver = null;
      glState = null;
      useFallback = true;
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
        canvas.remove();
        canvas = null;
      }
      if (!overlay.querySelector('.kiln-ai-stage__fallback')) appendFallbackLayer(overlay);
      if (state === 'finishing') {
        if (!switched) {
          switched = true;
          overlay.classList.add('is-revealing');
          if (typeof onMidReveal === 'function') onMidReveal();
        }
        if (exitTimer == null) {
          overlay.classList.add('is-leaving');
          exitTimer = window.setTimeout(destroy, 420);
        }
      }
    }

    function resize() {
      if (!glState || destroyed || !canvas) return;
      if (glState.gl.isContextLost?.()) {
        fallbackToCss();
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = overlay.clientWidth || 720;
      const h = overlay.clientHeight || 420;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      try {
        glState.gl.viewport(0, 0, canvas.width, canvas.height);
        glState.gl.uniform2f(glState.uSize, canvas.width, canvas.height);
      } catch {
        fallbackToCss();
      }
    }

    if (glState) {
      resize();
      if (typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(overlay);
      }
    }

    if (metaEl && typeof window.setInterval === 'function') {
      const startedAt = nowMs();
      elapsedTimer = window.setInterval(() => {
        if (destroyed || !metaEl) return;
        const seconds = Math.floor((nowMs() - startedAt) / 1000);
        metaEl.textContent = formatI18n(t('aiStageElapsed', source), { seconds });
      }, 500);
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      state = 'destroyed';
      if (elapsedTimer != null && typeof window.clearInterval === 'function') {
        window.clearInterval(elapsedTimer);
        elapsedTimer = null;
      }
      if (exitTimer != null) {
        window.clearTimeout(exitTimer);
        exitTimer = null;
      }
      if (rafId && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      resizeObserver?.disconnect?.();
      resizeObserver = null;
      if (glState) {
        try {
          if (glState.buf) glState.gl.deleteBuffer?.(glState.buf);
          if (glState.prog) glState.gl.deleteProgram?.(glState.prog);
          if (!glState.gl.isContextLost?.()) {
            glState.gl.getExtension?.('WEBGL_lose_context')?.loseContext?.();
          }
        } catch {
          // ignore context-lost cleanup errors
        }
        glState = null;
      }
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      overlay.remove();
      inertSiblings.forEach(([node, hadInert]) => {
        if (!hadInert) node.removeAttribute?.('inert');
      });
      if (savedPosition !== undefined) {
        container.style.position = savedPosition;
        savedPosition = undefined;
      }
      if (activeStages.get(container) === entry) {
        activeStages.delete(container);
      }
    }

    function tick(now) {
      if (destroyed) return;
      const cur = typeof now === 'number' ? now : nowMs();
      const dt = Math.min(Math.max(0, (cur - lastTime) / 1000), 0.05);
      lastTime = cur;
      simTime += dt;

      let finP = 0;
      if (state === 'finishing') {
        finP = Math.min((cur - finStart) / 960, 1);
        if (finP < 0.2) {
          overlay.classList.add('is-preparing');
        }
        if (!switched && finP >= 0.44) {
          switched = true;
          overlay.classList.add('is-revealing');
          if (typeof onMidReveal === 'function') onMidReveal();
        }
        if (finP >= 1) {
          destroy();
          return;
        }
      }

      if (glState) {
        if (glState.gl.isContextLost?.()) {
          fallbackToCss();
          return;
        }
        try {
          glState.gl.clearColor(0, 0, 0, 0);
          glState.gl.clear(glState.gl.COLOR_BUFFER_BIT);
          glState.gl.uniform1f(glState.uTime, simTime);
          glState.gl.uniform1i(glState.uMode, state === 'running' ? 1 : 2);
          glState.gl.uniform1f(glState.uFin, finP);
          glState.gl.drawArrays(glState.gl.TRIANGLES, 0, 6);
        } catch {
          fallbackToCss();
          return;
        }
      }

      if (typeof window.requestAnimationFrame === 'function') {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    if (glState && typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(tick);
    }

    const ctrl = {
      element: overlay,
      get isFallback() {
        return useFallback;
      },
      setTitle(text) {
        if (!destroyed) titleEl.textContent = String(text ?? '');
      },
      setStep(text) {
        if (!destroyed) {
          stepEl.textContent = String(text ?? '');
          lockPillWidth();
        }
      },
      reveal(cb) {
        if (destroyed || state !== 'running') return;
        state = 'finishing';
        if (stopBtn) stopBtn.disabled = true;
        if (elapsedTimer != null && typeof window.clearInterval === 'function') {
          window.clearInterval(elapsedTimer);
          elapsedTimer = null;
        }
        if (exitTimer != null) {
          window.clearTimeout(exitTimer);
          exitTimer = null;
        }
        if (!glState || typeof window.requestAnimationFrame !== 'function') {
          if (typeof cb === 'function') cb();
          if (isReduced) {
            destroy();
            return;
          }
          overlay.classList.add('is-leaving');
          exitTimer = window.setTimeout(destroy, 420);
          return;
        }
        onMidReveal = typeof cb === 'function' ? cb : null;
        finStart = nowMs();
        switched = false;
      },
      stop() {
        if (destroyed || state !== 'running') return;
        state = 'stopping';
        if (stopBtn) stopBtn.disabled = true;
        if (elapsedTimer != null && typeof window.clearInterval === 'function') {
          window.clearInterval(elapsedTimer);
          elapsedTimer = null;
        }
        if (rafId && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (exitTimer != null) {
          window.clearTimeout(exitTimer);
          exitTimer = null;
        }
        if (isReduced) {
          destroy();
          return;
        }
        overlay.classList.add('is-leaving');
        exitTimer = window.setTimeout(destroy, 320);
      },
      destroy,
    };

    if (stopBtn) {
      stopBtn.addEventListener('click', () => {
        if (destroyed || state !== 'running' || stopFired) return;
        stopFired = true;
        ctrl.stop();
        opts.onStop();
      });
    }

    const refreshPalette = () => {
      if (destroyed || !glState || opts.palette !== 'brand') return;
      try {
        const nextPal = resolvePalette('brand', container, source);
        glState.gl.useProgram?.(glState.prog);
        glState.gl.uniform3fv?.(glState.uPal, nextPal.pal);
        glState.gl.uniform3fv?.(glState.uAhead, nextPal.ahead);
        glState.gl.uniform3fv?.(glState.uBehind, nextPal.behind);
      } catch {
        // ignore GL context teardown errors
      }
    };

    const entry = { container, source, destroy, refreshPalette };
    activeStages.set(container, entry);
    return ctrl;
  }

  registerCleanup((scope) => {
    if (!activeStages.size) return;
    [...activeStages.values()].forEach((entry) => {
      if (scope === null) {
        if (!entry.container?.isConnected || (entry.source && !entry.source.isConnected)) {
          entry.destroy();
        }
        return;
      }
      if (
        scope === entry.container
        || scope === entry.source
        || scope.contains?.(entry.container)
        || (entry.source && scope.contains?.(entry.source))
      ) {
        entry.destroy();
      }
    });
  });

  return {
    mount,
    syncTheme() {
      activeStages.forEach((entry) => entry.refreshPalette?.());
    },
  };
})();
