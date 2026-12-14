import * as THREE from 'three';

export function createSkyDome(sunDirection = new THREE.Vector3(0.55, 0.72, 0.42).normalize()) {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunDirection.clone() },
  };

  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        vec3 zenith = vec3(0.16, 0.42, 0.78);
        vec3 horizon = vec3(0.72, 0.85, 0.96);
        vec3 sky = mix(horizon, zenith, pow(h, 0.58));

        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += vec3(1.0, 0.85, 0.62) * pow(sunAmt, 14.0) * 0.35;
        sky += vec3(1.0, 0.97, 0.88) * smoothstep(0.9982, 0.9994, sunAmt) * 1.4;

        if (dir.y > 0.03) {
          vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.3 + vec2(uTime * 0.008, uTime * 0.004);
          float c = fbm(cloudUv);
          float cloudMask = smoothstep(0.52, 0.78, c) * smoothstep(0.03, 0.25, dir.y);
          sky = mix(sky, vec3(0.97, 0.98, 1.0), cloudMask * 0.58);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 20), material);
  dome.name = 'SkyDome';
  return { dome, uniforms };
}

export function createWaterMaterial(sunDirection = new THREE.Vector3(0.55, 0.72, 0.42).normalize()) {
  const uniforms = {
    uTime: { value: 0 },
    uSplash: { value: 0 },
    uSunDir: { value: sunDirection.clone() },
  };

  const material = new THREE.ShaderMaterial({
    transparent: true,
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSplash;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float dist = length(pos.xz);
        float wave1 = sin(pos.x * 9.0 + uTime * 2.6) * cos(pos.z * 8.0 - uTime * 2.1) * 0.012;
        float ripple = sin(dist * 24.0 - uTime * 9.0) * exp(-dist * 2.5) * uSplash * 0.035;
        pos.y += wave1 + ripple;
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSplash;
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);

        float nx = cos(p.x * 16.0 + uTime * 3.0) * 0.09 + cos(r * 26.0 - uTime * 8.0) * uSplash * 0.16;
        float nz = sin(p.y * 16.0 - uTime * 2.4) * 0.09 + sin(r * 26.0 - uTime * 8.0) * uSplash * 0.16;
        vec3 N = normalize(vec3(nx, 1.0, nz));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        float spec = pow(max(dot(N, H), 0.0), 64.0);

        vec3 deepColor = vec3(0.04, 0.22, 0.30);
        vec3 shallowColor = vec3(0.14, 0.48, 0.56);
        vec3 skyReflect = vec3(0.68, 0.84, 0.96);

        vec3 color = mix(deepColor, shallowColor, clamp(1.0 - r * 0.65, 0.0, 1.0));
        color = mix(color, skyReflect, fresnel * 0.55);
        color += vec3(1.0, 0.96, 0.88) * spec * 0.9;

        gl_FragColor = vec4(color, 0.92);
      }
    `,
  });

  return { material, uniforms };
}

export function createTvScreenMaterial() {
  const uniforms = {
    uTime: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        float t = uTime * 0.6;
        vec2 uv = vUv;
        vec3 sky = mix(vec3(0.12, 0.35, 0.72), vec3(0.55, 0.82, 0.98), uv.y);
        float hill = smoothstep(0.0, 0.02, (0.32 + 0.08 * sin(uv.x * 5.0 + t * 0.5)) - uv.y);
        vec3 col = mix(sky, vec3(0.14, 0.44, 0.2), hill);
        float sun = smoothstep(0.12, 0.08, length(uv - vec2(0.75 + 0.05 * sin(t), 0.75)));
        col = mix(col, vec3(1.0, 0.9, 0.55), sun);
        float scan = 0.94 + 0.06 * sin(uv.y * 180.0);
        gl_FragColor = vec4(col * scan, 1.0);
      }
    `,
  });

  return { material, uniforms };
}

export function applyWindShader(material, { amplitude = 0.08, speed = 1.8, isInstanced = true } = {}) {
  const windUniforms = {
    uWindTime: { value: 0 },
    uWindAmp: { value: amplitude },
    uWindSpeed: { value: speed },
  };

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniforms.uWindTime;
    shader.uniforms.uWindAmp = windUniforms.uWindAmp;
    shader.uniforms.uWindSpeed = windUniforms.uWindSpeed;

    shader.vertexShader =
      `
      uniform float uWindTime;
      uniform float uWindAmp;
      uniform float uWindSpeed;
      ` + shader.vertexShader;

    const worldExpr = isInstanced
      ? '(modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz'
      : '(modelMatrix * vec4(transformed, 1.0)).xyz';

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec3 windWorld = ${worldExpr};
      float swayMask = clamp(position.y, 0.0, 1.5);
      float wave = sin(uWindTime * uWindSpeed + windWorld.x * 0.7 + windWorld.z * 0.55);
      transformed.x += wave * uWindAmp * swayMask;
      transformed.z += cos(uWindTime * uWindSpeed * 0.8 + windWorld.z * 0.8) * uWindAmp * 0.55 * swayMask;
      `
    );
  };

  material.customProgramCacheKey = () => `wind_${amplitude}_${speed}_${isInstanced}`;
  return windUniforms;
}
