// Apartamento Liberdade: modelo 3D. Medidas em metros.
// x = largura (0 = parede da cama), d = profundidade (0 = porta de entrada, 4.7 = janelas, 6.03 = fachada da varanda), y = altura.
// No three.js, z = -d. Para mudar um movel, altere os numeros da chamada correspondente.
{
const W = 4.12, L = 4.7, H = 2.63, T = .18;
THREE.ColorManagement.legacyMode = false; // cores hex em sRGB
const el = document.getElementById('vista');
const C = { amarelo: '#f5c62c', azul: '#79aedb', branco: '#f7f5f0', tinta: '#1b222c', madeira: '#d9b88a', inox: '#c9cccf' };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
el.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#cfe3f3');
const camera = new THREE.PerspectiveCamera(45, 1, .05, 60);
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * .97;

// ---------- grupos (paredes externas somem quando a camera esta do lado de fora) ----------
const G = {};
for (const n of ['base', 'esq', 'dir', 'ent', 'jan', 'teto', 'cama', 'sofa', 'mesa', 'armario', 'cozinha', 'banheiro', 'cafe', 'varanda', 'fach']) { G[n] = new THREE.Group(); G[n].name = n; scene.add(G[n]); }
let alvo = G.base;

// ---------- materiais e texturas ----------
const mats = {};
const M = (cor, o = {}) => mats[cor + JSON.stringify(o)] ||= new THREE.MeshStandardMaterial({ color: cor, roughness: .75, ...o });
const tela = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
const fonte = (px, p = 700) => `${p} ${px}px Rajdhani, "Arial Narrow", sans-serif`;
let semente = 7; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const madeiraTex = (tabuas) => tela(512, 512, (g, w, h) => {
  const n = tabuas ? 5 : 1;
  for (let i = 0; i < n; i++) {
    const x = i * w / n, l = 74 + rnd() * 6;
    g.fillStyle = `hsl(34 46% ${l}%)`; g.fillRect(x, 0, w / n, h);
    for (let k = 0; k < 60 / n + 12; k++) { g.strokeStyle = `hsla(30 45% ${50 + rnd() * 20}% / .16)`; g.lineWidth = 1 + rnd() * 2; const a = x + rnd() * w / n; g.beginPath(); g.moveTo(a, 0); g.bezierCurveTo(a + 6, h * .3, a - 6, h * .6, a, h); g.stroke(); }
    if (tabuas) { g.fillStyle = 'rgba(90,60,30,.35)'; g.fillRect(x, 0, 1.5, h); g.fillRect(x, rnd() * h, w / n, 1.5); }
  }
});
const pisoT = madeiraTex(true); pisoT.wrapS = pisoT.wrapT = THREE.RepeatWrapping; pisoT.repeat.set(4, 4);
const piso = new THREE.MeshStandardMaterial({ map: pisoT, roughness: .55 });
const mad = new THREE.MeshStandardMaterial({ map: madeiraTex(false), roughness: .6 });
const parede = M(C.branco, { roughness: .95 }), azul = M(C.azul, { roughness: .9 }), amarelo = M(C.amarelo, { roughness: .5 });
const branco = M('#ffffff', { roughness: .5 }), preto = M('#1d1f22', { roughness: .45 }), inox = M(C.inox, { metalness: .25, roughness: .38 });
const tecido = M('#efeae0', { roughness: 1 }), cinza = M('#b9b7b2'), pedra = M('#eceae4', { roughness: .35 }), verde = M('#5b8f3e', { roughness: .9 });
const vidro = new THREE.MeshStandardMaterial({ color: '#dff1f5', transparent: true, opacity: .16, roughness: .05, metalness: .1, depthWrite: false });
const led = new THREE.MeshBasicMaterial({ color: '#ffe6ad' });
const persianaMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .95, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: .12 });

// ---------- pecas basicas ----------
let ox = 0, od = 0; // deslocamento de um conjunto inteiro
const por = (m, x, y, d) => { m.position.set(x + ox, y, -(d + od)); m.castShadow = m.material !== vidro && m.material !== led; m.receiveShadow = true; alvo.add(m); return m; };
// caixa pelo canto menor: x, y, d + tamanhos
const cx = (x, y, d, w, h, p, m) => por(new THREE.Mesh(new THREE.BoxGeometry(w, h, p), m), x + w / 2, y + h / 2, d + p / 2);
const rd = (x, y, d, w, h, p, r, m) => por(new THREE.Mesh(new THREE.RoundedBoxGeometry(w, h, p, 4, r), m), x + w / 2, y + h / 2, d + p / 2);
const cil = (x, y, d, r, h, m, r2 = r) => por(new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, 24), m), x, y + h / 2, d);
const bola = (x, y, d, r, m) => por(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m), x, y, d);
const ROT = { direita: Math.PI / 2, esquerda: -Math.PI / 2, entrada: 0, janela: Math.PI }; // para onde a arte olha
const arte = (tex, x, y, d, w, h, lado, transp) => { const m = por(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .8, transparent: !!transp })), x, y, d); m.rotation.y = ROT[lado]; m.castShadow = false; return m; };
const planta = (x, y, d, s = 1) => { cil(x, y, d, .05 * s, .1 * s, branco, .062 * s); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .055 * s * (i % 3) / 1.5; const f = bola(x + Math.cos(a) * r, y + (.14 + (i % 4) * .028) * s, d + Math.sin(a) * r, .045 * s, verde); f.scale.set(1, .62, 1); } };

