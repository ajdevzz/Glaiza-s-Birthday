// @ts-nocheck

(function () {
  'use strict';

  function loadFontsAfterPaint() {
    if (navigator.onLine === false) return;
    window.setTimeout(() => {
      if (document.getElementById('glaizaFonts')) return;
      const link = document.createElement('link');
      link.id = 'glaizaFonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap';
      document.head.appendChild(link);
    }, 250);
  }

  function initCakeAudio() {
    const audioEl = document.getElementById('birthdayAudio');
    const introModal = document.getElementById('soundIntroModal');
    if (!audioEl || !introModal) return;

    const isSubpage = window.location.pathname.includes('/pages/');
    const assetPrefix = isSubpage ? '../' : '';
    const webmUrl = assetPrefix + 'assets/audio/happy-birthday-piano.webm';
    const wavUrl = assetPrefix + 'assets/audio/happy-birthday-piano.wav';
    const isMultiView = document.querySelectorAll('.page-view[data-page]').length > 1;

    const enterWithMusicBtn = document.getElementById('enterWithMusicBtn');
    const enterQuietBtn = document.getElementById('enterQuietBtn');
    const introVolSlider = document.getElementById('introVolumeSlider');
    const introVolValue = document.getElementById('introVolumeValue');

    const soundBtn = document.getElementById('soundToggle');
    const navVolSlider = document.getElementById('volumeSlider');
    const navVolValue = document.getElementById('volumeValue');
    const volPopoverBtn = document.getElementById('volumeToggleBtn');
    const volPopover = document.getElementById('volumePopover');

    let isOnCakeTab = false;
    let isPlaying = false;
    let volume = 0.75;
    let wasPlayingBeforeHide = false;
    let playToken = 0;
    let activeMode = 'none'; // 'buffer' | 'html5' | 'synth'

    let audioCtx = null;
    let masterGain = null;
    let decodedBuffer = null;
    let bufferSource = null;
    let bufferStartTime = 0;
    let pausedOffset = 0;

    // Built-in felt-piano emergency fallback
    let synthTimer = null;
    let synthNoteIdx = 0;
    let synthNextTime = 0;

    const N = {
      F2: 87.31, Bb2: 116.54, C3: 130.81, D3: 146.83, E3: 164.81,
      F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, C4: 261.63,
      D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00,
      Bb4: 466.16, C5: 523.25
    };
    const BEAT_SEC = 0.625;
    const SCORE = [
      { m: N.C4,  c: [],                       d: 0.72, v: 0.80 },
      { m: N.C4,  c: [],                       d: 0.30, v: 0.74 },
      { m: N.D4,  c: [N.F2, N.C3, N.A3],       d: 1.00, v: 0.92 },
      { m: N.C4,  c: [N.F3],                   d: 1.00, v: 0.84 },
      { m: N.F4,  c: [N.A3],                   d: 1.00, v: 0.96 },
      { m: N.E4,  c: [N.C3, N.G3, N.Bb3],      d: 2.20, v: 0.88 },
      { m: N.C4,  c: [],                       d: 0.72, v: 0.80 },
      { m: N.C4,  c: [],                       d: 0.30, v: 0.74 },
      { m: N.D4,  c: [N.C3, N.G3, N.Bb3],      d: 1.00, v: 0.92 },
      { m: N.C4,  c: [N.E3],                   d: 1.00, v: 0.84 },
      { m: N.G4,  c: [N.Bb3],                  d: 1.00, v: 0.98 },
      { m: N.F4,  c: [N.F2, N.C3, N.A3],       d: 2.20, v: 0.90 },
      { m: N.C4,  c: [],                       d: 0.72, v: 0.82 },
      { m: N.C4,  c: [],                       d: 0.30, v: 0.76 },
      { m: N.C5,  c: [N.F2, N.C3, N.A3],       d: 1.05, v: 1.00 },
      { m: N.A4,  c: [N.F3],                   d: 1.00, v: 0.90 },
      { m: N.F4,  c: [N.Bb2, N.F3, N.D4],      d: 1.00, v: 0.88 },
      { m: N.E4,  c: [N.D3],                   d: 1.00, v: 0.84 },
      { m: N.D4,  c: [N.Bb2, N.F3, N.A3],      d: 1.95, v: 0.84 },
      { m: N.Bb4, c: [],                       d: 0.72, v: 0.90 },
      { m: N.Bb4, c: [],                       d: 0.32, v: 0.82 },
      { m: N.A4,  c: [N.C3, N.F3, N.A3],       d: 1.05, v: 0.94 },
      { m: N.F4,  c: [N.C3, N.G3, N.Bb3],      d: 1.05, v: 0.88 },
      { m: N.G4,  c: [N.C3, N.E3, N.Bb3],      d: 1.15, v: 0.92 },
      { m: N.F4,  c: [N.F2, N.C3, N.A3, N.C4], d: 3.80, v: 0.90 }
    ];

    function ensureAudioContext() {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
        masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(volume, audioCtx.currentTime);
        masterGain.connect(audioCtx.destination);
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return true;
    }

    function decodeBytes(bytes) {
      return new Promise((resolve, reject) => {
        const res = audioCtx.decodeAudioData(
          bytes.slice(0),
          (buf) => resolve(buf),
          (err) => reject(err)
        );
        if (res && typeof res.then === 'function') {
          res.then(resolve).catch(reject);
        }
      });
    }

    function syncVolumeUI() {
      const pct = Math.round(volume * 100);
      audioEl.volume = volume;
      if (masterGain && audioCtx) {
        const gainVal = activeMode === 'synth' ? volume * 0.62 : volume;
        masterGain.gain.setTargetAtTime(gainVal, audioCtx.currentTime, 0.02);
      }
      if (navVolSlider) navVolSlider.value = String(pct);
      if (navVolValue) navVolValue.textContent = pct + '%';
      if (introVolSlider) introVolSlider.value = String(pct);
      if (introVolValue) introVolValue.textContent = pct + '%';
    }

    function setVolumePercent(val) {
      volume = Math.max(0, Math.min(1, Number(val) / 100));
      syncVolumeUI();
    }

    function updateSoundButton() {
      if (!soundBtn) return;
      const labelEl = soundBtn.querySelector('.sound-toggle__label');
      soundBtn.classList.toggle('is-playing', isPlaying);
      soundBtn.setAttribute('aria-pressed', String(isPlaying));
      soundBtn.setAttribute('aria-label', isPlaying ? 'Pause Happy Birthday piano' : 'Play Happy Birthday piano');
      if (labelEl) {
        labelEl.textContent = isPlaying ? 'Piano On' : 'Piano Off';
      }
    }

    function stopAllSources() {
      if (bufferSource) {
        if (decodedBuffer && audioCtx) {
          pausedOffset = (audioCtx.currentTime - bufferStartTime) % decodedBuffer.duration;
        }
        try { bufferSource.stop(); } catch (e) {}
        try { bufferSource.disconnect(); } catch (e) {}
        bufferSource = null;
      }
      if (synthTimer) {
        window.clearInterval(synthTimer);
        synthTimer = null;
      }
      if (!audioEl.paused) {
        audioEl.pause();
      }
    }

    function startBufferPlayback() {
      if (!audioCtx || !decodedBuffer) return;
      stopAllSources();
      activeMode = 'buffer';
      masterGain.gain.setValueAtTime(volume, audioCtx.currentTime);

      const src = audioCtx.createBufferSource();
      src.buffer = decodedBuffer;
      src.loop = true;
      src.connect(masterGain);

      const offset = pausedOffset % decodedBuffer.duration;
      bufferStartTime = audioCtx.currentTime - offset;
      src.start(0, offset);
      bufferSource = src;

      isPlaying = true;
      updateSoundButton();
    }

    function scheduleSynthTone(freq, startTime, durSec, vel, isChord) {
      if (!audioCtx || !masterGain) return;
      const peak = (isChord ? 0.14 : 0.34) * vel;
      const decay = Math.max(1.2, durSec * 1.45);

      const gain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isChord ? 1150 : 2300, startTime);
      filter.frequency.exponentialRampToValueAtTime(isChord ? 380 : 620, startTime + decay);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(peak * 0.42, startTime + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + decay);

      const osc1 = audioCtx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, startTime);

      const osc2 = audioCtx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      const g2 = audioCtx.createGain();
      g2.gain.setValueAtTime(0.24, startTime);

      osc1.connect(filter);
      osc2.connect(g2);
      g2.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + decay + 0.04);
      osc2.stop(startTime + decay + 0.04);
    }

    function startSynthFallback() {
      if (!ensureAudioContext()) return;
      stopAllSources();
      activeMode = 'synth';
      masterGain.gain.setValueAtTime(volume * 0.62, audioCtx.currentTime);

      synthNextTime = audioCtx.currentTime + 0.04;
      isPlaying = true;
      updateSoundButton();

      const pump = () => {
        if (!isPlaying || activeMode !== 'synth' || !audioCtx) return;
        while (synthNextTime < audioCtx.currentTime + 0.30) {
          const step = SCORE[synthNoteIdx % SCORE.length];
          const durSec = step.d * BEAT_SEC;
          if (step.m) scheduleSynthTone(step.m, synthNextTime, durSec, step.v, false);
          if (step.c && step.c.length) {
            step.c.forEach((f, idx) => {
              scheduleSynthTone(f, synthNextTime + idx * 0.025, durSec + 0.6, step.v * 0.85, true);
            });
          }
          synthNextTime += durSec;
          synthNoteIdx = (synthNoteIdx + 1) % SCORE.length;
        }
      };

      pump();
      synthTimer = window.setInterval(pump, 60);
    }

    function startHtml5Audio(token) {
      stopAllSources();
      audioEl.loop = true;
      audioEl.volume = volume;
      const p = audioEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (token !== playToken || !isOnCakeTab) {
            audioEl.pause();
            return;
          }
          activeMode = 'html5';
          isPlaying = true;
          updateSoundButton();
        }).catch(() => {
          if (token !== playToken || !isOnCakeTab) return;
          startSynthFallback();
        });
      } else {
        activeMode = 'html5';
        isPlaying = true;
        updateSoundButton();
      }
    }

    function fetchAndDecode(url) {
      return window.fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('HTTP ' + res.status))))
        .then((bytes) => decodeBytes(bytes));
    }

    function playAudio() {
      const token = ++playToken;
      const hasWebAudio = ensureAudioContext();

      if (hasWebAudio && decodedBuffer) {
        startBufferPlayback();
        return;
      }

      const isFileProto = window.location.protocol === 'file:';
      if (!hasWebAudio || isFileProto || typeof window.fetch !== 'function') {
        startHtml5Audio(token);
        return;
      }

      // Try WebM/Opus first (your uploaded track), then WAV fallback (for iOS), then HTML5 <audio>
      let settled = false;
      const safetyTimer = window.setTimeout(() => {
        if (!settled && token === playToken && isOnCakeTab) {
          settled = true;
          startHtml5Audio(token);
        }
      }, 1500);

      fetchAndDecode(webmUrl)
        .catch(() => fetchAndDecode(wavUrl))
        .then((buf) => {
          decodedBuffer = buf;
          if (settled || token !== playToken || !isOnCakeTab) return;
          settled = true;
          window.clearTimeout(safetyTimer);
          startBufferPlayback();
        })
        .catch(() => {
          if (settled || token !== playToken || !isOnCakeTab) return;
          settled = true;
          window.clearTimeout(safetyTimer);
          startHtml5Audio(token);
        });
    }

    function pauseAudio() {
      playToken += 1;
      stopAllSources();
      isPlaying = false;
      updateSoundButton();
    }

    function openIntroModal() {
      introModal.classList.remove('is-closing');
      introModal.style.display = 'flex';
      introModal.style.opacity = '1';
      introModal.classList.add('is-visible');
      introModal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      document.body.style.overflow = 'hidden';
    }

    function closeIntroModal() {
      introModal.classList.add('is-closing');
      introModal.style.opacity = '0';
      document.body.classList.remove('modal-open');
      document.body.style.overflow = '';
      window.setTimeout(() => {
        introModal.style.display = 'none';
        introModal.classList.remove('is-visible', 'is-closing');
        introModal.setAttribute('aria-hidden', 'true');
      }, 280);
    }

    // Respond to instant tab switches
    window.addEventListener('glaiza:pagechange', (e) => {
      const page = e.detail && e.detail.page;
      if (page === 'cake') {
        isOnCakeTab = true;
        openIntroModal();
      } else {
        isOnCakeTab = false;
        pauseAudio();
        if (volPopover) volPopover.classList.remove('is-open');
        if (introModal.classList.contains('is-visible')) {
          closeIntroModal();
        }
      }
    });

    if (enterWithMusicBtn) {
      enterWithMusicBtn.addEventListener('click', () => {
        playAudio();
        closeIntroModal();
      });
    }

    if (enterQuietBtn) {
      enterQuietBtn.addEventListener('click', () => {
        pauseAudio();
        closeIntroModal();
      });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        wasPlayingBeforeHide = isPlaying;
        if (isPlaying) {
          stopAllSources();
          isPlaying = false;
          updateSoundButton();
        }
      } else if (wasPlayingBeforeHide && isOnCakeTab) {
        wasPlayingBeforeHide = false;
        playAudio();
      }
    });

    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        if (isPlaying) pauseAudio();
        else playAudio();
      });
    }

    if (navVolSlider) {
      navVolSlider.addEventListener('input', (e) => setVolumePercent(e.target.value));
    }
    if (introVolSlider) {
      introVolSlider.addEventListener('input', (e) => setVolumePercent(e.target.value));
    }

    if (volPopoverBtn && volPopover) {
      volPopoverBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = volPopover.classList.toggle('is-open');
        volPopoverBtn.setAttribute('aria-expanded', String(open));
      });

      document.addEventListener('click', (e) => {
        if (volPopover.classList.contains('is-open') && !volPopover.contains(e.target) && e.target !== volPopoverBtn) {
          volPopover.classList.remove('is-open');
          volPopoverBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    if (!isMultiView || window.location.hash === '#cake' || window.location.hash === '#surprise') {
      isOnCakeTab = true;
      openIntroModal();
    }

    syncVolumeUI();
    updateSoundButton();
  }

  function boot() {
    initCakeAudio();
    loadFontsAfterPaint();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
