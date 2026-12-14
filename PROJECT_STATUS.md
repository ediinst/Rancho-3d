# PROJECT_STATUS.md

## Estado Atual: Implementado e validado em lógica/estrutura (pendente validação visual em aparelho real)

### Concluído
- Estrutura mobile-first (`index.html`, `styles/main.css`).
- Gerador de texturas PBR e shaders GLSL (`textures.js`, `shaders.js`).
- Casa 3D completa com Sala, Cozinha, 2 Quartos (1 suíte) e 2 Banheiros (`house.js`).
- Área de plantio 5×10 expansível + plantio de mudas e árvores + sistema de blocos (`gridLogic.js`, `farmingAndBuilding.js`).
- Poço de água animado e funcional (`wellLogic.js`, `well.js`).
- Personagem anatômico 3D completo em modo casca (`characterShell.js`).
- Testes automatizados em Node (`tests/run-tests.mjs`) passando.

### Pendente / Bloqueios de Ambiente
- Validação visual WebGL2, desempenho em 60/120Hz, gestos multi-toque e áudio em dispositivo físico (o ambiente sandbox atual não possui GPU/navegador interativo nem acesso externo ao CDN do Three.js).
