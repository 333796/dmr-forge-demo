(() => {
  'use strict';

  const canvas = document.querySelector('#cup-model');
  const hero = canvas.closest('.hero');
  const controls = document.querySelector('#cup-controls');
  const moving = matchMedia('(prefers-reduced-motion: no-preference)');
  const tau = Math.PI * 2;

  const vertexSource = `
    attribute vec3 point;
    attribute vec3 normal;
    attribute vec2 uv;
    uniform vec3 rotation;
    uniform float aspect;
    uniform float lift;
    varying vec3 worldPoint;
    varying vec3 worldNormal;
    varying vec3 modelPoint;
    varying vec2 paperUV;

    vec3 turn(vec3 p) {
      vec3 c = cos(rotation), s = sin(rotation);
      p.xz = mat2(c.x, -s.x, s.x, c.x) * p.xz;
      p.yz = mat2(c.y, s.y, -s.y, c.y) * p.yz;
      p.xy = mat2(c.z, s.z, -s.z, c.z) * p.xy;
      return p;
    }

    void main() {
      worldPoint = turn(point) + vec3(0.0, lift, 0.0);
      worldNormal = turn(normal);
      modelPoint = point;
      paperUV = uv;
      float depth = 6.1 - worldPoint.z;
      gl_Position = vec4(worldPoint.x * 3.7 / aspect, worldPoint.y * 3.7,
        depth * 1.055 - 1.028, depth);
    }
  `;

  const fragmentSource = `
    precision mediump float;
    uniform sampler2D paper;
    uniform int material;
    varying vec3 worldPoint;
    varying vec3 worldNormal;
    varying vec3 modelPoint;
    varying vec2 paperUV;

    void main() {
      vec3 n = normalize(worldNormal);
      vec3 view = normalize(vec3(0.0, 0.0, 6.1) - worldPoint);
      vec3 key = normalize(vec3(-0.48, 0.74, 0.48));
      vec3 rim = normalize(vec3(0.75, 0.42, -0.51));
      float diffuse = max(0.0, dot(n, key));
      float rimLight = max(0.0, dot(n, rim));
      vec3 halfVector = normalize(key + view);
      float broad = pow(max(0.0, dot(n, halfVector)), 13.0);
      vec3 color;

      if (material < 2) {
        vec3 ink = pow(texture2D(paper, paperUV).rgb, vec3(2.2));
        float baseShade = smoothstep(-1.28, -0.85, modelPoint.y);
        vec3 light = vec3(0.28, 0.34, 0.31) + vec3(0.80, 0.72, 0.60) * diffuse;
        light += vec3(0.23, 0.29, 0.25) * rimLight + 0.13 * baseShade;
        color = ink * light + broad * (material == 0 ? 0.026 : 0.012);
      } else {
        float thin = pow(max(0.0, dot(n, halfVector)), 48.0);
        float grazing = pow(1.0 - max(0.0, dot(n, view)), 4.0);
        color = vec3(0.009, 0.012, 0.011) + (diffuse + rimLight * 0.7) * vec3(0.021, 0.024, 0.021);
        color += vec3(0.12, 0.13, 0.12) * broad + vec3(0.10, 0.11, 0.10) * thin;
        color += vec3(0.025, 0.038, 0.033) * grazing;
        if (material == 3) {
          vec2 slot = modelPoint.xz - vec2(0.0, 0.365);
          float opening = length(vec2(max(abs(slot.x) - 0.118, 0.0), slot.y));
          float vent = length(modelPoint.xz - vec2(0.0, -0.22));
          if (opening < 0.035 || vent < 0.014) discard;
          float lip = (1.0 - smoothstep(0.040, 0.055, opening)) * smoothstep(0.035, 0.041, opening);
          float ring = 1.0 - smoothstep(0.001, 0.011, abs(length(modelPoint.xz) - 0.475));
          color += vec3(0.038, 0.046, 0.039) * (lip + ring * 0.35);
        }
        if (material == 4) color *= 0.28;
      }

      gl_FragColor = vec4(pow(clamp(color, 0.0, 1.0), vec3(0.455)), 1.0);
    }
  `;

  function surface(profile, segments, fluted = false) {
    const vertices = [];
    const triangles = [];
    const start = profile[0][0];
    const height = profile.at(-1)[0] - start || 1;
    const columns = segments + 1;

    for (const [row, [y, radius]] of profile.entries()) {
      const previous = profile[Math.max(0, row - 1)];
      const next = profile[Math.min(profile.length - 1, row + 1)];
      const rise = next[0] - previous[0];
      const spread = next[1] - previous[1];
      const ribDepth = fluted && row > 1 && row < profile.length - 2 ? 0.0032 : 0;

      for (let column = 0; column <= segments; column++) {
        const u = column / segments;
        const theta = (u - 0.5) * tau;
        const x = Math.sin(theta), z = Math.cos(theta);
        const corrugation = radius + ribDepth * Math.cos(72 * theta);
        const ribSlope = -72 * ribDepth * Math.sin(72 * theta) / Math.max(radius, 0.1);
        const nx = (x - ribSlope * z) * rise;
        const nz = (z + ribSlope * x) * rise;
        const length = Math.hypot(nx, spread, nz) || 1;

        vertices.push(x * corrugation, y, z * corrugation,
          nx / length, -spread / length, nz / length, u, (y - start) / height);

        if (row < profile.length - 1 && column < segments) {
          const index = row * columns + column;
          const upper = index + columns;
          triangles.push(index, index + 1, upper, index + 1, upper + 1, upper);
        }
      }
    }
    return { vertices: new Float32Array(vertices), triangles: new Uint16Array(triangles) };
  }

  function makeCup() {
    const paper = [
      [-1.26, 0], [-1.26, 0.445], [-1.25, 0.469], [-1.216, 0.481],
      [-1.173, 0.48], [-1.12, 0.484], [0.96, 0.713], [1.037, 0.725],
      [1.066, 0.723], [1.073, 0.691], [1.073, 0]
    ];
    const sleeve = [
      [-0.715, 0.531], [-0.704, 0.548], [-0.687, 0.559], [-0.65, 0.566],
      [-0.45, 0.588], [-0.2, 0.616], [0.05, 0.643], [0.28, 0.668],
      [0.48, 0.69], [0.505, 0.689], [0.519, 0.677]
    ];
    const lid = [
      [0.985, 0.72], [0.985, 0.749], [1.001, 0.768], [1.036, 0.773],
      [1.058, 0.756], [1.073, 0.752], [1.092, 0.773], [1.125, 0.772],
      [1.155, 0.74], [1.166, 0.704], [1.174, 0.687], [1.221, 0.667],
      [1.283, 0.646], [1.305, 0.626], [1.311, 0.61], [1.302, 0.577],
      [1.277, 0.561], [1.274, 0.545]
    ];

    return [surface(paper, 112), surface(sleeve, 288, true), surface(lid, 112),
      surface([[1.274, 0.551], [1.274, 0]], 112),
      surface([[1.223, 0.555], [1.223, 0]], 112)];
  }

  function paperTexture(isSleeve) {
    const texture = document.createElement('canvas');
    texture.width = 2048;
    texture.height = 512;
    const ctx = texture.getContext('2d');
    const { width, height } = texture;
    const pixels = ctx.createImageData(width, height);
    const base = isSleeve ? [192, 151, 105] : [242, 233, 210];
    let seed = 1977;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const grain = (seed / 4294967296 - 0.5) * (isSleeve ? 31 : 11);
        const rib = isSleeve ? Math.cos(x / width * tau * 72) * 6 + Math.sin(x * 0.79) * 2 : 0;
        const index = (y * width + x) * 4;
        pixels.data[index] = base[0] + grain + rib;
        pixels.data[index + 1] = base[1] + grain + rib;
        pixels.data[index + 2] = base[2] + grain + rib;
        pixels.data[index + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (isSleeve) {
      drawSeal(ctx, width / 2, 258);
      drawReverse(ctx, 0);
      drawReverse(ctx, width);
      ctx.fillStyle = 'rgba(77, 52, 26, .45)';
      ctx.fillRect(width * 0.72, 4, 5, height - 8);
      ctx.fillStyle = 'rgba(255, 234, 176, .38)';
      ctx.fillRect(width * 0.72 + 5, 4, 3, height - 8);
    } else {
      ctx.fillStyle = '#254c3b';
      ctx.fillRect(0, 466, width, 13);
      ctx.fillRect(0, 484, width, 3);
      ctx.fillRect(0, 450, width, 2);
      for (let x = 0; x < width; x += 31) {
        ctx.beginPath();
        ctx.moveTo(x, 438);
        ctx.lineTo(x + 4, 442);
        ctx.lineTo(x + 8, 438);
        ctx.lineTo(x + 4, 434);
        ctx.fill();
      }
      ctx.font = '600 24px Golos, sans-serif';
      ctx.fillText('К О Ф Е Й Н Я   ·   П Е К А Р Н Я', width / 2, 50);
    }
    return texture;
  }

  function drawSeal(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#163d30';
    ctx.beginPath();
    ctx.ellipse(0, 0, 174, 163, 0, 0, tau);
    ctx.fill();
    ctx.strokeStyle = '#e4d1a1';
    for (const [rx, ry, width] of [[165, 155, 3], [151, 141, 1.6]]) {
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, tau);
      ctx.stroke();
    }
    ctx.fillStyle = '#f4e6c3';
    ctx.font = '500 95px Cormorant, Georgia, serif';
    ctx.fillText('D', 0, -51);
    ctx.fillRect(-103, -53, 58, 2);
    ctx.fillRect(45, -53, 58, 2);
    ctx.font = '500 48px Cormorant, Georgia, serif';
    ctx.fillText('DMR.FORGE', 0, 24, 278);
    ctx.font = '600 19px Golos, sans-serif';
    ctx.fillText('К О Ф Е Й Н Я', 0, 78);
    ctx.restore();
  }

  function drawReverse(ctx, x) {
    ctx.fillStyle = '#193b2c';
    ctx.fillRect(x - 120, 141, 240, 3);
    ctx.font = '500 74px Cormorant, Georgia, serif';
    ctx.fillText('Больше,', x, 208);
    ctx.font = 'italic 500 82px Cormorant, Georgia, serif';
    ctx.fillText('чем кофе', x, 284);
    ctx.font = '600 22px Golos, sans-serif';
    ctx.fillText('К О Н К У Р Е Н Т', x, 365);
  }

  function renderer(gl) {
    function shader(type, source) {
      const shaderObject = gl.createShader(type);
      gl.shaderSource(shaderObject, source);
      gl.compileShader(shaderObject);
      if (!gl.getShaderParameter(shaderObject, gl.COMPILE_STATUS)) {
        const message = gl.getShaderInfoLog(shaderObject);
        gl.deleteShader(shaderObject);
        throw new Error(message);
      }
      return shaderObject;
    }

    const program = gl.createProgram();
    const vertex = shader(gl.VERTEX_SHADER, vertexSource);
    const fragment = shader(gl.FRAGMENT_SHADER, fragmentSource);
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);

    const points = gl.getAttribLocation(program, 'point');
    const normals = gl.getAttribLocation(program, 'normal');
    const coordinates = gl.getAttribLocation(program, 'uv');
    const rotation = gl.getUniformLocation(program, 'rotation');
    const aspect = gl.getUniformLocation(program, 'aspect');
    const lift = gl.getUniformLocation(program, 'lift');
    const material = gl.getUniformLocation(program, 'material');
    gl.uniform1i(gl.getUniformLocation(program, 'paper'), 0);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    const meshes = makeCup().map(({ vertices, triangles }) => {
      const vertexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      const indexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);
      return { vertexBuffer, indexBuffer, count: triangles.length };
    });
    const textures = [gl.createTexture(), gl.createTexture()];

    function updateMarkings() {
      for (const [index, texture] of textures.entries()) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paperTexture(index === 1));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
    }

    function draw(yaw, pitch, roll, offset) {
      const scale = Math.min(devicePixelRatio || 1, 1.75);
      const width = Math.max(1, Math.round(canvas.clientWidth * scale));
      const height = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (width !== canvas.width || height !== canvas.height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(rotation, yaw, pitch, roll);
      gl.uniform1f(aspect, width / height);
      gl.uniform1f(lift, offset);

      for (const [index, mesh] of meshes.entries()) {
        gl.uniform1i(material, index);
        gl.bindTexture(gl.TEXTURE_2D, textures[index === 1 ? 1 : 0]);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.vertexBuffer);
        gl.enableVertexAttribArray(points);
        gl.enableVertexAttribArray(normals);
        gl.enableVertexAttribArray(coordinates);
        gl.vertexAttribPointer(points, 3, gl.FLOAT, false, 32, 0);
        gl.vertexAttribPointer(normals, 3, gl.FLOAT, false, 32, 12);
        gl.vertexAttribPointer(coordinates, 2, gl.FLOAT, false, 32, 24);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indexBuffer);
        gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
      }
    }

    updateMarkings();
    return { draw, updateMarkings };
  }

  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return;
  const about = document.querySelector('#about');
  let model;
  let frame = 0;
  let yaw = 0.08;
  let targetYaw = yaw;
  let pitch = 0.37;
  let targetPitch = pitch;
  let drag;
  let turned = false;
  let onScreen = true;
  let lastDraw = 0;

  function render(timestamp) {
    frame = 0;
    if (!model || !onScreen || document.hidden) return;
    const idle = moving.matches && !drag;
    if (idle && timestamp - lastDraw < 25) {
      schedule();
      return;
    }
    lastDraw = timestamp;
    const ease = moving.matches ? (drag ? 0.48 : 0.19) : 1;
    yaw += (targetYaw - yaw) * ease;
    pitch += (targetPitch - pitch) * ease;
    const swing = idle && !turned ? Math.sin(timestamp * 0.00125) * 0.18 : 0;
    const bob = idle ? Math.sin(timestamp * 0.00155) * 0.047 : 0;
    model.draw(yaw + swing, pitch, -0.22 + bob * 0.45, bob);
    if (idle || drag || Math.abs(yaw - targetYaw) > 0.001) schedule();
  }

  function schedule() {
    if (!frame && model && onScreen && !document.hidden) frame = requestAnimationFrame(render);
  }

  function updateVisibility() {
    const limit = canvas.getBoundingClientRect().top + 32;
    onScreen = about.getBoundingClientRect().top > limit;
    controls.inert = !onScreen;
    schedule();
  }

  function showModel() {
    try {
      model = renderer(gl);
      canvas.hidden = false;
      controls.hidden = false;
      model.draw(yaw, pitch, -0.22, 0);
      hero.dataset.cupModel = 'ready';
      updateVisibility();
    } catch (error) {
      model = undefined;
      canvas.hidden = true;
      controls.hidden = true;
      console.warn('Не удалось загрузить 3D-стакан.', error);
      return;
    }

    const activeModel = model;
    Promise.all([
      document.fonts.load('500 48px Cormorant', 'DMR.FORGE'),
      document.fonts.load('italic 500 64px Cormorant', 'чем кофе'),
      document.fonts.load('600 24px Golos', 'КОФЕЙНЯ')
    ]).then(() => {
      if (model !== activeModel) return;
      model.updateMarkings();
      schedule();
    }).catch(() => {});
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    frame = 0;
    model = undefined;
    delete hero.dataset.cupModel;
    canvas.hidden = true;
    controls.hidden = true;
  });
  canvas.addEventListener('webglcontextrestored', showModel);

  function turnBy(angle) {
    targetYaw += angle;
    turned = true;
    schedule();
  }

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: targetYaw, pitch: targetPitch };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('is-grabbed');
    schedule();
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    targetYaw = drag.yaw + x * 0.018;
    targetPitch = Math.max(-0.36, Math.min(0.6, drag.pitch + y * 0.009));
    turned ||= Math.abs(x) > 3;
    schedule();
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = undefined;
    canvas.classList.remove('is-grabbed');
    schedule();
  });

  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-turn]');
    if (button) turnBy(Number(button.dataset.turn) * Math.PI / 3);
  });
  controls.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turnBy((event.key === 'ArrowLeft' ? -1 : 1) * Math.PI / 3);
  });
  window.addEventListener('scroll', updateVisibility, { passive: true });
  window.addEventListener('resize', updateVisibility);
  document.addEventListener('visibilitychange', schedule);
  moving.addEventListener('change', schedule);
  showModel();
})();