// ---------- artes graficas ----------
const texto = (t, w, h, cor, px, al = 'left') => tela(w, h, g => { g.fillStyle = cor; g.textAlign = al; t.forEach((s, i) => { g.font = fonte(px); g.fillText(s, al === 'center' ? w / 2 : 8, px * (i + 1)); }); });
const mapaTex = tela(700, 1000, (g, w, h) => {
  g.fillStyle = '#faf8f1'; g.fillRect(0, 0, w, h); g.save(); g.beginPath(); g.rect(40, 270, w - 80, h - 400); g.clip();
  g.translate(w / 2, 600); g.rotate(-.3); g.strokeStyle = '#2b2f36'; g.lineWidth = 3;
  for (let i = -12; i < 13; i++) { g.beginPath(); g.moveTo(i * 58, -700); g.lineTo(i * 58 + 50, 700); g.stroke(); g.beginPath(); g.moveTo(-700, i * 66); g.lineTo(700, i * 66 + 30); g.stroke(); }
  g.fillStyle = C.amarelo; [[-110, -190, 100, 58], [66, 74, 108, 60], [-226, 140, 54, 60], [180, -120, 52, 62]].forEach(r => g.fillRect(...r));
  g.strokeStyle = C.amarelo; g.lineWidth = 20; g.beginPath(); g.moveTo(-60, -700); g.lineTo(10, 0); g.lineTo(-20, 700); g.stroke(); g.lineWidth = 11; g.beginPath(); g.moveTo(-600, -90); g.lineTo(600, -30); g.stroke(); g.restore();
  g.fillStyle = C.tinta; g.font = fonte(136); g.fillText('LIBERDADE', 40, 150); g.font = fonte(62); g.fillText('SÃO PAULO', 42, 222); g.font = fonte(54); g.fillText('SP', 40, h - 55);
  for (let i = 0; i < 6; i++) { g.fillStyle = i < 3 ? C.tinta : C.amarelo; g.beginPath(); const x = 400 + i * 42; g.moveTo(x + 22, h - 100); g.lineTo(x + 46, h - 100); g.lineTo(x + 22, h - 52); g.lineTo(x - 2, h - 52); g.fill(); }
});
const cidadeTex = tela(400, 560, (g, w, h) => {
  g.fillStyle = C.amarelo; g.fillRect(0, 0, w, h); g.fillStyle = '#fff3b8'; g.beginPath(); g.arc(130, 220, 52, 0, 7); g.fill(); g.fillStyle = '#17191d';
  for (let i = 0; i < 15; i++) { const b = 130 + rnd() * 250; g.fillRect(i * 28, h - b, 25, b); } g.fillRect(0, 0, w, 92); g.fillStyle = C.amarelo; g.textAlign = 'center'; g.font = fonte(72); g.fillText('NIGHT CITY', w / 2, 70);
});
const lanternaTex = tela(400, 560, (g, w, h) => {
  g.fillStyle = '#17191d'; g.fillRect(0, 0, w, h); g.fillStyle = C.amarelo; g.beginPath(); g.ellipse(200, 290, 118, 165, 0, 0, 7); g.fill(); g.strokeStyle = '#c29310'; g.lineWidth = 3; for (let i = -4; i < 5; i++) { g.beginPath(); g.ellipse(200, 290 + i * 32, Math.sqrt(1 - (i / 5.2) ** 2) * 118, 7, 0, 0, Math.PI); g.stroke(); }
  g.fillStyle = '#17191d'; g.font = '900 108px "Yu Gothic","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.fillText('自', 200, 285); g.fillText('由', 200, 395);
});
const gueixaTex = new THREE.TextureLoader().load(window.GUEIXA); gueixaTex.encoding = THREE.sRGBEncoding;
const circuito = tela(1024, 720, (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; const li = p => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }; li([[40, 60], [260, 240], [620, 240], [700, 310]]); li([[170, 400], [170, 600], [110, 660]]); g.fillStyle = C.amarelo; g.beginPath(); g.moveTo(560, 430); g.lineTo(650, 430); g.lineTo(820, 250); g.lineTo(730, 250); g.fill(); g.font = fonte(120); g.fillText('07', 830, 420); });
const quadro = (tex, x, y, d, w, h, lado, moldura = branco) => { const t = .025, e = lado === 'janela' || lado === 'entrada'; e ? cx(x - w / 2 - t, y - h / 2 - t, d - .012, w + 2 * t, h + 2 * t, .024, moldura) : cx(x - .012, y - h / 2 - t, d - w / 2 - t, .024, h + 2 * t, w + 2 * t, moldura); const o = .014; arte(tex, x + (lado === 'direita' ? o : lado === 'esquerda' ? -o : 0), y, d + (lado === 'janela' ? o : lado === 'entrada' ? -o : 0), w, h, lado); };

// ---------- estrutura (medidas tiradas da planta 1:50) ----------
const VF = 6.03; // fachada da varanda
cx(-T, -.1, -T, W + 2 * T, .1, L + 2 * T, piso); // varanda aberta: porcelanato 60 x 60 e ralo no canto da prumada de agua pluvial
const porcT = tela(512, 512, (g, w, h) => { g.fillStyle = '#a9a7a2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `hsla(40 6% ${48 + rnd() * 30}% / .22)`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 14, 1 + rnd() * 5); } g.strokeStyle = '#74716c'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); });
const porcelanato = new THREE.MeshStandardMaterial({ map: porcT, roughness: .45 });
cx(-T, -.1, L + T, 3.1 + T, .098, VF - L - T + .08, M('#8f8c86'));
for (let x = -.02; x < 3.1; x += .6) for (let d = L + T; d < VF + .08; d += .6) cx(x, -.02, d, Math.min(.6, 3.1 - x), .02, Math.min(.6, VF + .08 - d), porcelanato);
cx(.44, 0, L - .01, 2.22, .012, T + .02, M('#e4e1da', { roughness: .4 })); // soleira
cx(.17, 0, 5.07, .15, .004, .15, inox); for (let i = 0; i < 5; i++) cx(.185, .003, 5.087 + i * .026, .12, .003, .01, preto); // ralo
alvo = G.banheiro; cx(0, 0, 0, 1.33, .006, 2.24, M('#b4b2ac', { roughness: .5 }));
alvo = G.esq; cx(-T, 0, -T, T, H, L + 2 * T, parede); cx(-T, 0, L + T, T, H, VF - L - T, parede); cx(0, 0, L + T, .12, H, .16, parede);
alvo = G.dir; cx(W, 0, -T, T, H, L + 2 * T, parede); cx(3.33, 0, 0, .79, H, .65, parede);
alvo = G.ent; cx(0, 0, -T, 2.42, H, T, parede); cx(3.24, 0, -T, W - 3.24, H, T, parede); cx(2.42, 2.1, -T, .82, H - 2.1, T, parede);
cx(2.43, 0, -.06, .8, 2.09, .04, branco); cx(2.37, 0, 0, .06, 2.15, .015, branco); cx(3.23, 0, 0, .06, 2.15, .015, branco); cx(2.37, 2.09, 0, .92, .06, .015, branco);
cx(2.49, .95, -.02, .05, .2, .035, preto); cx(2.49, 1.02, .015, .14, .022, .022, preto);
arte(texto(['LIBERDADE', 'SP / 077'], 420, 190, C.tinta, 82), 2.9, 1.72, -.017, .42, .19, 'janela', true);
arte(tela(200, 60, g => { g.fillStyle = C.amarelo; for (const i of [0, 1]) { g.beginPath(); g.moveTo(30 + i * 60, 0); g.lineTo(75 + i * 60, 0); g.lineTo(45 + i * 60, 60); g.lineTo(i * 60, 60); g.fill(); } }), 3.0, 1.56, -.017, .2, .06, 'janela', true);

// parede das janelas: vao da varanda (0,44 a 2,66) e folha estreita que abre para dentro (3,14 a 3,91)
alvo = G.jan;
cx(0, 0, L, .44, H, T, parede); cx(.44, 2.12, L, 2.22, H - 2.12, T, parede); cx(2.66, 0, L, .48, H, T, parede); cx(3.14, 2.12, L, .77, H - 2.12, T, parede); cx(3.14, 0, L, .77, .26, T, parede); cx(3.91, 0, L, .21, H, T, parede);
const grafite = M('#4a4d50', { roughness: .5 });
const esquadria = (x, y, d, w, h, divs) => { const t = .045; cx(x, y, d, w, t, t, grafite); cx(x, y + h - t, d, w, t, t, grafite); for (let i = 0; i <= divs; i++) cx(x + i * (w - t) / divs, y, d, t, h, t, grafite); cx(x, y, d + .02, w, h, .006, vidro); };
esquadria(3.14, .26, L + .06, .77, 1.86, 1); cx(3.14, 1.05, L + .06, .77, .05, .045, grafite); cx(3.17, 1.12, L + .04, .02, .13, .03, preto);
cx(3.12, -.1, L + T, 1.0 + T, .1, .62, cinza); rd(3.2, .02, 4.96, .78, .55, .3, .03, branco); for (let i = 0; i < 10; i++) cil(3.18 + i * .105, 0, 5.46, .007, 1.0, cinza); cx(3.12, 1.0, 5.45, 1.0, .03, .03, cinza);

// porta de correr de 2 folhas: a esquerda fica fixa, a direita corre por cima dela
{ const a = .44, v = 2.22, h = 2.12, f = v / 2 + .03, t = .055, abre = .8;
  cx(a, h - .05, L + .04, v, .05, .12, grafite); cx(a, .012, L + .04, v, .02, .12, grafite); cx(a, 0, L + .04, .04, h, .12, grafite); cx(a + v - .04, 0, L + .04, .04, h, .12, grafite);
  for (const [x, d] of [[a + .03, L + .11], [a + v - f - .03 - abre, L + .05]]) { cx(x, .03, d, f, t + .02, .04, grafite); cx(x, h - .05 - t, d, f, t, .04, grafite); cx(x, .03, d, t, h - .08, .04, grafite); cx(x + f - t, .03, d, t, h - .08, .04, grafite); cx(x + .02, .06, d + .017, f - .04, h - .13, .006, vidro); }
  cx(a + v - .06 - abre - .035, .98, L + .035, .018, .22, .02, preto); }

// varanda aberta, so com guarda-corpo
alvo = G.fach;
cx(-T, 2.4, VF - .06, 3.1 + T, H - 2.4, .14, parede); cx(3.02, 2.4, L + T, .1, H - 2.4, VF - L - T, parede);
for (const y of [1.07, .08]) { cx(0, y, VF - .015, 3.06, .035, .035, cinza); cx(3.03, y, L + T, .035, .035, VF - L - T, cinza); }
for (let i = 0; i < 29; i++) cil(.05 + i * .106, 0, VF, .008, 1.08, cinza); for (let i = 1; i < 11; i++) cil(3.047, 0, L + T + i * .106, .008, 1.08, cinza);
// cano de agua pluvial embutido no canto
cx(0, 0, L + T, .16, H, .16, parede);

// persiana rolo branca, de cima para baixo, com correntinha na lateral
const persianas = [];
const persiana = (x, topo, d, w, alt, esq) => { // esq: correntinha do lado esquerdo
  const rolo = cil(x + w / 2, topo - .05, d, .032, w, branco); rolo.rotation.z = Math.PI / 2; rolo.position.y = topo - .04;
  cx(x - .012, topo - .085, d - .04, .012, .085, .08, branco); cx(x + w, topo - .085, d - .04, .012, .085, .08, branco);
  const pano = por(new THREE.Mesh(new THREE.PlaneGeometry(w - .02, 1), persianaMat), x + w / 2, 1, d); const barra = cx(x + .01, 0, d - .012, w - .02, .028, .024, branco);
  const pts = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI * 2; pts.push(new THREE.Vector3((esq ? x - .02 : x + w + .02) + Math.cos(a) * .018, topo - .6 + Math.sin(a) * .56, -d + .03)); }
  const bolinha = new THREE.InstancedMesh(new THREE.SphereGeometry(.005, 6, 5), cinza, 90); const c = new THREE.CatmullRomCurve3(pts, true), m4 = new THREE.Matrix4(); for (let i = 0; i < 90; i++) { const p = c.getPointAt(i / 90); bolinha.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)); } alvo.add(bolinha);
  persianas.push(v => { const h = Math.max(.03, alt * v); pano.scale.y = h; pano.position.y = topo - .04 - h / 2; barra.position.y = topo - .04 - h; });
};
// porta da varanda: dois rolos independentes, um para cada metade
alvo = G.jan; persiana(.42, 2.3, L - .05, 1.11, 2.25, true); persiana(1.56, 2.3, L - .05, 1.11, 2.25); persiana(3.12, 2.3, L - .05, .81, 2.0);
const descer = (v, i) => persianas.forEach((f, k) => { if (i === undefined || i === k) f(v); }); // 0 e 1 = porta, 2 = janela da mesa

