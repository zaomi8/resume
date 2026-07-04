const videos = {
  scene1: document.getElementById('scene1Video'),
  transition: document.getElementById('transitionVideo'),
  scene2: document.getElementById('scene2Video'),
  scene2Idle: document.getElementById('scene2IdleVideo'),
  scene3: document.getElementById('scene3Video'),
  scene3Loop: document.getElementById('scene3LoopVideo'),
};

const siteShell = document.querySelector('.site-shell');
const contentTrack = document.getElementById('contentTrack');
const introOverlay = document.getElementById('introOverlay');
const introEnterBtn = document.getElementById('introEnterBtn');
const introAudio = document.getElementById('introAudio');
const enterBtn = document.getElementById('enterBtn');
const progressBar = document.getElementById('progressBar');
const stateText = document.getElementById('stateText');
const navDots = [...document.querySelectorAll('.nav-dot')];
const mobilePrevBtn = document.querySelector('[data-mobile-prev]');
const mobileNextBtn = document.querySelector('[data-mobile-next]');
const scene2Cards = document.querySelector('.project-cards-grid, .content-grid');
const feedbackForm = document.getElementById('feedbackForm');
const feedbackToast = document.getElementById('feedbackToast');
const feedbackSubmit = feedbackForm?.querySelector('.feedback-submit');
const FORMSPREE_ENDPOINT = "https://formspree.io/f/xeewdkap";

let isIntroActive = true;
let phase = 'scene1-idle';
let isLocked = false;
let transitionDuration = 8.833;
let scene2Duration = 8.767;
let scene2IdleStarted = false;
let lastWheelAt = 0;
let touchStartY = 0;
let touchStartX = 0;
let isTouching = false;
let lastTouchAt = 0;
let scene2SkipStarted = false;
let scene3LoopStarted = false;
let isScene2Leaving = false;
let scene2ExitTimer = null;
const scene2ExitDelay = 320;
const TOUCH_THRESHOLD = 60;
const TOUCH_THROTTLE_MS = 680;
const INTERACTIVE_TOUCH_SELECTOR = 'button, a, input, textarea, select, label, .project-modal-card, .audio-control-panel, .mobile-scene-controls';

const updateAppHeight = () => {
  const height = window.visualViewport?.height || window.innerHeight;
  document.documentElement.style.setProperty('--app-height', `${height}px`);
};

const isMobileViewport = () => window.matchMedia('(max-width: 768px)').matches;

const setRootDuration = () => {
  const ms = Math.max(1200, transitionDuration * 1000);
  document.documentElement.style.setProperty('--transition-ms', `${ms}ms`);
};

const readMetadata = async () => {
  await Promise.all(Object.values(videos).map(video => new Promise(resolve => {
    if (Number.isFinite(video.duration) && video.duration > 0) return resolve();
    video.addEventListener('loadedmetadata', resolve, { once: true });
  })));

  if (Number.isFinite(videos.transition.duration)) transitionDuration = videos.transition.duration;
  if (Number.isFinite(videos.scene2.duration)) scene2Duration = videos.scene2.duration;
  setRootDuration();
};

const showOnly = (visibleKeys) => {
  Object.entries(videos).forEach(([key, video]) => {
    const isVisible = visibleKeys.includes(key);
    if (!isVisible && key === 'scene1') video.style.opacity = '';
    video.classList.toggle('is-visible', isVisible);
  });
};

const safePlay = (video) => {
  const promise = video.play();
  if (promise && typeof promise.catch === 'function') {
    promise.catch(() => {});
  }
};

const waitForVideoReady = (video) => new Promise(resolve => {
  if (video.readyState >= 2) {
    resolve();
    return;
  }

  const done = () => {
    video.removeEventListener('loadeddata', done);
    video.removeEventListener('canplay', done);
    video.removeEventListener('error', done);
    resolve();
  };

  video.addEventListener('loadeddata', done, { once: true });
  video.addEventListener('canplay', done, { once: true });
  video.addEventListener('error', done, { once: true });
  video.load();
});

