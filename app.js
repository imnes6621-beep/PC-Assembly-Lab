/* =====================================================================
   PC Assembly Lab — Interactive Hardware Studio Frontend (Full-Stack)
   - Connects exclusively to real Node.js REST API (/api/*) + data/database.json
   - Strict Role Separation (Student Studio vs Teacher Command Center — ZERO role switcher!)
   - 4 Lessons × 3 Micro-Learning Sub-Topics + Flagship 1.1 Animated 3D Demo Video
   - Anti-Skip Video Engine (Ken Burns 3D Zoom + Hardware Spotlight + Thai Voiceover)
   ===================================================================== */

(() => {
  'use strict';

  const TOKEN_KEY = 'pcal_auth_token_v3';
  const THEME_KEY = 'pcal_theme_v3';

  const state = {
    token: localStorage.getItem(TOKEN_KEY) || '',
    user: null,
    curriculum: null,
    assignments: [],
    mySubmissions: [],
    teacherData: null,
    health: null,

    authMode: 'login',       // 'login' | 'register'
    authRole: 'student',     // 'student' | 'teacher'

    view: 'courses',         // student: 'courses' | 'lessonStudio' | 'lab' | 'grades'
                             // teacher: 'dashboard' | 'manage' | 'videos' | 'backend'
    activeLessonId: null,
    activeStage: 'pre',      // 'pre' | 'study' | 'post'
    activeSubId: null,

    teacherRoomFilter: 'all',
    teacherSearch: '',

    quizDrafts: {},          // { 'pre_1': [0,1,...], 'post_1': [...] }
    quizResults: {},         // { 'pre_1': {...}, 'post_1': {...} }
    miniCheckAnswers: {},    // { '1.1': chosenIndex }

    lab: {
      selectedPart: null,
      installed: {},
      postResult: null
    }
  };

  let activePlayerCleanup = null;
  let teacherPollTimer = null;
  let toastTimer = null;
  const imageCache = new Map();

  // =====================================================================
  // DOM SHORTCUTS & UTILITIES
  // =====================================================================
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function showToast(msg, duration = 3200) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, duration);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function formatThaiDateTime(iso) {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleString('th-TH', {
        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit'
      });
    } catch {
      return iso;
    }
  }

  function getInitials(name, role) {
    const clean = String(name || '').replace(/^(นาย|นางสาว|นาง|อ\.|ครู)/, '').trim();
    const consonants = clean.replace(/[\s\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '');
    if (!consonants) return role === 'teacher' ? 'ครู' : 'นร';
    return consonants.slice(0, 2);
  }

  function preloadImage(src) {
    if (!src) return Promise.resolve(null);
    if (imageCache.has(src)) return imageCache.get(src);
    const p = new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    imageCache.set(src, p);
    return p;
  }

  function cleanupPlayer() {
    if (typeof activePlayerCleanup === 'function') {
      try { activePlayerCleanup(); } catch {}
      activePlayerCleanup = null;
    }
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch {}
  }

  function stopTeacherPolling() {
    if (teacherPollTimer) {
      clearInterval(teacherPollTimer);
      teacherPollTimer = null;
    }
  }

  // =====================================================================
  // THEME ENGINE
  // =====================================================================
  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem(THEME_KEY, t);
    const icon = $('#themeToggleIcon');
    if (icon) {
      icon.setAttribute('data-lucide', t === 'dark' ? 'sun' : 'moon');
      refreshIcons();
    }
  }

  // =====================================================================
  // REAL REST API CLIENT
  // =====================================================================
  async function apiFetch(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }
    if (state.token) {
      headers.Authorization = `Bearer ${state.token}`;
    }

    const res = await fetch(url, {
      ...options,
      headers,
      body: options.body && typeof options.body === 'object' ? JSON.stringify(options.body) : options.body
    });

    let data = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }

    if (res.status === 401 && !url.startsWith('/api/auth/login') && !url.startsWith('/api/auth/register')) {
      handleLogout(true);
      throw new Error(data.error || 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');
    }

    if (!res.ok) {
      const err = new Error(data.error || `เกิดข้อผิดพลาด (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  // =====================================================================
  // MODAL ENGINE
  // =====================================================================
  function openModal({ badge = '', badgeTone = 'accent', title = '', bodyHtml = '', footerHtml = '', wide = false, onMount = null, onClose = null }) {
    const overlay = $('#modalOverlay');
    const dialog = $('.modal-dialog', overlay);
    dialog.classList.toggle('wide', Boolean(wide));
    $('#modalBadgeWrap').innerHTML = badge
      ? `<span class="badge badge-${badgeTone}">${esc(badge)}</span>`
      : '';
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = bodyHtml;
    $('#modalFooter').innerHTML = footerHtml;
    overlay.hidden = false;
    overlay._onClose = onClose || null;
    refreshIcons();
    if (typeof onMount === 'function') onMount(overlay);
  }

  function closeModal() {
    const overlay = $('#modalOverlay');
    if (overlay.hidden) return;
    if (typeof overlay._onClose === 'function') {
      try { overlay._onClose(); } catch {}
      overlay._onClose = null;
    }
    overlay.hidden = true;
    $('#modalBody').innerHTML = '';
    $('#modalFooter').innerHTML = '';
  }

  // =====================================================================
  // AUTH PORTAL (Split-Screen Login & Registration + Server RBAC)
  // =====================================================================
  function showAuthError(msg) {
    const box = $('#authErrorBox');
    if (!box) return;
    if (!msg) {
      box.hidden = true;
      box.textContent = '';
    } else {
      box.textContent = msg;
      box.hidden = false;
    }
  }

  function syncAuthUI() {
    const isLogin = state.authMode === 'login';
    const isTeacher = state.authRole === 'teacher';

    $$('.auth-mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.authMode === state.authMode);
    });
    $$('.portal-select-card').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.authRole === state.authRole);
    });

    $('#loginForm').hidden = !isLogin;
    $('#registerForm').hidden = isLogin;

    $('#loginIdLabel').textContent = isTeacher ? 'รหัสครูผู้สอน หรือ อีเมล' : 'รหัสนักเรียน หรือ อีเมล';
    $('#loginIdentifier').placeholder = isTeacher ? 'เช่น T-001' : 'เช่น 6604101';
    $('#loginBtnLabel').textContent = isTeacher ? 'เข้าสู่ระบบครูผู้สอน' : 'เข้าสู่ระบบนักเรียน';

    $('#regCodeLabel').textContent = isTeacher ? 'รหัสครูผู้สอน' : 'รหัสนักเรียน';
    $('#regUserCode').placeholder = isTeacher ? 'เช่น T-002' : 'เช่น 6604199';
    $('#regRoomField').hidden = isTeacher;
    $('#regInviteField').hidden = !isTeacher;
    $('#regInviteCode').required = isTeacher;
    $('#regBtnLabel').textContent = isTeacher ? 'สมัครบัญชีครูผู้สอน (ตรวจรหัสเชิญ)' : 'สมัครสมาชิกนักเรียน';

    showAuthError('');
  }

  async function loadBackendHealth() {
    try {
      const h = await apiFetch('/api/health');
      state.health = h;
      const badge = $('#authBackendBadge');
      if (badge) {
        badge.innerHTML = `<span class="pulse-dot"></span><span>เชื่อมต่อ ${esc(h.engine)} (${h.totalUsers} บัญชีในฐานข้อมูล)</span>`;
      }
    } catch {
      const badge = $('#authBackendBadge');
      if (badge) {
        badge.style.color = 'var(--danger)';
        badge.innerHTML = `<span>ไม่สามารถเชื่อมต่อ Backend API กรุณาเปิดเซิร์ฟเวอร์ (node server.js)</span>`;
      }
    }
  }

  function bindAuthEvents() {
    $$('.auth-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.authMode = btn.dataset.authMode;
        syncAuthUI();
      });
    });

    $$('.portal-select-card').forEach(btn => {
      btn.addEventListener('click', () => {
        state.authRole = btn.dataset.authRole;
        syncAuthUI();
      });
    });

    $('#fillStudentDemoBtn').addEventListener('click', () => {
      state.authMode = 'login';
      state.authRole = 'student';
      syncAuthUI();
      $('#loginIdentifier').value = '6604101';
      $('#loginPassword').value = '123456';
      showToast('กรอกบัญชีทดสอบนักเรียนแล้ว (6604101)');
    });

    $('#fillTeacherDemoBtn').addEventListener('click', () => {
      state.authMode = 'login';
      state.authRole = 'teacher';
      syncAuthUI();
      $('#loginIdentifier').value = 'T-001';
      $('#loginPassword').value = 'teacher123';
      showToast('กรอกบัญชีทดสอบครูผู้สอนแล้ว (T-001)');
    });

    $('#loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      showAuthError('');
      const btn = $('#loginSubmitBtn');
      btn.disabled = true;
      try {
        const res = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: {
            identifier: $('#loginIdentifier').value.trim(),
            password: $('#loginPassword').value,
            portalRole: state.authRole
          }
        });
        state.token = res.token;
        localStorage.setItem(TOKEN_KEY, res.token);
        state.user = res.user;
        state.curriculum = res.curriculum;
        state.assignments = res.assignments || [];
        showToast(`ยินดีต้อนรับ ${res.user.name}`);
        await enterApp();
      } catch (err) {
        showAuthError(err.message);
      } finally {
        btn.disabled = false;
      }
    });

    $('#registerForm').addEventListener('submit', async e => {
      e.preventDefault();
      showAuthError('');
      const btn = $('#regSubmitBtn');
      btn.disabled = true;
      try {
        const res = await apiFetch('/api/auth/register', {
          method: 'POST',
          body: {
            role: state.authRole,
            userCode: $('#regUserCode').value.trim(),
            name: $('#regName').value.trim(),
            room: $('#regRoom').value,
            password: $('#regPassword').value,
            inviteCode: $('#regInviteCode').value.trim()
          }
        });
        state.token = res.token;
        localStorage.setItem(TOKEN_KEY, res.token);
        state.user = res.user;
        state.curriculum = res.curriculum;
        state.assignments = res.assignments || [];
        showToast(`สมัครสมาชิกและเข้าสู่ระบบสำเร็จ (${res.user.userCode})`);
        await enterApp();
      } catch (err) {
        showAuthError(err.message);
      } finally {
        btn.disabled = false;
      }
    });
  }

  function showAuthPortal() {
    cleanupPlayer();
    stopTeacherPolling();
    closeModal();
    document.body.dataset.portal = 'auth';
    $('#appRoot').hidden = true;
    $('#authPortal').hidden = false;
    syncAuthUI();
    refreshIcons();
    loadBackendHealth();
  }

  function handleLogout(silent = false) {
    cleanupPlayer();
    stopTeacherPolling();
    closeModal();
    state.token = '';
    state.user = null;
    state.teacherData = null;
    state.activeLessonId = null;
    state.quizDrafts = {};
    state.quizResults = {};
    localStorage.removeItem(TOKEN_KEY);
    showAuthPortal();
    if (!silent) showToast('ออกจากระบบเรียบร้อยแล้ว');
  }

  // =====================================================================
  // ENTER ROLE-ISOLATED APP SHELL (Zero Fake Switcher!)
  // =====================================================================
  async function enterApp() {
    $('#authPortal').hidden = true;
    $('#appRoot').hidden = false;

    const isTeacher = state.user.role === 'teacher';
    document.body.dataset.portal = isTeacher ? 'teacher' : 'student';

    const badge = $('#portalRoleBadge');
    badge.className = `portal-badge ${isTeacher ? 'teacher' : 'student'}`;
    badge.textContent = isTeacher ? 'TEACHER PORTAL' : 'STUDENT STUDIO';

    $('#userAvatarBadge').textContent = getInitials(state.user.name, state.user.role);
    $('#userDisplayName').textContent = state.user.name;
    $('#userDisplayMeta').textContent = `${state.user.userCode} • ${state.user.room}`;

    state.view = isTeacher ? 'dashboard' : 'courses';
    state.activeLessonId = null;

    renderNavbar();
    if (isTeacher) {
      await fetchTeacherDashboard(true);
      startTeacherPolling();
    } else {
      stopTeacherPolling();
      renderWorkspace();
    }
  }

  function renderNavbar() {
    const isTeacher = state.user?.role === 'teacher';
    const items = isTeacher
      ? [
          { id: 'dashboard', label: 'แดชบอร์ดเรียลไทม์', icon: 'activity' },
          { id: 'manage', label: 'มอบหมาย & ตรวจงาน', icon: 'clipboard-check' },
          { id: 'videos', label: 'จัดการวิดีโอ (13)', icon: 'film' },
          { id: 'backend', label: 'Backend & Logs', icon: 'database' }
        ]
      : [
          { id: 'courses', label: 'หลักสูตร 4 บท', icon: 'book-open' },
          { id: 'lab', label: 'ห้องจำลองประกอบ PC', icon: 'cpu' },
          { id: 'grades', label: 'ผลการเรียน', icon: 'award' }
        ];

    const activeNav = state.view === 'lessonStudio' ? 'courses' : state.view;
    const nav = $('#topNavPills');
    nav.innerHTML = items.map(it => `
      <button type="button" class="nav-pill-btn ${activeNav === it.id ? 'active' : ''}" data-nav="${it.id}">
        <i data-lucide="${it.icon}"></i>
        <span>${it.label}</span>
      </button>
    `).join('');

    $$('.nav-pill-btn', nav).forEach(btn => {
      btn.addEventListener('click', async () => {
        const nextView = btn.dataset.nav;
        cleanupPlayer();
        state.view = nextView;
        if (nextView !== 'lessonStudio') state.activeLessonId = null;
        renderNavbar();
        if (isTeacher && (nextView === 'dashboard' || nextView === 'backend')) {
          await fetchTeacherDashboard(false);
        } else {
          renderWorkspace();
        }
      });
    });
    refreshIcons();
  }

  // =====================================================================
  // PROGRESS HELPERS (STUDENT)
  // =====================================================================
  function getLessonProgress(lessonId) {
    const fallback = { preScore: null, preCompleted: false, subVideos: {}, videoCompleted: false, postScore: null, postCompleted: false };
    return state.user?.progress?.lessons?.[String(lessonId)] || fallback;
  }

  function getSubVideoProgress(lessonId, subId) {
    const lp = getLessonProgress(lessonId);
    return lp.subVideos?.[subId] || { maxWatched: 0, pct: 0, completed: false };
  }

  function computeStudentOverview() {
    const lessons = state.curriculum?.lessons || [];
    let subTotal = 0, subPctSum = 0, doneLessons = 0;
    let preSum = 0, postSum = 0, paired = 0;

    lessons.forEach(l => {
      const lp = getLessonProgress(l.id);
      l.subTopics.forEach(st => {
        const sv = getSubVideoProgress(l.id, st.id);
        subPctSum += sv.completed ? 100 : (sv.pct || 0);
        subTotal++;
      });
      if (lp.preCompleted && lp.videoCompleted && lp.postCompleted) doneLessons++;
      if (lp.preScore !== null && lp.postScore !== null) {
        preSum += lp.preScore;
        postSum += lp.postScore;
        paired++;
      }
    });

    return {
      introDone: Boolean(state.user?.progress?.introVideo?.completed),
      introPct: state.user?.progress?.introVideo?.completed ? 100 : Math.round(state.user?.progress?.introVideo?.pct || 0),
      avgVideoPct: subTotal ? Math.round(subPctSum / subTotal) : 0,
      doneLessons,
      totalLessons: lessons.length,
      delta: paired > 0 ? postSum - preSum : null,
      paired
    };
  }

  // =====================================================================
  // CINEMA ANTI-SKIP VIDEO PLAYER (3D Ken Burns + Spotlight + Thai Voiceover)
  // =====================================================================
  function mountVideoPlayer(container, config) {
    cleanupPlayer();

    const {
      videoUrl = '',
      coverImage = 'assets/hero-workbench.jpg',
      accentHex = '#2563EB',
      demoDuration = 12,
      targetLength = '5 นาที',
      scenes = [],
      isFullDemo = false,
      initialMaxWatched = 0,
      initialCompleted = false,
      onSyncProgress,
      onComplete
    } = config;

    const useRealVideo = Boolean(videoUrl);
    let duration = demoDuration;
    let currentTime = initialCompleted ? 0 : Math.min(initialMaxWatched, Math.max(0, demoDuration - 0.5));
    let maxWatched = initialCompleted ? demoDuration : initialMaxWatched;
    let completed = Boolean(initialCompleted);
    let playing = false;
    let voiceEnabled = true;
    let lastSpokenScene = -1;
    let lastSyncAt = 0;
    let rafId = null;
    let lastTs = 0;
    let skipAlertTimer = null;
    let destroyed = false;

    container.innerHTML = `
      <div class="video-theatre">
        <div class="video-stage">
          ${useRealVideo
            ? `<video class="real-video-el" src="${esc(videoUrl)}" preload="metadata" playsinline></video>`
            : `<canvas class="cinema-canvas" width="1280" height="720"></canvas>`}
          <div class="video-overlay-top">
            <span class="v-lock-badge ${completed ? 'unlocked' : ''}" data-lock-badge>
              <i data-lucide="${completed ? 'unlock' : 'lock'}"></i>
              <span data-lock-text>${completed ? 'รับชมครบ 100% แล้ว (สามารถเลื่อนทบทวนได้)' : 'Anti-Skip Active • ห้ามกดข้ามเนื้อหา'}</span>
            </span>
            <span class="v-source-badge">
              ${useRealVideo ? 'MP4 Video จริง' : (isFullDemo ? '⭐ วิดีโอสาธิตสมบูรณ์ • 6 ฉาก + พากย์ไทย' : `สื่อ 3D Interactive • ความยาวจริง ${esc(targetLength)}`)}
            </span>
          </div>

          <button type="button" class="video-center-play" data-center-play aria-label="เล่นวิดีโอ">
            <span class="play-orb"><i data-lucide="play"></i></span>
          </button>

          <div class="video-skip-alert" data-skip-alert hidden>
            <i data-lucide="shield-alert"></i>
            <span>ระบบล็อกการข้ามวิดีโอ (Anti-Skip): กรุณารับชมตามลำดับจนจบ</span>
          </div>
        </div>

        <div class="video-controls">
          <div class="seek-wrap" data-seek-wrap title="คลิกเพื่อย้อนดูส่วนที่ดูไปแล้ว (ห้ามข้ามล่วงหน้า)">
            <div class="seek-track">
              <div class="seek-watched" data-seek-watched style="width:0%"></div>
              <div class="seek-current" data-seek-current style="width:0%"></div>
            </div>
            <div class="seek-thumb" data-seek-thumb style="left:0%"></div>
          </div>

          <div class="ctrl-bar">
            <div class="ctrl-group">
              <button type="button" class="vbtn" data-play-btn>
                <i data-lucide="play"></i>
                <span data-play-label>เล่นวิดีโอ</span>
              </button>
              <button type="button" class="vbtn" data-rewind-btn title="ย้อนกลับ 5 วินาที">
                <i data-lucide="rotate-ccw"></i>
                <span>-5วิ</span>
              </button>
              <span class="vtime" data-time-text>00:00 / ${formatTime(duration)}</span>
            </div>

            <div class="ctrl-group">
              ${!useRealVideo ? `
                <button type="button" class="vbtn voice-on" data-voice-btn title="เปิด/ปิดเสียงบรรยายภาษาไทย">
                  <i data-lucide="volume-2"></i>
                  <span data-voice-label>เสียงบรรยายไทย: เปิด</span>
                </button>` : ''}
              <span class="vbtn" style="cursor:default;opacity:.85;">
                <i data-lucide="gauge"></i>
                <span>1.0x ล็อก</span>
              </span>
              <span class="badge ${completed ? 'badge-success' : 'badge-warning'}" data-pct-badge>
                ${completed ? '100% ครบแล้ว' : `${Math.round((maxWatched / duration) * 100)}%`}
              </span>
            </div>
          </div>
        </div>
      </div>
    `;
    refreshIcons();

    const seekWrap = $('[data-seek-wrap]', container);
    const seekWatched = $('[data-seek-watched]', container);
    const seekCurrent = $('[data-seek-current]', container);
    const seekThumb = $('[data-seek-thumb]', container);
    const centerPlay = $('[data-center-play]', container);
    const playBtn = $('[data-play-btn]', container);
    const playLabel = $('[data-play-label]', container);
    const rewindBtn = $('[data-rewind-btn]', container);
    const timeText = $('[data-time-text]', container);
    const pctBadge = $('[data-pct-badge]', container);
    const lockBadge = $('[data-lock-badge]', container);
    const lockText = $('[data-lock-text]', container);
    const skipAlert = $('[data-skip-alert]', container);
    const voiceBtn = $('[data-voice-btn]', container);
    const voiceLabel = $('[data-voice-label]', container);
    const videoEl = $('.real-video-el', container);
    const canvasEl = $('.cinema-canvas', container);

    function triggerSkipWarning() {
      skipAlert.hidden = false;
      seekWrap.classList.remove('shake');
      void seekWrap.offsetWidth;
      seekWrap.classList.add('shake');
      clearTimeout(skipAlertTimer);
      skipAlertTimer = setTimeout(() => {
        if (!destroyed) skipAlert.hidden = true;
      }, 2400);
    }

    function speakScene(idx) {
      if (useRealVideo || !voiceEnabled || !scenes[idx] || !scenes[idx].narration) return;
      if (idx === lastSpokenScene) return;
      lastSpokenScene = idx;
      try {
        if (!window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(scenes[idx].narration);
        utter.lang = 'th-TH';
        utter.rate = 1.05;
        window.speechSynthesis.speak(utter);
      } catch {}
    }

    function stopSpeech() {
      try {
        if (window.speechSynthesis) window.speechSynthesis.cancel();
      } catch {}
    }

    function updateHud() {
      const pctCur = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
      const pctWatched = completed ? 100 : (duration > 0 ? Math.min(99, (maxWatched / duration) * 100) : 0);

      seekCurrent.style.width = `${pctCur}%`;
      seekThumb.style.left = `${pctCur}%`;
      seekWatched.style.width = `${pctWatched}%`;
      timeText.textContent = `${formatTime(currentTime)} / ${formatTime(duration)}`;

      const displayPct = completed ? 100 : Math.min(99, Math.round(pctWatched));
      pctBadge.textContent = completed ? '100% ครบแล้ว' : `${displayPct}%`;
      pctBadge.className = `badge ${completed ? 'badge-success' : 'badge-warning'}`;

      lockBadge.classList.toggle('unlocked', completed);
      lockText.textContent = completed
        ? 'รับชมครบ 100% แล้ว (สามารถเลื่อนทบทวนได้)'
        : 'Anti-Skip Active • ห้ามกดข้ามเนื้อหา';

      centerPlay.classList.toggle('hidden', playing);
      playLabel.textContent = playing ? 'พักวิดีโอ' : (currentTime >= duration - 0.2 ? 'ดูซ้ำอีกครั้ง' : 'เล่นวิดีโอ');
    }

    async function emitSync(forceComplete = false) {
      const now = Date.now();
      if (!forceComplete && now - lastSyncAt < 2800) return;
      lastSyncAt = now;
      if (typeof onSyncProgress === 'function') {
        try {
          await onSyncProgress({ maxWatched, duration, completed: forceComplete || completed });
        } catch {}
      }
    }

    async function handleFinish() {
      playing = false;
      currentTime = duration;
      maxWatched = duration;
      const wasCompleted = completed;
      completed = true;
      stopSpeech();
      updateHud();
      await emitSync(true);
      if (!wasCompleted && typeof onComplete === 'function') {
        onComplete();
      }
    }

    // ---- CANVAS 3D KEN BURNS + HARDWARE SPOTLIGHT RENDERER ----
    let bgImg = null;
    if (!useRealVideo && canvasEl) {
      preloadImage(coverImage).then(img => {
        bgImg = img;
        if (!destroyed) drawFrame();
      });
    }

    function wrapTextLines(ctx, text, maxWidth) {
      const chars = Array.from(String(text || ''));
      const lines = [];
      let line = '';
      for (const ch of chars) {
        const test = line + ch;
        if (ctx.measureText(test).width > maxWidth && line.length > 0) {
          lines.push(line);
          line = ch;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      return lines;
    }

    function drawRoundedRect(ctx, x, y, w, h, r) {
      const rr = Math.max(0, Math.min(r, w / 2, h / 2));
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    function drawFrame() {
      if (!canvasEl) return;
      const ctx = canvasEl.getContext('2d');
      const W = canvasEl.width;
      const H = canvasEl.height;

      const count = Math.max(1, scenes.length);
      const sceneDur = duration / count;
      const sIdx = Math.min(count - 1, Math.floor(currentTime / sceneDur));
      const localProgress = Math.min(1, Math.max(0, (currentTime - sIdx * sceneDur) / sceneDur));
      const scene = scenes[sIdx] || { tag: 'สื่อการสอน', heading: 'PC Assembly Lab', caption: '', spotlight: { x: 50, y: 45, label: 'Hardware' } };

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#090F1E';
      ctx.fillRect(0, 0, W, H);

      // 1. Background 3D Artwork with smooth Ken Burns zoom toward spotlight
      const spX = (scene.spotlight?.x ?? 50) / 100;
      const spY = (scene.spotlight?.y ?? 45) / 100;

      if (bgImg) {
        const imgAspect = bgImg.width / bgImg.height;
        const canvasAspect = W / H;
        let baseW = W, baseH = H;
        if (imgAspect > canvasAspect) {
          baseH = H;
          baseW = H * imgAspect;
        } else {
          baseW = W;
          baseH = W / imgAspect;
        }

        const zoom = 1.04 + Math.sin(localProgress * Math.PI) * 0.14;
        const drawW = baseW * zoom;
        const drawH = baseH * zoom;

        // Pan smoothly toward spotlight while clamping inside frame bounds
        const maxShiftX = (drawW - W) / 2;
        const maxShiftY = (drawH - H) / 2;
        const desiredShiftX = (0.5 - spX) * drawW * 0.24;
        const desiredShiftY = (0.5 - spY) * drawH * 0.24;
        const shiftX = Math.max(-maxShiftX, Math.min(maxShiftX, desiredShiftX));
        const shiftY = Math.max(-maxShiftY, Math.min(maxShiftY, desiredShiftY));

        const dx = (W - drawW) / 2 + shiftX;
        const dy = (H - drawH) / 2 + shiftY;
        ctx.drawImage(bgImg, dx, dy, drawW, drawH);

        // Compute transformed spotlight position on canvas
        var targetPx = dx + spX * drawW;
        var targetPy = dy + spY * drawH;
      } else {
        var targetPx = spX * W;
        var targetPy = spY * H;
      }

      // 2. Subtle dark cinematic vignette for contrast
      const topGrad = ctx.createLinearGradient(0, 0, 0, 140);
      topGrad.addColorStop(0, 'rgba(7, 11, 22, 0.72)');
      topGrad.addColorStop(1, 'rgba(7, 11, 22, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, W, 140);

      const botGrad = ctx.createLinearGradient(0, H - 250, 0, H);
      botGrad.addColorStop(0, 'rgba(7, 11, 22, 0)');
      botGrad.addColorStop(0.35, 'rgba(7, 11, 22, 0.72)');
      botGrad.addColorStop(1, 'rgba(7, 11, 22, 0.94)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, H - 250, W, 250);

      // 3. Animated Hardware Spotlight Target Ring + Callout Label
      const clampedX = Math.max(90, Math.min(W - 90, targetPx));
      const clampedY = Math.max(105, Math.min(H - 235, targetPy));
      const pulse = (Date.now() % 1400) / 1400;

      // Expanding pulse ring
      ctx.save();
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, 22 + pulse * 30, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - pulse) * 0.85})`;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner solid glow ring
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, 20, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(37, 99, 235, 0.28)';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#38BDF8';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(clampedX, clampedY, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      // Callout Pill beside target
      const spLabel = scene.spotlight?.label || '';
      if (spLabel) {
        ctx.font = '600 20px Prompt, sans-serif';
        const tw = ctx.measureText(spLabel).width;
        const pw = tw + 32;
        const ph = 40;
        const placeLeft = clampedX > W * 0.62;
        const px = placeLeft ? clampedX - 30 - pw : clampedX + 30;
        const py = clampedY - ph / 2;

        // Leader line
        ctx.beginPath();
        ctx.moveTo(placeLeft ? clampedX - 20 : clampedX + 20, clampedY);
        ctx.lineTo(placeLeft ? px + pw : px, clampedY);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        drawRoundedRect(ctx, px, py, pw, ph, 12);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.textBaseline = 'middle';
        ctx.fillText(spLabel, px + 16, py + ph / 2 + 1);
      }
      ctx.restore();

      // 4. Bottom Cinema Subtitle & Scene Timeline Bar
      const padX = 48;
      // Scene segment indicator pills
      const segGap = 8;
      const totalBarW = W - padX * 2;
      const segW = (totalBarW - segGap * (count - 1)) / count;
      const segY = H - 178;
      for (let i = 0; i < count; i++) {
        const sx = padX + i * (segW + segGap);
        drawRoundedRect(ctx, sx, segY, segW, 6, 3);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fill();
        let fillFrac = 0;
        if (i < sIdx) fillFrac = 1;
        else if (i === sIdx) fillFrac = localProgress;
        if (fillFrac > 0) {
          drawRoundedRect(ctx, sx, segY, Math.max(6, segW * fillFrac), 6, 3);
          ctx.fillStyle = accentHex || '#3B82F6';
          ctx.fill();
        }
      }

      // Scene tag pill
      ctx.font = '600 18px Prompt, sans-serif';
      const tagStr = scene.tag || `ฉาก ${sIdx + 1} / ${count}`;
      const tagW = ctx.measureText(tagStr).width + 26;
      drawRoundedRect(ctx, padX, H - 158, tagW, 32, 999);
      ctx.fillStyle = accentHex || '#2563EB';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagStr, padX + 13, H - 141);

      // Scene heading
      ctx.font = '700 31px Prompt, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textBaseline = 'top';
      ctx.fillText(scene.heading || '', padX, H - 116);

      // Scene caption (wrapped up to 2 lines)
      ctx.font = '400 21px Prompt, sans-serif';
      ctx.fillStyle = '#CBD5E1';
      const capLines = wrapTextLines(ctx, scene.caption || '', W - padX * 2).slice(0, 2);
      capLines.forEach((ln, idx) => {
        ctx.fillText(ln, padX, H - 72 + idx * 29);
      });
    }

    function canvasTick(ts) {
      if (destroyed) return;
      if (playing) {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.25, (ts - lastTs) / 1000);
        lastTs = ts;
        currentTime = Math.min(duration, currentTime + dt);
        if (currentTime > maxWatched) maxWatched = currentTime;

        const count = Math.max(1, scenes.length);
        const sIdx = Math.min(count - 1, Math.floor(currentTime / (duration / count)));
        speakScene(sIdx);

        updateHud();
        drawFrame();
        emitSync(false);

        if (currentTime >= duration) {
          handleFinish();
          return;
        }
      } else {
        drawFrame();
      }
      rafId = requestAnimationFrame(canvasTick);
    }

    function togglePlay() {
      if (useRealVideo && videoEl) {
        if (videoEl.paused) {
          if (videoEl.currentTime >= duration - 0.2) videoEl.currentTime = 0;
          videoEl.playbackRate = 1;
          videoEl.play().catch(() => {});
        } else {
          videoEl.pause();
        }
        return;
      }

      if (playing) {
        playing = false;
        lastTs = 0;
        stopSpeech();
      } else {
        if (currentTime >= duration - 0.15) {
          currentTime = 0;
          lastSpokenScene = -1;
        }
        playing = true;
        lastTs = 0;
        const count = Math.max(1, scenes.length);
        const sIdx = Math.min(count - 1, Math.floor(currentTime / (duration / count)));
        lastSpokenScene = -1;
        speakScene(sIdx);
      }
      updateHud();
    }

    function seekTo(targetSec) {
      const clamped = Math.max(0, Math.min(duration, targetSec));
      if (!completed && clamped > maxWatched + 0.4) {
        triggerSkipWarning();
        if (useRealVideo && videoEl) videoEl.currentTime = maxWatched;
        else currentTime = maxWatched;
        updateHud();
        return;
      }
      if (useRealVideo && videoEl) {
        videoEl.currentTime = clamped;
      } else {
        currentTime = clamped;
        lastSpokenScene = -1;
        drawFrame();
      }
      updateHud();
    }

    // ---- WIRE CONTROLS ----
    centerPlay.addEventListener('click', togglePlay);
    playBtn.addEventListener('click', togglePlay);
    rewindBtn.addEventListener('click', () => seekTo(currentTime - 5));

    if (voiceBtn) {
      voiceBtn.addEventListener('click', () => {
        voiceEnabled = !voiceEnabled;
        voiceBtn.classList.toggle('voice-on', voiceEnabled);
        voiceLabel.textContent = voiceEnabled ? 'เสียงบรรยายไทย: เปิด' : 'เสียงบรรยายไทย: ปิด';
        if (!voiceEnabled) {
          stopSpeech();
        } else if (playing) {
          lastSpokenScene = -1;
          const count = Math.max(1, scenes.length);
          speakScene(Math.min(count - 1, Math.floor(currentTime / (duration / count))));
        }
      });
    }

    seekWrap.addEventListener('click', e => {
      const rect = seekWrap.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      seekTo(frac * duration);
    });

    const onKeyDown = e => {
      if (e.key === 'ArrowRight' && !completed && playing) {
        e.preventDefault();
        triggerSkipWarning();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    if (useRealVideo && videoEl) {
      videoEl.addEventListener('loadedmetadata', () => {
        if (videoEl.duration && Number.isFinite(videoEl.duration)) {
          duration = videoEl.duration;
          if (completed) maxWatched = duration;
          updateHud();
        }
      });
      videoEl.addEventListener('play', () => { playing = true; videoEl.playbackRate = 1; updateHud(); });
      videoEl.addEventListener('pause', () => { playing = false; updateHud(); });
      videoEl.addEventListener('ratechange', () => {
        if (!completed && videoEl.playbackRate > 1.01) {
          videoEl.playbackRate = 1;
          triggerSkipWarning();
        }
      });
      videoEl.addEventListener('seeking', () => {
        if (!completed && videoEl.currentTime > maxWatched + 0.8) {
          videoEl.currentTime = maxWatched;
          triggerSkipWarning();
        }
      });
      videoEl.addEventListener('timeupdate', () => {
        currentTime = videoEl.currentTime;
        if (!completed && currentTime > maxWatched && currentTime <= maxWatched + 1.8) {
          maxWatched = currentTime;
        }
        updateHud();
        emitSync(false);
      });
      videoEl.addEventListener('ended', handleFinish);
    } else {
      updateHud();
      drawFrame();
      rafId = requestAnimationFrame(canvasTick);
    }

    activePlayerCleanup = () => {
      destroyed = true;
      playing = false;
      clearTimeout(skipAlertTimer);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      stopSpeech();
      if (videoEl) {
        try { videoEl.pause(); } catch {}
      }
    };
  }

  // =====================================================================
  // STUDENT VIEW 1: VISUAL-FIRST COURSES HOME
  // =====================================================================
  function openIntroVideoModal() {
    const iv = state.curriculum.introVideo;
    const prog = state.user.progress.introVideo || { maxWatched: 0, pct: 0, completed: false };

    openModal({
      badge: iv.num,
      badgeTone: prog.completed ? 'success' : 'warning',
      title: iv.title,
      wide: true,
      bodyHtml: `
        <p style="margin:0;font-size:13px;color:var(--text-muted);">${esc(iv.subtitle)}</p>
        <div id="introVideoMount"></div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="introCloseBtn">ปิดหน้าต่าง</button>
      `,
      onMount: overlay => {
        $('#introCloseBtn', overlay).addEventListener('click', closeModal);
        mountVideoPlayer($('#introVideoMount', overlay), {
          videoUrl: iv.videoUrl,
          coverImage: iv.coverImage,
          accentHex: iv.accentHex,
          demoDuration: iv.demoDuration,
          targetLength: iv.targetLength,
          scenes: iv.scenes,
          isFullDemo: false,
          initialMaxWatched: prog.maxWatched || 0,
          initialCompleted: Boolean(prog.completed),
          onSyncProgress: async payload => {
            const res = await apiFetch('/api/progress/intro', { method: 'POST', body: payload });
            state.user = res.user;
          },
          onComplete: () => {
            showToast('ผ่านวิดีโอแนะนำแล้ว! ปลดล็อกบทเรียนทั้ง 4 บทเรียบร้อย');
            renderWorkspace();
            const footer = $('#modalFooter');
            if (footer) {
              footer.innerHTML = `<button type="button" class="btn btn-primary" id="introStartL1Btn"><i data-lucide="arrow-right"></i> เข้าสู่บทที่ 01 ทันที</button>`;
              refreshIcons();
              $('#introStartL1Btn', footer).addEventListener('click', () => {
                closeModal();
                openLessonStudio(1);
              });
            }
          }
        });
      },
      onClose: () => {
        cleanupPlayer();
        renderWorkspace();
      }
    });
  }

  function renderStudentCourses() {
    const ov = computeStudentOverview();
    const lessons = state.curriculum.lessons;
    const iv = state.curriculum.introVideo;

    // Determine next recommended lesson
    const nextLesson = lessons.find(l => {
      const lp = getLessonProgress(l.id);
      return !(lp.preCompleted && lp.videoCompleted && lp.postCompleted);
    }) || lessons[0];

    const workspace = $('#studioWorkspace');
    workspace.innerHTML = `
      <div class="stack-lg">
        <!-- 1. Visual Split Hero -->
        <section class="visual-hero">
          <div class="visual-hero-left">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <span class="badge badge-accent"><i data-lucide="sparkles"></i> Interactive 3D Hardware Studio</span>
              <span class="badge ${ov.introDone ? 'badge-success' : 'badge-warning'}">
                <i data-lucide="${ov.introDone ? 'check-circle-2' : 'lock'}"></i>
                ${ov.introDone ? 'ปลดล็อกครบ 4 บทเรียนแล้ว' : 'รอดูวิดีโอแนะนำเพื่อปลดล็อกบทเรียน'}
              </span>
            </div>
            <h1>เรียนรู้การประกอบ PC<br />ทีละหัวข้อย่อย เห็นภาพชัดทุกขั้นตอน</h1>
            <p class="visual-hero-sub">
              4 บทเรียนหลัก แบ่งเป็น 12 หัวข้อย่อยสั้นกระชับ พร้อมวิดีโอสาธิตห้ามข้าม แบบทดสอบ Pre-test / Post-test ตรวจคะแนนบนเซิร์ฟเวอร์ และห้องปฏิบัติการจำลอง
            </p>
            <div class="hero-metrics-row">
              <div class="metric-pill">
                <span>ดูวิดีโอเฉลี่ย</span>
                <strong>${ov.avgVideoPct}%</strong>
              </div>
              <div class="metric-pill">
                <span>ผ่านบทเรียนแล้ว</span>
                <strong>${ov.doneLessons} / ${ov.totalLessons}</strong>
              </div>
              <div class="metric-pill">
                <span>พัฒนาการ Pre → Post</span>
                <strong style="color:${ov.delta !== null && ov.delta >= 0 ? 'var(--success)' : 'var(--text)'}">
                  ${ov.delta !== null ? `${ov.delta >= 0 ? '+' : ''}${ov.delta} คะแนน` : 'รอทำ Post-test'}
                </strong>
              </div>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px;">
              ${ov.introDone
                ? `<button type="button" class="btn btn-primary" id="heroStartLessonBtn"><i data-lucide="play"></i> ${ov.doneLessons === ov.totalLessons ? 'ทบทวนบทเรียน' : `เรียนต่อ ${nextLesson.num}`}</button>`
                : `<button type="button" class="btn btn-primary" id="heroWatchIntroBtn"><i data-lucide="play-circle"></i> รับชมวิดีโอปฐมนิเทศ (${iv.demoDuration} วิ • บังคับ)</button>`}
              <button type="button" class="btn btn-secondary" id="heroOpenLabBtn"><i data-lucide="cpu"></i> เปิดห้องจำลอง PC</button>
              <button type="button" class="btn btn-secondary" id="heroResetBtn" title="รีเซ็ตความคืบหน้าเพื่อเริ่มทดสอบใหม่"><i data-lucide="rotate-ccw"></i> รีเซ็ตทดสอบ</button>
            </div>
          </div>

          <div class="visual-hero-media">
            <img src="assets/hero-workbench.jpg" alt="PC Assembly Workbench 3D" />
            <div class="hero-media-float">
              <div>
                <div style="font-size:11px;color:#93C5FD;font-weight:600;">วิดีโอสาธิตสมบูรณ์ (แนะนำให้ลองเปิดดู!)</div>
                <div style="font-size:13.5px;font-weight:700;">หัวข้อย่อย 1.1: โครงสร้าง 6 อุปกรณ์หลัก + พากย์ไทย</div>
              </div>
              <span class="badge badge-accent" style="background:rgba(59,130,246,0.3);color:#DBEAFE;">6 ฉาก 3D</span>
            </div>
          </div>
        </section>

        <!-- 2. Mandatory Intro Video Theatre Banner -->
        <section class="intro-theatre-card">
          <div class="intro-thumb" id="introThumbTrigger">
            <img src="${esc(iv.coverImage)}" alt="${esc(iv.title)}" />
            <div class="intro-thumb-play">
              <span><i data-lucide="${ov.introDone ? 'check' : 'play'}"></i></span>
            </div>
          </div>
          <div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
              <span class="badge ${ov.introDone ? 'badge-success' : 'badge-warning'}" style="background:${ov.introDone ? 'rgba(16,185,129,0.22)' : 'rgba(245,158,11,0.22)'};color:${ov.introDone ? '#6EE7B7' : '#FDE68A'};">
                <i data-lucide="${ov.introDone ? 'check-circle-2' : 'lock'}"></i>
                ${ov.introDone ? 'ผ่านวิดีโอปฐมนิเทศแล้ว 100%' : 'ด่านบังคับก่อนเข้าบทเรียน (Anti-Skip)'}
              </span>
              <span style="font-size:11.5px;color:#94A3B8;">ความคืบหน้า: ${ov.introPct}%</span>
            </div>
            <h2 style="margin:0 0 6px;font-size:18px;color:#FFFFFF;">${esc(iv.title)}</h2>
            <p style="margin:0;font-size:13px;color:#CBD5E1;line-height:1.5;">${esc(iv.subtitle)}</p>
          </div>
          <div>
            <button type="button" class="btn btn-primary" id="introCardWatchBtn">
              <i data-lucide="${ov.introDone ? 'rotate-ccw' : 'play-circle'}"></i>
              <span>${ov.introDone ? 'ดูซ้ำอีกครั้ง' : 'เริ่มรับชมวิดีโอแนะนำ'}</span>
            </button>
          </div>
        </section>

        <!-- 3. 2x2 Visual Lesson Cover Card Grid -->
        <section class="stack-md">
          <div class="section-bar-row">
            <h2 class="section-heading">
              <i data-lucide="layout-grid" style="color:var(--accent);"></i>
              <span>หลักสูตร 4 บทเรียน (แบ่ง 12 หัวข้อย่อยเพื่อความเข้าใจสูงสุด)</span>
            </h2>
            <span class="badge badge-neutral"><i data-lucide="shield-check"></i> Pre-test → 3 หัวข้อย่อย (ห้ามข้าม) → Post-test</span>
          </div>

          <div class="lesson-visual-grid">
            ${lessons.map(l => {
              const lp = getLessonProgress(l.id);
              const locked = !ov.introDone;
              const fullyDone = lp.preCompleted && lp.videoCompleted && lp.postCompleted;
              const subPcts = l.subTopics.map(st => {
                const sv = getSubVideoProgress(l.id, st.id);
                return { id: st.id, done: Boolean(sv.completed), pct: sv.completed ? 100 : (sv.pct || 0) };
              });
              const avgSubPct = Math.round(subPcts.reduce((a, b) => a + b.pct, 0) / subPcts.length);
              const hasFullDemo = l.subTopics.some(st => st.isFullDemo);

              return `
                <article class="lesson-cover-card ${locked ? 'locked' : ''}" data-lesson-card="${l.id}">
                  <div class="lesson-artwork">
                    <img src="${esc(l.coverImage)}" alt="${esc(l.shortTitle)}" />
                    <div class="artwork-top-badges">
                      <span class="art-pill">
                        <i data-lucide="${l.icon}"></i>
                        <span>${esc(l.num)} • ${esc(l.estimatedTotal)}</span>
                      </span>
                      ${locked
                        ? `<span class="art-pill"><i data-lucide="lock"></i> ล็อกจนกว่าจะดู Intro จบ</span>`
                        : fullyDone
                          ? `<span class="art-pill done"><i data-lucide="check-circle-2"></i> เรียนครบแล้ว</span>`
                          : hasFullDemo
                            ? `<span class="art-pill demo"><i data-lucide="sparkles"></i> มีวิดีโอสาธิตสมบูรณ์</span>`
                            : `<span class="art-pill"><i data-lucide="unlock"></i> พร้อมเข้าเรียน</span>`}
                    </div>
                  </div>

                  <div class="lesson-card-body">
                    <div>
                      <h3 class="lesson-card-title">${esc(l.title)}</h3>
                    </div>

                    <div class="subtopic-dots-row">
                      ${subPcts.map(sp => `
                        <div class="sub-chip ${sp.done ? 'done' : (sp.pct > 0 ? 'active' : '')}">
                          <i data-lucide="${sp.done ? 'check-circle-2' : 'play-circle'}" style="width:13px;height:13px;"></i>
                          <span>${sp.id} (${sp.done ? '100%' : `${sp.pct}%`})</span>
                        </div>
                      `).join('')}
                    </div>

                    <div>
                      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-bottom:5px;">
                        <span>ความคืบหน้าวิดีโอ 3 หัวข้อย่อย</span>
                        <strong>${avgSubPct}%</strong>
                      </div>
                      <div class="progress-track">
                        <div class="progress-fill ${avgSubPct === 100 ? 'success' : ''}" style="width:${avgSubPct}%"></div>
                      </div>
                    </div>

                    <div class="lesson-card-footer">
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <span class="badge ${lp.preCompleted ? 'badge-accent' : 'badge-neutral'}">
                          Pre: ${lp.preScore !== null ? `${lp.preScore}/5` : '-'}
                        </span>
                        <span class="badge ${lp.postCompleted ? 'badge-success' : 'badge-neutral'}">
                          Post: ${lp.postScore !== null ? `${lp.postScore}/5` : '-'}
                        </span>
                      </div>
                      <button type="button" class="btn ${locked ? 'btn-secondary' : 'btn-primary'} btn-sm" data-open-lesson="${l.id}">
                        <i data-lucide="${locked ? 'lock' : 'arrow-right'}"></i>
                        <span>${locked ? 'ดู Intro ก่อน' : (fullyDone ? 'ทบทวนบทเรียน' : 'เข้าเรียนบทนี้')}</span>
                      </button>
                    </div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    `;
    refreshIcons();

    $('#heroWatchIntroBtn')?.addEventListener('click', openIntroVideoModal);
    $('#introThumbTrigger')?.addEventListener('click', openIntroVideoModal);
    $('#introCardWatchBtn')?.addEventListener('click', openIntroVideoModal);
    $('#heroStartLessonBtn')?.addEventListener('click', () => openLessonStudio(nextLesson.id));
    $('#heroOpenLabBtn')?.addEventListener('click', () => {
      state.view = 'lab';
      renderNavbar();
      renderWorkspace();
    });
    $('#heroResetBtn')?.addEventListener('click', async () => {
      try {
        const res = await apiFetch('/api/progress/reset', { method: 'POST' });
        state.user = res.user;
        state.quizDrafts = {};
        state.quizResults = {};
        state.miniCheckAnswers = {};
        showToast('รีเซ็ตความคืบหน้าเรียบร้อย พร้อมเริ่มทดสอบตั้งแต่ Intro Video');
        renderWorkspace();
      } catch (err) {
        showToast(err.message);
      }
    });

    $$('[data-lesson-card]').forEach(card => {
      card.addEventListener('click', e => {
        const lid = Number(card.dataset.lessonCard);
        if (!ov.introDone) {
          showToast('กรุณารับชมวิดีโอปฐมนิเทศให้จบก่อนเข้าสู่บทเรียน');
          openIntroVideoModal();
          return;
        }
        if (e.target.closest('button')) return;
        openLessonStudio(lid);
      });
    });

    $$('[data-open-lesson]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const lid = Number(btn.dataset.openLesson);
        if (!ov.introDone) {
          showToast('กรุณารับชมวิดีโอปฐมนิเทศให้จบก่อนเข้าสู่บทเรียน');
          openIntroVideoModal();
          return;
        }
        openLessonStudio(lid);
      });
    });
  }

  // =====================================================================
  // STUDENT VIEW 2: FULL-SCREEN LESSON LEARNING STUDIO
  // =====================================================================
  function openLessonStudio(lessonId, preferredStage = null, preferredSubId = null) {
    const lesson = state.curriculum.lessons.find(l => l.id === lessonId);
    if (!lesson) return;
    const lp = getLessonProgress(lessonId);

    state.view = 'lessonStudio';
    state.activeLessonId = lessonId;

    if (preferredStage) {
      state.activeStage = preferredStage;
    } else if (!lp.preCompleted) {
      state.activeStage = 'pre';
    } else if (!lp.videoCompleted) {
      state.activeStage = 'study';
    } else if (!lp.postCompleted) {
      state.activeStage = 'post';
    } else {
      state.activeStage = 'study';
    }

    if (preferredSubId) {
      state.activeSubId = preferredSubId;
    } else {
      const nextSub = lesson.subTopics.find(st => !getSubVideoProgress(lessonId, st.id).completed);
      state.activeSubId = nextSub ? nextSub.id : lesson.subTopics[0].id;
    }

    renderNavbar();
    renderWorkspace();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderLessonStudio() {
    cleanupPlayer();
    const lesson = state.curriculum.lessons.find(l => l.id === state.activeLessonId);
    if (!lesson) {
      state.view = 'courses';
      return renderStudentCourses();
    }

    const lp = getLessonProgress(lesson.id);
    const doneSubsCount = lesson.subTopics.filter(st => getSubVideoProgress(lesson.id, st.id).completed).length;
    const stage = state.activeStage;

    const workspace = $('#studioWorkspace');
    workspace.innerHTML = `
      <div class="stack-md">
        <div class="studio-back-row">
          <button type="button" class="btn btn-secondary btn-sm" id="backToCoursesBtn">
            <i data-lucide="arrow-left"></i> กลับหน้ารวม 4 บทเรียน
          </button>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="badge badge-accent">${esc(lesson.num)}</span>
            <span class="badge ${lp.videoCompleted ? 'badge-success' : 'badge-warning'}">
              วิดีโอ ${doneSubsCount}/${lesson.subTopics.length} หัวข้อย่อย
            </span>
          </div>
        </div>

        <!-- Lesson Header + 3-Stage Sequential Rail + Objectives -->
        <section class="studio-lesson-header">
          <div>
            <h1 style="margin:0 0 6px;font-size:21px;line-height:1.3;">${esc(lesson.num)}: ${esc(lesson.title)}</h1>
            <div style="font-size:12.5px;color:var(--text-muted);">จุดประสงค์การเรียนรู้ของบทนี้ (ศึกษาให้ครบก่อนทำ Post-test)</div>
          </div>

          <div class="objectives-strip">
            ${lesson.objectives.map((obj, idx) => `
              <div class="obj-pill">
                <i data-lucide="target"></i>
                <span><strong>ข้อ ${idx + 1}:</strong> ${esc(obj)}</span>
              </div>
            `).join('')}
          </div>

          <div class="stage-rail">
            <button type="button" class="stage-tab ${stage === 'pre' ? 'active' : ''} ${lp.preCompleted ? 'done' : ''}" data-stage="pre">
              <span class="stage-idx">${lp.preCompleted ? '✓' : '1'}</span>
              <div>
                <strong>แบบทดสอบก่อนเรียน (Pre-test)</strong>
                <span>${lp.preCompleted ? `ได้ ${lp.preScore}/5 คะแนน (ตรวจบนเซิร์ฟเวอร์)` : 'ทำ 5 ข้อเพื่อปลดล็อกบทเรียน'}</span>
              </div>
            </button>

            <button type="button" class="stage-tab ${stage === 'study' ? 'active' : ''} ${lp.videoCompleted ? 'done' : ''}" data-stage="study" ${!lp.preCompleted ? 'disabled' : ''}>
              <span class="stage-idx">${lp.videoCompleted ? '✓' : '2'}</span>
              <div>
                <strong>ศึกษา 3 หัวข้อย่อย &amp; วิดีโอห้ามข้าม</strong>
                <span>${!lp.preCompleted ? 'ล็อก • ทำ Pre-test ก่อน' : `รับชมแล้ว ${doneSubsCount} / ${lesson.subTopics.length} หัวข้อย่อย`}</span>
              </div>
            </button>

            <button type="button" class="stage-tab ${stage === 'post' ? 'active' : ''} ${lp.postCompleted ? 'done' : ''}" data-stage="post" ${!lp.videoCompleted ? 'disabled' : ''}>
              <span class="stage-idx">${lp.postCompleted ? '✓' : '3'}</span>
              <div>
                <strong>แบบทดสอบหลังเรียน (Post-test)</strong>
                <span>${!lp.videoCompleted ? 'ล็อก • ดูวิดีโอครบ 3 หัวข้อก่อน' : (lp.postCompleted ? `ได้ ${lp.postScore}/5 คะแนน` : 'ปลดล็อกแล้ว พร้อมวัดผล!')}</span>
              </div>
            </button>
          </div>
        </section>

        <div id="lessonStageBody"></div>
      </div>
    `;

    $('#backToCoursesBtn').addEventListener('click', () => {
      cleanupPlayer();
      state.view = 'courses';
      state.activeLessonId = null;
      renderNavbar();
      renderWorkspace();
    });

    $$('[data-stage]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        cleanupPlayer();
        state.activeStage = btn.dataset.stage;
        renderLessonStudio();
      });
    });

    const stageHost = $('#lessonStageBody');
    if (stage === 'pre') renderQuizStage(stageHost, lesson, 'pre');
    else if (stage === 'study') renderSubTopicsStudyStage(stageHost, lesson);
    else if (stage === 'post') renderQuizStage(stageHost, lesson, 'post');

    refreshIcons();
  }

  function renderQuizStage(container, lesson, type) {
    const isPre = type === 'pre';
    const lp = getLessonProgress(lesson.id);
    const questions = isPre ? lesson.preQuiz : lesson.postQuiz;
    const key = `${type}_${lesson.id}`;
    const savedAnswers = state.quizDrafts[key] || new Array(questions.length).fill(null);
    const alreadyDone = isPre ? lp.preCompleted : lp.postCompleted;
    const score = isPre ? lp.preScore : lp.postScore;
    const lastResult = state.quizResults[key];

    const delta = !isPre && lp.preScore !== null && lp.postScore !== null ? lp.postScore - lp.preScore : null;

    container.innerHTML = `
      <div class="stack-md">
        ${alreadyDone ? `
          <div class="score-result-banner">
            <div>
              <span class="badge badge-success"><i data-lucide="check-circle-2"></i> บันทึกคะแนนบนฐานข้อมูลเซิร์ฟเวอร์แล้ว</span>
              <h3 style="margin:6px 0 4px;font-size:18px;">
                ${isPre ? `ผลแบบทดสอบก่อนเรียน ${esc(lesson.num)}` : `สรุปผลการเรียนรู้ ${esc(lesson.num)} (Pre vs Post)`}
              </h3>
              <p style="margin:0;font-size:13px;color:var(--text-muted);">
                ${isPre
                  ? 'ระบบปลดล็อกสื่อวิดีโอและเนื้อหา 3 หัวข้อย่อยเรียบร้อยแล้ว'
                  : 'คะแนนและพัฒนาการถูกอัปเดตไปยังแดชบอร์ดครูผู้สอนแบบเรียลไทม์แล้ว'}
              </p>
            </div>
            <div class="score-boxes">
              ${!isPre ? `<div class="score-box"><span>Pre-test</span><strong>${lp.preScore ?? 0}/5</strong></div>` : ''}
              <div class="score-box"><span>${isPre ? 'คะแนน Pre-test' : 'Post-test'}</span><strong style="color:var(--success);">${score}/5</strong></div>
              ${delta !== null ? `<div class="score-box"><span>พัฒนาการ</span><strong style="color:${delta >= 0 ? 'var(--success)' : 'var(--warning)'};">${delta >= 0 ? '+' : ''}${delta}</strong></div>` : ''}
            </div>
            <div>
              ${isPre
                ? `<button type="button" class="btn btn-primary" id="goStudyAfterPreBtn"><i data-lucide="play-circle"></i> เข้าศึกษา 3 หัวข้อย่อย →</button>`
                : lesson.id < state.curriculum.lessons.length
                  ? `<button type="button" class="btn btn-primary" id="goNextLessonBtn"><i data-lucide="arrow-right"></i> ไปยังบทที่ 0${lesson.id + 1} →</button>`
                  : `<button type="button" class="btn btn-primary" id="goLabFinalBtn"><i data-lucide="cpu"></i> ไปห้องจำลองประกอบ PC →</button>`}
            </div>
          </div>
        ` : ''}

        <div class="panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0;font-size:17px;">${isPre ? 'แบบทดสอบก่อนเรียน (Pre-test • 5 ข้อ)' : 'แบบทดสอบหลังเรียน (Post-test • 5 ข้อ)'}</h3>
              <p style="margin:4px 0 0;font-size:12.5px;color:var(--text-muted);">
                ${isPre
                  ? 'วัดพื้นฐานก่อนเข้าสู่บทเรียน เฉลยถูกเก็บและตรวจบน Backend Server เพื่อความโปร่งใส'
                  : 'วัดความเข้าใจตามจุดประสงค์การเรียนรู้ทั้ง 3 ข้อหลังรับชมวิดีโอครบทุกหัวข้อย่อย'}
              </p>
            </div>
            <span class="badge badge-accent"><i data-lucide="server"></i> Server-Side Grading</span>
          </div>

          <form id="quizForm" class="quiz-card-list">
            ${questions.map((q, qi) => {
              const resItem = lastResult?.results?.[qi];
              return `
                <div class="quiz-q-card">
                  <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;">
                    <strong style="font-size:14px;line-height:1.45;">${esc(q.q)}</strong>
                    ${resItem ? `<span class="badge ${resItem.correct ? 'badge-success' : 'badge-danger'}">${resItem.correct ? 'ถูก' : 'ผิด'}</span>` : ''}
                  </div>
                  ${q.options.map((opt, oi) => `
                    <label class="quiz-opt">
                      <input type="radio" name="q_${qi}" value="${oi}" ${savedAnswers[qi] === oi ? 'checked' : ''} required />
                      <span>${esc(opt)}</span>
                    </label>
                  `).join('')}
                </div>
              `;
            }).join('')}

            <div style="display:flex;justify-content:flex-end;gap:10px;">
              <button type="submit" class="btn btn-primary" id="submitQuizBtn">
                <i data-lucide="send"></i>
                <span>${alreadyDone ? 'ส่งคำตอบใหม่อีกครั้ง' : (isPre ? 'ส่ง Pre-test และปลดล็อกบทเรียน' : 'ส่ง Post-test และบันทึกคะแนน')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    $('#goStudyAfterPreBtn')?.addEventListener('click', () => {
      state.activeStage = 'study';
      renderLessonStudio();
    });
    $('#goNextLessonBtn')?.addEventListener('click', () => openLessonStudio(lesson.id + 1));
    $('#goLabFinalBtn')?.addEventListener('click', () => {
      state.view = 'lab';
      state.activeLessonId = null;
      renderNavbar();
      renderWorkspace();
    });

    $$('#quizForm input[type="radio"]').forEach(inp => {
      inp.addEventListener('change', () => {
        const qi = Number(inp.name.replace('q_', ''));
        savedAnswers[qi] = Number(inp.value);
        state.quizDrafts[key] = savedAnswers;
      });
    });

    $('#quizForm').addEventListener('submit', async e => {
      e.preventDefault();
      const answers = questions.map((_, qi) => {
        const checked = $(`input[name="q_${qi}"]:checked`, e.target);
        return checked ? Number(checked.value) : -1;
      });
      if (answers.some(a => a < 0)) {
        showToast('กรุณาเลือกคำตอบให้ครบทุกข้อ');
        return;
      }

      const btn = $('#submitQuizBtn');
      btn.disabled = true;
      try {
        const endpoint = isPre
          ? `/api/progress/lesson/${lesson.id}/pretest`
          : `/api/progress/lesson/${lesson.id}/posttest`;
        const res = await apiFetch(endpoint, { method: 'POST', body: { answers } });
        state.user = res.user;
        state.quizDrafts[key] = answers;
        state.quizResults[key] = res;
        showToast(isPre
          ? `ส่ง Pre-test สำเร็จ (${res.score}/${res.max}) — ปลดล็อกเนื้อหา 3 หัวข้อย่อยแล้ว!`
          : `ส่ง Post-test สำเร็จ (${res.score}/${res.max}) • พัฒนาการ ${res.delta >= 0 ? '+' : ''}${res.delta} คะแนน`);
        if (isPre) {
          state.activeStage = 'study';
        }
        renderLessonStudio();
      } catch (err) {
        showToast(err.message);
      } finally {
        btn.disabled = false;
      }
    });
  }

  function renderSubTopicsStudyStage(container, lesson) {
    const activeSub = lesson.subTopics.find(st => st.id === state.activeSubId) || lesson.subTopics[0];
    state.activeSubId = activeSub.id;
    const sv = getSubVideoProgress(lesson.id, activeSub.id);
    const lp = getLessonProgress(lesson.id);
    const subIdx = lesson.subTopics.findIndex(st => st.id === activeSub.id);
    const nextSub = lesson.subTopics[subIdx + 1] || null;
    const miniChosen = state.miniCheckAnswers[activeSub.id];

    container.innerHTML = `
      <div class="stack-md">
        <!-- 3 Micro-Learning Sub-Topic Selector Tabs -->
        <div class="subtopic-tabs">
          ${lesson.subTopics.map(st => {
            const p = getSubVideoProgress(lesson.id, st.id);
            const isActive = st.id === activeSub.id;
            return `
              <button type="button" class="subtopic-tab ${isActive ? 'active' : ''} ${p.completed ? 'done' : ''}" data-sub-tab="${st.id}">
                <div class="subtopic-tab-head">
                  <span class="badge ${p.completed ? 'badge-success' : (isActive ? 'badge-accent' : 'badge-neutral')}">
                    ${p.completed ? '✓ ดูจบ 100%' : `${st.code} • ${p.pct || 0}%`}
                  </span>
                  ${st.isFullDemo
                    ? `<span class="badge badge-accent">⭐ Demo สมบูรณ์</span>`
                    : `<span style="font-size:11px;color:var(--text-muted);">${esc(st.targetLength)}</span>`}
                </div>
                <strong>${esc(st.title)}</strong>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Cinema Anti-Skip Video Theatre -->
        <div id="subTopicVideoMount"></div>

        <!-- Contextual Progress Action Bar -->
        <div id="subTopicProgressBanner">
          ${lp.videoCompleted ? `
            <div class="score-result-banner" style="padding:14px 20px;">
              <div>
                <strong style="font-size:15px;color:var(--success);">✓ รับชมครบทั้ง 3 หัวข้อย่อยของ${esc(lesson.num)} แล้ว!</strong>
                <div style="font-size:12.5px;color:var(--text-muted);">ทบทวนการ์ดสรุปด้านล่างให้พร้อม แล้วเข้าทำแบบทดสอบหลังเรียน (Post-test) ได้ทันที</div>
              </div>
              <button type="button" class="btn btn-primary" id="unlockPostBtn">
                <i data-lucide="award"></i> ทำแบบทดสอบหลังเรียน (Post-test) →
              </button>
            </div>
          ` : sv.completed && nextSub ? `
            <div class="score-result-banner" style="padding:14px 20px;background:var(--accent-soft);border-color:var(--accent-border);">
              <div>
                <strong style="font-size:15px;color:var(--accent);">✓ ดูหัวข้อย่อย ${esc(activeSub.id)} ครบ 100% แล้ว!</strong>
                <div style="font-size:12.5px;color:var(--text-muted);">ไปต่อที่ ${esc(nextSub.code)}: ${esc(nextSub.title)}</div>
              </div>
              <button type="button" class="btn btn-primary" id="goNextSubBtn">
                <i data-lucide="arrow-right"></i> ไปหัวข้อย่อย ${esc(nextSub.id)} →
              </button>
            </div>
          ` : ''}
        </div>

        <!-- Visual Study Deck: Structured Micro-Learning Content aligned to Post-test -->
        <div class="study-deck">
          <!-- Left: Visual Hardware Key-Point Cards -->
          <div class="panel">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <h3 style="margin:0;font-size:16px;display:flex;align-items:center;gap:8px;">
                <i data-lucide="layers" style="color:var(--accent);width:18px;height:18px;"></i>
                <span>สรุปสาระสำคัญ (${esc(activeSub.code)})</span>
              </h3>
              <span class="badge badge-neutral">${activeSub.visualCards.length} หัวข้อภาพจำ</span>
            </div>
            <div class="visual-cards-grid" style="${activeSub.visualCards.length <= 3 ? 'grid-template-columns:repeat(3,minmax(0,1fr));' : ''}">
              ${activeSub.visualCards.map(vc => `
                <div class="vk-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <span class="vk-icon"><i data-lucide="${vc.icon}"></i></span>
                    <span class="badge badge-neutral" style="font-size:10px;">${esc(vc.badge)}</span>
                  </div>
                  <strong>${esc(vc.title)}</strong>
                  <p>${esc(vc.text)}</p>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Right: Do & Don't Infographic + Interactive Mini Concept Check -->
          <div class="stack-md">
            <div class="panel">
              <h3 style="margin:0;font-size:15.5px;display:flex;align-items:center;gap:8px;">
                <i data-lucide="shield-check" style="color:var(--success);width:18px;height:18px;"></i>
                <span>ข้อควรปฏิบัติ &amp; ข้อห้ามสำคัญ (Do &amp; Don't)</span>
              </h3>
              <div class="dodont-grid">
                <div class="do-box">
                  <strong><i data-lucide="check-circle-2" style="width:15px;height:15px;"></i> ควรปฏิบัติ (Do)</strong>
                  <ul>${activeSub.doDont.do.map(item => `<li>${esc(item)}</li>`).join('')}</ul>
                </div>
                <div class="dont-box">
                  <strong><i data-lucide="x-circle" style="width:15px;height:15px;"></i> ข้อห้าม (Don't)</strong>
                  <ul>${activeSub.doDont.dont.map(item => `<li>${esc(item)}</li>`).join('')}</ul>
                </div>
              </div>
            </div>

            ${activeSub.miniCheck ? `
              <div class="panel">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <strong style="font-size:14.5px;display:flex;align-items:center;gap:7px;">
                    <i data-lucide="help-circle" style="color:var(--accent);width:17px;height:17px;"></i>
                    เช็กความเข้าใจด่วน (ก่อนทำ Post-test)
                  </strong>
                  <span class="badge badge-accent">Interactive</span>
                </div>
                <p style="margin:0;font-size:13px;font-weight:600;line-height:1.45;">${esc(activeSub.miniCheck.q)}</p>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  ${activeSub.miniCheck.options.map((opt, idx) => {
                    const isPicked = miniChosen === idx;
                    const isCorrect = idx === activeSub.miniCheck.ans;
                    let extraStyle = '';
                    if (miniChosen !== undefined) {
                      if (isCorrect) extraStyle = 'border-color:var(--success);background:var(--success-soft);';
                      else if (isPicked) extraStyle = 'border-color:var(--danger);background:var(--danger-soft);';
                    }
                    return `
                      <button type="button" class="quiz-opt" data-mini-opt="${idx}" style="text-align:left;${extraStyle}">
                        <span style="font-weight:700;">${String.fromCharCode(65 + idx)}.</span>
                        <span>${esc(opt)}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
                ${miniChosen !== undefined ? `
                  <div style="padding:10px 12px;border-radius:10px;font-size:12px;line-height:1.5;background:${miniChosen === activeSub.miniCheck.ans ? 'var(--success-soft)' : 'var(--warning-soft)'};">
                    <strong>${miniChosen === activeSub.miniCheck.ans ? '✓ ถูกต้อง!' : '💡 คำอธิบายเพิ่มเติม:'}</strong>
                    ${esc(activeSub.miniCheck.explain)}
                  </div>
                ` : ''}
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    $$('[data-sub-tab]', container).forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeSubId = btn.dataset.subTab;
        renderLessonStudio();
      });
    });

    $('#unlockPostBtn', container)?.addEventListener('click', () => {
      cleanupPlayer();
      state.activeStage = 'post';
      renderLessonStudio();
    });

    $('#goNextSubBtn', container)?.addEventListener('click', () => {
      if (nextSub) {
        state.activeSubId = nextSub.id;
        renderLessonStudio();
      }
    });

    $$('[data-mini-opt]', container).forEach(btn => {
      btn.addEventListener('click', () => {
        state.miniCheckAnswers[activeSub.id] = Number(btn.dataset.miniOpt);
        renderLessonStudio();
      });
    });

    mountVideoPlayer($('#subTopicVideoMount', container), {
      videoUrl: activeSub.videoUrl,
      coverImage: activeSub.coverImage || lesson.coverImage,
      accentHex: lesson.accentHex,
      demoDuration: activeSub.demoDuration,
      targetLength: activeSub.targetLength,
      scenes: activeSub.scenes,
      isFullDemo: Boolean(activeSub.isFullDemo),
      initialMaxWatched: sv.maxWatched || 0,
      initialCompleted: Boolean(sv.completed),
      onSyncProgress: async payload => {
        const res = await apiFetch(`/api/progress/lesson/${lesson.id}/video/${activeSub.id}`, {
          method: 'POST',
          body: payload
        });
        state.user = res.user;
      },
      onComplete: () => {
        const nowLp = getLessonProgress(lesson.id);
        showToast(nowLp.videoCompleted
          ? `ดูครบทั้ง 3 หัวข้อย่อยของ${lesson.num} แล้ว! ปลดล็อก Post-test เรียบร้อย`
          : `ดูหัวข้อย่อย ${activeSub.id} จบ 100% แล้ว!`);
        renderLessonStudio();
      }
    });
  }

  // =====================================================================
  // STUDENT VIEW 3: VIRTUAL PC ASSEMBLY LAB
  // =====================================================================
  const LAB_PARTS = [
    { id: 'cpu', name: 'CPU (Intel / AMD)', hint: 'วางลงใน CPU Socket และเล็งมุมสามเหลี่ยมสีทอง', slotLabel: 'CPU Socket (LGA / AM5)' },
    { id: 'ram', name: 'RAM Dual Channel (2×16GB)', hint: 'ติดตั้งลงสล็อต A2 และ B2 จนสลักล็อกดังคลิก', slotLabel: 'DIMM Slots (A2 & B2)' },
    { id: 'm2', name: 'M.2 NVMe SSD 1TB', hint: 'เสียบลงช่อง M.2_1 (PCIe 4.0) เอียง 30° แล้วขันยึด', slotLabel: 'M.2_1 NVMe Slot' },
    { id: 'gpu', name: 'Graphics Card (RTX GPU)', hint: 'เสียบลงสล็อต PCIe x16 ช่องบนสุดและต่อไฟ PCIe', slotLabel: 'PCIe 4.0 x16 Slot' },
    { id: 'psu', name: 'PSU 650W 80+ Gold', hint: 'ติดตั้งโซนล่างเคส ต่อ 24-Pin ATX + CPU 8-Pin (4+4)', slotLabel: 'PSU Chamber & 24-Pin Power' }
  ];

  function renderStudentLab() {
    const installedCount = Object.keys(state.lab.installed).length;
    const savedLab = state.user.progress.lab || { savedScore: 0, postPassed: false, submitted: false };

    const workspace = $('#studioWorkspace');
    workspace.innerHTML = `
      <div class="stack-md">
        <div class="section-bar-row">
          <div>
            <h1 style="margin:0;font-size:22px;">ห้องปฏิบัติการจำลองประกอบ PC (Virtual Assembly Lab)</h1>
            <p style="margin:4px 0 0;font-size:13px;color:var(--text-muted);">เลือกชิ้นส่วนทางซ้าย แล้วคลิกติดตั้งให้ตรงช่องบนเมนบอร์ด จากนั้นกดทดสอบเปิดเครื่อง (POST) และส่งงานเข้าสู่ระบบครูผู้สอน</p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <span class="badge ${savedLab.submitted ? 'badge-success' : 'badge-neutral'}">
              ${savedLab.submitted ? `ส่งผลแล้ว (${savedLab.savedScore}/40)` : 'ยังไม่ส่งผล Lab'}
            </span>
            <button type="button" class="btn btn-secondary btn-sm" id="resetLabBtn"><i data-lucide="rotate-ccw"></i> เริ่มประกอบใหม่</button>
          </div>
        </div>

        <div class="lab-grid">
          <!-- Left: Parts Tray -->
          <div class="panel">
            <strong style="font-size:14px;">ถาดอุปกรณ์ (${installedCount}/${LAB_PARTS.length})</strong>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${LAB_PARTS.map(p => {
                const done = Boolean(state.lab.installed[p.id]);
                const sel = state.lab.selectedPart === p.id;
                return `
                  <button type="button" class="part-btn ${sel ? 'selected' : ''} ${done ? 'done' : ''}" data-pick-part="${p.id}" ${done ? 'disabled' : ''}>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <strong style="font-size:12.5px;">${esc(p.name)}</strong>
                      <span class="badge ${done ? 'badge-success' : (sel ? 'badge-accent' : 'badge-neutral')}" style="font-size:10px;">
                        ${done ? 'ติดตั้งแล้ว' : (sel ? 'กำลังถือ' : 'เลือก')}
                      </span>
                    </div>
                    <span style="font-size:11px;color:var(--text-muted);">${esc(p.hint)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Center: Interactive PC Case & Motherboard -->
          <div class="pc-case-canvas">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:13px;color:#93C5FD;">ATX MID-TOWER WORKBENCH</strong>
              <span class="mono" style="color:${installedCount === LAB_PARTS.length ? '#34D399' : '#94A3B8'};">
                STATUS: ${installedCount}/${LAB_PARTS.length} INSTALLED
              </span>
            </div>

            <div class="mobo-pcb">
              <div class="mobo-top-row">
                <div class="mobo-vrm">VRM</div>
                <button type="button" class="lab-slot ${state.lab.installed.cpu ? 'installed' : (state.lab.selectedPart === 'cpu' ? 'target-glow' : '')}" data-drop-slot="cpu">
                  <i data-lucide="cpu"></i>
                  <strong>${state.lab.installed.cpu ? '✓ ติดตั้ง CPU + Cooler แล้ว' : 'CPU Socket (LGA1700/AM5)'}</strong>
                </button>
                <button type="button" class="lab-slot ${state.lab.installed.ram ? 'installed' : (state.lab.selectedPart === 'ram' ? 'target-glow' : '')}" data-drop-slot="ram">
                  <div class="dimm-bars">
                    <div class="dimm-stick">A1</div>
                    <div class="dimm-stick ${state.lab.installed.ram ? 'dual-installed' : (state.lab.selectedPart === 'ram' ? 'dual-target' : '')}">A2</div>
                    <div class="dimm-stick">B1</div>
                    <div class="dimm-stick ${state.lab.installed.ram ? 'dual-installed' : (state.lab.selectedPart === 'ram' ? 'dual-target' : '')}">B2</div>
                  </div>
                  <span style="font-size:10.5px;">${state.lab.installed.ram ? '✓ Dual Channel A2/B2' : 'RAM Slots'}</span>
                </button>
              </div>

              <div class="mobo-mid-row">
                <div style="display:flex;flex-direction:column;gap:8px;">
                  <button type="button" class="lab-slot ${state.lab.installed.m2 ? 'installed' : (state.lab.selectedPart === 'm2' ? 'target-glow' : '')}" data-drop-slot="m2">
                    <strong>${state.lab.installed.m2 ? '✓ ติดตั้ง M.2 NVMe SSD 1TB แล้ว' : 'M.2_1 NVMe PCIe 4.0 Slot'}</strong>
                  </button>
                  <button type="button" class="lab-slot ${state.lab.installed.gpu ? 'installed' : (state.lab.selectedPart === 'gpu' ? 'target-glow' : '')}" data-drop-slot="gpu">
                    <strong>${state.lab.installed.gpu ? '✓ ติดตั้งการ์ดจอ RTX PCIe x16 แล้ว' : 'PCIe 4.0 x16 Graphics Slot'}</strong>
                  </button>
                </div>
                <div class="mobo-chipset">CHIPSET<br/>B760 / B650</div>
              </div>
            </div>

            <button type="button" class="lab-slot ${state.lab.installed.psu ? 'installed' : (state.lab.selectedPart === 'psu' ? 'target-glow' : '')}" data-drop-slot="psu">
              <i data-lucide="zap"></i>
              <strong>${state.lab.installed.psu ? '✓ ติดตั้ง PSU 650W + เสียบ 24-Pin / CPU 8-Pin แล้ว' : 'PSU Chamber & Power Cables (24-Pin + 4+4 Pin)'}</strong>
            </button>
          </div>

          <!-- Right: Diagnostic & Submit Panel -->
          <div class="panel">
            <strong style="font-size:14.5px;">แผงทดสอบเปิดเครื่อง (POST)</strong>
            <div style="font-size:12px;color:var(--text-muted);line-height:1.5;">
              ติดตั้งอุปกรณ์ให้ครบทั้ง 5 จุด แล้วกดทดสอบเปิดเครื่องเพื่อยืนยันว่า Debug LED ผ่านทุกขั้นตอน
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              <button type="button" class="btn btn-primary btn-full" id="runPostTestBtn">
                <i data-lucide="power"></i> ทดสอบเปิดเครื่อง (Power-On POST)
              </button>
              <button type="button" class="btn btn-soft btn-full" id="submitLabScoreBtn" ${!state.lab.postResult ? 'disabled' : ''}>
                <i data-lucide="upload-cloud"></i> บันทึก &amp; ส่งงานเข้าฐานข้อมูล
              </button>
            </div>

            ${state.lab.postResult ? `
              <div style="padding:12px;border-radius:12px;font-size:12px;line-height:1.55;background:${state.lab.postResult.passed ? 'var(--success-soft)' : 'var(--warning-soft)'};">
                <strong>${state.lab.postResult.passed ? '✓ POST PASSED (1 Short Beep!)' : '⚠ POST FAILED'}</strong>
                <div>${esc(state.lab.postResult.message)}</div>
                <div style="margin-top:6px;font-weight:700;">คะแนนประเมินเบื้องต้น: ${state.lab.postResult.score} / 40</div>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
    refreshIcons();

    $$('[data-pick-part]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.lab.selectedPart = btn.dataset.pickPart;
        renderStudentLab();
      });
    });

    $$('[data-drop-slot]').forEach(slot => {
      slot.addEventListener('click', () => {
        const slotId = slot.dataset.dropSlot;
        if (!state.lab.selectedPart) {
          showToast('กรุณาเลือกอุปกรณ์จากถาดด้านซ้ายก่อน');
          return;
        }
        if (state.lab.selectedPart !== slotId) {
          showToast('ตำแหน่งไม่ถูกต้อง! กรุณาตรวจสอบช่องเสียบให้ตรงกับอุปกรณ์');
          return;
        }
        state.lab.installed[slotId] = true;
        state.lab.selectedPart = null;
        showToast('ติดตั้งอุปกรณ์ถูกต้อง!');
        renderStudentLab();
      });
    });

    $('#resetLabBtn').addEventListener('click', () => {
      state.lab = { selectedPart: null, installed: {}, postResult: null };
      renderStudentLab();
    });

    $('#runPostTestBtn').addEventListener('click', () => {
      const missing = LAB_PARTS.filter(p => !state.lab.installed[p.id]);
      if (missing.length === 0) {
        state.lab.postResult = {
          passed: true,
          score: 40,
          message: 'ไฟ Debug LED ดับทุกดวง เข้าสู่หน้า UEFI BIOS สำเร็จ มองเห็น CPU, RAM Dual Channel และ M.2 NVMe ครบถ้วน'
        };
      } else {
        const partial = Math.round(((LAB_PARTS.length - missing.length) / LAB_PARTS.length) * 30);
        state.lab.postResult = {
          passed: false,
          score: partial,
          message: `ยังติดตั้งไม่ครบ (${missing.map(m => m.name).join(', ')}) ทำให้เครื่องไม่สามารถผ่าน POST ได้`
        };
      }
      renderStudentLab();
    });

    $('#submitLabScoreBtn').addEventListener('click', async () => {
      if (!state.lab.postResult) return;
      try {
        const res = await apiFetch('/api/progress/lab', {
          method: 'POST',
          body: {
            score: state.lab.postResult.score,
            postPassed: state.lab.postResult.passed,
            summary: state.lab.postResult.message
          }
        });
        state.user = res.user;
        showToast('ส่งผลปฏิบัติการจำลองเข้าฐานข้อมูลเรียบร้อย! ครูผู้สอนเห็นรายการตรวจทันที');
        renderStudentLab();
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  // =====================================================================
  // STUDENT VIEW 4: GRADES & PROGRESS REPORT
  // =====================================================================
  function renderStudentGrades() {
    const ov = computeStudentOverview();
    const lessons = state.curriculum.lessons;
    const lab = state.user.progress.lab || { savedScore: 0, submitted: false };

    const workspace = $('#studioWorkspace');
    workspace.innerHTML = `
      <div class="stack-md">
        <div class="section-bar-row">
          <div>
            <h1 style="margin:0;font-size:22px;">สรุปผลการเรียนและคะแนน Pre-test / Post-test</h1>
            <p style="margin:4px 0 0;font-size:13px;color:var(--text-muted);">
              ผู้เรียน: <strong>${esc(state.user.name)}</strong> (${esc(state.user.userCode)} • ${esc(state.user.room)})
            </p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="printGradesBtn"><i data-lucide="printer"></i> พิมพ์รายงานผล</button>
        </div>

        <div class="kpi-grid-4">
          <div class="kpi-card"><span>วิดีโอปฐมนิเทศ (บังคับ)</span><strong style="color:${ov.introDone ? 'var(--success)' : 'var(--warning)'};">${ov.introDone ? 'ผ่านแล้ว 100%' : `${ov.introPct}%`}</strong></div>
          <div class="kpi-card"><span>ดูวิดีโอเฉลี่ย 12 หัวข้อย่อย</span><strong>${ov.avgVideoPct}%</strong></div>
          <div class="kpi-card"><span>บทเรียนที่เรียนครบ</span><strong>${ov.doneLessons} / ${ov.totalLessons} บท</strong></div>
          <div class="kpi-card"><span>ห้องจำลองประกอบ PC</span><strong>${lab.submitted ? `${lab.savedScore} / 40` : 'ยังไม่ส่ง'}</strong></div>
        </div>

        <div class="table-card">
          <div class="table-head-bar">
            <strong>ตารางคะแนนเปรียบเทียบรายบทเรียน (บันทึกจริงบนเซิร์ฟเวอร์)</strong>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>บทเรียน</th>
                  <th>Pre-test</th>
                  <th>วิดีโอ 3 หัวข้อย่อย</th>
                  <th>Post-test</th>
                  <th>พัฒนาการ</th>
                  <th>สถานะ</th>
                </tr>
              </thead>
              <tbody>
                ${lessons.map(l => {
                  const lp = getLessonProgress(l.id);
                  const subBadges = l.subTopics.map(st => {
                    const p = getSubVideoProgress(l.id, st.id);
                    return `<span class="badge ${p.completed ? 'badge-success' : 'badge-neutral'}">${st.id}: ${p.completed ? '100%' : `${p.pct || 0}%`}</span>`;
                  }).join(' ');
                  const d = lp.preScore !== null && lp.postScore !== null ? lp.postScore - lp.preScore : null;
                  const done = lp.preCompleted && lp.videoCompleted && lp.postCompleted;
                  return `
                    <tr>
                      <td><strong>${esc(l.num)}</strong><div style="font-size:11.5px;color:var(--text-muted);">${esc(l.shortTitle)}</div></td>
                      <td><strong>${lp.preScore !== null ? `${lp.preScore}/5` : '-'}</strong></td>
                      <td><div style="display:flex;gap:5px;flex-wrap:wrap;">${subBadges}</div></td>
                      <td><strong>${lp.postScore !== null ? `${lp.postScore}/5` : '-'}</strong></td>
                      <td>${d !== null ? `<span class="badge ${d >= 0 ? 'badge-success' : 'badge-warning'}">${d >= 0 ? '+' : ''}${d}</span>` : '-'}</td>
                      <td><span class="badge ${done ? 'badge-success' : 'badge-neutral'}">${done ? 'ผ่านสมบูรณ์' : 'กำลังเรียน'}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    refreshIcons();
    $('#printGradesBtn')?.addEventListener('click', () => window.print());
  }

  // =====================================================================
  // TEACHER COMMAND CENTER (Live Realtime Backend Data!)
  // =====================================================================
  async function fetchTeacherDashboard(renderNow = true) {
    try {
      const [dash, health] = await Promise.all([
        apiFetch('/api/teacher/dashboard'),
        apiFetch('/api/health').catch(() => state.health)
      ]);
      state.teacherData = dash;
      state.health = health;
      if (renderNow) renderWorkspace();
    } catch (err) {
      showToast(err.message);
    }
  }

  function startTeacherPolling() {
    stopTeacherPolling();
    teacherPollTimer = setInterval(() => {
      if (state.user?.role === 'teacher' && (state.view === 'dashboard' || state.view === 'backend') && $('#modalOverlay').hidden) {
        fetchTeacherDashboard(true);
      }
    }, 10000);
  }

  function exportStudentsCsv(students) {
    const headers = ['รหัสนักเรียน', 'ชื่อ-นามสกุล', 'ห้องเรียน', 'วิดีโอแนะนำ', 'ดูวิดีโอเฉลี่ย(%)', 'Preรวม(/20)', 'Postรวม(/20)', 'พัฒนาการ', 'สถานะล่าสุด'];
    const rows = students.map(s => [
      s.userCode, s.name, s.room,
      s.introDone ? 'ผ่าน 100%' : `${s.introPct}%`,
      s.avgVideoPct, s.preSum, s.postSum,
      s.delta !== null ? s.delta : '-',
      s.lastActive
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pc-assembly-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ส่งออกรายงาน CSV เรียบร้อยแล้ว');
  }

  function openStudentDrilldownModal(stu) {
    openModal({
      badge: `${stu.userCode} • ${stu.room}`,
      badgeTone: 'accent',
      title: `รายละเอียดการเรียน: ${stu.name}`,
      wide: true,
      bodyHtml: `
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <span class="badge ${stu.introDone ? 'badge-success' : 'badge-warning'}">วิดีโอแนะนำ: ${stu.introDone ? 'ผ่าน 100%' : `${stu.introPct}%`}</span>
          <span class="badge badge-accent">ดูวิดีโอเฉลี่ย 12 หัวข้อย่อย: ${stu.avgVideoPct}%</span>
          <span class="badge badge-neutral">Pre รวม: ${stu.preSum} • Post รวม: ${stu.postSum}</span>
          ${stu.delta !== null ? `<span class="badge badge-success">พัฒนาการ ${stu.delta >= 0 ? '+' : ''}${stu.delta} คะแนน</span>` : ''}
        </div>

        <div class="table-wrap" style="border:1px solid var(--border);border-radius:14px;overflow:hidden;">
          <table class="data-table">
            <thead>
              <tr>
                <th>บทเรียน</th>
                <th>Pre-test</th>
                <th>ความคืบหน้า 3 หัวข้อย่อย</th>
                <th>Post-test</th>
              </tr>
            </thead>
            <tbody>
              ${stu.lessons.map(l => `
                <tr>
                  <td><strong>${esc(l.num)}</strong><div style="font-size:11px;color:var(--text-muted);">${esc(l.shortTitle)}</div></td>
                  <td><strong>${l.preScore !== null ? `${l.preScore}/5` : '-'}</strong></td>
                  <td>
                    <div style="display:flex;flex-direction:column;gap:4px;">
                      ${l.subTopics.map(st => `
                        <div style="display:flex;align-items:center;gap:8px;font-size:11.5px;">
                          <span style="width:32px;font-weight:700;">${st.id}</span>
                          <div class="progress-track" style="width:120px;"><div class="progress-fill ${st.completed ? 'success' : ''}" style="width:${st.pct}%"></div></div>
                          <span>${st.pct}%</span>
                        </div>
                      `).join('')}
                    </div>
                  </td>
                  <td><strong>${l.postScore !== null ? `${l.postScore}/5` : '-'}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" id="closeDrillBtn">ปิดหน้าต่าง</button>`,
      onMount: overlay => {
        $('#closeDrillBtn', overlay).addEventListener('click', closeModal);
      }
    });
  }

  function renderTeacherDashboard() {
    const td = state.teacherData;
    if (!td) {
      $('#studioWorkspace').innerHTML = `<div class="panel">กำลังโหลดข้อมูลเรียลไทม์จากเซิร์ฟเวอร์...</div>`;
      return;
    }

    const rooms = ['all', ...Array.from(new Set(td.students.map(s => s.room))).sort()];
    const q = state.teacherSearch.trim().toLowerCase();
    const filtered = td.students.filter(s => {
      const okRoom = state.teacherRoomFilter === 'all' || s.room === state.teacherRoomFilter;
      const okSearch = !q || s.name.toLowerCase().includes(q) || s.userCode.toLowerCase().includes(q);
      return okRoom && okSearch;
    });

    const workspace = $('#studioWorkspace');
    workspace.innerHTML = `
      <div class="stack-lg">
        <div class="section-bar-row">
          <div>
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
              <span class="badge badge-success"><span class="pulse-dot"></span> Realtime Sync จาก Backend Database</span>
              <span style="font-size:11.5px;color:var(--text-muted);">อัปเดตล่าสุด: ${formatThaiDateTime(td.serverTime)}</span>
            </div>
            <h1 style="margin:0;font-size:22px;">แดชบอร์ดติดตามผลการเรียนผู้เรียนแบบเรียลไทม์</h1>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="refreshDashBtn"><i data-lucide="refresh-cw"></i> รีเฟรชทันที</button>
            <button type="button" class="btn btn-primary btn-sm" id="exportCsvBtn"><i data-lucide="download"></i> ส่งออกรายงาน CSV</button>
          </div>
        </div>

        <!-- 4 KPI Cards -->
        <div class="kpi-grid-4">
          <div class="kpi-card"><span>นักเรียนในระบบทั้งหมด</span><strong>${td.kpis.totalStudents} คน</strong></div>
          <div class="kpi-card"><span>ผ่านวิดีโอแนะนำแล้ว</span><strong style="color:var(--success);">${td.kpis.introPassed} / ${td.kpis.totalStudents} คน</strong></div>
          <div class="kpi-card"><span>เวลาดูวิดีโอเฉลี่ยรวม</span><strong>${td.kpis.avgVideoPct}%</strong></div>
          <div class="kpi-card"><span>คะแนนเฉลี่ย Pre → Post</span><strong style="color:var(--accent);">${td.kpis.avgPre} → ${td.kpis.avgPost} (${td.kpis.avgGain >= 0 ? '+' : ''}${td.kpis.avgGain})</strong></div>
        </div>

        <!-- 4-Lesson Analytics Comparison Grid -->
        <div class="lesson-visual-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;">
          ${td.lessonAnalytics.map(la => `
            <div class="panel" style="padding:16px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span class="badge badge-accent">${esc(la.num)}</span>
                <span style="font-size:11px;color:var(--text-muted);">ผ่าน ${la.completedCount}/${td.kpis.totalStudents}</span>
              </div>
              <strong style="font-size:13px;line-height:1.35;">${esc(la.shortTitle)}</strong>
              <div class="dual-bar">
                <div class="dual-bar-row">
                  <span>วิดีโอ</span>
                  <div class="progress-track"><div class="progress-fill" style="width:${la.avgVideoPct}%"></div></div>
                  <strong>${la.avgVideoPct}%</strong>
                </div>
                <div class="dual-bar-row">
                  <span>Pre</span>
                  <div class="progress-track"><div class="progress-fill warning" style="width:${(la.avgPre / 5) * 100}%"></div></div>
                  <strong>${la.avgPre}/5</strong>
                </div>
                <div class="dual-bar-row">
                  <span>Post</span>
                  <div class="progress-track"><div class="progress-fill success" style="width:${(la.avgPost / 5) * 100}%"></div></div>
                  <strong>${la.avgPost}/5</strong>
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- Student Monitoring Table -->
        <div class="table-card">
          <div class="table-head-bar">
            <div class="filter-row">
              ${rooms.map(r => `
                <button type="button" class="chip ${state.teacherRoomFilter === r ? 'active' : ''}" data-room-chip="${esc(r)}">
                  ${r === 'all' ? 'ทุกห้องเรียน' : esc(r)}
                </button>
              `).join('')}
            </div>
            <input type="search" id="teacherSearchInput" class="input" style="max-width:260px;" placeholder="ค้นหาชื่อ หรือ รหัสนักเรียน..." value="${esc(state.teacherSearch)}" />
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ผู้เรียน</th>
                  <th>ห้อง</th>
                  <th>วิดีโอแนะนำ</th>
                  <th>ดูวิดีโอ (12 หัวข้อ)</th>
                  <th>Pre → Post</th>
                  <th>กิจกรรมล่าสุด</th>
                  <th>รายละเอียด</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:24px;">ไม่พบรายชื่อนักเรียนตามเงื่อนไขที่ค้นหา</td></tr>
                ` : filtered.map(s => `
                  <tr>
                    <td><strong>${esc(s.name)}</strong><div class="mono" style="color:var(--text-muted);">${esc(s.userCode)}</div></td>
                    <td><span class="badge badge-neutral">${esc(s.room)}</span></td>
                    <td><span class="badge ${s.introDone ? 'badge-success' : 'badge-warning'}">${s.introDone ? 'ผ่านแล้ว' : `${s.introPct}%`}</span></td>
                    <td style="min-width:140px;">
                      <div style="display:flex;align-items:center;gap:8px;">
                        <div class="progress-track"><div class="progress-fill ${s.avgVideoPct === 100 ? 'success' : ''}" style="width:${s.avgVideoPct}%"></div></div>
                        <strong style="font-size:12px;">${s.avgVideoPct}%</strong>
                      </div>
                    </td>
                    <td>
                      <strong>${s.preSum} → ${s.postSum}</strong>
                      ${s.delta !== null ? `<span class="badge ${s.delta >= 0 ? 'badge-success' : 'badge-warning'}" style="margin-left:4px;">${s.delta >= 0 ? '+' : ''}${s.delta}</span>` : ''}
                    </td>
                    <td style="font-size:12px;color:var(--text-muted);max-width:240px;">${esc(s.lastActive)}</td>
                    <td>
                      <button type="button" class="btn btn-soft btn-sm" data-drill-uid="${esc(s.uid)}">
                        <i data-lucide="eye"></i> รายหัวข้อย่อย
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    refreshIcons();

    $('#refreshDashBtn').addEventListener('click', () => fetchTeacherDashboard(true));
    $('#exportCsvBtn').addEventListener('click', () => exportStudentsCsv(filtered));

    $$('[data-room-chip]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.teacherRoomFilter = btn.dataset.roomChip;
        renderTeacherDashboard();
      });
    });

    $('#teacherSearchInput').addEventListener('input', e => {
      state.teacherSearch = e.target.value;
      renderTeacherDashboard();
      const inp = $('#teacherSearchInput');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });

    $$('[data-drill-uid]').forEach(btn => {
      btn.addEventListener('click', () => {
        const stu = td.students.find(x => x.uid === btn.dataset.drillUid);
        if (stu) openStudentDrilldownModal(stu);
      });
    });
  }

  // =====================================================================
  // TEACHER VIEW 2: ASSIGNMENTS & GRADING QUEUE
  // =====================================================================
  function openCreateAssignmentModal() {
    openModal({
      badge: 'มอบหมายงานใหม่',
      title: 'สร้างใบงาน / แบบทดสอบ (บันทึกลงฐานข้อมูล)',
      bodyHtml: `
        <form id="createAsgForm" class="auth-form">
          <div class="field">
            <label for="asgTitle">ชื่อใบงานหรือกิจกรรม</label>
            <input id="asgTitle" class="input" required placeholder="เช่น ใบงานที่ 3: วิเคราะห์อาการ Debug LED" />
          </div>
          <div class="field-row-2">
            <div class="field">
              <label for="asgType">ประเภท</label>
              <select id="asgType" class="input">
                <option value="ใบงาน">ใบงาน</option>
                <option value="ปฏิบัติการ">ปฏิบัติการ</option>
                <option value="แบบทดสอบ">แบบทดสอบ</option>
              </select>
            </div>
            <div class="field">
              <label for="asgMax">คะแนนเต็ม</label>
              <input id="asgMax" class="input" type="number" min="1" max="100" value="20" required />
            </div>
          </div>
          <div class="field">
            <label for="asgDue">กำหนดส่ง</label>
            <input id="asgDue" class="input" value="28 ธ.ค." required />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="cancelAsgBtn">ยกเลิก</button>
        <button type="submit" form="createAsgForm" class="btn btn-primary">บันทึกและเผยแพร่</button>
      `,
      onMount: overlay => {
        $('#cancelAsgBtn', overlay).addEventListener('click', closeModal);
        $('#createAsgForm', overlay).addEventListener('submit', async e => {
          e.preventDefault();
          try {
            await apiFetch('/api/teacher/assignments', {
              method: 'POST',
              body: {
                title: $('#asgTitle', overlay).value.trim(),
                type: $('#asgType', overlay).value,
                maxScore: Number($('#asgMax', overlay).value),
                due: $('#asgDue', overlay).value.trim()
              }
            });
            closeModal();
            showToast('สร้างและบันทึกใบงานลงฐานข้อมูลเรียบร้อย');
            await fetchTeacherDashboard(true);
          } catch (err) {
            showToast(err.message);
          }
        });
      }
    });
  }

  function openGradeModal(sub) {
    openModal({
      badge: `${sub.studentCode} • ${sub.room}`,
      title: `ตรวจให้คะแนน: ${sub.studentName}`,
      bodyHtml: `
        <div style="padding:12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--border);font-size:12.5px;">
          <strong>${esc(sub.task)}</strong>
          <p style="margin:6px 0 0;color:var(--text-muted);">${esc(sub.summary)}</p>
        </div>
        <form id="gradeSubForm" class="auth-form">
          <div class="field">
            <label for="gradeScore">คะแนน (เต็ม ${sub.max})</label>
            <input id="gradeScore" class="input" type="number" min="0" max="${sub.max}" value="${sub.score ?? sub.max}" required />
          </div>
          <div class="field">
            <label for="gradeNote">ข้อเสนอแนะสำหรับนักเรียน</label>
            <textarea id="gradeNote" class="input" rows="3" placeholder="เช่น ประกอบครบถูกต้องดีมาก">${esc(sub.note || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="cancelGradeBtn">ยกเลิก</button>
        <button type="submit" form="gradeSubForm" class="btn btn-primary">บันทึกคะแนน</button>
      `,
      onMount: overlay => {
        $('#cancelGradeBtn', overlay).addEventListener('click', closeModal);
        $('#gradeSubForm', overlay).addEventListener('submit', async e => {
          e.preventDefault();
          try {
            await apiFetch(`/api/teacher/submissions/${encodeURIComponent(sub.id)}/grade`, {
              method: 'POST',
              body: {
                score: Number($('#gradeScore', overlay).value),
                note: $('#gradeNote', overlay).value.trim()
              }
            });
            closeModal();
            showToast('บันทึกผลการตรวจให้คะแนนแล้ว');
            await fetchTeacherDashboard(true);
          } catch (err) {
            showToast(err.message);
          }
        });
      }
    });
  }

  function renderTeacherManage() {
    const td = state.teacherData;
    if (!td) return;

    const workspace = $('#studioWorkspace');
    workspace.innerHTML = `
      <div class="stack-lg">
        <div class="section-bar-row">
          <div>
            <h1 style="margin:0;font-size:22px;">มอบหมายงาน &amp; ตรวจงานปฏิบัติการ</h1>
            <p style="margin:4px 0 0;font-size:13px;color:var(--text-muted);">สร้างใบงานใหม่และให้คะแนนชิ้นงานจากห้องปฏิบัติการจำลองประกอบ PC</p>
          </div>
          <button type="button" class="btn btn-primary" id="openCreateAsgBtn"><i data-lucide="plus"></i> มอบหมายงานใหม่</button>
        </div>

        <div class="lesson-visual-grid">
          ${td.assignments.map(a => `
            <div class="panel">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="badge badge-accent">${esc(a.tag)}</span>
                <span class="badge badge-success">${esc(a.status)}</span>
              </div>
              <strong style="font-size:15px;">${esc(a.title)}</strong>
              <div style="font-size:12px;color:var(--text-muted);">
                ห้อง: ${esc((a.rooms || []).join(', '))} • กำหนดส่ง: ${esc(a.due)} • คะแนนเต็ม: ${a.maxScore}
              </div>
            </div>
          `).join('')}
        </div>

        <div class="table-card">
          <div class="table-head-bar"><strong>รายการส่งงานรอตรวจ / ตรวจแล้ว (${td.submissions.length})</strong></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ผู้เรียน</th>
                  <th>งานที่ส่ง</th>
                  <th>สรุปผลงาน</th>
                  <th>สถานะ</th>
                  <th>คะแนน</th>
                  <th>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                ${td.submissions.map(s => `
                  <tr>
                    <td><strong>${esc(s.studentName)}</strong><div class="mono" style="color:var(--text-muted);">${esc(s.studentCode)} • ${esc(s.room)}</div></td>
                    <td>${esc(s.task)}</td>
                    <td style="max-width:260px;font-size:12px;color:var(--text-muted);">${esc(s.summary)}</td>
                    <td><span class="badge ${s.status === 'graded' ? 'badge-success' : 'badge-warning'}">${s.status === 'graded' ? 'ตรวจแล้ว' : 'รอตรวจ'}</span></td>
                    <td><strong>${s.score !== null ? `${s.score}/${s.max}` : `- / ${s.max}`}</strong></td>
                    <td><button type="button" class="btn btn-soft btn-sm" data-grade-id="${esc(s.id)}">ตรวจให้คะแนน</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    refreshIcons();

    $('#openCreateAsgBtn').addEventListener('click', openCreateAssignmentModal);
    $$('[data-grade-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sub = td.submissions.find(x => x.id === btn.dataset.gradeId);
        if (sub) openGradeModal(sub);
      });
    });
  }

  // =====================================================================
  // TEACHER VIEW 3: VIDEO MEDIA MANAGER (All 13 Video Slots)
  // =====================================================================
  function openEditVideoModal(slot) {
    openModal({
      badge: `รหัสวิดีโอ: ${slot.key}`,
      title: `ตั้งค่าไฟล์วิดีโอ: ${slot.title}`,
      bodyHtml: `
        <form id="editVidForm" class="auth-form">
          <div class="field">
            <label for="vidUrlInput">ลิงก์ไฟล์วิดีโอ MP4 (เช่น videos/lesson1-1.mp4 หรือ https://...)</label>
            <input id="vidUrlInput" class="input" value="${esc(slot.currentUrl)}" placeholder="เว้นว่างไว้เพื่อใช้วิดีโอสาธิต 3D Interactive ในระบบ" />
          </div>
          <p style="margin:0;font-size:12px;color:var(--text-muted);">
            เมื่อวางไฟล์ .mp4 ในโฟลเดอร์ <code>videos/</code> หรือใส่ลิงก์ HTTPS เซิร์ฟเวอร์จะสตรีมแบบ HTTP 206 Range พร้อมคงระบบห้ามข้าม (Anti-Skip) อัตโนมัติ
          </p>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="cancelVidBtn">ยกเลิก</button>
        <button type="submit" form="editVidForm" class="btn btn-primary">บันทึกลงฐานข้อมูล</button>
      `,
      onMount: overlay => {
        $('#cancelVidBtn', overlay).addEventListener('click', closeModal);
        $('#editVidForm', overlay).addEventListener('submit', async e => {
          e.preventDefault();
          try {
            await apiFetch('/api/teacher/videos', {
              method: 'POST',
              body: {
                videoKey: slot.key,
                videoUrl: $('#vidUrlInput', overlay).value.trim()
              }
            });
            closeModal();
            showToast(`อัปเดตวิดีโอ ${slot.key} เรียบร้อยแล้ว`);
            await fetchTeacherDashboard(true);
          } catch (err) {
            showToast(err.message);
          }
        });
      }
    });
  }

  function renderTeacherVideos() {
    const td = state.teacherData;
    if (!td) return;

    const slots = [
      { key: 'intro', group: 'วิดีโอปฐมนิเทศ', title: state.curriculum.introVideo.title, targetLength: state.curriculum.introVideo.targetLength, isFullDemo: false }
    ];
    state.curriculum.lessons.forEach(l => {
      l.subTopics.forEach(st => {
        slots.push({
          key: st.id,
          group: l.num,
          title: st.title,
          targetLength: st.targetLength,
          isFullDemo: Boolean(st.isFullDemo)
        });
      });
    });

    const workspace = $('#studioWorkspace');
    workspace.innerHTML = `
      <div class="stack-md">
        <div>
          <h1 style="margin:0;font-size:22px;">จัดการสื่อวิดีโอการสอนทั้งหมด (13 คลิป)</h1>
          <p style="margin:4px 0 0;font-size:13px;color:var(--text-muted);">รองรับการแทนที่ด้วยไฟล์ .mp4 จริงของกลุ่มได้ทันทีทีละหัวข้อย่อย โดยระบบล็อกการข้าม (Anti-Skip) จะทำงานต่อเนื่องทันที</p>
        </div>

        <div class="table-card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>รหัส</th>
                  <th>หมวดหมู่</th>
                  <th>ชื่อคลิป / หัวข้อย่อย</th>
                  <th>ความยาวเป้าหมาย</th>
                  <th>แหล่งวิดีโอปัจจุบัน</th>
                  <th>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                ${slots.map(sl => {
                  const currentUrl = td.videoOverrides?.[sl.key] || '';
                  return `
                    <tr>
                      <td class="mono"><strong>${esc(sl.key)}</strong></td>
                      <td><span class="badge badge-neutral">${esc(sl.group)}</span></td>
                      <td>
                        <strong>${esc(sl.title)}</strong>
                        ${sl.isFullDemo ? `<span class="badge badge-accent" style="margin-left:6px;">⭐ วิดีโอสาธิตสมบูรณ์</span>` : ''}
                      </td>
                      <td>${esc(sl.targetLength)}</td>
                      <td>
                        ${currentUrl
                          ? `<span class="badge badge-success mono">${esc(currentUrl)}</span>`
                          : `<span class="badge badge-neutral">3D Interactive Demo ในระบบ</span>`}
                      </td>
                      <td>
                        <button type="button" class="btn btn-soft btn-sm" data-edit-vid="${esc(sl.key)}">
                          <i data-lucide="edit-3"></i> เปลี่ยนวิดีโอ
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    refreshIcons();

    $$('[data-edit-vid]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sl = slots.find(x => x.key === btn.dataset.editVid);
        if (sl) openEditVideoModal({ ...sl, currentUrl: td.videoOverrides?.[sl.key] || '' });
      });
    });
  }

  // =====================================================================
  // TEACHER VIEW 4: BACKEND, RBAC & LIVE AUDIT LOGS PROOF
  // =====================================================================
  function renderTeacherBackend() {
    const td = state.teacherData;
    const h = state.health;
    if (!td) return;

    const workspace = $('#studioWorkspace');
    workspace.innerHTML = `
      <div class="stack-lg">
        <div class="section-bar-row">
          <div>
            <h1 style="margin:0;font-size:22px;">Backend Architecture, RBAC Security &amp; Live Audit Logs</h1>
            <p style="margin:4px 0 0;font-size:13px;color:var(--text-muted);">หน้าตรวจสอบการทำงานฝั่งเซิร์ฟเวอร์ ฐานข้อมูล และการแยกสิทธิ์ครู/นักเรียนจริง</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="refreshBackendBtn"><i data-lucide="refresh-cw"></i> โหลด Log ล่าสุด</button>
        </div>

        <div class="kpi-grid-4">
          <div class="kpi-card"><span>สถานะเซิร์ฟเวอร์</span><strong style="color:var(--success);font-size:18px;">ONLINE (Node.js)</strong></div>
          <div class="kpi-card"><span>ไฟล์ฐานข้อมูลถาวร</span><strong class="mono" style="font-size:15px;">${esc(td.databaseFile)}</strong></div>
          <div class="kpi-card"><span>รหัสเชิญสมัครครู (Server)</span><strong class="mono" style="font-size:15px;color:var(--accent);">TEACHER-PC2026</strong></div>
          <div class="kpi-card"><span>บัญชีในฐานข้อมูล</span><strong>${h?.totalUsers ?? (td.kpis.totalStudents + 1)} บัญชี</strong></div>
        </div>

        <div class="lesson-visual-grid">
          <div class="panel">
            <h3 style="margin:0;font-size:16px;display:flex;align-items:center;gap:8px;">
              <i data-lucide="shield-check" style="color:var(--success);"></i> มาตรการความปลอดภัย &amp; การแบ่งสิทธิ์ (Real RBAC)
            </h3>
            <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.8;color:var(--text-muted);">
              <li><strong>Salted scrypt Password Hashing:</strong> รหัสผ่านทุกบัญชีถูกแฮชฝั่งเซิร์ฟเวอร์ ไม่เก็บรหัสผ่านจริง</li>
              <li><strong>HMAC-SHA256 Signed Bearer Token:</strong> ยืนยันตัวตนทุกคำขอ API ด้วย Token ที่เซ็นจากเซิร์ฟเวอร์</li>
              <li><strong>Strict Role Enforcement (HTTP 403):</strong> หากนักเรียนเรียก <code>/api/teacher/*</code> เซิร์ฟเวอร์ปฏิเสธทันทีและบันทึก Audit Log</li>
              <li><strong>Server-Side Quiz Grading:</strong> เฉลยข้อสอบถูกเก็บไว้เฉพาะฝั่งเซิร์ฟเวอร์ (<code>curriculum-data.js</code>) นักเรียนไม่สามารถดูเฉลยจากเบราว์เซอร์ได้</li>
              <li><strong>Zero Fake Tab Switcher:</strong> ลบปุ่มสลับโหมดครู/นักเรียนออกถาวร ต้องล็อกอินด้วยบัญชีสิทธิ์จริงเท่านั้น</li>
            </ul>
          </div>

          <div class="panel">
            <h3 style="margin:0;font-size:16px;display:flex;align-items:center;gap:8px;">
              <i data-lucide="terminal" style="color:var(--accent);"></i> บันทึกการทำงานจริงบนเซิร์ฟเวอร์ (Live Audit Logs)
            </h3>
            <div style="display:flex;flex-direction:column;gap:8px;max-height:320px;overflow-y:auto;">
              ${(td.auditLogs || []).map(log => `
                <div class="audit-log-item">
                  <div>
                    <span class="badge ${log.role === 'teacher' ? 'badge-success' : (log.role === 'student' ? 'badge-accent' : 'badge-neutral')}" style="margin-right:6px;">
                      ${esc(log.role)}
                    </span>
                    <strong>${esc(log.actor)}</strong> — ${esc(log.action)}
                  </div>
                  <span class="mono" style="color:var(--text-muted);white-space:nowrap;">${formatThaiDateTime(log.time)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
    refreshIcons();
    $('#refreshBackendBtn').addEventListener('click', () => fetchTeacherDashboard(true));
  }

  // =====================================================================
  // WORKSPACE DISPATCHER
  // =====================================================================
  function renderWorkspace() {
    if (!state.user) return;
    if (state.user.role === 'teacher') {
      if (state.view === 'manage') return renderTeacherManage();
      if (state.view === 'videos') return renderTeacherVideos();
      if (state.view === 'backend') return renderTeacherBackend();
      return renderTeacherDashboard();
    } else {
      if (state.view === 'lessonStudio') return renderLessonStudio();
      if (state.view === 'lab') return renderStudentLab();
      if (state.view === 'grades') return renderStudentGrades();
      return renderStudentCourses();
    }
  }

  // =====================================================================
  // BOOTSTRAP
  // =====================================================================
  async function boot() {
    applyTheme(localStorage.getItem(THEME_KEY) || 'light');

    $('#themeToggleBtn')?.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      applyTheme(cur === 'dark' ? 'light' : 'dark');
    });

    $('#logoutBtn')?.addEventListener('click', () => handleLogout(false));
    $('#closeModalBtn')?.addEventListener('click', closeModal);
    $('#modalOverlay')?.addEventListener('click', e => {
      if (e.target === $('#modalOverlay')) closeModal();
    });

    bindAuthEvents();

    if (state.token) {
      try {
        const res = await apiFetch('/api/auth/me');
        state.user = res.user;
        state.curriculum = res.curriculum;
        state.assignments = res.assignments || [];
        state.mySubmissions = res.mySubmissions || [];
        await enterApp();
        return;
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        state.token = '';
      }
    }

    showAuthPortal();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
