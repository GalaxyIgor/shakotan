# Skyline R34 no configurador: plano

Escrito em 22/12/2026, com boa parte do trabalho já feita. Por isso o plano separa o que está pronto do que falta.

**Objetivo:** escolher entre o GT-R R35 e o Skyline R34 no app, montar o R34 (original ou com kit) e abrir a mesma montagem pelo link. Nada muda para quem usa o GT-R.

**Onde está:** o R34 já funciona no app. Em 22/12/2026 passaram 287 testes e o build. A conferência na tela, os documentos e as imagens também foram concluídos no mesmo dia.

## O que já está pronto

| Parte | Como ficou |
|---|---|
| Modelo 3D | Carro de fábrica de Pooya_dh e kit modelado do zero. Imagens aprovadas por você |
| Dados por carro | Cada carro tem seu arquivo em `app/src/cars/`: peças, preços, limites, câmeras e luzes |
| Escolha do carro | O nome do carro, no topo, abre a lista. O app só carrega o modelo do carro escolhido |
| Link | O do R34 começa com `1.r34`. Os links do GT-R continuam iguais |
| Preços | Kit 26.730, rodas 10.700, suspensão 4.800. Total de US$ 42.230 |
| Aviso | A ficha diz que não foi confirmado se o kit serve no GT-R R34 (BNR34) |
| Testes | Catálogo, total, link, troca de carro, modelo e folga das rodas do R34 |

Depois da sua aprovação, mudei três coisas no modelo: os limpadores seguem a borda do para-brisa, as rodas LB ficam dentro do para-lama quando o carro está sem o kit, e os faróis ganharam um fundo que acende.

## O que faltava, já concluído

### 1. Conferir na tela

Computador (1280×800):

- [x] R34 com kit: frente, lado, traseira, adesivos, placa e total
- [x] Faróis acesos, depois do último ajuste de brilho
- [x] R34 original e o botão "Ver original"
- [x] Rodas de fábrica e rodas LB, com e sem kit
- [x] Stance: cambagem até 6° sem kit e 8° com kit, arriar e encher o ar
- [x] Os quatro cenários com o R34
- [x] Lista com o aviso e o link da página oficial
- [x] GT-R original e com kit completo, comparado com antes
- [x] Console sem erros

Celular (375×812 em pé e 812×375 deitado):

- [x] Em pé: topo, lista de carros, troca, desfazer e ficha
- [x] Em pé: carro pintado, com a animação terminada
- [x] Deitado: os dois carros

Pontos investigados:

1. **Pintura no celular:** era a animação no meio. Terminada, o carro fica todo pintado.
2. **Anel azul no escape:** é a ponta de titânio, com a mesma peça e cor usadas no GT-R. Não é defeito.
3. **Total no topo:** encosta na borda também no GT-R. Já existia, ficou nas pendências.
4. **Número 35 nos cenários:** está na garagem e nos boxes da pista. Ficou nas pendências.
5. **"Desfazer" cortado no celular deitado:** acontece nos dois carros e já existia. Ficou nas pendências.

### 2. Repetir testes e build

- [x] Todos os testes, com os 215 originais incluídos
- [x] Verificação de tipos e `npm run build`

Feito depois da última mudança no código: 287 testes passaram, sem erro de tipos nem de build.

### 3. Atualizar os documentos

- [x] `modelos/README.md`: como refazer as miniaturas do R34
- [x] `modelos/relatorio.md`: medidas novas, limite de cambagem, triângulos, ajustes no modelo e defeitos conhecidos
- [x] `tarefas-r34.md`: tarefas concluídas e como incluir outro carro
- [x] Pasta de notas das sessões: resumo para quem está preparando o 350Z

### 4. Mostrar o resultado

- [x] Imagens do R34 original e com kit, tiradas do app: [original](rascunhos/r34-modelo/app-original.jpg) e [com kit](rascunhos/r34-modelo/app-kit.jpg)
- [x] Lista do que não ficou bom ou não foi conferido

## Regras que continuam valendo

- Nenhum código de link existente muda ou é reaproveitado.
- O modelo com kit do DRIVER-FIRE não é usado nem medido. Fotos da Liberty Walk não entram no projeto.
- Créditos, licença e aviso de conceito não oficial continuam visíveis na página.
- Os arquivos em `modelos/originais/` não mudam. A cópia de segurança do app está em `rascunhos/bak/antes-r34-app/`.
- O R34 não ganha nada feito só para o 350Z ou o 280Z.

## Limites conhecidos

- As proporções do kit foram estimadas por fotos.
- As rodas LB são as do GT-R, reduzidas. O aro certo para o R34 não foi confirmado.
- Portas, capô e tampa do R34 não abrem: o modelo não tem interior nem motor.
- A folga das rodas foi medida com elas retas, não viradas.

## Pronto quando

1. Todos os itens acima estiverem marcados, ou explicados como pendência.
2. Os testes e o build passarem no código final.
3. O GT-R estiver igual ao que era antes.
4. Você tiver visto as imagens finais.