// teto
alvo = G.teto; const tetoM = M('#fbfaf7'); cx(-T, H, -T, W + 2 * T, .1, L + 2 * T, tetoM); cx(-T, H, L + T, 3.1 + T, .1, VF - L - T + .08, tetoM);
cx(0, 2.38, 2.29, .33, .25, L - 2.29, parede); cx(.33, 2.41, 2.29, .012, .02, L - 2.29, led); cx(2.7, H - .012, .3, .05, .012, 2.0, led); cx(2.0, H - .012, 2.7, .05, .012, 1.7, led);

// ---------- divisoria, parede azul e porta do banheiro ----------
alvo = G.banheiro;
cx(1.33, 0, 0, .12, H, 2.19, parede); cx(0, 0, 0, .31, H, .82, parede);
cx(0, 0, 2.19, .61, H, .1, azul); cx(1.3, 0, 2.19, .77, H, .1, azul); cx(.61, 2.1, 2.19, .69, H - 2.1, .1, azul);
cx(.57, 0, 2.29, .05, 2.14, .015, branco); cx(1.29, 0, 2.29, .05, 2.14, .015, branco); cx(.57, 2.1, 2.29, .77, .05, .015, branco);
cx(1.26, 0, 1.5, .035, 2.08, .68, branco); cx(1.22, 1.0, 1.58, .04, .02, .1, inox);
[[mapaTex, 1.95], [cidadeTex, 1.47], [lanternaTex, .99]].forEach(([t, y]) => quadro(t, 1.7, y, 2.302, .28, .39, 'janela'));
arte(texto(['SP ////', '23.5617° S', '46.6333° W'], 320, 190, '#ffffff', 54), 1.72, 2.34, 2.293, .3, .18, 'janela', true);
rd(.53, 2.24, 2.29, .84, .29, .22, .04, branco); cx(.59, 2.27, 2.505, .72, .03, .012, preto);
cx(0, 0, 2.175, .61, H, .015, parede); cx(1.3, 0, 2.175, .04, H, .015, parede); cx(.61, 2.1, 2.175, .69, H - 2.1, .015, parede);
// box
arte(tela(16, 16, (g, w, h) => { g.fillStyle = C.azul; g.fillRect(0, 0, w, h); }), .82, H / 2, .008, 1.02, H, 'janela');
for (let i = 1; i < 8; i++) cx(.31, i * .32, .008, 1.02, .005, .003, branco);
arte(circuito, .82, 1.55, .014, 1.0, .7, 'janela', true);
cx(0, 0, .86, 1.33, .03, .03, preto); cx(0, .03, .87, .66, 1.95, .008, vidro); cx(.66, .03, .865, .014, 1.95, .014, preto); cx(0, .03, .865, .02, 1.95, .02, preto); cx(.68, .03, .87, .64, 1.95, .008, vidro);
ox = .3; const br = cil(.16, 2.12, .42, .011, .3, inox); br.rotation.z = -Math.PI / 2.4; const ch = cil(.3, 2.0, .42, .06, .08, inox, .03); ch.rotation.z = .3; cil(.03, 1.2, .42, .025, .05, inox); cil(.03, 1.7, .42, .025, .05, inox);
ox = .08; cx(.8, 1.35, .01, .34, .012, .12, preto); cx(.8, 1.4, .13, .34, .008, .008, preto); cil(.9, 1.362, .07, .033, .17, branco); cil(1.0, 1.362, .07, .033, .15, amarelo); ox = 0;
// vaso e gabinete
rd(.0, .38, .97, .18, .38, .34, .03, branco); const ass = cil(.37, .38, 1.14, .18, .04, branco); ass.scale.x = 1.25; const vs = cil(.34, 0, 1.14, .12, .38, branco, .17); vs.scale.x = 1.2;
od = .1; cx(0, .3, 1.42, .42, .52, .64, mad); cx(0, .82, 1.4, .45, .03, .67, pedra); cx(.42, .72, 1.5, .012, .02, .48, amarelo); rd(.1, .842, 1.56, .26, .015, .36, .006, branco); cil(.06, .85, 1.74, .012, .18, inox); cx(.06, 1.02, 1.732, .12, .016, .016, inox); cil(.12, .85, 1.49, .03, .13, amarelo);
cx(0, 1.15, 1.44, .015, .8, .6, M('#dbe8ee', { metalness: .15, roughness: .08 })); cx(.0, 1.96, 1.44, .02, .012, .6, led); od = 0;
const tap = tela(300, 190, (g, w, h) => ['#f5f2ea', C.azul, '#f5f2ea', C.amarelo, '#f5f2ea', C.azul, '#f5f2ea'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 7, 0, w / 7 + 1, h); })); const tp = arte(tap, .88, .02, 1.17, .62, .4, 'entrada'); tp.rotation.x = -Math.PI / 2;
rd(1.28, 1.0, 1.0, .03, .62, .26, .012, amarelo);

