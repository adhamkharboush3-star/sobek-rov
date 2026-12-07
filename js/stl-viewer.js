/* ==========================================================================
   SOBEK - stl-viewer.js
   Three.js viewer for the ROV model: auto-centre, auto-scale, metallic
   shading, wireframe toggle, auto-rotate toggle, reset camera, subsystem
   hotspots with a spatial highlight, and a graceful fallback (including
   "open a local STL" preview) if the model cannot be read.

   Library loading: three.js, STLLoader and OrbitControls come from the CDN
   first and fall back to assets/vendor/ automatically, so the site still
   works at a venue with no internet.

   Model loading: browsers block reading local files from a page opened by
   double-click (file://), so on file:// the viewer loads a base64 copy from
   assets/models/sobek-rov.stl.js. Regenerate that copy after replacing the
   STL with:  python3 tools/embed-model.py assets/models/sobek-rov.stl
   ========================================================================== */
(function () {
  'use strict';

  var VERSION = '0.147.0';
  var CDN = {
    three: 'https://cdn.jsdelivr.net/npm/three@' + VERSION + '/build/three.min.js',
    orbit: 'https://cdn.jsdelivr.net/npm/three@' + VERSION + '/examples/js/controls/OrbitControls.js',
    stl: 'https://cdn.jsdelivr.net/npm/three@' + VERSION + '/examples/js/loaders/STLLoader.js',
    gltf: 'https://cdn.jsdelivr.net/npm/three@' + VERSION + '/examples/js/loaders/GLTFLoader.js'
  };
  var LOCAL = {
    three: 'assets/vendor/three.min.js',
    orbit: 'assets/vendor/OrbitControls.js',
    stl: 'assets/vendor/STLLoader.js',
    gltf: 'assets/vendor/GLTFLoader.js'
  };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CFG = (window.SOBEK && window.SOBEK.model) || {};

  /* --------------------------------------------------------- script load */
  function injectScript(src, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error('timeout ' + src));
      }, timeoutMs || 8000);
      s.src = src;
      s.async = false;
      s.onload = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(src);
      };
      s.onerror = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(new Error('failed ' + src));
      };
      document.head.appendChild(s);
    });
  }

  var libsPromise = null;
  function ensureLibs() {
    if (libsPromise) return libsPromise;
    libsPromise = (function () {
      var hasThree = !!window.THREE;
      var hasOrbit = hasThree && !!window.THREE.OrbitControls;
      var hasStl = hasThree && !!window.THREE.STLLoader;
      if (hasThree && hasOrbit && hasStl) return Promise.resolve('cached');

      return injectScript(CDN.three, 6000)
        .then(function () { return injectScript(CDN.orbit, 6000); })
        .then(function () { return injectScript(CDN.stl, 6000); })
        .then(function () { return 'cdn'; })
        .catch(function () {
          // CDN unreachable (offline venue) - use the vendored copies.
          var chain = Promise.resolve();
          if (!window.THREE) chain = chain.then(function () { return injectScript(LOCAL.three, 8000); });
          chain = chain.then(function () {
            if (!window.THREE) throw new Error('three.js unavailable');
            if (!window.THREE.OrbitControls) return injectScript(LOCAL.orbit, 8000);
          }).then(function () {
            if (!window.THREE.STLLoader) return injectScript(LOCAL.stl, 8000);
          });
          return chain.then(function () { return 'local'; });
        });
    })();
    return libsPromise;
  }

  function ensureGltf() {
    if (window.THREE && window.THREE.GLTFLoader) return Promise.resolve();
    return injectScript(CDN.gltf, 6000).catch(function () { return injectScript(LOCAL.gltf, 8000); });
  }

  function b64ToBuffer(b64) {
    var bin = atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  /* ------------------------------------------------------------ viewer */
  function RovViewer(root) {
    this.root = root;
    this.stage = root.querySelector('[data-stage]');
    this.loading = root.querySelector('[data-loading]');
    this.bar = root.querySelector('[data-bar]');
    this.barWrap = root.querySelector('[data-bar-wrap]');
    this.fallback = root.querySelector('[data-fallback]');
    this.readoutTris = root.querySelector('[data-readout-tris]');
    this.readoutSrc = root.querySelector('[data-readout-src]');
    this.wantHotspots = root.getAttribute('data-hotspots') === 'on';
    this.theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

    this.clock = null;
    this.model = null;
    this.material = null;
    this.hotspots = [];
    this.activeId = null;
    this.visible = true;
    this.frame = null;

    this.uniforms = null;
    this._onFrame = this._onFrame.bind(this);
  }

  RovViewer.prototype.init = function () {
    var self = this;
    return ensureLibs().then(function () {
      self._buildScene();
      return self._loadModel();
    }).then(function () {
      self._hideLoading();
      self._bindUi();
      self._start();
    }).catch(function (err) {
      self._showFallback(err && err.message ? err.message : 'The 3D viewer could not start.');
    });
  };

  /* ---- scene ---- */
  RovViewer.prototype._buildScene = function () {
    var stage = this.stage;
    this.uniforms = {
      uFocus: { value: new THREE.Vector3(0, 0, 0) },
      uRadius: { value: 1.4 },
      uActive: { value: 0 }
    };
    var w = stage.clientWidth || 640;
    var h = stage.clientHeight || 480;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.theme === 'dark' ? 1.15 : 1.02;
    this.renderer.domElement.setAttribute('aria-label', 'Interactive 3D model of the SOBEK ROV. Drag to orbit, scroll to zoom.');
    this.renderer.domElement.setAttribute('role', 'img');
    stage.appendChild(this.renderer.domElement);

    var canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      self._showFallback('The graphics context was lost.');
    });
    var self = this;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 400);
    this.camera.position.set(9, 6.4, 11);

    this.controls = new THREE.OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.rotateSpeed = 0.75;
    this.controls.zoomSpeed = 0.85;
    this.controls.panSpeed = 0.6;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 34;
    this.controls.maxPolarAngle = Math.PI * 0.86;
    this.controls.autoRotate = !reduceMotion;
    this.controls.autoRotateSpeed = 0.75;
    this.controls.target.set(0, 0, 0);
    this.autoRotate = !reduceMotion;

    var controls = this.controls;
    controls.addEventListener('start', function () {
      if (self.autoRotate) {
        self.autoRotate = false;
        controls.autoRotate = false;
        self._syncToolButtons();
      }
    });

    /* lighting: cool key from above, blue rim from behind, cyan bounce below */
    this.hemi = new THREE.HemisphereLight(0x9fe8ff, 0x04121f, 0.55);
    this.scene.add(this.hemi);

    this.key = new THREE.DirectionalLight(0xdff7ff, 2.15);
    this.key.position.set(7, 11, 8);
    this.scene.add(this.key);

    this.rim = new THREE.DirectionalLight(0x0077b6, 2.6);
    this.rim.position.set(-9, 4.5, -8);
    this.scene.add(this.rim);

    this.under = new THREE.DirectionalLight(0x00e5ff, 1.15);
    this.under.position.set(2.5, -8, 5);
    this.scene.add(this.under);

    this.fill = new THREE.DirectionalLight(0x2b6d92, 0.9);
    this.fill.position.set(-4, -2, 7);
    this.scene.add(this.fill);

    this.envMap = this._buildEnvMap(this.theme);

    this.ground = new THREE.Group();
    this.scene.add(this.ground);
    this._buildGround();

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this._resize();
    window.addEventListener('resize', function () { self._resize(); });
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () { self._resize(); }).observe(stage);
    }

    document.addEventListener('visibilitychange', function () {
      self.visible = !document.hidden;
      if (self.visible) self._start();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { self.visible = en.isIntersecting; });
        if (self.visible) self._start();
      }, { threshold: 0.01 }).observe(stage);
    }

    window.addEventListener('pagehide', function (e) {
      if (!e.persisted) self.dispose();
    });
  };

  RovViewer.prototype._buildEnvMap = function (theme) {
    var dark = theme === 'dark';
    try {
      var pmrem = new THREE.PMREMGenerator(this.renderer);
      var envScene = new THREE.Scene();
      var geo = new THREE.SphereGeometry(60, 32, 24);
      var mat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          top: { value: new THREE.Color(dark ? 0x2b7fae : 0x5f93b4) },
          mid: { value: new THREE.Color(dark ? 0x0a2438 : 0x9fbccf) },
          bot: { value: new THREE.Color(dark ? 0x02080f : 0x7e9cb0) }
        },
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: [
          'varying vec3 vP;',
          'uniform vec3 top; uniform vec3 mid; uniform vec3 bot;',
          'void main(){',
          '  float h = clamp(vP.y / 60.0 * 0.5 + 0.5, 0.0, 1.0);',
          '  vec3 c = mix(bot, mid, smoothstep(0.0, 0.55, h));',
          '  c = mix(c, top, smoothstep(0.55, 1.0, h));',
          '  gl_FragColor = vec4(c, 1.0);',
          '}'
        ].join('\n')
      });
      envScene.add(new THREE.Mesh(geo, mat));

      // a bright strip so the metal picks up a specular highlight
      var strip = new THREE.Mesh(
        new THREE.PlaneGeometry(70, 16),
        new THREE.MeshBasicMaterial({ color: dark ? 0xbfefff : 0xdbe8f0, side: THREE.DoubleSide })
      );
      strip.position.set(0, 34, 0);
      strip.rotation.x = Math.PI / 2;
      envScene.add(strip);

      var rt = pmrem.fromScene(envScene, 0.06);
      pmrem.dispose();
      geo.dispose();
      mat.dispose();
      return rt.texture;
    } catch (e) {
      return null;
    }
  };

  /* ---- model ---- */
  RovViewer.prototype._loadModel = function () {
    var self = this;
    var isFile = location.protocol === 'file:';

    if (isFile && CFG.embeddedStl) {
      this._setBarIndeterminate(true);
      return this._loadEmbedded(CFG.embeddedStl, 'stl')
        .then(function (buf) { return self._parseStl(buf, 'local copy'); })
        .catch(function () { return self._loadFallbacks(); });
    }
    if (!isFile && CFG.preferGlb && CFG.glb) {
      return this._loadUrl(CFG.glb, 'glb').catch(function () { return self._loadUrl(CFG.stl, 'stl'); })
        .catch(function () { return self._loadFallbacks(); });
    }
    return this._loadUrl(CFG.stl || 'assets/models/sobek-rov.stl', 'stl')
      .catch(function () { return self._loadUrl(CFG.glb, 'glb'); })
      .catch(function () { return self._loadFallbacks(); });
  };

  RovViewer.prototype._loadFallbacks = function () {
    var self = this;
    this._setBarIndeterminate(true);
    return this._loadEmbedded(CFG.embeddedStl, 'stl')
      .then(function (buf) { return self._parseStl(buf, 'local copy'); })
      .catch(function () {
        return self._loadEmbedded(CFG.embeddedGlb, 'glb')
          .then(function (buf) { return self._parseGlb(buf, 'local copy'); });
      });
  };

  RovViewer.prototype._loadUrl = function (url, kind) {
    var self = this;
    if (!url) return Promise.reject(new Error('no model path configured'));
    return new Promise(function (resolve, reject) {
      var loader = kind === 'glb'
        ? (window.THREE.GLTFLoader ? new THREE.GLTFLoader() : null)
        : (window.THREE.STLLoader ? new THREE.STLLoader() : null);
      if (!loader) { reject(new Error('loader unavailable')); return; }
      var onProgress = function (evt) {
        if (evt && evt.total) self._setProgress(evt.loaded / evt.total);
      };
      var onLoad = function (result) {
        try {
          if (kind === 'glb') self._attachGltf(result, url);
          else self._attachGeometry(result, url);
          resolve();
        } catch (e) { reject(e); }
      };
      if (kind === 'glb') {
        ensureGltf().then(function () {
          new THREE.GLTFLoader().load(url, onLoad, onProgress, function () { reject(new Error('glb load failed')); });
        }).catch(reject);
      } else {
        loader.load(url, onLoad, onProgress, function () { reject(new Error('stl load failed')); });
      }
    });
  };

  RovViewer.prototype._loadEmbedded = function (url, kind) {
    var self = this;
    if (!url) return Promise.reject(new Error('no embedded model configured'));
    return new Promise(function (resolve, reject) {
      if (window.SOBEK_MODEL_EMBEDDED && window.SOBEK_MODEL_EMBEDDED.data) {
        resolve(window.SOBEK_MODEL_EMBEDDED);
        return;
      }
      injectScript(url, 30000).then(function () {
        var data = window.SOBEK_MODEL_EMBEDDED;
        if (!data || !data.data) { reject(new Error('embedded model missing')); return; }
        resolve(data);
      }).catch(reject);
    }).then(function (data) {
      var buf = b64ToBuffer(data.data);
      return buf;
    });
  };

  RovViewer.prototype._parseStl = function (buffer, source) {
    var geo = new THREE.STLLoader().parse(buffer);
    this._attachGeometry(geo, source);
  };

  RovViewer.prototype._parseGlb = function (buffer, source) {
    var self = this;
    return ensureGltf().then(function () {
      return new Promise(function (resolve, reject) {
        new THREE.GLTFLoader().parse(buffer, '', function (gltf) {
          try { self._attachGltf(gltf, source); resolve(); } catch (e) { reject(e); }
        }, reject);
      });
    });
  };

  RovViewer.prototype._buildGround = function () {
    var dark = this.theme === 'dark';
    while (this.ground.children.length) {
      var child = this.ground.children.pop();
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    }
    var grid = new THREE.GridHelper(26, 26, dark ? 0x0d5578 : 0x2a7ba3, dark ? 0x083048 : 0x7fb2cd);
    grid.position.y = -4.7;
    grid.material.transparent = true;
    grid.material.opacity = dark ? 0.55 : 0.95;
    this.ground.add(grid);

    var disc = new THREE.Mesh(
      new THREE.CircleGeometry(4.9, 64),
      new THREE.MeshBasicMaterial({
        color: dark ? 0x03101c : 0xe8f3fb,
        transparent: true,
        opacity: dark ? 0.5 : 1
      })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = -4.72;
    this.ground.add(disc);

    // tight contact shadow so the vehicle sits on the floor instead of floating
    var cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    var cx = cv.getContext('2d');
    var grad = cx.createRadialGradient(128, 128, 6, 128, 128, 127);
    grad.addColorStop(0, dark ? 'rgba(0,0,0,0.62)' : 'rgba(12,36,58,0.5)');
    grad.addColorStop(0.5, dark ? 'rgba(0,0,0,0.26)' : 'rgba(12,36,58,0.2)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = grad;
    cx.fillRect(0, 0, 256, 256);
    var tex = new THREE.CanvasTexture(cv);
    var shadow = new THREE.Mesh(
      new THREE.CircleGeometry(5.4, 64),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -4.68;
    this.ground.add(shadow);
  };

  RovViewer.prototype.applyTheme = function (theme) {
    if (theme !== 'dark') theme = 'light';
    if (this.theme === theme) return;
    this.theme = theme;
    var dark = theme === 'dark';

    if (this.renderer) this.renderer.toneMappingExposure = dark ? 1.15 : 1.0;

    if (this.hemi) {
      this.hemi.intensity = dark ? 0.55 : 0.35;
      this.hemi.color.set(dark ? 0x9fe8ff : 0xffffff);
      this.hemi.groundColor.set(dark ? 0x04121f : 0xc9dcea);
    }
    if (this.key) this.key.intensity = dark ? 2.15 : 2.2;
    if (this.rim) this.rim.intensity = dark ? 2.6 : 0.85;
    if (this.under) this.under.intensity = dark ? 1.15 : 0.3;
    if (this.fill) this.fill.intensity = dark ? 0.9 : 0.55;

    if (this.envMap) {
      this.envMap.dispose();
      this.envMap = this._buildEnvMap(theme);
    }
    if (this.material) {
      this.material.envMap = this.envMap;
      this.baseColor.set(dark ? 0x2f4f6d : 0x121a21);
      if (!this.material.wireframe) {
        this.material.color.copy(this.baseColor);
        this.material.metalness = dark ? 0.92 : 0.5;
        this.material.roughness = dark ? 0.34 : 0.5;
        this.material.envMapIntensity = dark ? 1.25 : 0.7;
      }
      this.material.needsUpdate = true;
    }
    if (this.ground) this._buildGround();
  };

  RovViewer.prototype._attachGeometry = function (geo, source) {
    geo.computeVertexNormals();
    var mesh = new THREE.Mesh(geo, this._makeMaterial());
    this._mount(mesh, source);
  };

  RovViewer.prototype._attachGltf = function (gltf, source) {
    var self = this;
    var scene = gltf.scene || gltf.scenes[0];
    var material = this._makeMaterial();
    scene.traverse(function (o) {
      if (o.isMesh) {
        if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
        o.material = material;
      }
    });
    this._mount(scene, source);
    void self;
  };

  RovViewer.prototype._makeMaterial = function () {
    var self = this;
    var dark = this.theme === 'dark';
    var mat = new THREE.MeshStandardMaterial({
      color: dark ? 0x2f4f6d : 0x121a21,
      metalness: dark ? 0.92 : 0.5,
      roughness: dark ? 0.34 : 0.5,
      envMap: this.envMap,
      envMapIntensity: dark ? 1.25 : 0.7,
      flatShading: true
    });
    this.material = mat;
    this.baseColor = new THREE.Color(dark ? 0x2f4f6d : 0x121a21);
    this.wireColor = new THREE.Color(0x6fe8ff);

    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uFocus = self.uniforms.uFocus;
      shader.uniforms.uRadius = self.uniforms.uRadius;
      shader.uniforms.uActive = self.uniforms.uActive;
      shader.vertexShader = 'varying vec3 vWPos;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
      var inject = [
        'uniform vec3 uFocus;',
        'uniform float uRadius;',
        'uniform float uActive;',
        'varying vec3 vWPos;'
      ].join('\n') + '\n';
      var patch = [
        '#include <encodings_fragment>',
        'float hd = distance(vWPos, uFocus);',
        'float hk = 1.0 - smoothstep(uRadius * 0.35, uRadius, hd);',
        'vec3 htint = vec3(0.0, 0.85, 1.0);',
        'gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.55 + htint * 0.75, hk * uActive);'
      ].join('\n');
      if (shader.fragmentShader.indexOf('#include <encodings_fragment>') !== -1) {
        shader.fragmentShader = inject + shader.fragmentShader.replace('#include <encodings_fragment>', patch);
      } else if (shader.fragmentShader.indexOf('#include <output_fragment>') !== -1) {
        shader.fragmentShader = inject + shader.fragmentShader.replace('#include <output_fragment>', patch);
      }
    };
    return mat;
  };

  RovViewer.prototype._mount = function (object, source) {
    var box = new THREE.Box3().setFromObject(object);
    var size = box.getSize(new THREE.Vector3());
    var center = box.getCenter(new THREE.Vector3());

    object.position.sub(center);
    this.group.add(object);

    var maxDim = Math.max(size.x, size.y, size.z) || 1;
    var scale = 8 / maxDim;
    this.group.scale.setScalar(scale);
    this.group.position.set(0, 0, 0);

    this.modelSize = size.clone();
    this.modelScale = scale;
    this.model = object;

    var tris = 0;
    object.traverse(function (o) {
      if (o.isMesh && o.geometry) {
        var g = o.geometry;
        tris += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
      }
    });
    this.triangles = Math.round(tris);

    if (this.readoutTris) this.readoutTris.textContent = this.triangles.toLocaleString('en-US');
    if (this.readoutSrc) {
      this.readoutSrc.textContent = source === 'local copy'
        ? 'local copy'
        : String(source).split('/').pop();
    }

    this._fitCamera();
    if (this.wantHotspots) this._buildHotspots();
    this.root.setAttribute('data-ready', 'true');
  };

  RovViewer.prototype._fitCamera = function () {
    var stage = this.stage;
    var w = stage.clientWidth || 640;
    var h = stage.clientHeight || 480;
    var vFov = this.camera.fov * Math.PI / 180;
    var hFov = 2 * Math.atan(Math.tan(vFov / 2) * (w / h));
    var radius = 8 * 0.56;
    var dist = radius / Math.sin(Math.min(vFov, hFov) / 2) * 1.04;
    dist = Math.max(10, Math.min(dist, 30));

    this.homeDistance = dist;
    var dir = new THREE.Vector3(0.72, 0.46, 0.86).normalize();
    this.homePosition = dir.multiplyScalar(dist);
    this.camera.position.copy(this.homePosition);
    this.camera.lookAt(0, 0, 0);
    this.controls.target.set(0, 0, 0);
    this.controls.minDistance = dist * 0.45;
    this.controls.maxDistance = dist * 1.9;
    this.controls.update();
  };

  /* ---- hotspots ---- */
  RovViewer.prototype._buildHotspots = function () {
    var subs = (window.SOBEK && window.SOBEK.vehicle && window.SOBEK.vehicle.subsystems) || [];
    if (!subs.length) return;
    var hud = this.root.querySelector('[data-hotspot-layer]');
    if (!hud) return;
    var self = this;

    hud.innerHTML = '';
    this.hotspots = subs.map(function (sub, i) {
      var anchor = new THREE.Vector3(sub.anchor[0], sub.anchor[1], sub.anchor[2]);
      var world = anchor.clone().multiplyScalar(0.5).multiply(self.modelSize).multiplyScalar(self.modelScale);

      var el = document.createElement('div');
      el.className = 'hotspot';
      el.setAttribute('data-id', sub.id);
      el.innerHTML =
        '<button class="hotspot__dot" type="button" aria-label="' + sub.name + '"></button>' +
        '<button class="hotspot__label" type="button">' + String(i + 1).padStart(2, '0') + ' ' + sub.short + '</button>';

      var activate = function () { self.select(sub.id); };
      el.querySelector('.hotspot__dot').addEventListener('click', activate);
      el.querySelector('.hotspot__label').addEventListener('click', activate);
      el.querySelector('.hotspot__dot').addEventListener('mouseenter', function () { self.hover(sub.id); });
      el.querySelector('.hotspot__label').addEventListener('mouseenter', function () { self.hover(sub.id); });
      el.addEventListener('mouseleave', function () { self.hover(null); });

      hud.appendChild(el);
      return { id: sub.id, el: el, world: world, sub: sub };
    });
  };

  RovViewer.prototype.select = function (id) {
    if (this.activeId === id) id = null;
    this.activeId = id;
    var self = this;
    var hit = null;
    this.hotspots.forEach(function (h) {
      var on = h.id === id;
      h.el.classList.toggle('is-active', on);
      h.el.classList.toggle('is-dim', !!id && !on);
      if (on) hit = h;
    });
    if (hit) {
      this.uniforms.uFocus.value.copy(hit.world);
      this.uniforms.uRadius.value = 2.1;
      this.uniforms.uActive.value = 1;
      this.root.dispatchEvent(new CustomEvent('rov:select', { detail: { id: id, subsystem: hit.sub }, bubbles: true }));
    } else {
      this.uniforms.uActive.value = 0;
      this.root.dispatchEvent(new CustomEvent('rov:select', { detail: { id: null, subsystem: null }, bubbles: true }));
    }
    void self;
  };

  RovViewer.prototype.hover = function (id) {
    if (this.activeId) return;
    var hit = null;
    this.hotspots.forEach(function (h) {
      if (h.id === id) hit = h;
      h.el.classList.toggle('is-dim', !!id && h.id !== id);
    });
    if (hit) {
      this.uniforms.uFocus.value.copy(hit.world);
      this.uniforms.uRadius.value = 1.5;
      this.uniforms.uActive.value = 0.65;
    } else {
      this.uniforms.uActive.value = 0;
    }
  };

  RovViewer.prototype._updateHotspots = function () {
    if (!this.hotspots.length) return;
    var w = this.stage.clientWidth;
    var h = this.stage.clientHeight;
    var camPos = this.camera.position;
    var v = new THREE.Vector3();
    var camDir = new THREE.Vector3();

    this.hotspots.forEach(function (hs) {
      v.copy(hs.world).project(this.camera);
      var x = (v.x * 0.5 + 0.5) * w;
      var y = (-v.y * 0.5 + 0.5) * h;
      var facing = camDir.copy(camPos).sub(hs.world).normalize()
        .dot(hs.world.clone().normalize());
      var behind = v.z > 1 || facing < -0.12 || x < -40 || x > w + 40 || y < -30 || y > h + 30;
      hs.el.classList.toggle('is-hidden', behind);
      hs.el.style.transform = 'translate(-50%, -50%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
    }, this);
  };

  /* ---- loop ---- */
  RovViewer.prototype._start = function () {
    if (this.frame) return;
    var self = this;
    var loop = function () {
      self.frame = requestAnimationFrame(loop);
      if (!self.visible || document.hidden) { self.frame = null; return; }
      self._onFrame();
    };
    this.frame = requestAnimationFrame(loop);
  };

  RovViewer.prototype._stop = function () {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = null;
  };

  RovViewer.prototype._onFrame = function () {
    if (this.controls) this.controls.update();
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
    this._updateHotspots();
  };

  RovViewer.prototype._resize = function () {
    if (!this.renderer) return;
    var w = this.stage.clientWidth;
    var h = this.stage.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  /* ---- ui ---- */
  RovViewer.prototype._hideLoading = function () {
    if (this.loading) this.loading.classList.add('is-done');
  };

  RovViewer.prototype._setProgress = function (p) {
    if (!this.bar) return;
    this._setBarIndeterminate(false);
    this.bar.style.width = Math.max(6, Math.min(100, Math.round(p * 100))) + '%';
  };

  RovViewer.prototype._setBarIndeterminate = function (on) {
    if (this.barWrap) this.barWrap.classList.toggle('is-indeterminate', on);
  };

  RovViewer.prototype._showFallback = function (message) {
    if (this.loading) this.loading.classList.add('is-done');
    if (this.fallback) {
      this.fallback.classList.add('is-on');
      var msg = this.fallback.querySelector('[data-fallback-msg]');
      if (msg && message) msg.textContent = message;
    }
    var stage = this.stage;
    if (stage) stage.setAttribute('data-failed', 'true');
  };

  RovViewer.prototype._bindUi = function () {
    var self = this;
    var root = this.root;

    root.querySelectorAll('[data-tool]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tool = btn.getAttribute('data-tool');
        if (tool === 'wireframe') {
          var on = !btn.classList.contains('is-on');
          self.setWireframe(on);
        } else if (tool === 'rotate') {
          self.autoRotate = !self.autoRotate;
          self.controls.autoRotate = self.autoRotate;
          self._syncToolButtons();
        } else if (tool === 'reset') {
          self.reset();
        }
      });
    });

    var fileInput = root.querySelector('[data-file-input]');
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var geo = new THREE.STLLoader().parse(reader.result);
            if (self.model) {
              self.group.remove(self.model);
              self.model.traverse(function (o) { if (o.isMesh && o.geometry) o.geometry.dispose(); });
            }
            self.hotspots.forEach(function (h) { h.el.remove(); });
            self.hotspots = [];
            self.fallback.classList.remove('is-on');
            self._setBarIndeterminate(false);
            self.loading.classList.remove('is-done');
            self._attachGeometry(geo, file.name);
            self._hideLoading();
            self._syncToolButtons();
            self._start();
          } catch (e) {
            var msg = self.fallback.querySelector('[data-fallback-msg]');
            if (msg) msg.textContent = 'That file could not be read as a binary STL.';
          }
        };
        reader.readAsArrayBuffer(file);
      });
    }

    var canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', function () { self.stage.classList.add('is-grabbing'); });
    window.addEventListener('pointerup', function () { self.stage.classList.remove('is-grabbing'); });

    this._syncToolButtons();
  };

  RovViewer.prototype._syncToolButtons = function () {
    var rot = this.root.querySelector('[data-tool="rotate"]');
    if (rot) rot.setAttribute('aria-pressed', String(!!this.autoRotate));
    var wire = this.root.querySelector('[data-tool="wireframe"]');
    if (wire) wire.setAttribute('aria-pressed', String(wire.classList.contains('is-on')));
  };

  RovViewer.prototype.setWireframe = function (on) {
    var btn = this.root.querySelector('[data-tool="wireframe"]');
    if (btn) btn.classList.toggle('is-on', on);
    if (this.material) {
      this.material.wireframe = on;
      this.material.color.copy(on ? this.wireColor : this.baseColor);
      this.material.metalness = on ? 0.1 : 0.92;
      this.material.roughness = on ? 0.9 : 0.34;
      this.material.needsUpdate = true;
    }
    this._syncToolButtons();
  };

  RovViewer.prototype.reset = function () {
    if (!this.homePosition) return;
    this.camera.position.copy(this.homePosition);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
    this.select(null);
  };

  RovViewer.prototype.dispose = function () {
    this._stop();
    if (this.renderer) {
      this.scene.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          var mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(function (m) {
            Object.keys(m).forEach(function (k) {
              var v = m[k];
              if (v && v.isTexture) v.dispose();
            });
            m.dispose();
          });
        }
      });
      if (this.envMap) this.envMap.dispose();
      this.renderer.dispose();
      if (this.renderer.forceContextLoss) this.renderer.forceContextLoss();
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    }
    this.renderer = null;
  };

  /* ------------------------------------------------------------ boot */
  function boot() {
    var roots = document.querySelectorAll('[data-viewer]');
    if (!roots.length) return;
    window.SOBEK_VIEWERS = [];
    Array.prototype.forEach.call(roots, function (root) {
      var v = new RovViewer(root);
      window.SOBEK_VIEWERS.push(v);
      v.init();

      // Let subsystem cards drive the 3D highlight.
      var cards = document.querySelectorAll('[data-subsystem]');
      Array.prototype.forEach.call(cards, function (card) {
        var id = card.getAttribute('data-subsystem');
        card.addEventListener('click', function () {
          if (v.wantHotspots) v.select(id);
        });
        card.addEventListener('mouseenter', function () {
          if (v.wantHotspots) v.hover(id);
        });
        card.addEventListener('mouseleave', function () {
          if (v.wantHotspots) v.hover(null);
        });
      });

      root.addEventListener('rov:select', function (e) {
        var id = e.detail && e.detail.id;
        Array.prototype.forEach.call(document.querySelectorAll('[data-subsystem]'), function (card) {
          card.classList.toggle('is-active', !!id && card.getAttribute('data-subsystem') === id);
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
