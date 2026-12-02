# cubo-magico
Cubo Mágico 3D com Álgebra Linear

Projeto da disciplina de Álgebra Linear, curso de Engenharia de Software, UNICATÓLICA.

Um cubo mágico 3D que funciona só com vetores e matrizes, sem biblioteca 3D. Cada peça é um vetor, cada giro é uma matriz de rotação e o desenho na tela é uma projeção em perspectiva.

Integrantes:
Gabriel Lenardy
José Clementino
Enzo Makenzy

Por que um cubo?

Álgebra linear costuma ficar no quadro. No cubo, cada conceito vira algo que dá para ver e mexer: se a conta estiver errada, o cubo quebra na hora.

Como executar
Deixe index.html, style.css e script.js na mesma pasta.
Abra o index.html em um navegador atual (Chrome, Edge, Firefox ou Safari).

Não precisa instalar nada nem rodar servidor. A fonte Archivo vem do Google Fonts, então é preciso internet para ela aparecer.

Estrutura
Arquivo	O que tem
index.html	Estrutura da página: slides de abertura, controles e janela de teclas
style.css	Visual, animações, transições dos slides e ajuste para telas pequenas
script.js	Matemática do cubo, desenho no canvas, slides, teclas e velocidade
Como usar

Ao abrir, a página mostra 7 slides que explicam o projeto e ligam cada conceito ao código. Depois deles, o cubo se monta na tela.

Girar a câmera: arraste o cubo com o mouse ou o dedo, ou use as setas. Dê um duplo clique no cubo para centralizar a câmera.
Girar uma face: use os botões da barra de baixo ou o teclado.
Embaralhar e Resolver: o Resolver aplica as inversas de todo o histórico, da última para a primeira.
Velocidade: o controle deslizante vai de 0,25× a 8× e vale para giros, embaralhar e resolver.
Sobre: reabre os slides.
Engrenagem: abre a janela para personalizar as teclas.
Teclas padrão
Tecla	Ação
U D R L F B	Gira a face (cima, baixo, direita, esquerda, frente, trás)
Shift + letra	Gira no sentido anti-horário (′)
← ↑ ↓ →	Gira a câmera
Espaço	Embaralha
Enter	Resolve
Backspace ou Ctrl + Z	Desfaz
Esc	Reinicia o cubo (nos slides, fecha e vai ao cubo)
+ e −	Muda a velocidade
M	Abre os slides

Todas podem ser trocadas pela engrenagem. Se você escolher uma tecla que já está em uso, as duas ações trocam de lugar. As escolhas ficam salvas no navegador.

Nos slides: setas, Espaço ou Enter avançam, e Esc ou o botão Pular vão direto ao cubo. Também dá para arrastar o dedo ou rolar o mouse.

Onde está a álgebra linear
Conceito	No projeto
Vetores	Cada peça é p = (x, y, z) com x, y, z ∈ {−1, 0, 1}
Matrizes de rotação	Um giro é p′ = R · p. Como cos 90° = 0 e sen 90° = ±1, R só tem 0, 1 e −1
Composição	Cada peça guarda uma orientação O, atualizada por O′ = R · O. A ordem importa: R·U ≠ U·R
Inversa e transposta	R⁻¹ = Rᵀ e (AB)⁻¹ = B⁻¹A⁻¹. É o que faz o botão Resolver funcionar
Determinante	det(R) = 1: a rotação não deforma nem espelha
Produto escalar	Decide se uma face está de frente ou de costas para a câmera
Mudança de base	A câmera é a matriz V = Rx(φ) · Ry(θ), aplicada a toda coordenada
Projeção	Perspectiva: x_tela = f · x / (d − z). O que está longe fica menor
Tecnologias

HTML, CSS e JavaScript puros. O cubo é desenhado em um <canvas> 2D, e a projeção 3D é calculada à mão no código.

Licença

Projeto acadêmico. Defina a licença antes de publicar em um repositório aberto.