const runWhenVideoCompletes = (video, fallbackMs, callback) => {
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    video.removeEventListener('ended', finish);
    window.clearTimeout(timer);
    callback();
  };
  const timer = window.setTimeout(finish, fallbackMs);
  video.addEventListener('ended', finish, { once: true });
};

const pauseExcept = (activeKeys) => {
  Object.entries(videos).forEach(([key, video]) => {
    if (!activeKeys.includes(key)) video.pause();
  });
};

const resetScene2Exit = ({ clearTimer = true } = {}) => {
  isScene2Leaving = false;
  if (clearTimer && scene2ExitTimer) {
    window.clearTimeout(scene2ExitTimer);
    scene2ExitTimer = null;
  }
  scene2Cards?.classList.remove('is-leaving');
};

const resetScene3Videos = () => {
  scene3LoopStarted = false;
  videos.scene3.onended = null;
  videos.scene3.pause();
  videos.scene3Loop.pause();
  videos.scene3.currentTime = 0;
  videos.scene3Loop.currentTime = 0;
  videos.scene3.style.transition = '';
  videos.scene3Loop.style.transition = '';
  videos.scene3.style.opacity = '0';
  videos.scene3Loop.style.opacity = '0';
  videos.scene3Loop.classList.remove('is-visible');
};

const playScene3Loop = () => {
  if (scene3LoopStarted) return;

  scene3LoopStarted = true;
  videos.scene3Loop.currentTime = 0;
  videos.scene3Loop.style.transition = 'opacity 420ms ease';
  videos.scene3.style.transition = 'opacity 420ms ease';
  videos.scene3Loop.classList.add('is-visible');
  safePlay(videos.scene3Loop);

  requestAnimationFrame(() => {
    videos.scene3Loop.style.opacity = '1';
    videos.scene3.style.opacity = '0';
  });

  window.setTimeout(() => {
    if (scene3LoopStarted) videos.scene3.pause();
  }, 460);
};

const playScene3Intro = async ({ holdVisibleKeys = [] } = {}) => {
  resetScene3Videos();
  videos.scene3.currentTime = 0;
  videos.scene3Loop.load();
  await waitForVideoReady(videos.scene3);

  showOnly([...holdVisibleKeys, 'scene3']);
  videos.scene3.onended = playScene3Loop;
  safePlay(videos.scene3);

  requestAnimationFrame(() => {
    videos.scene3.style.transition = 'opacity 0.8s ease';
    videos.scene3.style.opacity = '1';
  });

  if (holdVisibleKeys.length > 0) {
    window.setTimeout(() => {
      showOnly(['scene3']);
      holdVisibleKeys.forEach(key => {
        videos[key].pause();
      });
    }, 520);
  }
};

const handleEnter = async () => {
  if (!isIntroActive) return;

  // 馃幍 瑙﹀彂闊抽鎾斁
  if (window.audioControllerInstance) {
    try {
      await window.audioControllerInstance.play();
    } catch (error) {
      console.warn('闊抽鑷姩鎾斁澶辫触锛堟祻瑙堝櫒绛栫暐锛?', error);
    }
  }

  isIntroActive = false;
  introOverlay.classList.add('is-leaving');
  introOverlay.setAttribute('aria-hidden', 'true');

  introOverlay.addEventListener('transitionend', () => {
    introOverlay.hidden = true;
  }, { once: true });
  window.setTimeout(() => {
    introOverlay.hidden = true;
  }, 920);
};

const updateDots = (active) => {
  navDots.forEach(dot => {
    const dotScene = dot.dataset.scene || dot.dataset.go;
    dot.classList.toggle('is-active', dotScene === active || (dotScene === '1' && active === 'scene1') || (dotScene === '2' && active === 'scene2') || (dotScene === '3' && active === 'scene3') || (dotScene === '4' && active === 'scene4'));
  });
};

