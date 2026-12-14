# PROJECT_STATUS.md

## Implementado
- Repositório canônico `ediinst/Rancho-3d`.
- Mundo rural aberto, personagem anatômico, armazém físico e poço.
- Economia, inventário, compras, vendas e estoque.
- Planejador autônomo local, necessidades, agricultura, colheita e construção inicial.
- Memória/cognição local e diálogo opcional.
- Câmera inicial foca o personagem; o objeto é explicitamente mantido visível e sua presença na cena é verificada.
- Painel de diálogo recolhido por padrão.
- HUD minimalista com navegação por SVG, tema verde neutro e safe areas.
- Ícone SVG e manifesto web.
- Three.js 0.170.0 e OrbitControls vendorizados localmente, com licença incluída.
- Import map local, sem CDN para o motor 3D.

## Validação
- Suíte `node tests/run-tests.mjs` aprovada no GitHub Actions.
- Workflow de empacotamento instalou Three.js, copiou o build e OrbitControls para `vendor/three/` e registrou os arquivos no branch `main`.
- Renderização WebGL visual em navegador e teste físico em iPhone/Safari ainda não foram confirmados nesta execução.

## Limitações
- Pathfinding completo, hidrologia física, deformação volumétrica do terreno e alvenaria estrutural real ainda não estão implementados.
- Testes em dispositivo real e avaliação de FPS/memória permanecem pendentes.
