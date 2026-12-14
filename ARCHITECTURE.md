# ARCHITECTURE.md

## Visão geral

Aplicação cliente mobile-first em Three.js/WebGL2, com lógica determinística local e cérebro híbrido opcional. O repositório é a fonte única de verdade para código, testes, documentação e futura integração de deploy.

## Camadas

1. **Gráfica — src/graphics/**
   - textures.js: mapas PBR procedurais.
   - shaders.js: shaders GLSL para água, atmosfera, tela e vento.

2. **Mundo e regras puras — src/world/**
   - economy.js: saldo, catálogo, inventário, transações, compras, vendas, consumo e persistência.
   - autonomy.js: ciclo de decisão, deslocamento, ações, necessidades, trabalho, cultivo, colheita e abrigo.
   - wellLogic.js: máquina de estados do poço e litros disponíveis.
   - gridLogic.js: grade vazia inicial, criação de lotes, expansão, crescimento, colheita, blocos, reservas e serialização.
   - sensorySystem.js: distâncias, recursos e informações do mundo percebidas pelo cérebro.
   - shop.js: representação 3D do armazém.
   - environment.js: terreno, iluminação, vegetação e ambiente.
   - farmingAndBuilding.js: sincroniza a lógica de lotes/blocos com a cena Three.js.
   - well.js: representa o poço e anima a máquina de estados.

3. **Entidades — src/entities/**
   - characterShell.js: hierarquia anatômica e articulações.
   - characterController.js: locomoção e evolução fisiológica. Não concede água ou descanso por proximidade; as recuperações são aplicadas por ações validadas.

4. **Cérebro — src/brain/**
   - brainLogic.js: memória e cognição local/híbrida.
   - brainPrompt.js: contrato estruturado de resposta para diálogo e aprendizagem.
   - O cérebro interpreta e conversa; não executa diretamente movimento físico. O planejador autônomo controla o corpo.

5. **Interface — src/ui/**
   - hud.js: HUD, controles de câmera, diálogo, configurações, backup e leitura do estado econômico/autônomo.
   - styles/main.css e index.html: interface mobile e áreas seguras.

6. **Composição — src/main.js**
   - Cria terreno, poço, armazém, grade, personagem, economia e autonomia.
   - Executa o loop de atualização e persiste estado do mundo, economia, progresso autônomo, posição e necessidades do personagem. Salva periodicamente, ao ocultar a página e após ações.
   - O backup JSON v2 valida grade, economia, autonomia, posição e necessidades antes de importar; backups v1 são aceitos como migração de mundo.
   - Usa rancho_3d_state_v2; memória cerebral em rancho_3d_brain_v2. Os estados v1 permanecem intactos no dispositivo, mas não são carregados no novo mundo.

## Ciclo autônomo

perceber → priorizar necessidades → escolher objetivo → deslocar → validar pré-condições → executar → aplicar consequências → persistir

- Sede: desloca-se ao poço, aciona a máquina, espera a água e só então consome.
- Fome: usa alimento existente; se não houver, compra no armazém quando há saldo, ou trabalha para obter dinheiro.
- Energia: descansa e recupera energia por ação explícita.
- Desenvolvimento: compra sementes, cria lotes, planta, aguarda crescimento, colhe e vende.
- Abrigo: compra madeira, valida materiais e constrói blocos progressivamente.

## Regras de integridade

- A economia nunca permite saldo negativo.
- Inventário e quantidades são validados antes de transações.
- O poço não fornece água antes de completar a coleta.
- A grade começa sem lotes; lotes são criados por decisão do habitante.
- O estado salvo é validado antes de ser importado.
- A IA externa é opcional; o ciclo básico deve continuar sem API.