const setPhase = (nextPhase) => {
  phase = nextPhase;
  document.body.dataset.phase = nextPhase.replace('-idle', '').replace('-intro', '');

  const label = {
    'scene1-idle': 'SCENE 01 Idle Loop',
    'transition': 'SCENE 02 PORTFOLIO SHOW',
    'scene2-intro': 'SCENE 02 PORTFOLIO SHOW',
    'scene2-idle': 'SCENE 02 PORTFOLIO SHOW',
    'scene3-idle': 'SCENE 03 EXPERIENCE TIMELINE',
    'scene4-idle': 'SCENE 04 CONTACT FEEDBACK',
    'transition-2-3': 'SCENE 02 PORTFOLIO SHOW',
    'transition-3-2': 'SCENE 03 EXPERIENCE TIMELINE',
    'transition-3-4': 'SCENE 03 EXPERIENCE TIMELINE',
    'transition-4-3': 'SCENE 04 CONTACT FEEDBACK',
  }[nextPhase] || nextPhase;

  stateText.textContent = label;

  if (nextPhase.startsWith('scene4') || nextPhase === 'transition-3-4') {
    updateDots('scene4');
  } else if (nextPhase.startsWith('scene3') || nextPhase === 'transition-4-3') {
    updateDots('scene3');
  } else if (nextPhase.startsWith('scene2')) {
    updateDots('scene2');
  } else {
    updateDots('scene1');
  }
};

const resetProgress = () => {
  progressBar.style.width = '0%';
};

const frameLoop = () => {
  if (phase === 'transition') {
    const pct = Math.min(100, (videos.transition.currentTime / transitionDuration) * 100);
    progressBar.style.width = `${pct}%`;
  }

  if (phase === 'scene2-intro') {
    const idleStart = Math.max(0, scene2Duration - 1.02);
    const pct = Math.min(100, (videos.scene2.currentTime / scene2Duration) * 100);
    progressBar.style.width = `${pct}%`;

    // Switch to the last-second loop near the end of scene2.
    if (!scene2IdleStarted && videos.scene2.currentTime >= idleStart) {
      scene2IdleStarted = true;
      videos.scene2Idle.currentTime = 0;
      safePlay(videos.scene2Idle);
      showOnly(['scene2Idle']);
      setPhase('scene2-idle');
      pauseExcept(['scene2Idle']);
      progressBar.style.width = '100%';
      isLocked = false;
    }
  }

  requestAnimationFrame(frameLoop);
};

const goScene2 = async () => {
  if (isLocked || phase !== 'scene1-idle') return;
  isLocked = true;
  scene2IdleStarted = false;
  scene2SkipStarted = false;
  resetProgress();

  videos.scene1.style.opacity = '';
  contentTrack.classList.add('is-moving');
  setPhase('transition');
  showOnly(['transition']);
  pauseExcept(['transition']);

  videos.transition.currentTime = 0;
  safePlay(videos.transition);

  // Start scene2 when the transition video ends; mobile browsers sometimes miss ended.
  runWhenVideoCompletes(videos.transition, (transitionDuration * 1000) + 700, () => {
    videos.scene2.style.transition = '';
    videos.scene2.style.opacity = '1';
    showOnly(['scene2']);
    pauseExcept(['scene2']);

    videos.scene2.currentTime = 0;
    setPhase('scene2-intro');
    safePlay(videos.scene2);
  });
};

