# NEXT_STEPS.md

1. Testar em navegador real (desktop e celular iOS/Android) abrindo via servidor local (`python3 -m http.server 8080`) para validar shaders, FPS nos 4 níveis gráficos e toques.
2. Na próxima fase, implementar o controlador do personagem utilizando `characterShell.getJoints()`:
   - Joystick virtual mobile + câmera em 3ª pessoa.
   - Animações procedurais de caminhada, agachar para plantar, girar manivela do poço e posicionar blocos.
   - Colisão física com paredes da casa, poço e blocos construídos.
