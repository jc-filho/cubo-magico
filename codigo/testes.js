// Testes numéricos do Cubo Mágico 3D (Álgebra Linear)
// Executar na raiz do repositório:  node codigo/testes.js
// Gera: resultados/resultados.md e resultados/resultados.json
//
// As funções de álgebra linear abaixo são as mesmas do script.js
// (mul, mv, tr, rnd, rot, det e a regra de giro p' = R·p, O' = R·O).

const fs = require('fs');
const path = require('path');

/* ---------- Álgebra linear (igual ao script.js) ---------- */
const I3 = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const mv = (A, v) => A.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const tr = A => [0, 1, 2].map(i => [0, 1, 2].map(j => A[j][i]));
const rnd = A => A.map(r => r.map(x => Math.round(x) + 0));
function rot(ax, t) {
  const c = Math.cos(t), s = Math.sin(t);
  if (ax === 0) return [[1, 0, 0], [0, c, -s], [0, s, c]];
  if (ax === 1) return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
  return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
}
const det = A => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1])
  - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0])
  + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);

/* ---------- Estado do cubo (igual ao script.js) ---------- */
const MOVES = { U: [1, 1, -1], D: [1, -1, 1], R: [0, 1, -1], L: [0, -1, 1], F: [2, 1, -1], B: [2, -1, 1] };
const FACES = Object.keys(MOVES);

function novoCubo() {
  const c = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    if (!x && !y && !z) continue;
    // normais das faces coloridas (adesivos) da peça, como no script.js
    const cores = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].filter(n => x*n[0] + y*n[1] + z*n[2] === 1);
    c.push({ id: c.length, p0: [x, y, z], p: [x, y, z], O: I3(), cores });
  }
  return c;
}
const matrizDoGiro = (f, prime) => {
  const [ai, , q0] = MOVES[f];
  const q = prime ? -q0 : q0;
  return rnd(rot(ai, q * Math.PI / 2));
};
function girar(cubo, f, prime = false) {
  const [ai, L] = MOVES[f];
  const R = matrizDoGiro(f, prime);
  for (const c of cubo) if (c.p[ai] === L) { c.p = mv(R, c.p).map(Math.round); c.O = rnd(mul(R, c.O)); }
}
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Estado visível de uma peça: onde ela está e para onde apontam seus adesivos (O·n)
const visivel = c => JSON.stringify([c.p, c.cores.map(n => mv(c.O, n))]);
// "Resolvido" = todo adesivo de volta ao lugar e à direção originais (o que se vê na tela)
const resolvido = cubo => cubo.every(c => igual(c.p, c.p0) && c.cores.every(n => igual(mv(c.O, n), n)));
const pecasDiferentes = (a, b) => a.filter((c, i) => visivel(c) !== visivel(b[i])).length;
const aplicar = (cubo, seq) => seq.forEach(([f, p]) => girar(cubo, f, p));
const nome = ([f, p]) => f + (p ? "'" : '');

// Gerador pseudoaleatório com semente (resultados reproduzíveis)
function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function embaralhar(rand, n = 22) { // mesma regra do script.js: 22 giros, sem repetir a face anterior
  const seq = []; let last = '';
  for (let i = 0; i < n; i++) { let f; do f = 'UDRLFB'[Math.floor(rand() * 6)]; while (f === last); last = f; seq.push([f, rand() < .5]); }
  return seq;
}
const inversa = seq => seq.slice().reverse().map(([f, p]) => [f, !p]);

/* ---------- Testes ---------- */
const out = { data: new Date().toISOString(), node: process.version };
const md = ['# Resultados dos testes numéricos', '', `Gerado em ${out.data} com Node ${out.node}.`, ''];

// 1. Propriedades das 6 matrizes de giro
md.push('## 1. Propriedades das matrizes de giro', '', '| Giro | Matriz R | det(R) | RᵀR = I | R⁴ = I |', '|---|---|---|---|---|');
out.matrizes = [];
for (const f of FACES) {
  const R = matrizDoGiro(f, false);
  const R4 = mul(mul(R, R), mul(R, R));
  const linha = { giro: f, R, det: det(R), ortogonal: igual(rnd(mul(tr(R), R)), I3()), R4_identidade: igual(rnd(R4), I3()) };
  out.matrizes.push(linha);
  md.push(`| ${f} | ${JSON.stringify(R)} | ${linha.det} | ${linha.ortogonal ? 'sim' : 'não'} | ${linha.R4_identidade ? 'sim' : 'não'} |`);
}