const goScene1 = ({ force = false } = {}) => {
  if (!force && (isLocked || phase === 'transition')) return;
  isLocked = true;
  scene2IdleStarted = true;
  resetScene2Exit();

  contentTrack.classList.add('is-moving');
  contentTrack.style.transition = 'transform 520ms var(--ease-cinema)';
  contentTrack.style.transform = 'translate3d(0,0,0)';

  videos.transition.pause();
  videos.scene2.pause();
  videos.scene2Idle.pause();
  videos.transition.currentTime = 0;
  videos.scene2.currentTime = 0;
  videos.scene2Idle.currentTime = 0;
  videos.transition.style.opacity = '0';
  videos.scene2.style.opacity = '0';
  videos.scene2Idle.style.opacity = '0';
  videos.scene2.style.transition = '';
  videos.scene2Idle.style.transition = '';
  videos.scene1.style.opacity = '1';
  showOnly(['scene1']);
  pauseExcept(['scene1']);
  videos.scene1.currentTime = 0;
  safePlay(videos.scene1);

  document.body.dataset.phase = 'scene1';
  setTimeout(() => {
    contentTrack.classList.remove('is-moving');
    contentTrack.style.transition = '';
    contentTrack.style.transform = '';
    videos.transition.style.opacity = '';
    videos.scene2.style.opacity = '';
    videos.scene2Idle.style.opacity = '';
    videos.scene1.style.opacity = '';
    setPhase('scene1-idle');
    resetProgress();
    isLocked = false;
    scene2SkipStarted = false;

    // Notify systems of scene change
    window.dispatchEvent(new CustomEvent('scene:change', { detail: { scene: 1 } }));
  }, 560);
};

const goScene3 = ({ skipScene2Intro = false, fromScene2Exit = false } = {}) => {
  const canEnterFromScene2Intro = skipScene2Intro && phase === 'scene2-intro';
  if (scene2SkipStarted || (!canEnterFromScene2Intro && (isLocked || phase !== 'scene2-idle'))) return;

  if (canEnterFromScene2Intro) {
    scene2SkipStarted = true;
    scene2IdleStarted = true;
  }

  isLocked = true;
  contentTrack.classList.add('is-moving');
  contentTrack.style.transform = 'translateX(-100vw)';
  setPhase('transition-2-3');

  const outgoingKey = canEnterFromScene2Intro ? 'scene2' : 'scene2Idle';
  videos[outgoingKey].style.transition = '';
  videos[outgoingKey].style.opacity = '1';

  setTimeout(async () => {
    showOnly([outgoingKey]);

    // Fade in scene3 intro first; keep scene2 visible until scene3 is on screen.
    await playScene3Intro({ holdVisibleKeys: [outgoingKey] });

    // Scroll to scene3
    contentTrack.style.transition = `transform ${transitionDuration * 1000}ms var(--ease-cinema)`;
    contentTrack.style.transform = 'translateX(-200vw)';

    setTimeout(() => {
      phase = 'scene3-idle';
      isLocked = false;
      updateDots('scene3');
      scene2SkipStarted = false;
      resetScene2Exit({ clearTimer: false });

      // Notify gallery system
      window.dispatchEvent(new CustomEvent('scene:change', { detail: { scene: 3 } }));
    }, transitionDuration * 1000);

  }, fromScene2Exit ? 0 : (canEnterFromScene2Intro ? 120 : 800));
};

const startScene2ExitToScene3 = ({ skipScene2Intro = false } = {}) => {
  if (isScene2Leaving || scene2SkipStarted) return;
  if (phase !== 'scene2-idle' && phase !== 'scene2-intro') return;

  isScene2Leaving = true;
  isLocked = true;
  scene2Cards?.classList.add('is-leaving');

  const visibleScene2Key = phase === 'scene2-idle' ? 'scene2Idle' : 'scene2';
  showOnly([visibleScene2Key]);
  safePlay(videos[visibleScene2Key]);

  scene2ExitTimer = window.setTimeout(() => {
    scene2ExitTimer = null;
    const shouldSkipIntro = skipScene2Intro && phase === 'scene2-intro';
    if (!shouldSkipIntro) isLocked = false;
    if (phase === 'scene2-intro') progressBar.style.width = '100%';
    goScene3({ skipScene2Intro: shouldSkipIntro, fromScene2Exit: true });
  }, scene2ExitDelay);
};

const skipScene2AndGoScene3 = () => {
  if (phase !== 'scene2-intro' || scene2SkipStarted) return;

  startScene2ExitToScene3({ skipScene2Intro: true });
};

