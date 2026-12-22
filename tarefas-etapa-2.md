# Etapa 2 (Garagem): tarefas

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** montar o carro inteiro vendo cada peça ser instalada, em uma garagem, inclusive no celular.

**Architecture:** o Blender gera um nó por opção. `car/timeline.ts` (puro) transforma "antes e depois" em passos com tempo; `Car.tsx` só executa. As câmeras são dados por posição. A interface mostra uma posição de cada vez.

**Spec:** [plano-configurador-liberty-walk.md](plano-configurador-liberty-walk.md), seções 2, 3 e 6.

## Global Constraints

- Até 200 mil triângulos **desenhados ao mesmo tempo**, na pior montagem fechada, e 250 mil com tudo aberto; GLB até 7 MB.
- Peça encaixa em cerca de 0,6 s. Tocar de novo durante a animação pula para o fim.
- Quem reduz animações no sistema recebe cortes simples.
- Nenhum logo da Liberty Walk, da Nissan nova ou da EA; rodas e asa sem letreiro.
- Fotos oficiais só para olhar na tela, nunca salvas no projeto.
- Tudo por teclado; alvos de toque de 44 px; créditos e aviso de não oficial visíveis.
- Fora desta etapa: som, cor, cambagem, "arriar", cenários, foto, ficha completa e controle de videogame.

## Review Focus

1. **Toques rápidos em peças diferentes:** o carro termina igual à montagem, sem peça pairando.
2. **Desfazer no meio da animação:** idem.
3. **Girar o carro enquanto a câmera viaja:** o dedo vence.
4. **"Ver original" durante a animação:** corta na hora e volta certo.
5. **Aba escondida e reaberta:** a animação não dá um salto nem trava.

## Peças: o que veio de onde

| Peça | Origem |
|---|---|
| Asa ver.1 | kit de Njan (Jan Esch), assentada na tampa do carro |
| Asa ver.2 | modelada: lábio na borda da tampa, FRP ou CFRP |
| Difusor | cantos do kit + lâmina e aletas centrais modeladas |
| Faróis e lanternas | modelados dentro das lentes do carro |
| Rodas SE-F1M | modeladas: 10 raios em Y, borda funda, trava central |
| Escape Fi | modelado: quatro ponteiras de titânio queimado |
| Suspensão | altura do carro; não há peça visível |

## Tarefas

- [x] **1. Peças no Blender.** `modelos/blender/extra_parts.py`, `build_car.py`. Nós: `wing_{stock,v1,v2}`, `diffuser_lb`, `headlights_{stock,lb}`, `taillights_{stock,lb}`, `exhaust_{stock,lb}`, `wheel_lb_{fl,fr,rl,rr}`. Teste do modelo: nós, posições, pior montagem.
- [x] **2. O que mostrar.** `car/parts.ts`: `shownParts(build): Shown` cobre as nove posições; `visibleNodes(shown)`.
- [x] **3. Animação.** `car/timeline.ts`: `plan(from, to): Step[]`, `pose(step, t)`. Testes dos casos 1, 2, 4 e 5.
- [x] **4. Câmeras.** `car/views.ts`: uma vista por posição e as fixas; teste de enquadramento. Caso 3.
- [x] **5. Garagem e interface.** Abas Kit, Rodas, Suspensão, Escape; peças; opções; lista com avisos e fontes.
- [x] **6. Conferir** no navegador: computador, 375 × 812 e deitado; quadros por segundo.

- [x] **7. Clicar no carro** (pedido em 22/12/2026, "meio Forza"). `car/openings.ts`, `car/Hotspots.tsx`: portas, capô e porta-malas abrem; farol acende; tocar numa peça abre as opções dela.
- [x] **8. Cara de Liberty Walk** (pedido em 22/12/2026). Interface e garagem por um agente; parafusos aparentes nos para-lamas.

## Registro de execução

- **Limite de triângulos por montagem, não por arquivo.** O arquivo guarda as duas versões de cada peça, mas nunca as desenha juntas.
- **Aba Pintura fica fora até a etapa 3:** uma aba vazia seria uma promessa quebrada.
- **Controle de videogame** era proposta e vai para a etapa 5: não tenho um para testar.
- **`shownParts` deixou de existir:** `parts.ts` lê a montagem direto, com uma tabela de nós por opção.
- **Motor e interior voltaram.** Tinham saído na etapa 0 por precaução com a origem. Sem eles não há o que mostrar ao abrir. A licença do arquivo os cobre, mas a dúvida segue no relatório. Se o projeto for a público, vale trocar por peças modeladas do zero.
- **Motor e interior só são desenhados com algo aberto,** e o limite nesse caso é 250 mil. Custo se estiver errado: menos quadros por segundo no celular com o carro aberto.
- **A asa é presa à tampa:** abre junto.
- **Vidros e prévia** (pedidos em 22/12/2026): cada vidro desce no próprio plano; cada opção tem foto em `app/public/thumbs/` e, com o mouse, aparece no carro sem ser escolhida.
- **Fundo cinza nas fotos,** não preto como o agente sugeriu: asa e rodas pretas sumiriam.
- **Conferido em 22/12/2026:** 163 testes, tipos e versão final. Carro inteiro montado peça a peça em 375 × 812, total US$ 50,330. Deitado (812 × 375) e 1280 × 800 sem rolagem lateral. 60 quadros por segundo com tudo aberto, em 1227 × 680, na versão de desenvolvimento.
- **Não conferido:** celular de verdade; contraste com ferramenta; animação reduzida no navegador (só em teste).
- **Revisão:** feita por mim; o agente fez a interface, não uma revisão independente.
