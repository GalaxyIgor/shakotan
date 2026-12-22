# Plano: segunda parte do kit do 350Z

Escrito em 22/12/2026. Cobre o capô com dutos, o para-choque traseiro com difusor e as rodas SE-6R. A primeira parte (para-lamas, para-choque dianteiro, asa e lâminas laterais) já está pronta.

## Situação de hoje

Quando este plano foi pedido, já existia um rascunho das três peças em `modelos/blender/kit_350z_b.py`. Vi as imagens dele, e cada peça está num ponto diferente:

| Peça | Situação do rascunho |
|---|---|
| Capô | **Não funciona.** Só uma metade da chapa foi criada, porque o contorno lido do capô de fábrica saiu errado |
| Traseira | **Forma geral certa, com defeitos.** Dois rasgos ao lado da placa, marcas das luzes de ré antigas e sobras claras em volta do difusor |
| Rodas | **Quase prontas.** Faltam acertar as emendas dos raios com o miolo e o tamanho da borda polida |

## Regras

- Tudo modelado do zero. As fotos oficiais são vistas só na tela e não entram no projeto.
- As medidas saem das fotos pela comparação com partes conhecidas: o entre-eixos (2,65 m), a placa e as ponteiras. Onde não dá para medir, a peça é marcada como estimativa.
- Nenhuma peça de fábrica é apagada. O kit troca uma pela outra, para o app poder voltar ao original.
- O app não é alterado nesta etapa.

## 1. Capô com dutos

**O que as fotos mostram:** um ressalto no centro que cresce do bico para trás e termina num degrau. Atrás do degrau, o painel é mais baixo e tem duas saídas de ar triangulares. Um vinco de cada lado vai do degrau até o para-brisa.

| Medida | Valor | Origem |
|---|---|---|
| Contorno da peça | igual ao de fábrica | medido no modelo |
| Posição do degrau | 20 cm atrás do eixo dianteiro | foto lateral |
| Meia largura no degrau | 29 cm | estimativa |
| Altura do ressalto | 3 cm | estimativa |
| Rebaixo atrás do degrau | 1,3 cm | estimativa |
| Saídas de ar | cerca de 18 cm de largura por 14 cm de comprimento | estimativa |

**Passos:**
1. Corrigir a leitura do contorno, para a chapa cobrir o capô inteiro e manter o vão de fábrica nas bordas.
2. Tirar os dois vincos do capô de fábrica, que não existem no do kit.
3. Criar o ressalto, o degrau e os vincos laterais.
4. Abrir as saídas de ar, com fundo preto e aletas.
5. Conferir o brilho de cima e de frente, para não haver ondas.

**Peça no arquivo:** `hood_lb`, no lugar de `hood`.

## 2. Para-choque traseiro com difusor

**O que as fotos mostram:** a parte da placa parece a de fábrica. Abaixo dela, um vinco vertical desce da ponta da lanterna até o canto do difusor. Uma aba na cor do carro contorna o difusor preto, que tem duas almofadas com as ponteiras e uma luz vermelha no meio. As luzes de ré de fábrica não aparecem.

| Medida | Valor | Origem |
|---|---|---|
| Alto da abertura do difusor | 40 cm do chão, antes de rebaixar | foto, pela placa e pelas ponteiras |
| Parte de baixo | 20 cm do chão, antes de rebaixar | foto |
| Largura da abertura | cerca de 1 m em cima e 1,4 m embaixo | foto |
| Vinco vertical | a 70 cm do centro | foto, pela lanterna |
| Saliência do vinco e da aba | 1,7 cm e 2,4 cm | estimativa |
| Ponteiras | as de fábrica, no mesmo lugar | medido no modelo |

**Passos:**
1. Fechar os dois rasgos ao lado da placa, na emenda entre a chapa de fábrica e a nova.
2. Alisar o lugar das luzes de ré antigas.
3. Marcar melhor o vinco vertical, que no rascunho quase não aparece.
4. Encaixar as almofadas na abertura e tirar as sobras claras.
5. Conferir o encontro com os para-lamas largos.

**Peça no arquivo:** `bumper_rear_lb`, no lugar de `bumper_rear_stock`. O difusor vem junto, porque a página oficial não lista um difusor traseiro à parte.

## 3. Rodas SE-6R

**O que as fotos mostram:** cinco pares de raios em V, cinco porcas, tampa central lisa, anel preto com parafusos e borda polida, mais funda atrás.

| Medida | Dianteira | Traseira | Origem |
|---|---|---|---|
| Largura | 26,5 cm | 30 cm | escolhida para caber no para-lama |
| Profundidade da borda | 4,5 cm | 7,8 cm | estimativa |
| Diâmetro do pneu | 66,8 cm | 66,8 cm | igual ao de fábrica |
| Parafusos no anel | 30 | 30 | contagem aproximada na foto |

**Passos:**
1. Unir os raios ao miolo sem degrau visível.
2. Afinar a borda polida, que ficou mais larga que na foto.
3. Marcar os recortes em volta das porcas.
4. Conferir se a pinça de freio não atravessa os raios.

**Peças no arquivo:** `wheel_lb_fl`, `wheel_lb_fr`, `wheel_lb_rl` e `wheel_lb_rr`. As duas de cada eixo usam o mesmo desenho, para o arquivo não crescer.

## Ordem do trabalho

1. **Capô**, que é o que está mais longe de pronto.
2. **Traseira e difusor.**
3. **Rodas.**
4. **Carro completo**: montar tudo, medir e gerar as imagens.
5. **Sua avaliação**, antes de qualquer mudança no app.

## Como vou conferir

| Conferência | Aceito se |
|---|---|
| Buracos e rasgos | nenhum visível de perto, em nenhuma das peças |
| Vão do capô | igual ao de fábrica nas bordas |
| Para-lamas sobre a traseira nova | borda a menos de 1 cm da lataria |
| Lanternas e faróis | não cobertos, fora a beirada do farol que o para-lama já cobre hoje |
| Pneu e roda | sem encostar no para-lama nem na caixa de roda, com o carro reto e 65 mm mais baixo |
| Ponteiras | centradas nas aberturas, sem atravessar o difusor |
| Peso do desenho | capô até 10 mil triângulos, traseira até 16 mil, cada roda até 12 mil |

As imagens vão mostrar o carro inteiro de frente, de trás e de lado, e cada peça nova de perto. Vou comparar cada uma com a foto oficial do mesmo ângulo.

## O que fica de fora

- **Rodas esterçadas e outras alturas:** serão testadas quando o carro entrar no app.
- **Frente do Z34:** é vendida à parte e não faz parte deste kit.
- **Capô aberto:** o modelo não tem motor, então o capô não abre.
- **App, preços e link de compartilhamento:** entram numa etapa própria, depois que o app aceitar mais de um carro.

## Resultado, em 22/12/2026

| Conferência | Resultado |
|---|---|
| Para-lamas sobre a traseira nova | borda a 2,4 a 4,5 mm da lataria |
| Lanternas e faróis | lanternas livres; do farol, só a beirada vista de lado (até 6%) |
| Peso do desenho | capô 10,4 mil triângulos (o limite era 10 mil), traseira 12,3 mil, cada roda 10,9 mil |
| Pneu e roda | carro reto: 78 mm de curso; inclinado e com a roda toda para fora: 61 mm atrás |

O capô passou um pouco do limite previsto, mas o carro inteiro ficou em 183 mil triângulos, abaixo dos 200 mil do app.