const skipScene2AndGoScene1 = () => {
  if (phase !== 'scene2-intro' || scene2SkipStarted) return;

  scene2SkipStarted = true;
  videos.scene2.pause();
  goScene1({ force: true });
};

const goBackToScene2 = () => {
  if (isLocked || phase !== 'scene3-idle') return;
  isLocked = true;
  resetScene2Exit();

  // Fade out scene3
  videos.scene3.style.transition = 'opacity 0.8s ease';
  videos.scene3Loop.style.transition = 'opacity 0.8s ease';
  videos.scene3.style.opacity = '0';
  videos.scene3Loop.style.opacity = '0';

  setTimeout(() => {
    resetScene3Videos();

    // Fade in scene2
    showOnly(['scene2Idle']);
    videos.scene2Idle.style.display = 'block';
    videos.scene2Idle.style.opacity = '0';
    videos.scene2Idle.currentTime = 0;
    safePlay(videos.scene2Idle);

    requestAnimationFrame(() => {
      videos.scene2Idle.style.transition = 'opacity 0.8s ease';
      videos.scene2Idle.style.opacity = '1';
    });

    // Scroll to scene2
    contentTrack.style.transition = `transform ${transitionDuration * 1000}ms var(--ease-cinema)`;
    contentTrack.style.transform = 'translateX(-100vw)';

    setTimeout(() => {
      phase = 'scene2-idle';
      isLocked = false;
      updateDots('scene2');

      // Notify gallery system
      window.dispatchEvent(new CustomEvent('scene:change', { detail: { scene: 2 } }));
    }, transitionDuration * 1000);

  }, 800);
};

const goScene4 = () => {
  if (isLocked || phase !== 'scene3-idle') return;
  isLocked = true;
  setPhase('transition-3-4');
  contentTrack.classList.add('is-moving');
  contentTrack.style.transition = 'transform 900ms var(--ease-cinema)';
  contentTrack.style.transform = 'translateX(-300vw)';

  setTimeout(() => {
    setPhase('scene4-idle');
    isLocked = false;
    window.dispatchEvent(new CustomEvent('scene:change', { detail: { scene: 4 } }));
  }, 920);
};

const goBackToScene3 = () => {
  if (isLocked || phase !== 'scene4-idle') return;
  isLocked = true;
  setPhase('transition-4-3');
  contentTrack.classList.add('is-moving');
  contentTrack.style.transition = 'transform 900ms var(--ease-cinema)';
  contentTrack.style.transform = 'translateX(-200vw)';

  setTimeout(() => {
    setPhase('scene3-idle');
    isLocked = false;
    window.dispatchEvent(new CustomEvent('scene:change', { detail: { scene: 3 } }));
  }, 920);
};

const navigateSceneByDirection = (direction) => {
  if (isIntroActive) return;
  if (document.body.classList.contains('project-detail-open')) return;
  if (isScene2Leaving) return;

  if (direction === 'next') {
    if (phase === 'scene1-idle') goScene2();
    else if (phase === 'scene2-intro') skipScene2AndGoScene3();
    else if (phase === 'scene2-idle') startScene2ExitToScene3();
    else if (phase === 'scene3-idle') goScene4();
    return;
  }

  if (phase === 'scene4-idle') goBackToScene3();
  else if (phase === 'scene3-idle') goBackToScene2();
  else if (phase === 'scene2-intro') skipScene2AndGoScene1();
  else if (phase === 'scene2-idle') goScene1();
};

