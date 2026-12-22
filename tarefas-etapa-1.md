# Etapa 1 (Regras): tarefas

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** escolher qualquer peça do GT-R type 1, ver o total certo na hora e reabrir a mesma montagem por um link.

**Architecture:** `catalog` são dados; `build` são funções puras sobre esses dados; um store Zustand guarda a montagem e o histórico. Nada disso conhece 3D. O carro recebe só um resumo do que mostrar.

**Tech Stack:** o da etapa 0, mais Zustand 5.1.

**Spec:** [plano-configurador-liberty-walk.md](plano-configurador-liberty-walk.md), seções 2, 4 e 6.

## Global Constraints

- Preços em dólares inteiros, lidos na página oficial e com a data visível.
- `catalog` e `build` não importam React nem Three.js.
- Uma opção por posição. Só a asa ver.2 tem escolha de material.
- As asas mostram "somente competição, não para vias públicas".
- O preço dos para-lamas aparece como estimado quando o kit não está completo.
- Nada é enviado a ninguém. O aviso de não oficial e os créditos continuam visíveis.
- Fora desta etapa: peças 3D novas, animação, som, stance livre, pintura e o desenho final da interface.

## Review Focus

1. **Link com lixo no fim** (ponto, parêntese, espaço): abre a montagem certa, sem aviso falso.
2. **Link com peça desconhecida ou versão mais nova:** abre o que reconhece e diz o que ficou de fora.
3. **Link com duas asas:** vale uma só, e a outra é avisada.
4. **Copiar bloqueado pelo navegador:** o link aparece para copiar à mão.
5. **Escolher de novo a mesma opção:** não cria um passo no desfazer.

## Tarefas

### Tarefa 1: Catálogo e total

**Files:** Create `app/src/build/catalog.ts`, `app/src/build/build.ts`, `app/src/build/build.test.ts`

**Interfaces:**

```ts
type SlotId = "bumper" | "diffuser" | "wing" | "fenders" | "headlights" | "taillights" | "wheels" | "suspension" | "exhaust";
type Option = { id: string; code: string; label: string; material?: string; price: number; raceOnly?: true };
type Build = Partial<Record<SlotId, string>>;            // ausente = original
function choose(build: Build, slot: SlotId, option: string | null): Build;
function total(build: Build): number;
function summary(build: Build): Line[];                  // slot, label, material, price, estimated, raceOnly
function kitComplete(build: Build): boolean;
const PRESETS: { kit1: Build; kit2: Build; kit2c: Build };
```

- [x] Testes: os cinco totais da seção 4; trocar asa substitui; opção inválida é recusada; estimado só sem kit completo; códigos únicos. Ver falhar, implementar, ver passar.

### Tarefa 2: Link

**Files:** Create `app/src/build/link.ts`, `app/src/build/link.test.ts`

**Interfaces:** `encode(build): string` devolve `1.fb.w2`; `decode(hash): { build: Build; dropped: string[]; newer: boolean }`.

- [x] Testes: ida e volta de todas as combinações; os casos 1 a 3 do Review Focus. Ver falhar, implementar, ver passar.

### Tarefa 3: Montagem viva

**Files:** Create `app/src/build/store.ts`, `app/src/build/store.test.ts`

- [x] Testes: desfazer volta um passo; caso 5; o endereço acompanha a montagem; abrir outro link na mesma aba troca o carro. Ver falhar, implementar, ver passar.

### Tarefa 4: Página da etapa

**Files:** Modify `app/src/App.tsx`, `app/src/style.css`, `app/src/car/*`; Create `app/src/ui/Panel.tsx`

- [x] O carro mostra para-choque, para-lamas e suspensão. As outras peças entram no total e dizem que a versão 3D chega na etapa 2.
- [x] A suspensão, e não mais os para-lamas, abaixa o carro.
- [x] Total sempre visível, atalhos de kit, desfazer, copiar link e "Ver original".
- [x] Testes de interface, incluindo o caso 4. Ver falhar, implementar, ver passar.
- [x] Conferir no navegador em computador e 375 × 812.

## Registro de execução

- **Preços relidos em 22/12/2026:** iguais aos da seção 4. Na lista avulsa, a asa ver.2 aparece sem a marca ※; no kit, aparece com ela. O aviso vale para as duas.
- **Pintura, adesivos, placa e cor de roda não mudam o total:** a regra só pode ser testada na etapa 3, quando essas escolhas existirem.
- **Suspensão obrigatória ao baixar o carro:** a escolha existe agora; o aviso automático depende dos controles de altura da etapa 3.
- **Só escolhas mudam o endereço.** Abrir um link não o reescreve, para não apagar peças que esta versão não conhece. A primeira escolha grava só o que foi reconhecido.
- **Painel separado do carro.** Com nove posições, o painel não cabia mais sobre a cena. No celular em pé fica embaixo; no computador e no celular deitado, ao lado. É um desenho provisório até a etapa 2.
- **Altura do carro.** Antes, os para-lamas também abaixavam o carro. Agora só a suspensão abaixa, porque ela é um item pago à parte.
- **Peças sem versão 3D** (difusor, asa, faróis, lanternas, rodas, escape) avisam que ainda não aparecem no carro.
- **Revisão:** feita por quem construiu, sem um segundo revisor. Achou e corrigiu quatro pontos: aviso escondido pela rolagem, aviso longo demais, leitura de "Link copiado" e título da aba.
- **Resultado:** 100 testes passando, incluindo os cinco totais, os onze preços e as 1.024 combinações do link. Página pronta em 1,2 s e 60 quadros por segundo neste computador, em 375 × 812. Celular real ainda não testado.
