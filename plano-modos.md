# Modos e filtros: plano

Aprovado em 22/12/2026.

**Para quê:** ver o carro montado mais vivo (movimento) e mais limpo (foco). Os dois ligam em **Configurações** e podem ficar juntos. Depois entraram dois filtros de imagem, que era a ideia original do pedido.

## O que faz

| | Modo movimento | Modo foco |
|---|---|---|
| Efeito | rodas giram, riscos passam no chão, carroceria treme de leve | só o carro na tela |
| Sai | desligando a chave | botão **Sair** ou Esc |
| Memória | fica no aparelho (`shakotan.movimento`) | sempre começa desligado |

- Cenário parado: prédios e paredes não passam.
- Pinças de freio não giram com a roda.
- Foco: girar, aproximar, portas e faróis pelo toque continuam. Toque em peça não abre menu.
- Foco: o modo descanso não entra sozinho.
- Menos animação no sistema: a chave ligada pela pessoa vale mais (decisão minha; o modo nunca liga sozinho).

## Filtros

| | Filtro de foco | Borrão de movimento |
|---|---|---|
| Efeito | carro nítido, fundo desfocado | fundo borrado no sentido do carro, aros borrados em giro |
| Memória | `shakotan.filtro-foco` | `shakotan.borrao` |

- Cada um liga sozinho, junto com o outro e com os dois modos.
- O carro é separado do fundo por uma caixa em volta dele, larga o bastante para asa, kit, portas e capô abertos.
- Desligados, não criam nenhum passo a mais na imagem.
- Limite: a pinça de freio borra um pouco junto com o aro.

## Câmera em tela estreita

Com o celular em pé, a câmera recuava até atravessar as paredes. Agora, em tela mais estreita que 1,3 por 1, ela para de recuar e a lente abre (`lensOf` em `views.ts`).

## Abordagens

| Movimento | Prós e contras |
|---|---|
| **Carro parado, rodas e chão animados (escolhido)** | Vale nos quatro cenários e não mexe nas câmeras |
| Cenário inteiro passando | Mais real, exige refazer os quatro cenários |
| Carro andando pelo cenário | Sai do enquadramento e bate nos obstáculos |

| Foco | Prós e contras |
|---|---|
| **Esconder a interface (escolhido)** | A interface fica montada e volta como estava |
| Fundo desfocado | Não limpa a tela |
| Reaproveitar o modo descanso | Tira o controle da câmera |

## Arquivos

- `app/src/car/motion.ts` (novo): `ROLL` = 12 rad/s, `shakeAt(segundos): number` (até 4 mm), `useMotion` (`on`, `turn(on)`), `savedMotion()`.
- `app/src/car/apply.ts`: `applyPose(..., size, ride = { roll: 0, shake: 0 })`.
- `app/src/car/Road.tsx` (novo): riscos no chão, a `ROLL × 0,33` m/s.
- `app/src/car/Car.tsx`, `Scene.tsx`: avançam o giro a cada quadro.
- `app/src/ui/Settings.tsx`: grupo "Modos" com as duas chaves (`onFocus: () => void`).
- `app/src/ui/Focus.tsx` + `focus.css` (novos): botão Sair, Esc e o que some.
- `app/src/App.tsx`: estado `focus`.
- `app/src/car/filters.ts` (novo): `useFilters` (`depth`, `blur`, `toggle(id)`).
- `app/src/car/shaders/filters.ts` (novo): recorte do carro, desfoque e borrão.
- `app/src/car/shaders/lens.ts`, `stages/Common.tsx`: encaixam os filtros na imagem.
- `app/src/car/views.ts`: `NARROW` e `lensOf`.

## Tarefas

- [x] Giro, tremor e memória, com testes (`motion.test.ts`, `apply.test.ts`)
- [x] Riscos no chão e animação na cena
- [x] Modo foco e chaves, com testes em `App.test.tsx`
- [x] Filtros de foco e de borrão, com testes (`filters.test.ts`)
- [x] Conferir no navegador: três carros e quatro cenários (não em todas as combinações), computador e tamanho de celular
- [ ] Conferir num celular de verdade

Quadros por segundo no computador, em Qualidade, navegador sem janela (uma medição, com outros programas abertos): 56 sem nada, 45 com movimento e foco, 52 com movimento e borrão, 43 com tudo.

## Atenção

- Roda espelhada de um lado (base girada 180°): a pinça tem de ficar parada nos dois lados.
- Desligar o movimento: a carroceria volta à altura certa.
- Trocar de carro ou mexer na montagem com o movimento ligado não zera o giro aos trancos.
- Foco em celular deitado e em pé: o carro ocupa a tela toda.
- Sair do foco devolve o teclado à engrenagem.