const handleWheel = (event) => {
  event.preventDefault();
  if (isIntroActive) return;
  if (document.body.classList.contains('project-detail-open')) return;
  if (isScene2Leaving) return;

  if (phase === 'scene2-intro' && Math.abs(event.deltaY) > 18) {
    if (event.deltaY > 0) skipScene2AndGoScene3();
    else skipScene2AndGoScene1();
    return;
  }

  const now = Date.now();
  if (now - lastWheelAt < 700) return;
  lastWheelAt = now;

  if (phase === 'scene4-idle') {
    if (event.deltaY < -18) goBackToScene3();
    return;
  }

  // Scene3 area-based routing
  if (phase === 'scene3-idle') {
    if (event.deltaY < -18) {
      goBackToScene2();
      return;
    }

    if (event.deltaY > 18) {
      goScene4();
      return;
    }

    return;
  }

  if (event.deltaY > 18) {
    if (phase === 'scene1-idle') goScene2();
    else if (phase === 'scene2-idle') startScene2ExitToScene3();
  }
  if (event.deltaY < -18) {
    if (phase === 'scene2-idle' || phase === 'scene2-intro') goScene1();
  }
};

const handleTouchStart = (event) => {
  if (!isMobileViewport()) return;
  if (isIntroActive) return;
  if (document.body.classList.contains('project-detail-open')) return;
  if (event.target.closest(INTERACTIVE_TOUCH_SELECTOR)) return;

  isTouching = true;
  touchStartY = event.touches[0].clientY;
  touchStartX = event.touches[0].clientX;
};

const handleTouchMove = (event) => {
  if (!isMobileViewport()) return;
  if (!isTouching) return;
  if (event.touches.length !== 1) return;

  const currentY = event.touches[0].clientY;
  const currentX = event.touches[0].clientX;
  const deltaY = currentY - touchStartY;
  const deltaX = currentX - touchStartX;

  if (Math.abs(deltaY) >= Math.abs(deltaX)) {
    event.preventDefault();
  }
};

const handleTouchEnd = (event) => {
  if (!isMobileViewport()) return;
  if (!isTouching) return;
  isTouching = false;
  if (isIntroActive) return;
  if (document.body.classList.contains('project-detail-open')) return;
  if (isScene2Leaving) return;

  const endY = event.changedTouches[0].clientY;
  const endX = event.changedTouches[0].clientX;
  const deltaY = touchStartY - endY;
  const deltaX = touchStartX - endX;

  if (Math.abs(deltaY) < TOUCH_THRESHOLD || Math.abs(deltaY) < Math.abs(deltaX)) return;

  const now = Date.now();
  if (now - lastTouchAt < TOUCH_THROTTLE_MS) return;
  lastTouchAt = now;

  navigateSceneByDirection(deltaY > 0 ? 'next' : 'prev');
};

const warmUpAutoplay = () => {
  Object.values(videos).forEach(video => {
    video.muted = true;
    video.playsInline = true;
  });
  safePlay(videos.scene1);

  // Initialize scene3 video
  if (videos.scene3) {
    videos.scene3.currentTime = 0;
    videos.scene3.pause();
  }
  if (videos.scene3Loop) {
    videos.scene3Loop.currentTime = 0;
    videos.scene3Loop.pause();
  }
};

introEnterBtn.addEventListener('click', handleEnter);
enterBtn.addEventListener('click', goScene2);
window.addEventListener('wheel', handleWheel, { passive: false });
siteShell?.addEventListener('touchstart', handleTouchStart, { passive: true });
siteShell?.addEventListener('touchmove', handleTouchMove, { passive: false });
siteShell?.addEventListener('touchend', handleTouchEnd, { passive: true });
siteShell?.addEventListener('touchcancel', () => { isTouching = false; }, { passive: true });
window.addEventListener('resize', updateAppHeight);
window.visualViewport?.addEventListener('resize', updateAppHeight);
window.visualViewport?.addEventListener('scroll', updateAppHeight);
updateAppHeight();

mobilePrevBtn?.addEventListener('click', () => navigateSceneByDirection('prev'));
mobileNextBtn?.addEventListener('click', () => navigateSceneByDirection('next'));

document.querySelector('[data-go="scene1"]').addEventListener('click', goScene1);
document.querySelector('[data-go="scene2"]').addEventListener('click', goScene2);
document.querySelector('[data-go="scene3"]').addEventListener('click', () => {
  if (phase === 'scene4-idle') goBackToScene3();
});
document.querySelector('[data-go="scene4"]').addEventListener('click', () => {
  if (phase === 'scene3-idle') goScene4();
});

