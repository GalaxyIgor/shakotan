# Nissan 350Z (Z33): tarefas

**Estado em 22/12/2026: kit completo e carro no app, com preços, link, miniaturas e testes.**

- [x] Escolher o modelo e copiar para `modelos/originais/350z-fabrica`
- [x] Separar as peças, acertar a medida e reduzir a malha (`modelos/blender/build_350z.py`)
- [x] Kit, primeira parte: para-lamas largos, para-choque dianteiro com lâmina, asa e lâminas laterais (`modelos/blender/kit_350z.py`)
- [x] Detalhar o carro de fábrica (`modelos/blender/details_350z.py`, chamado pelo `build_350z.py`) e juntar com o kit (`modelos/intermediarios/350z/350z-kit.blend`)
- [x] Kit, segunda parte: capô com dutos, para-choque traseiro com difusor, rodas SE-6R (`modelos/blender/kit_350z_b.py`). Plano em [plano-350z-kit.md](plano-350z-kit.md)
- [x] Colocar no app (`modelos/blender/export_350z.py`, `app/src/cars/z33.ts`)
- [ ] Kit sem para-lamas largos (US$ 3.910) e frente do Z34 (US$ 2.630): não modelados, não aparecem no app

## Modelo

[Nissan 350Z, de barking_dogo](https://sketchfab.com/3d-models/nissan-350z-17ca0ac209fd4823878a013c0dff82bf), CC BY 4.0. O crédito precisa aparecer na página.

Nenhum sinal de extração de jogo: peças com nomes padrão do Blender, malha montada sobre moldes (`ShrinkwrapBody`) e materiais próprios. O autor não declara a origem, só diz que o modelo é livre para uso.

O texto da placa ("Barking Dogo") foi retirado, porque o app tem placa própria.

## Refazer

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup --disable-autoexec -P modelos/blender/build_350z.py -- modelos/originais/350z-fabrica/nissan_350z.glb modelos/intermediarios/350z/350z-bruto.glb modelos/intermediarios/350z/relatorio.json
```

Depois, dentro de `app`:

```powershell
node scripts/compress.mjs ../modelos/intermediarios/350z/350z-bruto.glb ../modelos/intermediarios/350z/350z.glb
```

## Limites do modelo

- Não tem motor: o capô é uma peça separada para a troca, mas não deve abrir.
- As portas e os vidros abrem no app. O `export_350z.py` cria o verso escuro da lataria que se vê pela porta aberta.
- A tampa traseira forma uma peça só com as colunas do teto. Não abre.
- O reflexo na tampa traseira é um pouco ondulado. Já vem do modelo original (conferido com a malha inteira).

## Kit LB-WORKS Z33, em US$

Lido em 22/12/2026 na [página oficial](https://libertywalk.co.jp/bodykit/lb-works-nissan-z33/).

| Peça | Preço |
|---|---|
| Kit completo com para-lamas largos | 5.860 |
| Kit completo sem para-lamas largos | 3.910 |
| Para-choque dianteiro | 740 |
| Para-lamas dianteiros | 810 |
| Capô com dutos | 1.080 |
| Para-choque traseiro | 740 |
| Asa | 540 |
| Difusor dianteiro | 605 |
| Difusor lateral | 702 |
| Frente do Z34 | 2.630 |
| Rodas SE-6R | 11.600 |

A página não lista suspensão. O app usa o valor da suspensão do Skyline (US$ 4.800) e avisa que é estimado.

## Como o kit foi feito

Do zero, pelas fotos oficiais vistas só na tela. As alturas e posições laterais foram medidas nelas pelo entre-eixos. Larguras e profundidades são estimativas, porque não há medida publicada.

- Os para-lamas largos foram feitos para encostar no para-choque Liberty Walk. Com o de fábrica pode sobrar fresta na frente, então o app vende os dois juntos.
- Com os para-lamas, o app esconde o nó `arches_stock` (borda de fábrica das caixas de roda). O kit foi desenhado para o carro 65 mm mais baixo; o app abre em 50 mm e vai até 67 mm na frente e 61 mm atrás.
- A frente segue a versão com farol de Z33. A maioria das fotos do carro preto e vermelho usa a frente do Z34, vendida à parte.

Para remontar o kit sobre o carro:

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup --disable-autoexec -P modelos/blender/kit_350z.py -- modelos/intermediarios/350z/350z-bruto.blend modelos/intermediarios/350z/350z-kit.blend
```

O caminho completo, até o app, está em [modelos/README.md](modelos/README.md).
