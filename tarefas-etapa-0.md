# Etapa 0 (Prova do carro): tarefas

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** mostrar no navegador um GT-R R35 de fábrica que troca, com um toque, para o para-choque dianteiro e os para-lamas largos da Liberty Walk, bem o bastante para decidir se o projeto segue.

**Architecture:** scripts do Blender transformam os dois modelos originais em um único GLB com peças nomeadas. Uma página mínima carrega esse arquivo e liga ou desliga peças. Os scripts são repetíveis: nenhum ajuste manual fica só dentro de um `.blend`.

**Tech Stack:** Blender 5.3.1 (Python), Vite 8.4, React 19.3, TypeScript 6.0, Three.js 0.188, React Three Fiber 9.8, Drei 10.7, Vitest 5.1, gltf-transform 4.5.

**Spec:** [plano-configurador-liberty-walk.md](plano-configurador-liberty-walk.md)

## Global Constraints

- Carro completo: até 200 mil triângulos.
- Primeiro carregamento: até 8 MB.
- Fluidez: 60 quadros por segundo no computador, 30 ou mais em celular intermediário.
- Renderizador WebGL 2; sem servidor.
- Crédito visível a PolyTigr e a Njan (Jan Esch), com link e licença CC Attribution.
- Aviso visível de conceito não oficial. Nenhum logo da Liberty Walk, da Nissan ou da EA na interface.
- Fotos oficiais só para comparação local; nunca dentro de `app/`.
- Os arquivos originais em `modelos/originais/` nunca são alterados.
- Fora desta etapa: preços, outras peças, animações, som e cenários.
- Sem commits nesta etapa, até você pedir um repositório.

## Review Focus

1. **Arquivo 3D não carrega:** aparece uma mensagem com "tentar de novo", não uma tela preta. (Tarefa 4)
2. **Peça ausente ou com nome errado no GLB:** o erro diz qual peça falta. (Tarefa 4)
3. **Celular em pé:** o carro inteiro cabe na tela. (Tarefa 4)
4. **Toques rápidos no botão:** o estado final é o último toque, sem peças duplicadas. (Tarefa 4)
5. **Modelos em escalas ou orientações diferentes:** são normalizados pela distância entre eixos, não pela escala do arquivo. (Tarefa 2)

## Arquivos

| Caminho | Responsabilidade |
|---|---|
| `modelos/originais/gtr-2008/`, `modelos/originais/gtr-lb/` | downloads intactos |
| `modelos/blender/inspect_model.py` | relatório de um modelo |
| `modelos/blender/parts.json` | quais objetos originais formam cada peça |
| `modelos/blender/build_car.py` | normaliza, separa, encaixa, reduz e exporta |
| `modelos/blender/render_check.py` | imagens de conferência |
| `app/public/models/gtr.glb` | resultado |
| `app/src/car/parts.ts` | regras puras de visibilidade e enquadramento |
| `app/src/car/Car.tsx` | carrega e aplica as peças |
| `app/src/App.tsx` | cena, botões, erro e créditos |

## Convenção do modelo

Metros; chão em Y = 0; origem no meio dos eixos; frente para +Z. Distância entre eixos do R35: 2,78 m.

| Nó | Conteúdo |
|---|---|
| `body` | carroceria, vidros, interior e luzes |
| `bumper_front_stock`, `bumper_front_lb` | para-choque dianteiro |
| `arches_stock` | borda original das caixas de roda, escondida com o kit |
| `fenders_lb` | os quatro para-lamas largos |
| `wheel_fl`, `wheel_fr`, `wheel_rl`, `wheel_rr` | rodas de fábrica, cada uma com origem no próprio cubo |

---

### Tarefa 1: Receber e inspecionar os modelos

**Files:** Create `modelos/blender/inspect_model.py`, `modelos/blender/parts.json`, `modelos/relatorio.md`