// ---------- cozinha (frente em x = 2.05) ----------
alvo = G.cozinha; ox = .1; cx(1.35, 0, 1.43, .6, H, .09, mad);
cx(1.35, 0, 0, .52, .1, 1.42, preto); cx(1.35, .1, 0, .57, .77, 1.42, mad); cx(1.35, .87, 0, .61, .035, 1.43, pedra); cx(1.352, .905, 0, .012, .6, 1.43, M('#f3f1ec', { roughness: .3 }));
for (let i = 0; i < 4; i++) { cx(1.92, .12 + i * .187, .01, .018, .18, .4, i > 1 ? amarelo : mad); cx(1.938, .275 + i * .187, .12, .012, .012, .18, inox); }
[[.42, .49], [.92, .49]].forEach(([d, w]) => { cx(1.92, .12, d, .018, .74, w, mad); cx(1.938, .82, d + .12, .012, .012, .22, inox); });
// cooktop 2 bocas + sugador
rd(1.42, .905, .1, .46, .008, .32, .003, M('#0e0f11', { roughness: .12 }));
for (const x of [1.54, 1.75]) { const a = por(new THREE.Mesh(new THREE.TorusGeometry(.075, .003, 8, 40), M('#e8e8e8')), x, .915, .26); a.rotation.x = Math.PI / 2; }
cx(1.36, 1.56, .03, .46, .07, .57, inox); cx(1.5, 1.557, .12, .2, .006, .38, preto); cx(1.82, 1.585, .2, .006, .02, .2, preto); cx(1.42, 1.555, .07, .3, .004, .02, led);
// armario de vidro acima do sugador
const vidroArm = (d, w) => { const t = .028; cx(1.71, 1.64, d, .02, .95, t, amarelo); cx(1.71, 1.64, d + w - t, .02, .95, t, amarelo); cx(1.71, 1.64, d, .02, t, w, amarelo); cx(1.71, 2.59 - t, d, .02, t, w, amarelo); cx(1.715, 1.67, d + t, .006, .89, w - 2 * t, vidro); };
cx(1.35, 1.63, 0, .37, .02, .63, amarelo); cx(1.35, 2.58, 0, .37, .02, .63, amarelo); cx(1.35, 1.63, 0, .37, .97, .016, amarelo); cx(1.36, 2.1, .01, .33, .015, .6, mad); vidroArm(.01, .3); vidroArm(.32, .3);
for (let i = 0; i < 5; i++) { cil(1.52, 1.65, .1 + i * .11, .035, .09, i % 2 ? branco : amarelo); cil(1.52, 2.115, .1 + i * .11, .04, .03 + i * .02, branco); }
// nicho do micro-ondas sobre a pia
cx(1.35, 1.42, .63, .42, .02, .79, mad); cx(1.35, 1.8, .63, .42, .02, .79, mad); cx(1.35, 1.42, .63, .42, .4, .018, mad); cx(1.35, 1.42, 1.402, .42, .4, .018, mad); cx(1.352, 1.44, .65, .01, .36, .75, mad);
cx(1.37, 1.44, .72, .36, .27, .47, branco); cx(1.73, 1.455, .735, .008, .24, .33, preto); cx(1.73, 1.455, 1.08, .008, .24, .1, M('#e8e8e8')); cx(1.742, 1.47, 1.066, .012, .2, .012, inox); cil(1.6, 1.44, 1.3, .04, .13, amarelo);
cx(1.35, 1.82, .63, .36, .78, .79, amarelo); for (const d of [.635, 1.03]) { cx(1.71, 1.825, d, .016, .77, .385, amarelo); cx(1.728, 1.84, d + .12, .01, .012, .14, inox); }
// pia
rd(1.45, .9, .82, .36, .012, .46, .005, inox); cx(1.48, .905, .85, .3, .009, .4, M('#a5a9ab', { metalness: .2, roughness: .4 })); cil(1.4, .9, 1.05, .012, .28, inox); cx(1.4, 1.17, 1.042, .17, .016, .016, inox);
cx(1.37, .905, .5, .02, .3, .2, mad); planta(1.45, .905, .6, .9); cx(1.37, 1.41, .64, .3, .006, .76, led);
// geladeira com imas
od = .09; cx(1.35, 0, 1.425, .6, H, .018, mad); rd(1.37, .03, 1.455, .58, 1.82, .62, .02, inox); cx(1.953, 1.3, 1.455, .004, .008, .62, preto); cx(1.955, .75, 1.5, .02, .45, .02, M('#6f7274')); cx(1.955, 1.38, 1.5, .02, .3, .02, M('#6f7274'));
cx(1.35, 1.95, 1.443, .58, .65, .655, amarelo); for (const d of [1.45, 1.775]) { cx(1.93, 1.96, d, .016, .63, .318, amarelo); cx(1.947, 1.975, d + .09, .01, .012, .14, inox); }
const ima = (f, d, y, w = .12, h = .1) => arte(tela(240, 200, f), 1.956, y, d, w, h, 'direita', true);
ima((g, w, h) => { g.fillStyle = '#17191d'; g.fillRect(0, 0, w, h); g.fillStyle = C.amarelo; g.font = fonte(56); g.textAlign = 'center'; g.fillText('NIGHT', 120, 85); g.fillText('CITY', 120, 145); }, 1.85, 1.48);
ima(g => { g.fillStyle = '#c8262c'; g.beginPath(); g.moveTo(40, 60); g.lineTo(20, 5); g.lineTo(80, 40); g.lineTo(160, 40); g.lineTo(220, 5); g.lineTo(200, 60); g.lineTo(190, 150); g.lineTo(120, 195); g.lineTo(50, 150); g.fill(); g.fillStyle = C.amarelo; g.fillRect(70, 80, 35, 14); g.fillRect(135, 80, 35, 14); g.fillStyle = '#fff'; g.fillRect(80, 130, 80, 14); }, 1.67, 1.6, .11, .12);
ima((g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 20, w, 160); g.fillStyle = '#17191d'; g.font = '900 84px "Yu Gothic",sans-serif'; g.textAlign = 'center'; g.fillText('自由', 120, 130); }, 1.68, 1.4);
ima(g => { g.fillStyle = '#2d4fc4'; g.beginPath(); g.arc(120, 95, 90, 0, Math.PI); g.fill(); g.strokeStyle = '#ff8a3c'; g.lineWidth = 10; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(60 + i * 40, 80, 22, Math.PI, 0); g.stroke(); } }, 1.87, 1.2);
ima(g => { g.fillStyle = C.amarelo; g.font = `italic ${fonte(70)}`; g.fillText('SP 077', 14, 120); g.fillRect(14, 135, 200, 8); }, 1.87, 1.66, .13, .1);
od = 0; cx(2.12, 1.15, .0, .05, .22, .05, branco); ox = 0;

