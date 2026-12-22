# Nissan Skyline R34: tarefas

**Estado em 22/12/2026: o R34 está no app.** O plano, com a conferência item a item, está em [plano-r34.md](plano-r34.md).

**Decisão do usuário:** modelar o kit do zero sobre o R34 de fábrica, com as fotos só como referência na tela.

- [x] Copiar os dois arquivos para `modelos/originais/r34-fabrica` e `r34-lb` (cópias idênticas aos downloads)
- [x] Examinar a origem e decidir de onde vem o kit
- [x] Separar o carro de fábrica em peças com nomes fixos
- [x] Modelar o kit: para-choques, para-lamas, saias, relevos do capô, difusor, escape e asa
- [x] Medir curso das rodas, triângulos e tamanho do arquivo (números em [relatorio.md](modelos/relatorio.md))
- [x] **Aprovar as imagens**: [original](rascunhos/r34-modelo/original.jpg) e [com kit](rascunhos/r34-modelo/kit.jpg)
- [x] App para mais de um carro: catálogo, limites, link, luzes e vistas por carro. Os créditos dos três autores aparecem juntos no rodapé
- [x] Escolha de carro na tela; miniaturas do R34
- [x] Testes novos do R34 e os que já existiam: 287 no total; `npm run build`
- [x] Conferência na tela, computador e celular, com o GT-R sem mudança

## Pendências

- O número 35 está escrito na garagem e nos boxes da pista, e continua lá com o R34.
- No celular deitado, "Luz de trás" cobre o começo de "Desfazer". Acontece nos dois carros e já existia.
- No computador, um total de cinco dígitos encosta na borda inclinada do topo. Também acontece nos dois carros.
- O link do R34 usa `r34` para o carro e `ek`, `ew` e `ea` para kit, rodas e suspensão. Esses códigos não podem mudar nem ser reaproveitados.

## Para incluir outro carro

1. Gerar o modelo em `app/public/models/`, com os nós separados por peça, e as miniaturas em `app/public/thumbs/<carro>/`.
2. Criar `app/src/cars/<carro>.ts` a partir de `r34.ts`. Os campos estão explicados em `types.ts`. O carro precisa de um código de link próprio, e as peças também.
3. Acrescentar o identificador em `CarId` (`types.ts`) e o carro na lista de `index.ts`.
4. Copiar `app/src/car/r34.test.ts` para medir o modelo novo. `cars.test.ts` já acusa código de link repetido.
5. Acrescentar o autor do modelo no rodapé.

**Sobre o modelo:** com o kit, `hood_lb` soma-se a `hood`; faróis e lanternas são os mesmos nos dois casos. Os demais pares `_stock` e `_lb` se trocam. Portas, capô e tampa não abrem: não há interior nem motor. Tabelas de curso em `modelos/intermediarios/r34-curso.json`.

## Modelo com kit (DRIVER-FIRE): não usado

**O desenho já tinha sido publicado por outra pessoa.** Veja [comparacao.jpg](rascunhos/r34-origem/comparacao.jpg).

- O arquivo saiu do Tinkercad: o nó principal se chama `tinker.obj.cleaner.materialmerger.gles`.
- [ivan123.nola](https://sketchfab.com/3d-models/liberty-walk-skyline-gtr-er34-5fa5477560734fec9078e9525a9d7286) publicou o mesmo desenho em 07/10/2024 e escreveu que o achou no Tinkercad. O do DRIVER-FIRE é de 27/01/2026. Coincidem para-lamas, faixas, capô, asa, aba e o logotipo cortado; mudam rodas, vidros, motor e detalhes.
- O DRIVER-FIRE não cita outro autor nesta página. Em outro carro, um R32, ele agradece a quem fez o kit no Tinkercad.
- Na tampa há dois remendos retangulares, no lugar dos pés de uma asa retirada: a carroceria era um R34 comum, modificado depois.
- Autor original e licença: não encontrados. Um [kit parecido no Tinkercad](https://www.tinkercad.com/things/eVbrAqGv6eC-liberty-walk-silhouette-gtr-r34), que não é o mesmo, usa CC BY-SA 3.0 e parte de uma carroceria repassada entre contas desde pelo menos 2019.
- Extração de jogo: nenhum sinal nos nomes. A origem da carroceria de base continua desconhecida.

A comparação foi visual. A malha do outro modelo não foi baixada, porque exige login.

## Modelo de fábrica (Pooya_dh): sem sinal de jogo

Feito no Blender, com nomes de peça próprios do autor e texturas genéricas. Exceção: um objeto de 542 triângulos chamado `Toyota Supra 1997 / Chassis_G`, vindo de outro modelo. Deve ser descartado na montagem.

## Preços e encaixe

Lidos de novo em 22/12/2026 na [página oficial](https://libertywalk.co.jp/bodykit/lb-er34-super-silhouette-skyline/), sem mudança: kit 26.730, rodas 10.700, suspensão 4.800, total 42.230.

**Se o kit serve no GT-R (BNR34) não foi confirmado.** A página oficial só o chama de ER34; os códigos para BNR34 são da suspensão. Fontes de fora divergem: lojas anunciam uma versão para o GT-R, e um guia diz que é só para o ER34. A ficha do carro avisa.

## Cuidado que foi tomado

Em 22/12/2026, às 18:09, duas outras sessões editavam esta pasta: "Faróis e bugs do vidro" e "Ambientes com shaders especializados". Tinham mudado `Scene.tsx`, `lamps.ts`, `App.test.tsx`, `build_car.py`, `gtr.glb` e os cenários. A separação por carro só começou depois que as duas pararam, com o código relido. A cópia de antes está em `rascunhos/bak/antes-r34-app/`.