function handleEmailSubmit(event) {
  event.preventDefault();
  
  const form = event.currentTarget;
  const name = form.querySelector('input[name="name"]').value;
  const email = form.querySelector('input[name="email"]').value;
  const message = form.querySelector('textarea[name="message"]').value;
  
  const subject = encodeURIComponent('来自个人主页的反馈 - ' + name);
  const body = encodeURIComponent('姓名: ' + name + '\n邮箱: ' + email + '\n\n留言内容:\n' + message);
  
  const mailtoLink = 'mailto:zaomiworkaccount@163.com?subject=' + subject + '&body=' + body;
  
  window.location.href = mailtoLink;
  
  if (feedbackToast) {
    feedbackToast.textContent = '正在打开邮件客户端... / 请在邮件客户端中点击发送';
  }
}

readMetadata().then(() => {
  document.body.dataset.phase = 'scene1';
  setPhase('scene1-idle');
  showOnly(['scene1']);
  warmUpAutoplay();
  frameLoop();
});

const coverImages = [
    { url: './projects/video-covers/original.png', title: '原版封面', desc: '初版设计方案' },
    { url: './projects/video-covers/overview.png', title: '视频号总览', desc: '正式通过审核' }
];

let justOpenedModal = false;

function openModal(id) {
    document.getElementById(id).classList.add('active');
    document.body.style.overflow = 'hidden';
    document.body.classList.add('modal-open');
    justOpenedModal = true;
    setTimeout(() => { justOpenedModal = false; }, 100);
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
    document.body.style.overflow = '';
    document.body.classList.remove('modal-open');
    if (id === 'ip-modal') {
        setTimeout(() => {
            document.getElementById('hologramArchive').classList.remove('unlocked');
        }, 300);
    }
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            overlay.classList.remove('active');
            document.body.style.overflow = '';
            document.body.classList.remove('modal-open');
        }
    });
});

function switchWorkTab(tabId) {
    document.querySelectorAll('.work-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.work-card').forEach(card => {
        card.classList.remove('active');
    });
    
    const activeTab = document.querySelector(`.work-tab[data-tab="${tabId}"]`);
    const activeCard = document.querySelector(`.work-card[data-tab-id="${tabId}"]`);
    
    if (activeTab) activeTab.classList.add('active');
    if (activeCard) activeCard.classList.add('active');
}

function openImageModal(index) {
    const img = coverImages[index];
    document.getElementById('modalImage').src = img.url;
    document.getElementById('imageTitle').textContent = img.title;
    document.getElementById('imageDesc').textContent = img.desc;
    openModal('image-modal');
}

function openOrbitImage(url, title, desc) {
    document.getElementById('modalImage').src = url;
    document.getElementById('imageTitle').textContent = title;
    document.getElementById('imageDesc').textContent = desc;
    openModal('image-modal');
}

function initOrbitDrag() {
    const orbitWrapper = document.getElementById('orbitWrapper');
    if (!orbitWrapper) return;
    
    let isDragging = false;
    let startX = 0;
    let currentRotation = 0;
    let animationFrame = null;
    
    const updateRotation = () => {
        orbitWrapper.style.transform = `rotateY(${currentRotation}deg)`;
        animationFrame = null;
    };
    
    orbitWrapper.addEventListener('mousedown', (e) => {
        isDragging = true;
        startX = e.clientX;
        orbitWrapper.classList.add('paused');
        orbitWrapper.style.animation = 'none';
    });
    
    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const deltaX = e.clientX - startX;
        currentRotation += deltaX * 0.5;
        startX = e.clientX;
        
        if (!animationFrame) {
            animationFrame = requestAnimationFrame(updateRotation);
        }
    });
    
    document.addEventListener('mouseup', () => {
        isDragging = false;
    });
    
    orbitWrapper.addEventListener('mouseleave', () => {
        isDragging = false;
    });
}