// ---------- armario de 2 portas de vidro (1,00 m, frente em x = 3.54) ----------
alvo = G.armario;
{ const d0 = .67, w = 1.0, x0 = 3.54, p = .56, h = 2.35, t = .02;
  cx(x0, 0, d0, p, .06, w, branco); cx(x0, .06, d0, p, h - .06, t, mad); cx(x0, .06, d0 + w - t, p, h - .06, t, mad); cx(x0, h - t, d0, p, t, w, mad); cx(x0 + p - .012, .06, d0, .012, h - .06, w, mad);
  cx(x0 + .03, .72, d0 + t, p - .05, .022, w - 2 * t, amarelo); for (const i of [0, 1, 2]) for (const j of [0, 1]) { cx(x0 + .04, .08 + i * .212, d0 + t + j * (w / 2 - .02), p - .08, .2, w / 2 - .025, mad); cx(x0 + .03, .17 + i * .212, d0 + .15 + j * (w / 2 - .02), .012, .012, .22, inox); }
  cx(x0 + .03, 2.02, d0 + t, p - .05, .02, w - 2 * t, mad); const va = cil(x0 + .28, 1.9, d0 + w / 2, .012, w - .06, inox); va.rotation.x = Math.PI / 2; va.position.y = 1.92;
  [['#f5c62c', .8], ['#ffffff', .95], ['#79aedb', .85], ['#2a2f38', 1.0], ['#efeae0', .8], ['#2a2f38', .9], ['#f5c62c', .75]].forEach(([c, a], i) => rd(x0 + .08, 1.86 - a * .9, d0 + .1 + i * .12, .4, a * .88, .05, .02, M(c, { roughness: 1 })));
  for (const i of [0, 1, 2]) rd(x0 + .12, .745, d0 + .07 + i * .3, .28, .09 + i * .03, .24, .02, i === 1 ? amarelo : tecido); rd(x0 + .1, 2.045, d0 + .1, .36, .22, .4, .03, M(C.azul)); rd(x0 + .1, 2.045, d0 + .56, .36, .2, .36, .03, tecido);
  cx(x0 + .03, 2.0, d0 + .03, .02, .014, w - .06, led); cx(x0 + .04, .08, d0 + t, .012, h - .12, .01, led); cx(x0 + .04, .08, d0 + w - t - .01, .012, h - .12, .01, led);
  for (const j of [0, 1]) { const d = d0 + j * w / 2, a = x0 - .024 + j * .0, f = .03, lw = w / 2; cx(a, .06, d, .022, h - .06, f, branco); cx(a, .06, d + lw - f, .022, h - .06, f, branco); cx(a, .06, d, .022, f, lw, branco); cx(a, h - f, d, .022, f, lw, branco); cx(a + .008, .09, d + f, .006, h - .12, lw - 2 * f, vidro); cx(a - .016, 1.0, d + (j ? .035 : lw - .05), .016, .34, .014, preto); }
  const l = new THREE.PointLight('#ffdfa0', .55, 2.2, 2); l.position.set(x0 + .12, 1.75, -(d0 + w / 2)); G.armario.add(l); }

// ---------- cama de casal (1,38 x 1,88) ----------
alvo = G.esq; quadro(gueixaTex, .015, 1.75, 3.61, .6, .9, 'direita', preto);
for (let i = 0; i < 8; i++) for (const s of [2.86, 4.02]) cx(0, 1.12, s + i * .036, .022, 1.24, .02, mad);
alvo = G.cama;
cx(0, 0, 2.8, .05, 1.1, 1.5, mad); cx(0, 1.1, 2.8, .1, .025, 1.5, branco); cx(.02, 1.126, 2.81, .02, .01, 1.48, led);
cx(.12, .03, 2.98, 1.76, .015, 1.26, led); cx(.06, .07, 2.92, 1.88, .25, 1.38, mad); rd(.07, .32, 2.92, 1.87, .26, 1.38, .06, branco); rd(.5, .39, 2.895, 1.46, .22, 1.43, .05, M('#faf8f4', { roughness: 1 }));
const mantaTex = tela(512, 256, (g, w, h) => ['#f5c62c', '#79aedb', '#f5c62c', '#fbf7ea', '#f5c62c', '#79aedb', '#f5c62c'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 7, 0, w / 7 + 1, h); }));
rd(1.24, .4, 2.885, .54, .222, 1.45, .05, M('#f5c62c', { roughness: 1 })); { const m = arte(mantaTex, 1.51, .626, 3.61, .48, 1.4, 'entrada'); m.rotation.x = -Math.PI / 2; }
for (const d of [2.97, 3.63]) { const t = rd(.1, .56, d, .34, .4, .62, .09, branco); t.rotation.z = .42; } { const t = rd(.36, .56, 3.36, .18, .32, .5, .07, amarelo); t.rotation.z = .42; }

// miniatura cabecuda: cor do cabelo, do casaco, da calca; h = altura total
const boneco = (x, y, d, h, cab, cas, cal, pele = '#e8bd9c') => { const r = h * .26; for (const s of [-1, 1]) cil(x, y, d + s * h * .08, h * .06, h * .24, M(cal)); cil(x, y + h * .22, d, h * .14, h * .28, M(cas), h * .1); for (const s of [-1, 1]) cil(x, y + h * .24, d + s * h * .16, h * .045, h * .22, M(cas)); bola(x, y + h * .7, d, r, M(pele)); const c = bola(x - Math.sign(x - 1) * 0, y + h * .78, d, r * 1.1, M(cab)); c.scale.set(1, .8, 1.02); return c; };

// criado-mudo do lado da janela: lua de 30 cm e os dois bonecos
rd(.02, 0, 4.32, .39, .46, .32, .02, branco); cx(.41, .3, 4.36, .012, .012, .28, amarelo);
cil(.18, .46, 4.48, .07, .02, mad); const luaT = tela(512, 256, (g, w, h) => { g.fillStyle = '#fff3cf'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const r = 4 + rnd() * 26; g.fillStyle = `rgba(150,130,95,${.08 + rnd() * .16})`; g.beginPath(); g.arc(rnd() * w, 20 + rnd() * (h - 40), r, 0, 7); g.fill(); } });
const lua = por(new THREE.Mesh(new THREE.SphereGeometry(.15, 40, 28), new THREE.MeshStandardMaterial({ map: luaT, emissive: '#ffe9b0', emissiveMap: luaT, emissiveIntensity: .55, roughness: 1 })), .18, .63, 4.48); lua.castShadow = false;
boneco(.37, .46, 4.4, .1, '#1c1c20', '#e6e02c', '#3b4a55'); boneco(.37, .46, 4.56, .1, '#e79fc9', '#d9dde3', '#4b4f5c', '#f3d3c4');
alvo = G.esq; cil(.06, 1.35, 4.5, .045, .1, preto, .03);

// ---------- sofa de 2 lugares (1,30) com a almofada do anexo ----------
alvo = G.sofa;
for (const d of [2.38, 3.46]) for (const x of [3.4, 4.02]) cil(x, 0, d, .018, .12, mad);
rd(3.32, .12, 2.28, .78, .2, 1.28, .07, tecido); for (const d of [2.44, 2.92]) rd(3.3, .28, d, .6, .17, .48, .06, tecido); rd(3.86, .25, 2.3, .24, .56, 1.24, .1, tecido); rd(3.34, .18, 2.27, .74, .4, .18, .09, tecido); rd(3.34, .18, 3.39, .74, .4, .18, .09, tecido);
const almT = new THREE.TextureLoader().load(window.ALMOFADA); almT.encoding = THREE.sRGBEncoding;
{ const a = rd(3.68, .43, 2.48, .13, .42, .42, .06, M('#e8d820', { roughness: 1 })); a.rotation.z = -.25; const f = new THREE.Mesh(new THREE.PlaneGeometry(.36, .36), new THREE.MeshStandardMaterial({ map: almT, roughness: 1 })); f.rotation.y = -Math.PI / 2; f.position.x = -.067; a.add(f); const b = rd(3.7, .43, 3.0, .12, .34, .36, .055, M(C.azul, { roughness: 1 })); b.rotation.z = -.25; }

