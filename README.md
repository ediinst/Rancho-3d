# Rancho 3D — Vida Autônoma

Aplicação web 3D mobile-first em Three.js/WebGL2. Um habitante começa em um terreno rural aberto, percebe suas necessidades e desenvolve sua vida com autonomia local.

## Estado inicial
- Terreno aberto, sem casa e sem plantação pronta.
- Personagem anatômico 3D visível, com câmera inicial enquadrada nele.
- Armazém físico e poço.
- Saldo inicial de R$ 120.
- Inventário inicial vazio.

## Sistemas
- Economia: saldo, inventário, transações, compras e vendas em `src/world/economy.js`.
- Autonomia: decisões, necessidades, movimento, trabalho, cultivo, colheita e abrigo em `src/world/autonomy.js`.
- Agricultura e construção: `src/world/gridLogic.js` e `src/world/farmingAndBuilding.js`.
- Poço com máquina de estados: `src/world/wellLogic.js`.
- Percepção, memória e diálogo: `src/world/sensorySystem.js` e `src/brain/`.
- Cena 3D, corpo e controles: `src/main.js`, `src/entities/`, `src/graphics/`.
- HUD minimalista: `styles/modern-ui.css`.

## Motor 3D local
Three.js 0.170.0 e OrbitControls estão versionados em `vendor/three/`. O import map aponta para esses arquivos locais, sem depender de CDN na inicialização. A licença da biblioteca acompanha o pacote em `vendor/three/LICENSE`.

## Executar
Use um servidor HTTP (não abra por `file://`).
- `npm test`: testes automatizados.
- `npm run serve`: servidor local na porta 8080.

## Interface 3.0.0
A câmera inicial enquadra o habitante, o diálogo começa fechado e a barra inferior usa ícones vetoriais com painéis sob demanda. Falhas de inicialização do motor gráfico são apresentadas explicitamente.

## Segurança e persistência
Estado do mundo, economia, personagem e memória são persistidos localmente. Chaves de API não devem ser versionadas. O planejador local funciona sem API; respostas externas não podem executar código arbitrário.

## Limitações conhecidas
Ainda não há navmesh completo, hidrologia física, deformação volumétrica do terreno nem alvenaria estrutural real com argamassa. Renderização, gestos e desempenho devem ser validados em Safari iOS e aparelho real após publicação.
