# Modo descanso: plano

Aprovado em 22/12/2026, com troca automática de cenário.

**Para quê:** quando ninguém mexe, o carro montado vira um show na tela, como a tela de espera dos jogos de corrida.

## O que faz

- **Entrada:** sozinho após 45 segundos sem uso, ou pelo botão **Modo descanso**, junto das câmeras. Não entra sozinho com a lista aberta, com o carro carregando ou com falha.
- **Tomadas:** 11, de 5 a 7 segundos, com corte seco. A câmera anda em velocidade constante.
- **Cenário:** começa no atual e muda a cada 5 tomadas. Como 11 não é múltiplo de 5, cada volta combina cenário e ângulo de outro jeito.
- **Carro:** o da montagem, com faróis e lanternas acesos e portas fechadas.
- **Tela:** faixas de cinema, nome do carro, cenário, "Toque para voltar" e "Conceito não oficial".
- **Saída:** toque, tecla, roda ou movimento do mouse. O primeiro toque só acorda a tela.
- **Na volta:** cenário, luzes, portas e câmera ficam como estavam. Montagem, total, link e cenário salvo não mudam.
- **Menos animação no sistema:** não entra sozinho; pelo botão, mostra ângulos parados.

Fora: carro andando, som e manter a tela do aparelho acesa.

## Abordagens

| Caminho | Prós e contras |
|---|---|
| **Lista própria de tomadas, com câmera própria (escolhido)** | Usa as medidas de cada carro. A câmera da pessoa fica intacta por baixo |
| Reaproveitar as vistas dos botões | Menos código, mas a câmera só para em pontos fixos |
| Giro automático | Mais simples, com cara de vitrine |
| Vídeo gravado | Não mostra o carro da pessoa |

## Regras da câmera

- **Zona livre:** |x| até 4,3 m, z de −4,9 a 6,2 m, altura de 0,15 a 3,4 m. Nela, nenhum cenário tem obstáculo nem esconde peças no meio da tomada.
- Fora da caixa que envolve o carro, com qualquer kit.
- Em tela estreita, a lente abre em vez de a câmera se afastar, para não sair da garagem.

## Tarefas

- [x] Tomadas e lente: `app/src/car/reel.ts`, com testes nos três carros
- [x] Câmera do modo: `app/src/car/Scene.tsx`
- [x] Inatividade e saída: `app/src/ui/useReel.ts`
- [x] Tela: `app/src/ui/Reel.tsx` e `app/src/ui/reel.css`
- [x] Conferir no navegador: três carros, quatro cenários, computador e celular

## Conferido em 22/12/2026

- 360 testes, tipos e versão final.
- GT-R, R34 e 350Z com kit; os quatro cenários; 1280 × 720 e 375 × 812.
- Entrada sozinha, clique em cima de "Lista e link" sem abrir a lista, e câmera girada à mão de volta ao mesmo lugar.

Não conferido: celular de verdade; menos animação no navegador (só nos testes); fluidez com a janela à vista, porque o painel de teste estava oculto.
