# Etapa 3: stance e pintura

- [x] Regras dos ajustes, link, desfazer e ficha: `app/src/build/tune.ts`
- [x] Postura da carroceria e das rodas: `app/src/car/stance.ts`
- [x] Tinta, adesivos e placa: `app/src/car/paint.ts`
- [x] Abas Stance e Pintura, cor da roda em Rodas: `app/src/ui/Tune.tsx`
- [x] Critério da etapa: a roda não atravessa a lataria nos limites: `app/src/car/clearance.test.ts`

## Decisões

- **Defeito da etapa 2 corrigido:** com para-lamas largos, o pneu passava até 4 cm da borda e, com o carro baixo, furava a lataria. As rodas entraram 4,3 cm (`INSET`) e as fotos dos cartões foram refeitas.
- **Altura inicial da suspensão a ar:** 50 mm abaixo do original, não mais 79. Sobra curso para o botão Arriar.
- **Limites medidos no modelo,** com 5 mm de margem. Dependem dos para-lamas, da cambagem e da posição da roda. Se um ajuste reduz o limite, o carro sobe sozinho.
- **Uma roda por vez:** a carroceria é rígida, então com alturas muito diferentes ela assenta no plano mais próximo, sem passar do pedido em nenhuma roda.
- **Ajustes no link:** códigos novos, sem mudar os antigos. Um link sem ajustes continua igual.
- **Adesivos:** próprios do projeto, em preto ou branco conforme a cor do carro. As asas não recebem adesivo.
- **Placa:** só atrás e sem imitar a de um país. Os dois para-choques dianteiros não têm lugar para ela.

## Conferido em 22/12/2026

- 215 testes, tipos e versão final.
- 375 × 812, 812 × 375 e 1280 × 800, sem rolagem lateral.
- 60 quadros por segundo em 875 × 706, na versão de desenvolvimento.

Não conferido: celular de verdade; contraste com ferramenta. A revisão foi minha, sem um segundo revisor.