// 2. Exemplo do artigo: R_z(90°)·(1,1,0)
const Rz = rnd(rot(2, Math.PI / 2));
const p = [1, 1, 0], p2 = mv(Rz, p), volta = mv(tr(Rz), p2);
out.exemplo = { Rz, p, p_linha: p2, inversa_volta: volta, norma2_antes: p[0] ** 2 + p[1] ** 2 + p[2] ** 2, norma2_depois: p2[0] ** 2 + p2[1] ** 2 + p2[2] ** 2 };
md.push('', '## 2. Exemplo do artigo', '', `R_z(90°)·(1, 1, 0) = (${p2.join(', ')}); Rᵀ·(${p2.join(', ')}) = (${volta.join(', ')}); |p|² antes = ${out.exemplo.norma2_antes}, depois = ${out.exemplo.norma2_depois}.`);

// 3. Giro + inverso e 4 giros iguais, para cada face
md.push('', '## 3. Retorno ao estado inicial', '', '| Face | X depois X′ volta? | X quatro vezes volta? | Peças movidas por um giro |', '|---|---|---|---|');
out.retorno = [];
for (const f of FACES) {
  const a = novoCubo(); girar(a, f); const mov = pecasDiferentes(a, novoCubo()); girar(a, f, true);
  const b = novoCubo(); for (let i = 0; i < 4; i++) girar(b, f);
  const r = { face: f, inverso: resolvido(a), quatro: resolvido(b), pecas_movidas: mov };
  out.retorno.push(r);
  md.push(`| ${f} | ${r.inverso ? 'sim' : 'não'} | ${r.quatro ? 'sim' : 'não'} | ${mov} |`);
}
md.push('', 'Cada giro seleciona 9 peças; 8 mudam de posição. A peça central da face só gira em torno do próprio eixo, então seu adesivo continua no mesmo lugar.');

// 4. Ordem importa (não comutatividade)
md.push('', '## 4. A ordem dos giros importa', '', '| Sequência A | Sequência B | Peças em estado diferente |', '|---|---|---|');
out.ordem = [];
for (const [x, y] of [['R', 'U'], ['F', 'R'], ['U', 'D'], ['R', 'L']]) {
  const a = novoCubo(); aplicar(a, [[x, false], [y, false]]);
  const b = novoCubo(); aplicar(b, [[y, false], [x, false]]);
  const d = pecasDiferentes(a, b);
  out.ordem.push({ A: x + ' ' + y, B: y + ' ' + x, diferentes: d });
  md.push(`| ${x} ${y} | ${y} ${x} | ${d} de 26 |`);
}
md.push('', 'Faces opostas (U e D, R e L) giram em torno do mesmo eixo e não compartilham peças, por isso comutam (0 diferenças). Faces vizinhas (R e U, F e R) compartilham peças e não comutam.');

// 5. Ordem de uma sequência: quantas repetições até voltar ao início
md.push('', '## 5. Quantas repetições até voltar ao início', '', '| Sequência | Repetições |', '|---|---|');
out.periodo = [];
for (const seq of [[['R', false]], [['R', false], ['U', false]], [['R', false], ['U', false], ['R', true], ['U', true]], [['R', false], ['R', false], ['U', false], ['U', false]]]) {
  const c = novoCubo(); let n = 0;
  do { aplicar(c, seq); n++; } while (!resolvido(c) && n < 10000);
  out.periodo.push({ sequencia: seq.map(nome).join(' '), repeticoes: n });
  md.push(`| ${seq.map(nome).join(' ')} | ${n} |`);
}