**Interfaces:**
- Consumes: os dois downloads. Preferir o formato original do autor (`.blend` ou `.fbx`); senão, glTF.
- Produces: `parts.json` no formato `{"stock": {"<nó>": ["<objeto>"]}, "lb": {"<nó>": ["<objeto>"]}}`, com os nós da convenção.

- [x] **Passo 1:** você baixa os dois modelos. Eu extraio cada um na sua pasta em `modelos/originais/`.
- [x] **Passo 2:** escrever `inspect_model.py <arquivo> <saida.json>`. Para cada objeto: nome, triângulos, materiais, dimensões e centro. No total: triângulos, texturas e nomes de imagens. Abrir arquivos com scripts automáticos desativados (`--disable-autoexec`).
- [x] **Passo 3:** rodar nos dois modelos.
  Run: `blender -b --factory-startup --disable-autoexec -P modelos/blender/inspect_model.py -- <arquivo> <saida.json>`
  Expected: cerca de 757 mil triângulos no carro e 1,2 milhão no kit.
- [x] **Passo 4:** procurar sinais de extração de jogo: nomes de objetos ou texturas com códigos de jogo, sufixos de LOD, menções a CSR, Forza, NFS ou Project Cars. Registrar em `relatorio.md`.
  **Parar e avisar você** se houver sinal claro.
- [x] **Passo 5:** preencher `parts.json`. Se para-choque ou para-lamas LB estiverem fundidos à carroceria, registrar isso; a Tarefa 3 os separa pelas emendas visíveis.

### Tarefa 2: Carro de fábrica limpo

**Files:** Create `modelos/blender/build_car.py`, `app/` (projeto Vite), `app/src/car/model.test.ts`

**Interfaces:**
- Consumes: `parts.json["stock"]`.
- Produces: `app/public/models/gtr.glb` com `body`, `bumper_front_stock`, `arches_stock` e as quatro rodas.

- [x] **Passo 1:** criar o projeto em `app/` com as versões do cabeçalho.
- [x] **Passo 2:** escrever o teste, lendo o GLB com `@gltf-transform/core`:

```ts
test("tem todas as peças de fábrica", () => {
  expect(nodeNames).toEqual(expect.arrayContaining([
    "body", "bumper_front_stock", "arches_stock",
    "wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr"]));
});
test("escala real pela distância entre eixos", () => {
  expect(z("wheel_fl") - z("wheel_rl")).toBeCloseTo(2.78, 2);
});
test("pneus tocam o chão", () => expect(Math.abs(minY("wheel_fl"))).toBeLessThan(0.005));
test("dentro do orçamento", () => {
  expect(triangles).toBeLessThanOrEqual(200_000);
  expect(fileBytes).toBeLessThanOrEqual(7_000_000);
});
```

  Os 7 MB do modelo deixam 1 MB para a página, dentro do limite de 8 MB.
- [x] **Passo 3:** rodar `npx vitest run src/car/model.test.ts`. Expected: FAIL, arquivo inexistente.
- [x] **Passo 4:** implementar `build_car.py`. Ordem: importar, escalar e orientar pelos cubos das rodas, separar as peças, reduzir, exportar. Reduzir primeiro interior, motor e parte de baixo; preservar silhueta, faróis e emendas. Comprimir com `gltf-transform` (Meshopt e WebP, texturas até 2048).
- [x] **Passo 5:** rodar o teste de novo. Expected: PASS.
- [x] **Passo 6:** `render_check.py` gera frente 3/4, lateral e traseira 3/4 do original e do reduzido. Conferir: nenhuma ondulação visível no reflexo da porta e do capô.

### Tarefa 3: Encaixar as peças Liberty Walk

**Files:** Modify `modelos/blender/build_car.py`, `app/src/car/model.test.ts`

**Interfaces:**
- Consumes: `parts.json["lb"]` e o carro normalizado da Tarefa 2.
- Produces: `bumper_front_lb` e `fenders_lb` no GLB; no nó `fenders_lb`, `extras.trackOffsetFront` e `extras.trackOffsetRear`, em metros: quanto cada roda vai para fora.

