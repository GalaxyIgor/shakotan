# Modos de desempenho: plano

Aprovado em 22/12/2026.

**Para quê:** o carro rodar liso em celular ou computador fraco, sem tirar o visual completo de quem aguenta.

## O que faz

- **Entrada:** botão de engrenagem na faixa do topo abre **Configurações**.
- **Escolha:** Automático (padrão, como hoje), Qualidade ou Leve.
- **Memória:** fica no aparelho (`shakotan.desempenho`), fora do link da montagem.
- **Troca:** vale na hora, sem recarregar, inclusive no modo descanso.

| | Automático | Qualidade | Leve |
|---|---|---|---|
| Nitidez | ajusta sozinha | máxima, fixa | 1 ponto por pixel, fixa |
| Reflexo no chão | sim | sim | não |
| Bordas suavizadas | sim | sim | não |
| Sombra do carro | 2048 | 2048 | 1024 |
| Chuva em Tokyo | 1500 gotas | 1500 gotas | 500 gotas |

## Abordagens

| Caminho | Prós e contras |
|---|---|
| **Três modos prontos (escolhido)** | Uma escolha só, sem exigir que se entenda de gráficos |
| Uma chave para cada efeito | Mais controle, tela maior e mais difícil |
| Só melhorar o automático | Sem tela nova, mas não dá a escolha pedida |

Fora: limitar quadros por segundo, chaves por efeito, detectar o aparelho.

## Tarefas

- [x] Modos e memória: `app/src/car/quality.ts`, com testes
- [x] Tela: `app/src/ui/Settings.tsx` e o botão na faixa do topo, com testes em `App.test.tsx`
- [x] Cena: nitidez, reflexo, sombra, bordas e chuva seguem o modo
- [x] Conferir no navegador: três modos nos quatro cenários, computador e celular

## Conferido em 22/12/2026

- 367 testes, tipos e versão final.
- Três modos nos quatro cenários, a 1280 × 720. Chamadas de desenho por quadro, Automático e Leve: Garagem 252 e 162; Evento JDM 304 e 188; Tokyo 407 e 240; Pista 176 nos dois (não tem reflexo).
- Engrenagem: na faixa no computador; sobre a cena em 320 × 640, 375 × 812 e 667 × 375.
- Correção junto: o carro sumia ao trocar de carro e voltar (`app/src/car/Car.tsx`).

Não conferido: ganho de quadros por segundo (o painel de teste ficou travado em 30) e celular de verdade.
