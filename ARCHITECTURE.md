# ARCHITECTURE.md

## Visão Geral
Aplicação cliente WebGL2 baseada em Three.js (sem backend), dividida em quatro camadas:

1. **Camada Gráfica (`src/graphics/`)**
   - `textures.js`: gera mapas PBR (`map`, `normalMap` via filtro Sobel, `roughnessMap`) em canvas offscreen.
   - `shaders.js`: shaders GLSL para domo atmosférico, água do poço (`uSplash`, Fresnel, especular), tela da TV e vento PBR em vegetação (`onBeforeCompile`).
2. **Camada de Lógica Pura (`src/world/*Logic.js`)**
   - `wellLogic.js`: máquina de estados (`IDLE_TOP → LOWERING → FILLING → RAISING → READY_TO_COLLECT`) e saldo de água.
   - `gridLogic.js`: grade 5×10 inicial, expansão de lotes, crescimento, colisão com casa/poço, colocação/remoção de blocos e serialização JSON (`schemaVersion: 1`).
3. **Camada de Cena 3D (`src/world/`, `src/entities/`)**
   - `environment.js`: terreno com relevo externo, iluminação solar/hemisférica, grama instanciada e árvores naturais.
   - `house.js`: planta completa `12×10m` (Sala, Cozinha, 2 Quartos, 2 Banheiros) e telhado alternável.
   - `well.js`, `farmingAndBuilding.js`: sincronização 3D das camadas lógicas.
   - `characterShell.js`: hierarquia anatômica humana articulada (casca visual).
4. **Camada de Interface (`src/ui/hud.js`, `src/utils/audio.js`)**
   - Controles por toque (`OrbitControls`), raycasting com limiar de arrasto (`10px`), presets de câmera, qualidade gráfica adaptativa e backup JSON.