function unlockArchive() {
    const archive = document.querySelector('.hologram-archive');
    const unlockBtn = document.querySelector('.unlock-btn');
    if (!archive || !unlockBtn) return;
    
    archive.classList.add('unlocked');
    unlockBtn.classList.add('unlocked');
    unlockBtn.textContent = '已解锁';
    
    const items = document.querySelectorAll('.archive-item');
    items.forEach((item, index) => {
        setTimeout(() => {
            item.style.opacity = '1';
            item.style.transform = 'translateY(0) scale(1)';
        }, index * 200);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initOrbitDrag();
    initGlassCube();
});

function initGlassCube() {
    const glassCube = document.getElementById('glassCube');
    const glassCubeContainer = document.getElementById('glassCubeContainer');
    if (!glassCube || !glassCubeContainer) return;

    let isDragging = false;
    let previousX, previousY;
    let rotateX = -20, rotateY = -30;
    let rafId = null;

    glassCubeContainer.addEventListener('mousedown', startDrag);
    glassCubeContainer.addEventListener('mousemove', drag);
    glassCubeContainer.addEventListener('mouseup', endDrag);
    glassCubeContainer.addEventListener('mouseleave', endDrag);

    glassCubeContainer.addEventListener('touchstart', startTouch, { passive: false });
    glassCubeContainer.addEventListener('touchmove', touchDrag, { passive: false });
    glassCubeContainer.addEventListener('touchend', endDrag);

    function startDrag(e) {
        isDragging = true;
        previousX = e.clientX;
        previousY = e.clientY;
        glassCube.classList.add('grabbing');
    }

    function startTouch(e) {
        if (e.touches.length !== 1) return;
        isDragging = true;
        previousX = e.touches[0].clientX;
        previousY = e.touches[0].clientY;
        glassCube.classList.add('grabbing');
        e.preventDefault();
    }

    function drag(e) {
        if (!isDragging) return;
        const deltaX = e.clientX - previousX;
        const deltaY = e.clientY - previousY;

        rotateY += deltaX * 0.5;
        rotateX -= deltaY * 0.5;
        rotateX = Math.max(-45, Math.min(45, rotateX));

        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
            glassCube.style.transform = `translateZ(0) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        });

        previousX = e.clientX;
        previousY = e.clientY;
    }

    function touchDrag(e) {
        if (!isDragging || e.touches.length !== 1) return;
        const deltaX = e.touches[0].clientX - previousX;
        const deltaY = e.touches[0].clientY - previousY;

        rotateY += deltaX * 0.5;
        rotateX -= deltaY * 0.5;
        rotateX = Math.max(-45, Math.min(45, rotateX));

        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
            glassCube.style.transform = `translateZ(0) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        });

        previousX = e.touches[0].clientX;
        previousY = e.touches[0].clientY;
        e.preventDefault();
    }

    function endDrag() {
        isDragging = false;
        glassCube.classList.remove('grabbing');
        if (rafId) cancelAnimationFrame(rafId);
    }

    glassCube.addEventListener('click', () => {
        glassCube.classList.toggle('locked');
        glassCube.style.animationPlayState = glassCube.classList.contains('locked') ? 'paused' : 'running';
    });
}

function toggleExpDetail(btn, panelIndex) {
    const panel = document.getElementById('exp-panel-' + panelIndex);
    if (!panel) return;

    const isExpanded = panel.classList.contains('expanded');
    
    if (isExpanded) {
        panel.classList.remove('expanded');
        btn.classList.remove('expanded');
        btn.querySelector('span').textContent = '展开详情';
    } else {
        panel.classList.add('expanded');
        btn.classList.add('expanded');
        btn.querySelector('span').textContent = '收起详情';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initOrbitDrag();
    initGlassCube();
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, {
        threshold: 0.1
    });

    document.querySelectorAll('.timeline-item').forEach(item => {
        observer.observe(item);
    });
});
