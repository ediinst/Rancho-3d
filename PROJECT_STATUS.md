# PROJECT_STATUS.md

## Implementado
- Repositório canônico `ediinst/Rancho-3d`.
- Mundo rural aberto, personagem anatômico, armazém físico e poço.
- Economia, inventário, compras, vendas e estoque.
- Planejador autônomo local, necessidades, agricultura, colheita e construção inicial.
- Memória/cognição local e diálogo opcional.
- Câmera inicial agora foca o personagem; o objeto é explicitamente mantido visível e sua presença na cena é verificada.
- Painel de diálogo recolhido por padrão.
- HUD minimalista com navegação por SVG, tema verde neutro e safe areas.
- Ícone SVG e manifesto web.
- Three.js importado via jsDelivr, com tratamento explícito para falha de carregamento de módulo.

## Validação
- Suíte `node tests/run-tests.mjs` aprovada na execução local da base de simulação.
- O navegador desta execução não conseguiu resolver o CDN externo; por isso, a renderização WebGL visual não foi confirmada aqui.
- Teste físico em iPhone/Safari permanece pendente.

## Limitações
- Three.js não está incorporado localmente; a primeira inicialização depende de jsDelivr.
- Pathfinding completo, hidrologia física, deformação volumétrica do terreno e alvenaria estrutural real ainda não estão implementados.
