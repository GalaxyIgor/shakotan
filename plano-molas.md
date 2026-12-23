# Molas desenhadas: plano

Aprovado em 22/12/2026.

> **Para quem executa:** usar superpowers:executing-plans (nesta sessão, sem subagentes). Commit só quando o Igor pedir.

**Para quê:** onde hoje a caixa de roda é só preto, ver a mola e o amortecedor.

## O que faz

- Mola vermelha em espiral, com amortecedor cinza no meio, nas quatro rodas dos três carros.
- Encurta quando o carro baixa ou arria. Não gira com a roda e não sai com ela.
- Leve brilho próprio, para não sumir no escuro.
- Sem preço, sem item na lista, sem mudança no link.
- A mesma mola com a suspensão a ar D2 (na vida real seria uma bolsa de ar).

## Abordagens

| Caminho | Prós e contras |
|---|---|
| **Desenhada por código (escolhido)** | Uma peça serve aos três carros e encurta com a altura |
| Modelada em programa 3D | Mais detalhe, exige refazer os três modelos |

## Arquitetura

`app/src/car/springs.ts` (novo) cria as quatro peças e, depois de `applyPose`, estica cada uma entre o cubo da roda (preso ao chão) e o topo (preso à carroceria). A posição vem do nó `body` e da cambagem, sem mexer em `apply.ts`. Three.js, `mergeGeometries`, Vitest.

## Restrições

- Medidas em metros. Centro da mola a `INBOARD = 0.14` para dentro do centro da roda de fábrica.
- Comprimento original: `size.radius`, do centro da roda para cima, mais `TOWER = 0.11` até a torre.
- Uma espiral vermelha, um tubo e uma haste cinza por roda; só a espiral encurta, geometria e material compartilhados. Sem projetar sombra.

## Atenção

- Carro arriado: as voltas não se encostam.
- Rodas LB (a de fábrica escondida): a mola fica no mesmo lugar.
- Toque na mola: passa para a peça de trás.
- Trocar de carro e voltar: quatro molas, não oito.
- Modo movimento: treme com a carroceria, não gira.

## Tarefa 1: a peça

**Arquivos:** criar `app/src/car/springs.ts` e `app/src/car/springs.test.ts`.

**Produz:**

```ts
export const INBOARD = 0.14;
export const TOWER = 0.11;
export function buildSprings(nodes: Map<string, Object3D>, size: CarSpec["size"]): {
  parts: Group[]; // nomes spring_fl, spring_fr, spring_rl, spring_rr
  settle: (stance: Stance) => void; // chamar depois de applyPose
};
```

- [x] Testes: quatro molas na posição e no comprimento originais; só a espiral encurta; o pé sobe com a cambagem; não mudam com o offset; topo preso à carroceria torta; voltas separadas com cada carro arriado; toque passa direto.
- [x] Ver os testes falharem, escrever `springs.ts`, ver passarem (`npx vitest run src/car/springs.test.ts`).

## Tarefa 2: ligar no carro

**Arquivo:** `app/src/car/Car.tsx`, em `build3d`: criar as molas depois do `traverse`, `scene.add(...parts)`, e chamar `settle(stance)` em `show` depois de `applyPose`.

Já testado numa cópia: três trechos (import, criação e `settle`). Espera a sessão do modo movimento, que mexe no mesmo arquivo.

- [ ] Ligar.
- [ ] `npm test` e `npm run build`.
- [ ] No navegador: três carros; rodas de fábrica e LB; original, baixo e arriado; troca de carro e volta.