// 6. Embaralhar + Resolver (inversa do histórico), 1000 vezes
const N = 1000, rand = mulberry32(2026);
let ok = 0, distintos = 0, normaOk = true, somaMov = 0;
for (let k = 0; k < N; k++) {
  const c = novoCubo(), seq = embaralhar(rand);
  aplicar(c, seq);
  if (!resolvido(c)) distintos++;
  somaMov += pecasDiferentes(c, novoCubo());
  for (const q of c) { const n2 = q.p.reduce((s, v) => s + v * v, 0), n0 = q.p0.reduce((s, v) => s + v * v, 0); if (n2 !== n0) normaOk = false; }
  aplicar(c, inversa(seq));
  if (resolvido(c)) ok++;
}
out.embaralhar_resolver = { testes: N, giros_por_embaralhamento: 22, embaralhados_diferentes_do_inicio: distintos, media_pecas_fora_do_lugar: +(somaMov / N).toFixed(2), resolvidos: ok, taxa: (100 * ok / N) + '%', distancia_preservada: normaOk };
md.push('', '## 6. Embaralhar (22 giros) e Resolver', '',
  `| Testes | Ficaram diferentes do início | Média de peças fora do lugar | Resolvidos | Taxa | Distância à origem preservada |`, '|---|---|---|---|---|---|',
  `| ${N} | ${distintos} | ${out.embaralhar_resolver.media_pecas_fora_do_lugar} de 26 | ${ok} | ${out.embaralhar_resolver.taxa} | ${normaOk ? 'sim' : 'não'} |`);

// 7. Desempenho
const c = novoCubo(), R2 = mulberry32(7), M = 200000;
const giros = Array.from({ length: M }, () => ['UDRLFB'[Math.floor(R2() * 6)], R2() < .5]);
const t0 = process.hrtime.bigint(); aplicar(c, giros); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
out.desempenho = { giros: M, tempo_ms: +ms.toFixed(1), microssegundos_por_giro: +(1000 * ms / M).toFixed(2) };
md.push('', '## 7. Desempenho', '', `${M} giros em ${ms.toFixed(1)} ms (${out.desempenho.microssegundos_por_giro} µs por giro). O valor varia conforme o computador.`);

// 8. Inversa do produto (AB)^-1 = B^-1 A^-1 e matriz da câmera V = Rx(phi)·Ry(theta)
out.inversa_produto = [];
for (const [x, y] of [['R', 'U'], ['F', 'R'], ['U', 'B']]) {
  const A = matrizDoGiro(x, false), B = matrizDoGiro(y, false);
  const AB = mul(A, B), invAB = mul(tr(B), tr(A));
  const okInv = igual(rnd(mul(AB, invAB)), I3()) && igual(rnd(tr(AB)), invAB);
  out.inversa_produto.push({ par: `${x} ${y}`, ok: okInv });
}
const maxErr = (A, B) => Math.max(...A.flat().map((v, i) => Math.abs(v - B.flat()[i])));
let maxDetErr = 0, maxOrtErr = 0;
for (const [phi, theta] of [[-0.62, 0.5], [1.1, -0.8], [0, 0], [1.45, 2.3]]) {
  const V = mul(rot(0, phi), rot(1, theta));
  maxDetErr = Math.max(maxDetErr, Math.abs(det(V) - 1));
  maxOrtErr = Math.max(maxOrtErr, maxErr(mul(tr(V), V), I3()));
}
const camOk = maxDetErr < 1e-12 && maxOrtErr < 1e-12;
out.camera = { max_erro_det: +maxDetErr.toExponential(2), max_erro_ortogonalidade: +maxOrtErr.toExponential(2), ok: camOk };
md.push('', '## 8. Inversa do produto e matriz da câmera', '',
  `- Regra (AB)⁻¹ = B⁻¹A⁻¹ verificada para ${out.inversa_produto.length} pares: ${out.inversa_produto.every(x => x.ok) ? 'sim' : 'não'}.`,
  `- Matriz da câmera V = Rx(φ)·Ry(θ): erro máximo de det(V) = ${out.camera.max_erro_det}, erro máximo de VᵀV = I = ${out.camera.max_erro_ortogonalidade}.`);

/* ---------- Saída ---------- */
const dir = path.join(__dirname, '..', 'resultados');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'resultados.json'), JSON.stringify(out, null, 2));
fs.writeFileSync(path.join(dir, 'resultados.md'), md.join('\n') + '\n');
console.log(md.join('\n'));
const ordemOk = out.ordem[0].diferentes > 0 && out.ordem[1].diferentes > 0 && out.ordem[2].diferentes === 0 && out.ordem[3].diferentes === 0;
const tudoOk = out.matrizes.every(m => m.det === 1 && m.ortogonal && m.R4_identidade)
  && out.retorno.every(r => r.inverso && r.quatro && r.pecas_movidas === 8)
  && ordemOk && normaOk && distintos === N && ok === N
  && out.inversa_produto.every(x => x.ok) && camOk;
console.log('\n' + (tudoOk ? 'TODOS OS TESTES PASSARAM' : 'ALGUM TESTE FALHOU'));
process.exit(tudoOk ? 0 : 1);