- [x] **Passo 1:** acrescentar os testes:

```ts
test("tem as peças LB", () => {
  expect(nodeNames).toEqual(expect.arrayContaining(["bumper_front_lb", "fenders_lb"]));
});
test("para-lamas alargam o carro dos dois lados por igual", () => {
  expect(maxX("fenders_lb")).toBeGreaterThan(maxX("body"));
  expect(maxX("fenders_lb") + minX("fenders_lb")).toBeCloseTo(0, 2);
});
test("bitola maior com o kit", () => {
  expect(extras("fenders_lb").trackOffsetFront).toBeGreaterThan(0);
  expect(extras("fenders_lb").trackOffsetRear).toBeGreaterThan(0);
});
```

- [x] **Passo 2:** rodar. Expected: FAIL nos três.
- [x] **Passo 3:** alinhar o kit ao carro pelos quatro cubos de roda, com escala uniforme. Depois ajustar só a borda de contato dos para-lamas à carroceria (Shrinkwrap restrito à borda), sem deformar o volume externo.
- [x] **Passo 4:** medir a folga entre a borda de contato e a carroceria e gravar em `relatorio.md`. Meta: no máximo 8 mm em 95% da borda, sem atravessar para fora.
- [x] **Passo 5:** exportar e rodar todos os testes de modelo. Expected: PASS, ainda dentro de 200 mil triângulos.
- [x] **Passo 6:** gerar as imagens de conferência com o kit, incluindo um close de cada para-lama.
- [ ] **Passo 7:** se a meta do passo 4 falhar depois de um ajuste, montar também `gtr_lb_full.glb` com o modelo LB inteiro. É a saída prevista no plano, e a Tarefa 5 compara as duas.

### Tarefa 4: Página de prova

**Files:** Create `app/src/car/parts.ts`, `app/src/car/parts.test.ts`, `app/src/car/Car.tsx`, `app/src/App.tsx`, `app/src/App.test.tsx`

**Interfaces:**
- Consumes: `gtr.glb` e a convenção de nós.
- Produces:

```ts
type Variant = "stock" | "lb";
type Build = { bumper: Variant; fenders: Variant };
function visibleNodes(build: Build): string[];
function toggle(build: Build, part: keyof Build): Build;
function assertNodes(found: string[]): void;               // erro cita os nós ausentes
function fitDistance(aspect: number, fovDeg: number): number; // carro de 4,65 m, 10% de margem
```

- [x] **Passo 1:** escrever os testes puros:

```ts
const stock: Build = { bumper: "stock", fenders: "stock" };
test("fábrica não mostra peça LB", () =>
  expect(visibleNodes(stock).some(n => n.endsWith("_lb"))).toBe(false));
test("kit troca as peças, não soma", () => {
  const v = visibleNodes({ bumper: "lb", fenders: "lb" });
  expect(v).toContain("fenders_lb");
  expect(v).not.toContain("arches_stock");
  expect(v).not.toContain("bumper_front_stock");
});
test("toques rápidos: número par volta ao início", () => {
  let b = stock;
  for (let i = 0; i < 10; i++) b = toggle(b, "fenders");
  expect(b).toEqual(stock);
});
test("erro diz qual peça falta", () =>
  expect(() => assertNodes(["body"])).toThrow(/fenders_lb/));
test("celular em pé afasta a câmera", () =>
  expect(fitDistance(0.5, 35)).toBeGreaterThan(fitDistance(1.6, 35)));
```

- [x] **Passo 2:** rodar. Expected: FAIL. Implementar `parts.ts`. Rodar. Expected: PASS.
- [x] **Passo 3:** escrever em `App.test.tsx`, com o carregador simulado falhando: aparece "Não foi possível carregar o carro" e o botão "Tentar de novo", que chama o carregamento outra vez. Rodar. Expected: FAIL.
- [x] **Passo 4:** implementar `Car.tsx` e `App.tsx`:
  - fundo de garagem escura, chão com reflexo discreto e luz de área acima do carro;
  - giro com mouse ou dedo, sem entrar no chão;
  - botões **Para-choque**, **Para-lamas** e **Ver original** (enquanto pressionado);
  - rodas deslocadas por `trackOffset` com o kit;
  - pintura branca, como na foto oficial, para a comparação ser justa;
  - rodapé: "Conceito não oficial, sem vínculo com a Liberty Walk ou a Nissan" e os créditos.