// ---------- cafe da manha no lugar da planta ----------
alvo = G.cafe;
rd(3.6, .72, 1.71, .52, .03, .5, .01, mad); cx(3.64, 0, 1.94, .04, .72, .04, preto); cx(4.04, 0, 1.94, .04, .72, .04, preto); cx(3.64, .02, 1.94, .44, .025, .04, preto);
cil(3.36, .43, 1.96, .165, .045, amarelo); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; const p = cil(3.36 + Math.cos(a) * .12, 0, 1.96 + Math.sin(a) * .12, .012, .43, preto); } const aro = por(new THREE.Mesh(new THREE.TorusGeometry(.12, .006, 8, 30), preto), 3.36, .16, 1.96); aro.rotation.x = Math.PI / 2;
cil(3.78, .75, 1.86, .035, .07, amarelo); cil(3.78, .75, 2.04, .09, .012, branco); cil(3.78, .762, 2.04, .05, .025, M('#c98d4b')); cil(3.98, .75, 1.95, .045, .2, preto, .035);

// moldura azul com katana e pistola em tamanho real
alvo = G.dir;
const laminaM = M('#e6ebee', { metalness: .4, roughness: .2 }), vermelho = M('#c8262c', { roughness: .4 });
cx(W - .02, 1.05, 1.715, .02, 1.34, .49, M('#1f5fae', { roughness: .8 })); for (const d of [1.7, 2.195]) cx(W - .09, 1.03, d, .09, 1.38, .025, preto); for (const y of [1.03, 2.385]) cx(W - .09, y, 1.7, .09, .025, .52, preto); cx(W - .088, 1.05, 1.72, .004, 1.34, .48, vidro); cx(W - .03, 2.375, 1.73, .01, .008, .46, led);
cx(W - .05, 1.46, 2.1, .012, .82, .026, laminaM); cx(W - .052, 1.46, 2.12, .014, .82, .006, vermelho); rd(W - .065, 1.435, 2.065, .04, .022, .095, .008, amarelo); rd(W - .06, 1.12, 2.095, .03, .32, .034, .01, preto); for (let i = 0; i < 6; i++) cx(W - .063, 1.15 + i * .048, 2.094, .036, .012, .036, vermelho); for (const y of [1.2, 2.1]) cx(W - .04, y, 2.085, .03, .014, .06, cinza);
rd(W - .062, 1.78, 1.745, .035, .055, .28, .008, inox); cx(W - .06, 1.755, 1.76, .03, .03, .2, preto); rd(W - .06, 1.64, 1.945, .032, .14, .055, .008, preto).rotation.x = .25; cx(W - .064, 1.8, 1.8, .038, .012, .12, vermelho); cx(W - .055, 1.71, 1.9, .012, .012, .05, preto); cx(W - .063, 1.835, 1.8, .02, .025, .1, preto);
arte(texto(['NC 2077'], 260, 70, '#ffffff', 54), W - .032, 1.32, 1.88, .2, .055, 'esquerda', true);

// mapa reduzido, com o neon AFTERLIFE em cima
quadro(mapaTex, W - .015, 1.42, 2.58, .42, .6, 'esquerda', amarelo);
const neonTex = (w, h, f) => tela(w, h, (g) => { g.lineJoin = g.lineCap = 'round'; for (const [b, l] of [[38, 8], [16, 6], [0, 3]]) { g.shadowBlur = b; g.lineWidth = l; f(g, b === 0); } });
const neon = (tex, x, y, d, w, h, lado) => { const m = arte(tex, x, y, d, w, h, lado, true); m.material = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }); return m; };
{ // tracos copiados do neon de referencia; placa de acrilico transparente recortada
  const traco = (g, ...ps) => ps.forEach(p => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i] - 60, p[i + 1] - 165); g.stroke(); });
  const t = tela(1330, 310, g => { g.lineJoin = g.lineCap = 'round'; const contorno = [105, 350, 280, 350, 465, 230, 1265, 245, 1325, 350, 470, 350, 400, 415, 278, 395];
    g.lineWidth = 86; g.strokeStyle = 'rgba(150,215,165,.95)'; traco(g, contorno); g.lineWidth = 80; g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; traco(g, contorno); g.globalCompositeOperation = 'source-over'; g.strokeStyle = g.fillStyle = 'rgba(215,245,220,.35)'; traco(g, contorno);
    g.shadowColor = '#22e81c'; for (const [b, l, c] of [[40, 20, '#35e02b'], [18, 18, '#35e02b'], [0, 8, '#f0ffe9']]) { g.shadowBlur = b; g.lineWidth = l; g.strokeStyle = c;
      traco(g, [122, 349, 275, 349, 278, 392, 466, 228, 402, 416, 472, 349, 1322, 349], [484, 322, 515, 247, 590, 247], [500, 285, 556, 285], [604, 247, 698, 247], [652, 247, 620, 322], [800, 247, 716, 247, 686, 322, 770, 322], [702, 285, 762, 285], [822, 247, 908, 247, 872, 285, 815, 285, 796, 322], [850, 285, 892, 322], [950, 247, 920, 322, 988, 322], [1042, 247, 1010, 322], [1042, 322, 1072, 247, 1152, 247], [1058, 285, 1122, 285], [1258, 247, 1174, 247, 1144, 322, 1226, 322], [1160, 285, 1220, 285]); } });
  neon(t, W - .03, 1.99, 2.585, .68, .68 * 310 / 1330, 'esquerda'); }

