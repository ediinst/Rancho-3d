# ARCHITECTURE.md

## Visão geral
Aplicação cliente mobile-first em Three.js/WebGL2, com simulação local determinística e cérebro híbrido opcional.

## Camadas
- `src/graphics/`: texturas PBR procedurais, shaders GLSL e vento.
- `src/world/`: economia, autonomia, grade, cultivo, construção, loja, ambiente, poço e percepção.
- `src/entities/`: corpo anatômico e controlador de movimento.
- `src/brain/`: memória, cognição local e integração opcional de provedores.
- `src/ui/hud.js`: câmera, controles, diálogo, configurações, backup e interação.
- `styles/main.css`: estilos estruturais; `styles/modern-ui.css`: HUD compacto, ícones vetoriais, painéis sob demanda e safe areas.
- `assets/rancho-mark.svg` e `manifest.webmanifest`: identidade visual e metadados instaláveis.
- `src/main.js`: composição da cena, persistência, inicialização e loop de atualização.
- `tests/run-tests.mjs`: testes de lógica e integração simulada.

## Inicialização visual
O personagem é criado em `src/main.js`, adicionado à cena por `createAnatomicalCharacterShell` e enquadrado inicialmente pelo preset `CAMERA_PRESETS.character`. O painel de diálogo inicia fechado.

## Dependências
Three.js 0.170.0 e OrbitControls são servidos localmente por `vendor/three/`; o import map não depende de rede externa.

## Persistência e segurança
Economia, grade, personagem, necessidades, autonomia e cérebro são persistidos em armazenamento local. A chave de API não deve ser salva nem incluída no repositório. A autonomia funciona sem API; o registro de conteúdo deve aceitar apenas definições declarativas validadas.
