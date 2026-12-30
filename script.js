(function () {
      const gate = document.getElementById('pocket-gate');
      const openBtn = document.getElementById('open-seal-btn');
      const closeBtn = document.getElementById('close-envelope-btn');
      const scenes = Array.from(document.querySelectorAll('.scene'));
      const dots = Array.from(document.querySelectorAll('.page-dot'));
      const particleHost = document.getElementById('ambient-particles');
      const card = document.querySelector('.invitation-card');

      // Page 1: 8 seconds, Page 2: 10 seconds, Page 3: no auto-advance (null)
      const PAGE_DURATIONS_MS = [8000, 10000, null];
      let currentPage = 0;
      let isOpen = false;
      let autoAdvanceTimer = null;

      /* ============================================================
         EMBEDDED MUSIC ("Ed Sheeran - Perfect Piano Cover") 0:24 - 0:49
         ============================================================ */
      const musicBtn = document.getElementById('music-toggle-btn');
      const bgAudio = new Audio("./audio.mp3");
      bgAudio.preload = "auto";
      bgAudio.loop = false;

      let isMusicPlaying = false;
      let isMusicMutedByUser = false;

      const AUDIO_START_SEC = 24;
      const AUDIO_END_SEC = 49; // 0 min 49 sec
      const FADE_OUT_SEC = 4; // Gradually lower volume over the last 4 seconds
      const BASE_VOLUME = 0.85;

      // Ensure playback always starts from 0:24, fades out smoothly, and ends at 0:49
      bgAudio.addEventListener('loadedmetadata', () => {
        if (bgAudio.currentTime < AUDIO_START_SEC || bgAudio.currentTime >= AUDIO_END_SEC) {
          bgAudio.currentTime = AUDIO_START_SEC;
        }
      });

      bgAudio.addEventListener('timeupdate', () => {
        if (!isMusicPlaying) return;
        const remaining = AUDIO_END_SEC - bgAudio.currentTime;
        if (remaining <= 0) {
          stopMusic(false);
          bgAudio.volume = BASE_VOLUME;
        } else if (remaining <= FADE_OUT_SEC) {
          bgAudio.volume = Math.max(0, (remaining / FADE_OUT_SEC) * BASE_VOLUME);
        } else if (bgAudio.currentTime < AUDIO_START_SEC - 0.2) {
          bgAudio.currentTime = AUDIO_START_SEC;
          bgAudio.volume = BASE_VOLUME;
        } else {
          bgAudio.volume = BASE_VOLUME;
        }
      });

      function startMusic(resetToStart = false) {
        if (resetToStart || bgAudio.currentTime < AUDIO_START_SEC || bgAudio.currentTime >= AUDIO_END_SEC) {
          try {
            bgAudio.currentTime = AUDIO_START_SEC;
          } catch (err) {}
        }
        bgAudio.volume = 0.85;
        const playPromise = bgAudio.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              isMusicPlaying = true;
              musicBtn.classList.add('playing');
            })
            .catch(() => {
              isMusicPlaying = false;
              musicBtn.classList.remove('playing');
            });
        } else {
          isMusicPlaying = true;
          musicBtn.classList.add('playing');
        }
      }

      function stopMusic(resetPosition = false) {
        isMusicPlaying = false;
        musicBtn.classList.remove('playing');
        bgAudio.pause();
        if (resetPosition) {
          try {
            bgAudio.currentTime = AUDIO_START_SEC;
          } catch (err) {}
        }
      }

      musicBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isMusicPlaying) {
          isMusicMutedByUser = true;
          stopMusic(false);
        } else {
          isMusicMutedByUser = false;
          startMusic(false);
        }
      });

      /* Generate delicate drifting golden light motes */
      function spawnMotes() {
        const count = 18;
        for (let i = 0; i < count; i++) {
          const mote = document.createElement('span');
          mote.className = 'mote';
          const size = 2.5 + Math.random() * 4.5;
          mote.style.width = size + 'px';
          mote.style.height = size + 'px';
          mote.style.left = (8 + Math.random() * 84) + '%';
          mote.style.bottom = (10 + Math.random() * 55) + '%';
          mote.style.setProperty('--drift', ((Math.random() - 0.5) * 34).toFixed(1) + 'px');
          mote.style.animationDuration = (6.5 + Math.random() * 6) + 's';
          mote.style.animationDelay = (-Math.random() * 8) + 's';
          particleHost.appendChild(mote);
        }
      }

      function clearAutoAdvance() {
        if (autoAdvanceTimer) {
          clearTimeout(autoAdvanceTimer);
          autoAdvanceTimer = null;
        }
        dots.forEach((dot) => dot.classList.remove('auto-progress'));
      }

      function scheduleAutoAdvance() {
        clearAutoAdvance();
        const duration = PAGE_DURATIONS_MS[currentPage];
        if (!isOpen || !duration || currentPage >= scenes.length - 1) return;

        const activeDot = dots[currentPage];
        if (activeDot) {
          activeDot.style.setProperty('--dot-duration', (duration / 1000) + 's');
          void activeDot.offsetWidth;
          activeDot.classList.add('auto-progress');
        }

        autoAdvanceTimer = setTimeout(() => {
          if (isOpen && currentPage < scenes.length - 1) {
            goToPage(currentPage + 1, { keepAuto: true });
          }
        }, duration);
      }

      function goToPage(index, options = {}) {
        const { keepAuto = false } = options;
        const clamped = Math.max(0, Math.min(scenes.length - 1, index));
        currentPage = clamped;

        scenes.forEach((scene, idx) => {
          scene.classList.toggle('active', idx === clamped);
          if (idx === clamped) {
            scene.scrollTop = 0;
          }
        });

        dots.forEach((dot, idx) => {
          dot.classList.toggle('active', idx === clamped);
          dot.classList.remove('auto-progress');
        });

        if (keepAuto && clamped < scenes.length - 1) {
          scheduleAutoAdvance();
        } else {
          clearAutoAdvance();
        }
      }

      function openEnvelope() {
        if (isOpen) return;
        isOpen = true;
        if (!isMusicMutedByUser) {
          startMusic(true);
        }
        goToPage(0, { keepAuto: false });
        gate.classList.add('opening');

        // Start timed sequence (Page 1: 8s, Page 2: 10s, Page 3: stays open)
        scheduleAutoAdvance();

        setTimeout(() => {
          gate.classList.add('gate-hidden');
        }, 1350);
      }

      function closeEnvelope() {
        isOpen = false;
        clearAutoAdvance();
        stopMusic(true);
        gate.classList.remove('gate-hidden');
        requestAnimationFrame(() => {
          gate.classList.remove('opening');
        });
        setTimeout(() => {
          goToPage(0, { keepAuto: false });
        }, 500);
      }

      /* Tap anywhere on the envelope cover or wax seal to open */
      gate.addEventListener('click', openEnvelope);
      openBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openEnvelope();
      });

      /* Close Envelope button on the final page */
      closeBtn.addEventListener('click', closeEnvelope);

      dots.forEach((dot) => {
        dot.addEventListener('click', () => {
          const target = Number(dot.dataset.page);
          goToPage(target, { keepAuto: false });
        });
      });

      /* Touch Swipe Navigation (Horizontal) */
      let touchStartX = 0;
      let touchStartY = 0;

      card.addEventListener(
        'touchstart',
        (e) => {
          if (!isOpen || e.touches.length !== 1) return;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        },
        { passive: true }
      );

      card.addEventListener(
        'touchend',
        (e) => {
          if (!isOpen || e.changedTouches.length !== 1) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            if (dx < 0) {
              goToPage(currentPage + 1, { keepAuto: false });
            } else {
              goToPage(currentPage - 1, { keepAuto: false });
            }
          }
        },
        { passive: true }
      );

      /* Keyboard Arrow & Enter/Space Navigation */
      document.addEventListener('keydown', (e) => {
        if (!isOpen) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openEnvelope();
          }
          return;
        }
        if (e.key === 'ArrowRight') {
          goToPage(currentPage + 1, { keepAuto: false });
        } else if (e.key === 'ArrowLeft') {
          goToPage(currentPage - 1, { keepAuto: false });
        }
      });

      spawnMotes();
    })();