// TV de 43 polegadas (96 x 56 cm) no lugar marcado em vermelho
const tvT = tela(960, 540, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2b1b55'); q.addColorStop(.6, '#d9487a'); q.addColorStop(1, '#f6b13d'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe07a'; g.beginPath(); g.arc(680, 270, 80, 0, 7); g.fill(); for (let k = 0; k < 2; k++) for (let i = 0; i < 24; i++) { const b = (k ? 70 : 150) + rnd() * 190; g.fillStyle = k ? '#120d26' : '#3a2360'; g.fillRect(i * 41, h - b, 36, b); } });
rd(W - .06, 1.2, 2.95, .04, .57, .98, .01, preto); { const s = arte(tvT, W - .062, 1.485, 3.44, .95, .535, 'esquerda'); s.material = new THREE.MeshBasicMaterial({ map: tvT }); }

// vitrine fechada de vidro com os colecionaveis, acima da TV
alvo = G.mesa;
{ const x = W - .2, y = 1.93, d = 2.95, w = .98, h = .36; cx(x, y, d, .2, .018, w, mad); cx(x, y + h, d, .2, .018, w, mad); for (const a of [d, d + w - .018]) cx(x, y, a, .2, h, .018, mad); cx(W - .012, y, d, .012, h, w, branco); cx(x, y + .018, d + .018, .005, h - .018, w - .036, vidro); cx(x - .002, y + .1, d + w / 2 - .004, .008, h - .12, .008, preto); cx(W - .03, y + h - .012, d + .03, .015, .008, w - .06, led);
  [['#7fd6c8', '#e8d820', '#2b2b35'], ['#1c1c20', '#e6e02c', '#3b4a55'], ['#e79fc9', '#d9dde3', '#4b4f5c'], ['#2a2a2e', '#2a2a2e', '#1c1c20'], ['#d9b45a', '#7a2f36', '#2b2b35'], ['#8a8f96', '#c8262c', '#1c1c20'], ['#c8262c', '#1f5fae', '#2b2b35']].forEach((c, i) => { boneco(W - .1, y + .018, d + .1 + i * .13, i === 3 ? .24 : .15, ...c); if (i % 2) cx(W - .05, y + .018, d + .05 + i * .13, .03, .2, .1, i % 4 === 1 ? amarelo : M(C.azul)); }); }
// prateleiras abertas no canto
for (const y of [1.35, 1.7, 2.05]) { cx(W - .2, y, 4.0, .2, .022, .62, mad); cx(W - .03, y - .006, 4.02, .015, .006, .58, led); }
planta(W - .1, 1.372, 4.5, 1); for (let i = 0; i < 6; i++) cx(W - .17, 1.372, 4.04 + i * .04, .14, .2 + (i % 3) * .02, .034, [preto, amarelo, branco][i % 3]); planta(W - .1, 1.722, 4.14, 1); cx(W - .15, 1.722, 4.36, .1, .12, .13, M(C.azul)); for (let i = 0; i < 4; i++) cx(W - .17, 2.072, 4.2 + i * .045, .14, .2, .038, [M(C.azul), branco, amarelo, preto][i]); planta(W - .1, 2.072, 4.08, .8);

// ---------- mesa de trabalho sobre rodizios, cadeira ----------
rd(3.57, .72, 3.62, .55, .035, 1.05, .012, mad); cx(3.64, .06, 3.66, .46, .66, .32, branco); for (const i of [0, 1, 2]) cx(3.628, .08 + i * .21, 3.67, .012, .2, .3, i === 1 ? amarelo : branco); cx(3.62, .06, 4.62, .48, .66, .03, mad); for (const d of [3.7, 3.94, 4.635]) for (const x of [3.68, 4.04]) bola(x, .03, d, .03, preto);
ox = .42; od = -.6; rd(3.3, .757, 4.72, .22, .014, .32, .005, cinza); { const t = cx(3.5, .77, 4.72, .01, .21, .32, preto); t.rotation.z = -.22; const s = arte(tela(320, 200, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#3b2a6b'); q.addColorStop(1, '#f39a5c'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1636'; for (let i = 0; i < 12; i++) { const b = 30 + rnd() * 110; g.fillRect(i * 27, h - b, 23, b); } }), 3.497, .875, 4.88, .3, .19, 'esquerda'); s.rotation.order = 'ZYX'; s.rotation.z = -.22; }
rd(3.33, .757, 5.12, .1, .03, .06, .012, preto); ox = od = 0;
cil(4.02, .755, 3.74, .055, .015, preto); cil(4.02, .77, 3.74, .008, .26, preto); { const cu = cil(3.95, .99, 3.74, .065, .07, preto, .03); cu.rotation.z = .4; }
{ const x = 3.22, d = 4.14; for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; const b = cx(0, .05, 0, .28, .03, .04, branco); b.position.set(x + Math.cos(a) * .14, .075, -d + Math.sin(a) * .14); b.rotation.y = -a; bola(x + Math.cos(a) * .28, .03, d - Math.sin(a) * .28, .028, preto); }
  cil(x, .07, d, .025, .36, inox); rd(x - .24, .43, d - .24, .5, .08, .48, .035, cinza); const e = rd(x - .31, .56, d - .22, .06, .58, .44, .03, branco); e.rotation.z = .1; rd(x - .35, 1.17, d - .13, .06, .16, .26, .03, branco); cx(x - .28, .44, d - .03, .03, .2, .06, preto); for (const s of [-1, 1]) { cx(x - .06, .48, d + s * .26 - .015, .03, .2, .03, preto); rd(x - .14, .67, d + s * .26 - .035, .24, .025, .07, .01, preto); } }

// grafismos no pilar entre as janelas
alvo = G.jan;
arte(texto(['NC', '77'], 120, 150, C.tinta, 70), 2.9, 1.75, L - .006, .16, .2, 'entrada', true);
arte(tela(120, 400, g => { g.fillStyle = C.amarelo; for (const i of [0, 1, 2]) { g.beginPath(); g.moveTo(0, 110 + i * 110); g.lineTo(120, 20 + i * 110); g.lineTo(120, 80 + i * 110); g.lineTo(0, 170 + i * 110); g.fill(); } }), 2.9, 1.35, L - .006, .14, .47, 'entrada', true);

// ---------- varanda: mesinha, duas cadeiras, neon vertical e o gato ----------
alvo = G.varanda;
cil(1.15, .72, 5.5, .29, .025, mad); cil(1.15, 0, 5.5, .02, .72, preto); cil(1.15, 0, 5.5, .18, .015, preto); cil(1.08, .745, 5.45, .032, .07, amarelo); cil(1.24, .745, 5.56, .032, .07, branco);
for (const [x, s] of [[.58, -1], [1.72, 1]]) { rd(x - .2, .43, 5.3, .4, .04, .4, .015, amarelo); for (const a of [-.17, .17]) for (const b of [-.17, .17]) cil(x + a, 0, 5.5 + b, .011, .43, preto); for (const b of [-.17, .17]) cil(x + s * .18, .45, 5.5 + b, .011, .4, preto); rd(x + s * .18 - .012, .66, 5.31, .024, .2, .38, .01, amarelo); }
alvo = G.esq;
const jp = [...'サイバーパンクシティ'];
neon(neonTex(260, 1640, (g, n) => { g.shadowColor = '#ff2e88'; g.strokeStyle = n ? '#fff0f7' : '#ff3d94'; g.font = '700 138px "Yu Gothic","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; jp.forEach((c, i) => { g.save(); g.translate(130 + (c === 'ィ' ? 14 : 0), 100 + i * 158); if (c === 'ー') { g.rotate(Math.PI / 2); g.scale(1, -1); } g.strokeText(c, 0, 0); g.restore(); }); }), .02, 1.58, 5.74, .25, 1.56, 'direita');
alvo = G.varanda;
{ const x = 2.62, d = 5.62, y = .34, p = M('#b7a6a0', { roughness: .85 }), e = M('#4a3f41', { roughness: .85 }), o = M('#f0c23a', { roughness: .2 }); rd(x - .19, 0, d - .17, .38, .34, .34, .02, preto); cx(x - .192, .29, d - .172, .384, .015, .344, amarelo);
  const el3 = (a, b, c, r, sx, sy, sz, m) => { const q = bola(x + a, y + b, d + c, r, m); q.scale.set(sx, sy, sz); return q; };
  el3(.05, .1, .02, .1, 1.05, 1, .95, p); const t = el3(0, .19, 0, .085, .95, 1.5, .9, p); t.rotation.z = .35; el3(-.045, .27, 0, .05, .8, 1.5, .8, p);
  el3(-.07, .38, 0, .058, 1, .92, .92, p); el3(-.115, .365, 0, .032, 1.1, .85, .95, e); for (const s of [-1, 1]) { cil(x - .065, y, d + s * .035, .014, .2, p, .02); el3(-.08, .012, s * .035, .02, 1.5, .6, 1, p); el3(-.02, .05, s * .075, .05, 1.2, 1, .7, p); const or = por(new THREE.Mesh(new THREE.ConeGeometry(.03, .085, 12), e), x - .055, y + .455, d + s * .042); or.rotation.x = -s * .3; el3(-.112, .392, s * .024, .0115, 1, 1, 1, o); }
  const rb = por(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.12, .05, 0], [.17, .02, .06], [.1, .015, .13], [-.02, .012, .13]].map(a => new THREE.Vector3(...a))), 20, .011, 8), p), x, y, d); }

// ---------- luz ----------
const ceu = new THREE.HemisphereLight('#ffffff', '#f1e6d4', .78); scene.add(ceu);
const amb = new THREE.AmbientLight('#ffffff', .22); scene.add(amb);
const sol = new THREE.DirectionalLight('#fff1d6', 1.15); sol.position.set(3.4, 5.2, -11); sol.target.position.set(2.1, 0, -2.6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 18 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .02; scene.add(sol, sol.target);
const lamp = [[2.7, 2.45, 1.2, .45], [2.0, 2.45, 3.6, .5], [.7, 2.35, 1.3, .4], [.35, 1.35, 3.6, .2], [1.6, 2.3, 5.4, .25]].map(([x, y, d, i]) => { const l = new THREE.PointLight('#ffe9c4', i, 5, 1.6); l.position.set(x, y, -d); l.userData.i = i; scene.add(l); return l; });
// cidade em meia volta, para aparecer tambem de lado na varanda aberta
const fundo = por(new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 9, 48, 1, true, Math.PI * .35, Math.PI * 1.3), new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: tela(1024, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#9fcbee'); q.addColorStop(1, '#eaf4fb'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let k = 0; k < 2; k++) for (let i = 0; i < 34; i++) { const b = (k ? 70 : 130) + rnd() * 130, x = i * 31 - 8; g.fillStyle = k ? `hsl(35 14% ${78 + rnd() * 12}%)` : `hsl(210 22% ${80 + rnd() * 8}%)`; g.fillRect(x, h - b, 28, b); g.fillStyle = 'rgba(70,90,110,.22)'; for (let y = h - b + 8; y < h; y += 11) for (let z = 4; z < 24; z += 8) g.fillRect(x + z, y, 4, 5); } }) })), 2.0, 1.2, 5); fundo.castShadow = false; fundo.material.map.wrapS = THREE.RepeatWrapping; fundo.material.map.repeat.x = 3;
const noite = on => { scene.background.set(on ? '#1b2740' : '#cfe3f3'); ceu.intensity = on ? .2 : .78; amb.intensity = on ? .12 : .22; sol.intensity = on ? 0 : 1.15; lamp.forEach(l => l.intensity = l.userData.i * (on ? 1.9 : 1)); fundo.material.color.set(on ? '#2a3860' : '#ffffff'); };

// ---------- cameras ----------
// [x, y, d] da camera, [x, y, d] do alvo, campo de visao
const VISTAS = {
  maquete: [[7.6, 7.0, -2.2], [2.1, .5, 2.9], 44], maquete2: [[-2.6, 7.0, 9.0], [2.0, .2, 3.1], 44], planta: [[2.06, 11.6, 2.98], [2.06, 0, 3.0], 40],
  quarto: [[2.75, 1.6, 1.5], [2.15, 1.05, 4.6], 76], janela: [[2.45, 1.6, 4.62], [2.25, 1.08, 1.0], 76],
  entrada: [[2.75, 1.5, 3.75], [2.55, 1.12, .4], 64],
  cozinha: [[3.2, 1.5, 2.25], [1.6, 1.22, .55], 66], trabalho: [[1.3, 1.5, 3.3], [4.1, 1.28, 3.35], 72], cafe: [[2.25, 1.5, 2.6], [4.05, 1.3, 1.72], 64],
  armario: [[2.3, 1.45, 2.2], [3.8, 1.1, 1.05], 66], cama: [[2.6, 1.55, 4.6], [.35, .95, 3.15], 74], lua: [[1.15, 1.12, 4.1], [.2, .68, 4.52], 48],
  varanda: [[2.35, 1.55, 3.5], [1.4, 1.05, 5.6], 72], varanda2: [[2.85, 1.5, 5.0], [.2, 1.12, 5.6], 72], porta: [[2.35, 1.5, 2.45], [1.75, 1.12, 4.7], 66], ralo: [[2.95, 1.75, 5.95], [.75, .75, 4.95], 74], gato: [[1.55, 1.05, 5.05], [2.7, .62, 5.65], 52],
  banheiro: [[.95, 1.5, 2.55], [.8, 1.05, .3], 62], pia: [[1.2, 1.5, .78], [.2, .95, 1.85], 72]
};
let atual = 'maquete';
const ir = n => { const [p, t, f] = VISTAS[n]; atual = n; const ext = n.startsWith('maquete') || n === 'planta'; camera.fov = f; camera.position.set(p[0], p[1], -p[2]); const T3 = new THREE.Vector3(t[0], t[1], -t[2]); controls.target.copy(ext ? T3 : T3.sub(camera.position).setLength(.5).add(camera.position)); controls.enableZoom = ext; controls.rotateSpeed = ext ? 1 : -.35; tamanho(); controls.update(); document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === n)); };
const tamanho = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; const f = VISTAS[atual][2]; camera.fov = camera.aspect < 1.25 ? 2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.min(1.25 / camera.aspect, 1.8)) * 180 / Math.PI : f; camera.updateProjectionMatrix(); };
const ro = new ResizeObserver(tamanho); ro.observe(el);
const teclas = new Set(); el.addEventListener('keydown', e => { if (/^(Arrow|[wasd]$)/i.test(e.key)) { teclas.add(e.key.toLowerCase()); e.preventDefault(); } }); addEventListener('keyup', e => teclas.delete(e.key.toLowerCase())); addEventListener('blur', () => teclas.clear());
const passo = new THREE.Vector3(), lado = new THREE.Vector3();
const desenhar = () => {
  if (teclas.size) { camera.getWorldDirection(passo); passo.y = 0; passo.normalize(); lado.set(-passo.z, 0, passo.x); const k = (a, b) => teclas.has(a) || teclas.has(b), m = new THREE.Vector3(); if (k('w', 'arrowup')) m.add(passo); if (k('s', 'arrowdown')) m.sub(passo); if (k('d', 'arrowright')) m.add(lado); if (k('a', 'arrowleft')) m.sub(lado); m.multiplyScalar(.03); camera.position.add(m); controls.target.add(m); }
  controls.update(); const p = camera.position, d = -p.z;
  G.teto.visible = p.y < H; G.esq.visible = p.x > 0; G.dir.visible = p.x < W; G.ent.visible = d > 0; G.jan.visible = G.fach.visible = d < VF; fundo.visible = d < VF && p.y < H;
  renderer.render(scene, camera);
};
const laco = () => { desenhar(); requestAnimationFrame(laco); };
document.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => ir(b.dataset.v)));
document.querySelectorAll('[data-rolo]').forEach(c => { const f = () => descer(c.value / 100, +c.dataset.rolo); c.addEventListener('input', f); f(); });
const bn = document.getElementById('noite'); bn.addEventListener('click', () => { const on = bn.getAttribute('aria-pressed') !== 'true'; bn.setAttribute('aria-pressed', on); noite(on); });
ir('maquete'); laco(); document.getElementById('carrega').hidden = true;
// usado para exportar imagens e o arquivo .glb
window.apto = { ir, descer, noite, scene, camera, renderer, G, foto: (n, w = 1536, h = 1024) => { ir(n); renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = VISTAS[n][2]; camera.updateProjectionMatrix(); desenhar(); const u = renderer.domElement.toDataURL('image/jpeg', .92); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); tamanho(); return u; } };
}
