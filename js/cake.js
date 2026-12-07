// @ts-nocheck

(function () {
  'use strict';

  let candlesLit = true;
  let cakeTabActive = false;
  let resumeThreeLoop = null;
  let resizeThreeCake = null;
  let extinguishProgress = 0;
  let blowOutTriggeredAt = 0;
  let confettiParticles = [];
  let confettiRunning = false;

  function launchConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ['#A7D8F0', '#D7F0FF', '#FFFFFF', '#7ABCE0', '#F3D9A4', '#203B56'];
    const count = w < 768 ? 95 : 150;

    confettiParticles = Array.from({ length: count }, () => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.35;
      const speed = 5 + Math.random() * 9.5;
      return {
        x: w * (0.25 + Math.random() * 0.5),
        y: h * 0.55 + (Math.random() - 0.5) * 80,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        size: 5 + Math.random() * 7,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.16,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: Math.random() > 0.35 ? 'rect' : 'circle',
        alpha: 1
      };
    });

    if (confettiRunning) return;
    confettiRunning = true;

    function animateConfetti() {
      ctx.clearRect(0, 0, w, h);
      let alive = 0;

      for (let i = 0; i < confettiParticles.length; i++) {
        const p = confettiParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.14;
        p.vx *= 0.992;
        p.rotation += p.vRot;

        if (p.y > h * 0.78) {
          p.alpha -= 0.015;
        }

        if (p.alpha > 0.02 && p.y < h + 40) {
          alive++;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          if (p.shape === 'rect') {
            ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      if (alive > 0) {
        window.requestAnimationFrame(animateConfetti);
      } else {
        ctx.clearRect(0, 0, w, h);
        confettiRunning = false;
      }
    }

    window.requestAnimationFrame(animateConfetti);
  }

  function initThreeCake(container) {
    if (typeof window.THREE === 'undefined') return null;

    const THREE = window.THREE;
    let renderer;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (err) {
      return null;
    }

    const isMobile = window.innerWidth < 768;
    const width = container.clientWidth || 600;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isMobile;
    if (!isMobile) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 3.15, 7.6);
    camera.lookAt(0, 0.72, 0);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xf6fbff, 0xa7d8f0, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
    keyLight.position.set(4.5, 7.5, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbce4fa, 0.65);
    rimLight.position.set(-5, 4, -4);
    scene.add(rimLight);

    // Warm candlelight glow above cake
    const candleGlow = new THREE.PointLight(0xffb85c, 2.4, 9, 1.6);
    candleGlow.position.set(0, 2.85, 0.25);
    scene.add(candleGlow);

    // Master Cake Group 
    const cakeGroup = new THREE.Group();
    cakeGroup.position.y = -0.65;
    cakeGroup.scale.set(0.01, 0.01, 0.01);
    scene.add(cakeGroup);

    // Soft Shadow Plane
    const shadowGeo = new THREE.CircleGeometry(isMobile ? 2.15 : 3.4, 36);
    const shadowMat = isMobile
      ? new THREE.MeshBasicMaterial({ color: 0x203b56, transparent: true, opacity: 0.11, depthWrite: false })
      : new THREE.ShadowMaterial({ opacity: 0.14 });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.58;
    shadowPlane.receiveShadow = !isMobile;
    cakeGroup.add(shadowPlane);

    // Materials
    const porcelainMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12
    });

    const silverRimMat = new THREE.MeshStandardMaterial({
      color: 0xd8e8f2,
      roughness: 0.25,
      metalness: 0.7
    });

    const babyBlueFondant = new THREE.MeshStandardMaterial({
      color: 0xa7d8f0,
      roughness: 0.52,
      metalness: 0.02
    });

    const skyBlueFondant = new THREE.MeshStandardMaterial({
      color: 0xd7f0ff,
      roughness: 0.48,
      metalness: 0.02
    });

    const creamFrosting = new THREE.MeshStandardMaterial({
      color: 0xfbfdff,
      roughness: 0.34,
      metalness: 0.02
    });

    const pearlGold = new THREE.MeshStandardMaterial({
      color: 0xf3d9a4,
      roughness: 0.22,
      metalness: 0.55
    });

    const macaronBlue = new THREE.MeshStandardMaterial({
      color: 0x8ecae6,
      roughness: 0.42,
      metalness: 0.02
    });

    // 1. Porcelain Cake Stand
    const plateTop = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.24, 0.16, 64), porcelainMat);
    plateTop.position.y = -0.02;
    plateTop.receiveShadow = true;
    plateTop.castShadow = true;
    cakeGroup.add(plateTop);

    const plateRim = new THREE.Mesh(new THREE.TorusGeometry(2.34, 0.032, 16, 64), silverRimMat);
    plateRim.rotation.x = Math.PI / 2;
    plateRim.position.y = 0.05;
    cakeGroup.add(plateRim);

    const standStem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 0.46, 32), porcelainMat);
    standStem.position.y = -0.32;
    standStem.castShadow = true;
    cakeGroup.add(standStem);

    const standFoot = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.12, 48), porcelainMat);
    standFoot.position.y = -0.52;
    standFoot.receiveShadow = true;
    cakeGroup.add(standFoot);

    // 2. Bottom Tier (Baby Blue)
    const bottomRadius = 1.72;
    const bottomHeight = 1.05;
    const bottomTier = new THREE.Mesh(
      new THREE.CylinderGeometry(bottomRadius, bottomRadius * 1.015, bottomHeight, 64),
      babyBlueFondant
    );
    bottomTier.position.y = 0.06 + bottomHeight / 2;
    bottomTier.castShadow = true;
    bottomTier.receiveShadow = true;
    cakeGroup.add(bottomTier);

    // Piped buttercream pearls around bottom tier base
    const basePearlCount = 34;
    const pearlGeo = new THREE.SphereGeometry(0.105, 16, 16);
    for (let i = 0; i < basePearlCount; i++) {
      const a = (i / basePearlCount) * Math.PI * 2;
      const pearl = new THREE.Mesh(pearlGeo, creamFrosting);
      pearl.position.set(Math.cos(a) * (bottomRadius + 0.03), 0.12, Math.sin(a) * (bottomRadius + 0.03));
      pearl.scale.set(1, 0.82, 1);
      pearl.castShadow = true;
      cakeGroup.add(pearl);
    }

    // White ganache top cap + graceful drips on bottom tier
    const bottomCap = new THREE.Mesh(
      new THREE.CylinderGeometry(bottomRadius + 0.025, bottomRadius + 0.025, 0.09, 64),
      creamFrosting
    );
    bottomCap.position.y = 0.06 + bottomHeight - 0.02;
    bottomCap.receiveShadow = true;
    cakeGroup.add(bottomCap);

    const dripCount = 26;
    for (let i = 0; i < dripCount; i++) {
      const a = (i / dripCount) * Math.PI * 2;
      const dripLen = 0.18 + ((i * 37) % 10) * 0.036;
      const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, dripLen, 12), creamFrosting);
      drip.position.set(
        Math.cos(a) * (bottomRadius + 0.012),
        0.06 + bottomHeight - dripLen / 2 - 0.03,
        Math.sin(a) * (bottomRadius + 0.012)
      );
      cakeGroup.add(drip);

      const dropTip = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), creamFrosting);
      dropTip.position.set(
        Math.cos(a) * (bottomRadius + 0.012),
        0.06 + bottomHeight - dripLen - 0.03,
        Math.sin(a) * (bottomRadius + 0.012)
      );
      cakeGroup.add(dropTip);
    }

    // 3. Top Tier (Soft Sky Blue)
    const topRadius = 1.15;
    const topHeight = 0.88;
    const topBaseY = 0.06 + bottomHeight;

    const topTier = new THREE.Mesh(
      new THREE.CylinderGeometry(topRadius, topRadius * 1.01, topHeight, 64),
      skyBlueFondant
    );
    topTier.position.y = topBaseY + topHeight / 2;
    topTier.castShadow = true;
    topTier.receiveShadow = true;
    cakeGroup.add(topTier);

    // Champagne pearls around middle seam
    const midPearlCount = 24;
    const smallPearlGeo = new THREE.SphereGeometry(0.078, 14, 14);
    for (let i = 0; i < midPearlCount; i++) {
      const a = (i / midPearlCount) * Math.PI * 2;
      const p = new THREE.Mesh(smallPearlGeo, i % 2 === 0 ? creamFrosting : pearlGold);
      p.position.set(Math.cos(a) * (topRadius + 0.025), topBaseY + 0.06, Math.sin(a) * (topRadius + 0.025));
      cakeGroup.add(p);
    }

    // Frosting crown & pastel baby-blue macarons on top edge
    const topY = topBaseY + topHeight;
    const crownSwirlCount = 12;
    for (let i = 0; i < crownSwirlCount; i++) {
      const a = (i / crownSwirlCount) * Math.PI * 2;
      const r = topRadius - 0.16;

      const swirl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), creamFrosting);
      swirl.scale.set(1.05, 0.78, 1.05);
      swirl.position.set(Math.cos(a) * r, topY + 0.05, Math.sin(a) * r);
      swirl.castShadow = true;
      cakeGroup.add(swirl);

      if (i % 2 === 0) {
        const gem = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), pearlGold);
        gem.position.set(Math.cos(a) * r, topY + 0.16, Math.sin(a) * r);
        cakeGroup.add(gem);
      } else {
        const mac = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 20), macaronBlue);
        mac.position.set(Math.cos(a) * (r + 0.02), topY + 0.13, Math.sin(a) * (r + 0.02));
        mac.rotation.z = 0.25;
        mac.rotation.y = -a;
        cakeGroup.add(mac);
      }
    }

    // 4. Candles & Layered Animated Flames
    const candlePositions = [
      { x: 0, z: 0, h: 0.74 },
      { x: 0.44, z: 0.14, h: 0.62 },
      { x: -0.44, z: 0.14, h: 0.62 },
      { x: 0.26, z: -0.38, h: 0.58 },
      { x: -0.26, z: -0.38, h: 0.58 }
    ];

    const candleWaxWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const candleWaxBlue = new THREE.MeshStandardMaterial({ color: 0x9cd3ee, roughness: 0.35 });
    const wickMat = new THREE.MeshBasicMaterial({ color: 0x2a2f36 });

    const flames = [];
    const smokePuffs = [];

    candlePositions.forEach((cfg, idx) => {
      const candleGroup = new THREE.Group();
      candleGroup.position.set(cfg.x, topY, cfg.z);

      const wax = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.056, cfg.h, 20),
        idx % 2 === 0 ? candleWaxWhite : candleWaxBlue
      );
      wax.position.y = cfg.h / 2;
      wax.castShadow = true;
      candleGroup.add(wax);

      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.054, 0.008, 8, 20),
        pearlGold
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = cfg.h * 0.55;
      candleGroup.add(band);

      const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), wickMat);
      wick.position.y = cfg.h + 0.03;
      candleGroup.add(wick);

      const flameHolder = new THREE.Group();
      flameHolder.position.y = cfg.h + 0.15;

      const outerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.068, 0.22, 16),
        new THREE.MeshBasicMaterial({ color: 0xffa947, transparent: true, opacity: 0.88 })
      );
      flameHolder.add(outerFlame);

      const innerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.036, 0.13, 14),
        new THREE.MeshBasicMaterial({ color: 0xfff4c2, transparent: true, opacity: 0.96 })
      );
      innerFlame.position.y = -0.02;
      flameHolder.add(innerFlame);

      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 14, 14),
        new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0.24, depthWrite: false })
      );
      flameHolder.add(halo);

      candleGroup.add(flameHolder);
      cakeGroup.add(candleGroup);

      flames.push({
        holder: flameHolder,
        phase: idx * 1.4,
        delay: idx * 0.1,
        baseY: cfg.h + 0.15
      });

      for (let s = 0; s < 3; s++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.055 + s * 0.018, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xf4f9fd, transparent: true, opacity: 0, depthWrite: false })
        );
        puff.position.set(cfg.x, topY + cfg.h + 0.1, cfg.z);
        cakeGroup.add(puff);
        smokePuffs.push({
          mesh: puff,
          originX: cfg.x,
          originY: topY + cfg.h + 0.09,
          originZ: cfg.z,
          offset: s * 0.22 + idx * 0.08,
          driftX: (Math.random() - 0.5) * 0.25
        });
      }
    });

    // Pointer Drag-to-Rotate Interaction
    let isDragging = false;
    let prevX = 0;
    let targetRotY = 0.25;
    let currentRotY = 0.25;

    function onPointerDown(e) {
      isDragging = true;
      prevX = e.clientX !== undefined ? e.clientX : e.touches[0].clientX;
    }

    function onPointerMove(e) {
      if (!isDragging) return;
      const clientX = e.clientX !== undefined ? e.clientX : e.touches[0].clientX;
      const dx = clientX - prevX;
      prevX = clientX;
      targetRotY += dx * 0.009;
    }

    function onPointerUp() {
      isDragging = false;
    }

    renderer.domElement.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);

    renderer.domElement.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);

    function handleResize() {
      const w = container.clientWidth || 600;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let entranceT = 0;

    let rafId = null;
    function animate() {
      if (document.hidden || !cakeTabActive) {
        rafId = null;
        return;
      }
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (entranceT < 1) {
        entranceT = Math.min(1, entranceT + dt * 1.15);
        const eased = 1 - Math.pow(1 - entranceT, 3);
        const s = 0.82 + 0.18 * eased;
        cakeGroup.scale.set(s, s, s);
        cakeGroup.position.y = -0.95 + 0.3 * eased;
      } else {
        cakeGroup.position.y = -0.65 + Math.sin(elapsed * 1.4) * 0.035;
      }

      if (!isDragging) {
        targetRotY += dt * 0.22;
      }
      currentRotY += (targetRotY - currentRotY) * 0.08;
      cakeGroup.rotation.y = currentRotY;

      if (candlesLit) {
        extinguishProgress = Math.max(0, extinguishProgress - dt * 2.5);
        const flicker = 2.25 + Math.sin(elapsed * 14) * 0.22 + Math.cos(elapsed * 23) * 0.12;
        candleGlow.intensity = flicker * (1 - extinguishProgress);

        flames.forEach((f) => {
          const sx = 0.94 + Math.sin(elapsed * 11 + f.phase) * 0.09;
          const sy = 0.95 + Math.cos(elapsed * 14 + f.phase) * 0.13;
          f.holder.visible = true;
          f.holder.scale.set(sx, sy, sx);
          f.holder.rotation.z = Math.sin(elapsed * 7 + f.phase) * 0.08;
        });

        smokePuffs.forEach((sp) => {
          sp.mesh.material.opacity = 0;
        });
      } else {
        const sinceBlow = (performance.now() - blowOutTriggeredAt) / 1000;
        candleGlow.intensity = Math.max(0, candleGlow.intensity - dt * 5);

        flames.forEach((f) => {
          const local = Math.max(0, sinceBlow - f.delay);
          const scale = Math.max(0, 1 - local * 4.2);
          f.holder.scale.set(scale, scale * 1.2, scale);
          f.holder.visible = scale > 0.01;
        });

        smokePuffs.forEach((sp) => {
          const t = sinceBlow - sp.offset;
          if (t > 0 && t < 2.1) {
            const p = t / 2.1;
            sp.mesh.position.set(
              sp.originX + sp.driftX * p + Math.sin(p * 6) * 0.04,
              sp.originY + p * 0.95,
              sp.originZ
            );
            const s = 0.7 + p * 1.6;
            sp.mesh.scale.set(s, s, s);
            sp.mesh.material.opacity = Math.sin(p * Math.PI) * 0.34;
          } else {
            sp.mesh.material.opacity = 0;
          }
        });
      }

      renderer.render(scene, camera);
    }

    resumeThreeLoop = () => {
      if (!document.hidden && cakeTabActive && !rafId) {
        clock.getDelta();
        handleResize();
        animate();
      }
    };
    resizeThreeCake = handleResize;

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && cakeTabActive && !rafId) {
        clock.getDelta();
        animate();
      }
    });

    animate();
    return { type: 'three' };
  }
  
  function initFallbackCake(canvas) {
    canvas.style.display = 'block';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 600;
    let h = 420;

    function resize() {
      const parent = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = parent ? parent.clientWidth : 600;
      h = parent ? parent.clientHeight : 420;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize);

    function drawRoundRect(x, y, rw, rh, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + rw, y, x + rw, y + rh, r);
      ctx.arcTo(x + rw, y + rh, x, y + rh, r);
      ctx.arcTo(x, y + rh, x, y, r);
      ctx.arcTo(x, y, x + rw, y, r);
      ctx.closePath();
    }

    function render(time) {
      const t = time * 0.001;
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const baseY = h * 0.78;
      const scale = Math.min(w / 520, h / 420, 1.05);

      ctx.save();
      ctx.translate(cx, baseY + Math.sin(t * 1.6) * 3);
      ctx.scale(scale, scale);

      ctx.fillStyle = 'rgba(32, 59, 86, 0.12)';
      ctx.beginPath();
      ctx.ellipse(0, 36, 155, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      drawRoundRect(-145, 8, 290, 16, 8);
      ctx.fill();
      ctx.fillRect(-16, 22, 32, 18);
      drawRoundRect(-64, 34, 128, 10, 5);
      ctx.fill();

      const grad1 = ctx.createLinearGradient(-115, 0, 115, 0);
      grad1.addColorStop(0, '#96CCE8');
      grad1.addColorStop(0.5, '#B2DFF5');
      grad1.addColorStop(1, '#8CC3E0');
      ctx.fillStyle = grad1;
      drawRoundRect(-115, -76, 230, 84, 14);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      drawRoundRect(-118, -80, 236, 20, 10);
      ctx.fill();
      for (let i = -95; i <= 95; i += 24) {
        const dropH = 14 + (Math.abs(i * 13) % 18);
        drawRoundRect(i - 6, -66, 12, dropH, 6);
        ctx.fill();
      }

      const grad2 = ctx.createLinearGradient(-76, 0, 76, 0);
      grad2.addColorStop(0, '#C7E8FA');
      grad2.addColorStop(0.5, '#E4F5FF');
      grad2.addColorStop(1, '#B8E0F6');
      ctx.fillStyle = grad2;
      drawRoundRect(-76, -144, 152, 68, 12);
      ctx.fill();

      ctx.fillStyle = '#F3D9A4';
      for (let i = -64; i <= 64; i += 16) {
        ctx.beginPath();
        ctx.arc(i, -78, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      const xs = [-44, -22, 0, 22, 44];
      xs.forEach((x, idx) => {
        const ch = idx === 2 ? 48 : 40;
        ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#96CCE8';
        drawRoundRect(x - 5, -144 - ch, 10, ch, 4);
        ctx.fill();

        ctx.fillStyle = '#203B56';
        ctx.fillRect(x - 1, -150 - ch, 2, 6);

        if (candlesLit) {
          const sway = Math.sin(t * 8 + idx) * 2;
          const glow = ctx.createRadialGradient(x + sway, -162 - ch, 2, x + sway, -162 - ch, 22);
          glow.addColorStop(0, 'rgba(255, 204, 112, 0.55)');
          glow.addColorStop(1, 'rgba(255, 204, 112, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(x + sway, -162 - ch, 22, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FFA947';
          ctx.beginPath();
          ctx.ellipse(x + sway, -160 - ch, 5.5, 11, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FFF6C8';
          ctx.beginPath();
          ctx.ellipse(x + sway, -158 - ch, 2.8, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      ctx.restore();
      window.requestAnimationFrame(render);
    }

    window.requestAnimationFrame(render);
  }

  function initCakeExperience() {
    const container = document.getElementById('cakeCanvasContainer');
    const fallbackCanvas = document.getElementById('cakeFallbackCanvas');
    const blowBtn = document.getElementById('blowCandlesBtn');
    const relightBtn = document.getElementById('relightCandlesBtn');
    const wishCard = document.getElementById('finalWishCard');
    const cakeCard = document.getElementById('cakeCard');
    const viewport = document.getElementById('cakeViewport');
    const statusText = document.getElementById('candleStatusText');
    const statusDot = document.getElementById('candleStatusDot');
    const instruction = document.getElementById('cakeInstruction');

    if (!container || !blowBtn) return;

    let cakeMounted = false;

    function mountFallback() {
      if (cakeMounted || !fallbackCanvas) return;
      cakeMounted = true;
      container.style.display = 'none';
      initFallbackCake(fallbackCanvas);
    }

    function mountThreeOrFallback() {
      if (cakeMounted) return;
      const threeInstance = initThreeCake(container);
      if (threeInstance) {
        cakeMounted = true;
      } else {
        mountFallback();
      }
    }

    let threeLoadingStarted = false;

    function ensureCakeLoaded() {
      if (cakeMounted) {
        if (resizeThreeCake) resizeThreeCake();
        if (resumeThreeLoop) resumeThreeLoop();
        return;
      }
      if (typeof window.THREE !== 'undefined') {
        mountThreeOrFallback();
        return;
      }
      if (threeLoadingStarted) return;
      threeLoadingStarted = true;

      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
      script.async = true;

      const fallbackTimer = window.setTimeout(mountFallback, 3200);

      script.onload = () => {
        window.clearTimeout(fallbackTimer);
        mountThreeOrFallback();
      };
      script.onerror = () => {
        window.clearTimeout(fallbackTimer);
        mountFallback();
      };
      document.head.appendChild(script);
    }

    window.addEventListener('glaiza:pagechange', (e) => {
      const page = e.detail && e.detail.page;
      if (page === 'cake') {
        cakeTabActive = true;
        window.requestAnimationFrame(ensureCakeLoaded);
      } else {
        cakeTabActive = false;
      }
    });

    // Mount immediately on standalone pages/surprise.html OR if landed directly on #cake
    const isMultiView = document.querySelectorAll('.page-view[data-page]').length > 1;
    if (!isMultiView || window.location.hash === '#cake' || window.location.hash === '#surprise') {
      cakeTabActive = true;
      window.requestAnimationFrame(ensureCakeLoaded);
    }

    blowBtn.addEventListener('click', () => {
      if (!candlesLit) return;
      candlesLit = false;
      blowOutTriggeredAt = performance.now();

      blowBtn.disabled = true;
      blowBtn.style.display = 'none';
      if (relightBtn) relightBtn.style.display = 'inline-flex';
      if (viewport) viewport.classList.add('is-extinguished');
      if (cakeCard) cakeCard.classList.add('is-celebrating');
      if (statusDot) statusDot.classList.add('is-out');
      if (statusText) statusText.textContent = 'Wish made! Happy Birthday ♡';
      if (instruction) instruction.textContent = 'You deserve good things. Enjoy your day!! ♡';

      window.setTimeout(() => {
        launchConfetti();
      }, 420);

      window.setTimeout(() => {
        if (wishCard) {
          wishCard.classList.add('is-visible');
          wishCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 650);
    });

    if (relightBtn) {
      relightBtn.addEventListener('click', () => {
        candlesLit = true;
        blowBtn.disabled = false;
        blowBtn.style.display = 'inline-flex';
        relightBtn.style.display = 'none';
        if (viewport) viewport.classList.remove('is-extinguished');
        if (cakeCard) cakeCard.classList.remove('is-celebrating');
        if (statusDot) statusDot.classList.remove('is-out');
        if (statusText) statusText.textContent = 'Candles are lit! Make a wish ♡';
        if (instruction) instruction.textContent = 'Take your time, make a wish, and when you\'re ready, tap the button below!';
      });
    }
  }

  document.addEventListener('DOMContentLoaded', initCakeExperience);
})();
