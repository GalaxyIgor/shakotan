# Página de seleção de carros: plano

Aprovado em 22/12/2026.

**Para quê:** a escolha do carro passa a ser o começo da visita. Antes o site abria no GT-R e a troca ficava numa lista só de texto, escondida no nome do carro.

## O que faz

- Abre quando o endereço não tem montagem. Um link compartilhado continua indo direto ao carro.
- Três faixas pretas inclinadas: número de corrida, foto do carro original, nome, chassi e preço do kit.
- A faixa sob o mouse ou o teclado cresce. Um clique entra no configurador com aquele carro.
- O nome do carro, no topo do configurador, traz de volta a esta página. O número do carro atual fica vermelho, e quem já tem montagem na visita mostra o valor dela.
- **Voltar** e Esc retornam ao configurador sem trocar nada.
- No celular em pé, as faixas ficam empilhadas e as três cabem na tela.
- O modelo 3D só começa a baixar depois da escolha.
- A primeira escolha não é um passo do desfazer: não há carro anterior para voltar.

## Abordagens

| Imagem | Prós e contras |
|---|---|
| **Foto recortada do modelo 3D (escolhida)** | Uns 46 KB por carro, aparece na hora |
| Os três carros em 3D ao vivo | Mais vivo, mas são uns 12 MB antes de escolher |

| Onde | Prós e contras |
|---|---|
| **Página por cima do configurador (escolhida)** | A cena fica montada e parada, então voltar é imediato |
| Endereço próprio para a página | Exigiria mudar os links, que hoje são só a montagem |

## Arquivos

- `app/src/ui/choosing.ts`: `useChoosing` (`open`, `entered`, `show()`, `close()`).
- `app/src/ui/Choose.tsx` e `choose.css`: a página.
- `app/src/ui/Credits.tsx`: créditos dos modelos, também usados no painel.
- `app/src/build/store.ts`: `start(car)` e `lastBuild(car, estado)`.
- `app/src/ui/Cars.tsx`: o nome abre a página; a lista sai.
- `app/src/App.tsx`, `app/src/car/Scene.tsx`: configurador inerte e cena parada enquanto a página está aberta.
- `app/public/covers/`, `app/scripts/covers.mjs`, `modelos/blender/render_thumbs.py` (`capa`): as fotos.

## Tarefas

- [x] Fotos dos três carros
- [x] Testes e página
- [x] Conferir no navegador: computador, celular em pé e deitado, teclado
- [x] Todos os testes e build (falta só a foto "Original" do kit do GT-R, de outra tarefa)
