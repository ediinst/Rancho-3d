# Rancho 3D — Casa, Plantio 5×10, Poço e Construção

Aplicação web 3D **mobile-first** desenvolvida com Three.js (WebGL2), texturas PBR procedurais (albedo, normal map e roughness map) e shaders GLSL customizados.

## O que está incluído
- **Casa 3D mobiliada:**
  - **Sala:** sofá texturizado com almofadas, tapete, mesa de centro, rack e TV com tela animada por shader.
  - **Cozinha:** bancada com pia e torneira, fogão 4 bocas, geladeira e mesa de jantar com cadeiras.
  - **2 Quartos (1 suíte):** camas, guarda-roupa e escrivaninha.
  - **2 Banheiros (suíte + social):** privada modelada com `LatheGeometry`, box de vidro com chuveiro e ducha, pia com espelho e revestimento cerâmico.
  - Botão de **Telhado (🏠)** para alternar a visão interna dos cômodos.
- **Área de plantio 5×10 (50 lotes):** posicionada ao lado da casa, com solo que reage à umidade, plantio de mudas/árvores e expansão dinâmica de colunas e linhas.
- **Poço de água completo:** estrutura em pedra e madeira, sarilho com manivela, corda, balde animado e água com shader GLSL de ondulação e respingo.
- **Sistema de blocos:** construção em grade 3D (`1×1×1m`) com 5 materiais (Madeira, Pedra, Tijolo, Terra, Vidro) e empilhamento vertical.
- **Personagem anatômico 3D (casca):** modelo humano articulado com proporções anatômicas, pronto para receber programação de movimento e interação na próxima fase.

## Como executar localmente
Por usar ES Modules (`type="module"`), execute através de um servidor HTTP local (não via `file://`):

```bash
cd projeto-fazenda-3d
python3 -m http.server 8080
```
Depois, abra `http://localhost:8080` no navegador (ou acesse pelo IP local da rede no celular).

## Como rodar os testes
```bash
npm test
```
