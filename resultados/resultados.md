# Resultados dos testes numéricos

Gerado em 2026-12-02T22:15:50.460Z com Node v24.18.0.

## 1. Propriedades das matrizes de giro

| Giro | Matriz R | det(R) | RᵀR = I | R⁴ = I |
|---|---|---|---|---|
| U | [[0,0,-1],[0,1,0],[1,0,0]] | 1 | sim | sim |
| D | [[0,0,1],[0,1,0],[-1,0,0]] | 1 | sim | sim |
| R | [[1,0,0],[0,0,1],[0,-1,0]] | 1 | sim | sim |
| L | [[1,0,0],[0,0,-1],[0,1,0]] | 1 | sim | sim |
| F | [[0,1,0],[-1,0,0],[0,0,1]] | 1 | sim | sim |
| B | [[0,-1,0],[1,0,0],[0,0,1]] | 1 | sim | sim |

## 2. Exemplo do artigo

R_z(90°)·(1, 1, 0) = (-1, 1, 0); Rᵀ·(-1, 1, 0) = (1, 1, 0); |p|² antes = 2, depois = 2.

## 3. Retorno ao estado inicial

| Face | X depois X′ volta? | X quatro vezes volta? | Peças movidas por um giro |
|---|---|---|---|
| U | sim | sim | 8 |
| D | sim | sim | 8 |
| R | sim | sim | 8 |
| L | sim | sim | 8 |
| F | sim | sim | 8 |
| B | sim | sim | 8 |

Cada giro seleciona 9 peças; 8 mudam de posição. A peça central da face só gira em torno do próprio eixo, então seu adesivo continua no mesmo lugar.

## 4. A ordem dos giros importa

| Sequência A | Sequência B | Peças em estado diferente |
|---|---|---|
| R U | U R | 7 de 26 |
| F R | R F | 7 de 26 |
| U D | D U | 0 de 26 |
| R L | L R | 0 de 26 |

Faces opostas (U e D, R e L) giram em torno do mesmo eixo e não compartilham peças, por isso comutam (0 diferenças). Faces vizinhas (R e U, F e R) compartilham peças e não comutam.

## 5. Quantas repetições até voltar ao início

| Sequência | Repetições |
|---|---|
| R | 4 |
| R U | 105 |
| R U R' U' | 6 |
| R R U U | 6 |

## 6. Embaralhar (22 giros) e Resolver

| Testes | Ficaram diferentes do início | Média de peças fora do lugar | Resolvidos | Taxa | Distância à origem preservada |
|---|---|---|---|---|---|
| 1000 | 1000 | 19.1 de 26 | 1000 | 100% | sim |

## 7. Desempenho

200000 giros em 3733.8 ms (18.67 µs por giro). O valor varia conforme o computador.

## 8. Inversa do produto e matriz da câmera

- Regra (AB)⁻¹ = B⁻¹A⁻¹ verificada para 3 pares: sim.
- Matriz da câmera V = Rx(φ)·Ry(θ): erro máximo de det(V) = 3.33e-16, erro máximo de VᵀV = I = 2.22e-16.