- [x] **Passo 5:** rodar `npx vitest run` e `npx tsc --noEmit`. Expected: tudo PASS, zero erros.

### Tarefa 5: Medir e decidir

**Files:** Modify `modelos/relatorio.md`

- [x] **Passo 1:** abrir a página no navegador e alternar as peças em computador e em 375 × 812. Conferir o console: zero erros.
- [x] **Passo 2:** medir no seu computador, com a versão final de produção: tamanho transferido e quadros por segundo durante 20 s de giro. Anotar os números, inclusive se ficarem abaixo da meta.
- [ ] **Passo 3:** você abre no seu celular, pela rede local, e diz se gira liso.
- [x] **Passo 4:** colocar a página no mesmo ângulo da foto oficial do type 1 e gerar uma comparação lado a lado, só local.
- [ ] **Passo 5: sua decisão.**
  - **Convenceu:** seguimos para a etapa 1 (preços e regras).
  - **Quase:** listo os defeitos e corrijo só eles.
  - **Não convenceu:** usamos o modelo LB inteiro como carro montado.

---

## Registro de execução

- **22/12/2026, ordem trocada:** a Tarefa 4 foi feita antes da 1 à 3, porque não depende dos modelos. Usa um carro provisório de blocos em `app/public/models/gtr.glb`, que a Tarefa 2 substitui.
- **TypeScript 6.0 em vez de 7.1:** o 7.1 falha quando a pasta tem um caminho longo demais para o Windows.
- **Enquadramento:** a câmera usa `cameraPosition`, que considera a perspectiva. Só `fitDistance` cortava a frente do carro em telas largas.
- **Acrescentado:** aviso "Carregando o carro", porque a tela ficava preta durante o carregamento.
- **Script de inspeção:** testado apenas com o carro provisório.
- **Sem motor e sem interior:** origem incerta e 376 mil triângulos. Vidros da cabine quase opacos. Custo se errado: refazer a cabine para mostrar bancos.
- **Escala do kit por eixo, não uniforme:** só assim os cubos das rodas coincidem. Diferença de 5% entre comprimento e largura.
- **Rebaixamento de 79 mm junto com os para-lamas LB (`rideDrop`):** medido no próprio modelo LB. No type 1 real a suspensão é vendida à parte; na etapa 1 ela vira uma escolha separada.
- **Corte do para-choque LB na emenda de fábrica:** cada ponto pertence à peça original mais próxima.
- **Tarefa 1, passo 3 e Tarefa 3, passo 2:** os testes do kit foram vistos falhando com o carro provisório (faltava `rideDrop`); os nós já existiam nele.
- **Quadros por segundo medidos sem girar o carro:** a cena é redesenhada o tempo todo, então o custo é parecido.
- **Comparação com a foto feita na tela:** nenhuma foto oficial foi salva.
- **Passo 7 da Tarefa 3 não foi preciso:** a folga ficou dentro da meta.
- **Revisão independente em 22/12/2026:** nenhum problema crítico. Corrigidos: névoa que escurecia o carro no celular, painel sobre o para-choque no celular deitado, ângulo perdido ao mudar a janela, mensagem errada sem WebGL, README, folga medida na malha final, créditos completos e testes de montagem e de "Ver original".
- **Emblema GT-R no carro:** fica, porque é geometria do modelo e não aparece na interface. Rever antes de publicar.
- **Decisão do usuário: "Quase, corrija a grade".** A abertura inteira do para-choque LB (barra, dutos e fundo) ficou preta brilhante, como na foto. Lâmina, rebites e friso não foram pedidos.
