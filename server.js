/* =====================================================================
   PC Assembly Lab — Full-Stack Node.js Server (REST API + RBAC + Static)
   - Zero external npm dependencies (works on Windows, Linux, Render.com)
   - Strict server-side Authentication, RBAC (403 on unauthorized role),
     server-side Quiz Grading, Anti-Skip Watch-Time Persistence, & Range MP4
   ===================================================================== */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const { INTRO_VIDEO, LESSONS, stripAnswersForClient } = require('./curriculum-data');
const {
  DB_PATH,
  TEACHER_INVITE_CODE,
  loadDB,
  saveDB,
  addAuditLog,
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  createEmptyProgress,
  sanitizeUser
} = require('./db');

const PORT = Number(process.env.PORT) || 4173;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg'
};

// Block direct HTTP serving of backend source / database files
const BLOCKED_STATIC = new Set([
  'server.js', 'db.js', 'curriculum-data.js', 'firestore.rules',
  'firebase.json', 'firestore.indexes.json', 'package.json', 'render.yaml'
]);

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1024 * 512) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function getAuthenticatedUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const payload = verifyToken(token);
  if (!payload) return null;
  const db = loadDB();
  return db.users.find(u => u.uid === payload.uid) || null;
}

function summarizeStudentProgress(user) {
  const prog = user.progress || createEmptyProgress();
  let totalSubPct = 0;
  let totalSubCount = 0;
  let preSum = 0, preCount = 0;
  let postSum = 0, postCount = 0;
  let pairedPre = 0, pairedPost = 0, pairedCount = 0;
  let completedLessons = 0;

  const lessonBreakdown = LESSONS.map(l => {
    const lp = prog.lessons[String(l.id)] || {
      preScore: null, preCompleted: false, subVideos: {}, videoCompleted: false, postScore: null, postCompleted: false
    };
    const subEntries = l.subTopics.map(st => {
      const sv = lp.subVideos?.[st.id] || { maxWatched: 0, pct: 0, completed: false };
      const pct = sv.completed ? 100 : Math.min(99, Math.round(sv.pct || 0));
      totalSubPct += pct;
      totalSubCount++;
      return { id: st.id, title: st.title, pct, completed: Boolean(sv.completed) };
    });
    const lessonVideoPct = Math.round(subEntries.reduce((a, b) => a + b.pct, 0) / (subEntries.length || 1));
    if (lp.preScore !== null) { preSum += lp.preScore; preCount++; }
    if (lp.postScore !== null) { postSum += lp.postScore; postCount++; }
    if (lp.preScore !== null && lp.postScore !== null) {
      pairedPre += lp.preScore;
      pairedPost += lp.postScore;
      pairedCount++;
    }
    const fullyDone = Boolean(lp.preCompleted && lp.videoCompleted && lp.postCompleted);
    if (fullyDone) completedLessons++;

    return {
      lessonId: l.id,
      num: l.num,
      shortTitle: l.shortTitle,
      preScore: lp.preScore,
      preCompleted: Boolean(lp.preCompleted),
      videoPct: lessonVideoPct,
      videoCompleted: Boolean(lp.videoCompleted),
      postScore: lp.postScore,
      postCompleted: Boolean(lp.postCompleted),
      fullyDone,
      subTopics: subEntries
    };
  });

  return {
    uid: user.uid,
    userCode: user.userCode,
    name: user.name,
    email: user.email,
    room: user.room,
    lastActive: user.lastActive,
    updatedAt: user.updatedAt,
    introDone: Boolean(prog.introVideo?.completed),
    introPct: prog.introVideo?.completed ? 100 : Math.round(prog.introVideo?.pct || 0),
    avgVideoPct: totalSubCount > 0 ? Math.round(totalSubPct / totalSubCount) : 0,
    preSum,
    preCount,
    postSum,
    postCount,
    delta: pairedCount > 0 ? pairedPost - pairedPre : null,
    completedLessons,
    lab: prog.lab || { savedScore: 0, postPassed: false, submitted: false },
    lessons: lessonBreakdown
  };
}

// =====================================================================
// REST API ROUTER
// =====================================================================
async function handleApi(req, res, pathname) {
  const db = loadDB();

  // 1. Health & Backend Verification Endpoint
  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, {
      status: 'ok',
      engine: 'Node.js REST API + Persistent JSON Database',
      databaseFile: path.relative(ROOT, DB_PATH),
      totalUsers: db.users.length,
      studentCount: db.users.filter(u => u.role === 'student').length,
      teacherCount: db.users.filter(u => u.role === 'teacher').length,
      serverTime: new Date().toISOString()
    });
  }

  // 2. Register (Student or Invite-Code-Protected Teacher)
  if (req.method === 'POST' && pathname === '/api/auth/register') {
    const body = await readJsonBody(req);
    const role = body.role === 'teacher' ? 'teacher' : 'student';
    const userCode = String(body.userCode || '').trim();
    const name = String(body.name || '').trim();
    const room = role === 'teacher' ? 'ครูผู้สอน' : String(body.room || 'ม.4/1').trim();
    const password = String(body.password || '');
    const rawEmail = String(body.email || '').trim().toLowerCase();
    const email = rawEmail || `${userCode.toLowerCase().replace(/[^a-z0-9._-]/g, '')}@${role === 'teacher' ? 'teacher' : 'student'}.pcassembly.edu`;

    if (!userCode || userCode.length < 2) return sendJson(res, 400, { error: 'กรุณากรอกรหัสประจำตัว (อย่างน้อย 2 ตัวอักษร)' });
    if (!name || name.length < 2) return sendJson(res, 400, { error: 'กรุณากรอกชื่อ-นามสกุล' });
    if (password.length < 6) return sendJson(res, 400, { error: 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร' });

    // Strict server-side teacher invite code verification!
    if (role === 'teacher') {
      const inviteCode = String(body.inviteCode || '').trim();
      const expectedCode = db.meta.teacherInviteCode || TEACHER_INVITE_CODE;
      if (inviteCode !== expectedCode) {
        return sendJson(res, 403, { error: 'รหัสเชิญสำหรับครูผู้สอนไม่ถูกต้อง (ไม่อนุญาตให้สมัครสิทธิ์ครู)' });
      }
    }

    const dup = db.users.find(
      u => u.userCode.toLowerCase() === userCode.toLowerCase() || u.email.toLowerCase() === email.toLowerCase()
    );
    if (dup) {
      return sendJson(res, 409, { error: 'รหัสประจำตัวหรืออีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบแทน' });
    }

    const now = new Date().toISOString();
    const newUser = {
      uid: `usr_${role}_${crypto.randomBytes(6).toString('hex')}`,
      role,
      userCode,
      email,
      name,
      room,
      passwordHash: hashPassword(password),
      progress: createEmptyProgress(),
      lastActive: role === 'teacher' ? 'เข้าสู่ระบบผู้สอนใหม่' : 'สมัครสมาชิกใหม่ (รอดูวิดีโอแนะนำ)',
      createdAt: now,
      updatedAt: now
    };
    db.users.push(newUser);
    addAuditLog(newUser.name, role, `สมัครสมาชิกใหม่ (${userCode} • สิทธิ์: ${role === 'teacher' ? 'ครูผู้สอน' : 'นักเรียน'})`);
    saveDB();

    const token = signToken(newUser);
    return sendJson(res, 201, {
      token,
      user: sanitizeUser(newUser),
      curriculum: stripAnswersForClient(db.videoOverrides),
      assignments: db.assignments
    });
  }

  // 3. Login (Verify scrypt password hash on server)
  if (req.method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJsonBody(req);
    const identifier = String(body.identifier || '').trim().toLowerCase();
    const password = String(body.password || '');
    const expectedRole = body.portalRole; // optional check so Student portal rejects Teacher & vice versa if desired

    if (!identifier || !password) {
      return sendJson(res, 400, { error: 'กรุณากรอกรหัส/อีเมล และรหัสผ่านให้ครบถ้วน' });
    }

    const user = db.users.find(
      u => u.userCode.toLowerCase() === identifier || u.email.toLowerCase() === identifier
    );
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return sendJson(res, 401, { error: 'รหัสผู้ใช้งาน อีเมล หรือรหัสผ่านไม่ถูกต้อง' });
    }
    if (expectedRole && user.role !== expectedRole) {
      return sendJson(res, 403, {
        error: user.role === 'teacher'
          ? 'บัญชีนี้เป็นสิทธิ์ครูผู้สอน กรุณาเข้าสู่ระบบที่ช่อง "ครูผู้สอน"'
          : 'บัญชีนี้เป็นสิทธิ์นักเรียน ไม่สามารถเข้าสู่ระบบที่ช่อง "ครูผู้สอน" ได้'
      });
    }

    user.updatedAt = new Date().toISOString();
    addAuditLog(user.name, user.role, `เข้าสู่ระบบ (${user.userCode})`);
    saveDB();

    const token = signToken(user);
    return sendJson(res, 200, {
      token,
      user: sanitizeUser(user),
      curriculum: stripAnswersForClient(db.videoOverrides),
      assignments: db.assignments
    });
  }

  // ---- AUTHENTICATED ROUTES BELOW ----
  const user = getAuthenticatedUser(req);
  if (!user) {
    return sendJson(res, 401, { error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน (Unauthorized)' });
  }

  // 4. Current Session Profile & Curriculum
  if (req.method === 'GET' && pathname === '/api/auth/me') {
    return sendJson(res, 200, {
      user: sanitizeUser(user),
      curriculum: stripAnswersForClient(db.videoOverrides),
      assignments: db.assignments,
      mySubmissions: db.submissions.filter(s => s.studentUid === user.uid)
    });
  }

  // 5. Intro Video Progress (Anti-Skip Enforcement on Backend)
  if (req.method === 'POST' && pathname === '/api/progress/intro') {
    const body = await readJsonBody(req);
    const iv = user.progress.introVideo;
    const maxWatched = Math.max(iv.maxWatched || 0, Number(body.maxWatched) || 0);
    const duration = Math.max(1, Number(body.duration) || INTRO_VIDEO.demoDuration);
    const pct = body.completed ? 100 : Math.min(99, Math.round((maxWatched / duration) * 100));

    iv.maxWatched = maxWatched;
    iv.pct = pct;
    if (body.completed && maxWatched >= duration - 1.5) {
      iv.completed = true;
      iv.pct = 100;
      user.lastActive = 'ผ่านวิดีโอแนะนำแล้ว • พร้อมเรียนบทที่ 01';
      addAuditLog(user.name, user.role, 'รับชมวีดิทัศน์แนะนำครบ 100% และปลดล็อกบทเรียนทั้ง 4 บท');
    }
    user.updatedAt = new Date().toISOString();
    saveDB();
    return sendJson(res, 200, { user: sanitizeUser(user) });
  }

  // 6. Server-Side Pre-test Grading (Requires Intro Video Completed!)
  const preMatch = pathname.match(/^\/api\/progress\/lesson\/(\d+)\/pretest$/);
  if (req.method === 'POST' && preMatch) {
    const lessonId = Number(preMatch[1]);
    const lesson = LESSONS.find(l => l.id === lessonId);
    if (!lesson) return sendJson(res, 404, { error: 'ไม่พบบทเรียนที่ระบุ' });

    if (user.role === 'student' && !user.progress.introVideo.completed) {
      return sendJson(res, 403, { error: 'ต้องรับชมวีดิทัศน์แนะนำให้จบก่อนเข้าทำแบบทดสอบก่อนเรียน' });
    }

    const body = await readJsonBody(req);
    const answers = Array.isArray(body.answers) ? body.answers : [];
    if (answers.length !== lesson.preQuiz.length) {
      return sendJson(res, 400, { error: 'กรุณาตอบคำถามให้ครบทุกข้อ' });
    }

    let score = 0;
    const results = lesson.preQuiz.map((q, i) => {
      const correct = Number(answers[i]) === q.ans;
      if (correct) score++;
      return { questionIndex: i, correct };
    });

    const lp = user.progress.lessons[String(lessonId)];
    lp.preScore = score;
    lp.preCompleted = true;
    user.lastActive = `ทำ Pre-test ${lesson.num} (${score}/5) • กำลังศึกษาเนื้อหา`;
    user.updatedAt = new Date().toISOString();
    addAuditLog(user.name, user.role, `ส่ง Pre-test ${lesson.num} ได้ ${score}/5 คะแนน (ตรวจบนเซิร์ฟเวอร์)`);
    saveDB();

    return sendJson(res, 200, { score, max: lesson.preQuiz.length, results, user: sanitizeUser(user) });
  }

  // 7. Sub-Topic Video Watch Progress (Requires Pre-test Completed!)
  const vidMatch = pathname.match(/^\/api\/progress\/lesson\/(\d+)\/video\/([0-9.]+)$/);
  if (req.method === 'POST' && vidMatch) {
    const lessonId = Number(vidMatch[1]);
    const subId = vidMatch[2];
    const lesson = LESSONS.find(l => l.id === lessonId);
    if (!lesson) return sendJson(res, 404, { error: 'ไม่พบบทเรียนที่ระบุ' });
    const subTopic = lesson.subTopics.find(st => st.id === subId);
    if (!subTopic) return sendJson(res, 404, { error: 'ไม่พบหัวข้อย่อยที่ระบุ' });

    const lp = user.progress.lessons[String(lessonId)];
    if (user.role === 'student' && !lp.preCompleted) {
      return sendJson(res, 403, { error: 'ต้องทำแบบทดสอบก่อนเรียน (Pre-test) ให้เสร็จก่อนรับชมวิดีโอ' });
    }

    const body = await readJsonBody(req);
    const sv = lp.subVideos[subId] || { maxWatched: 0, pct: 0, completed: false };
    const duration = Math.max(1, Number(body.duration) || subTopic.demoDuration);
    const maxWatched = Math.max(sv.maxWatched || 0, Number(body.maxWatched) || 0);
    const pct = body.completed ? 100 : Math.min(99, Math.round((maxWatched / duration) * 100));

    sv.maxWatched = maxWatched;
    sv.pct = pct;
    if (body.completed && maxWatched >= duration - 1.5) {
      sv.completed = true;
      sv.pct = 100;
    }
    lp.subVideos[subId] = sv;

    const allSubsDone = lesson.subTopics.every(st => lp.subVideos[st.id]?.completed);
    lp.videoCompleted = allSubsDone;

    user.lastActive = allSubsDone
      ? `ดูวิดีโอ${lesson.num} ครบ 3 หัวข้อย่อยแล้ว (พร้อมทำ Post-test)`
      : `กำลังดูวิดีโอ${lesson.num} หัวข้อ ${subId} (${sv.pct}%)`;
    user.updatedAt = new Date().toISOString();

    if (sv.completed) {
      addAuditLog(user.name, user.role, `รับชมวิดีโอหัวข้อย่อย ${subId} จบ 100%${allSubsDone ? ' (ปลดล็อก Post-test)' : ''}`);
    }
    saveDB();
    return sendJson(res, 200, { allSubsDone, subProgress: sv, user: sanitizeUser(user) });
  }

  // 8. Server-Side Post-test Grading (Requires ALL 3 Sub-Topic Videos Completed!)
  const postMatch = pathname.match(/^\/api\/progress\/lesson\/(\d+)\/posttest$/);
  if (req.method === 'POST' && postMatch) {
    const lessonId = Number(postMatch[1]);
    const lesson = LESSONS.find(l => l.id === lessonId);
    if (!lesson) return sendJson(res, 404, { error: 'ไม่พบบทเรียนที่ระบุ' });

    const lp = user.progress.lessons[String(lessonId)];
    if (user.role === 'student' && !lp.videoCompleted) {
      return sendJson(res, 403, { error: 'ต้องรับชมวิดีโอให้ครบทั้ง 3 หัวข้อย่อยก่อนเข้าทำ Post-test' });
    }

    const body = await readJsonBody(req);
    const answers = Array.isArray(body.answers) ? body.answers : [];
    if (answers.length !== lesson.postQuiz.length) {
      return sendJson(res, 400, { error: 'กรุณาตอบคำถามให้ครบทุกข้อ' });
    }

    let score = 0;
    const results = lesson.postQuiz.map((q, i) => {
      const correct = Number(answers[i]) === q.ans;
      if (correct) score++;
      return { questionIndex: i, correct, correctIndex: q.ans };
    });

    lp.postScore = score;
    lp.postCompleted = true;
    const delta = lp.preScore !== null ? score - lp.preScore : 0;
    user.lastActive = `ผ่าน${lesson.num} สมบูรณ์ (Pre ${lp.preScore ?? 0}/5 → Post ${score}/5)`;
    user.updatedAt = new Date().toISOString();
    addAuditLog(user.name, user.role, `ส่ง Post-test ${lesson.num} ได้ ${score}/5 (พัฒนาการ ${delta >= 0 ? '+' : ''}${delta})`);
    saveDB();

    return sendJson(res, 200, { score, max: lesson.postQuiz.length, delta, results, user: sanitizeUser(user) });
  }

  // 9. Virtual PC Lab Score Submission
  if (req.method === 'POST' && pathname === '/api/progress/lab') {
    const body = await readJsonBody(req);
    const score = Math.max(0, Math.min(40, Math.round(Number(body.score) || 0)));
    const postPassed = Boolean(body.postPassed);
    const summary = String(body.summary || 'ส่งผลปฏิบัติการจำลองประกอบ PC').slice(0, 500);

    user.progress.lab = { savedScore: score, postPassed, submitted: true };
    user.lastActive = `ส่งผลห้องจำลอง PC (${score}/40 คะแนน)`;
    user.updatedAt = new Date().toISOString();

    const existingSub = db.submissions.find(s => s.studentUid === user.uid && s.assignmentId === 'asg_02');
    const now = new Date().toISOString();
    if (existingSub) {
      existingSub.summary = summary;
      existingSub.submittedAt = now;
      existingSub.status = 'pending';
    } else {
      db.submissions.unshift({
        id: `sub_${Date.now()}`,
        studentUid: user.uid,
        studentCode: user.userCode,
        studentName: user.name,
        room: user.room,
        assignmentId: 'asg_02',
        task: 'ปฏิบัติการจำลองประกอบ PC (Virtual Lab)',
        summary,
        status: 'pending',
        score: null,
        max: 40,
        note: '',
        submittedAt: now,
        gradedAt: null
      });
    }
    addAuditLog(user.name, user.role, `ส่งผลปฏิบัติการจำลองประกอบ PC (${score}/40 คะแนน)`);
    saveDB();
    return sendJson(res, 200, { user: sanitizeUser(user) });
  }

  // 10. Reset Own Student Progress (For Testing Demo)
  if (req.method === 'POST' && pathname === '/api/progress/reset') {
    user.progress = createEmptyProgress();
    user.lastActive = 'รีเซ็ตความคืบหน้าเพื่อเริ่มทดสอบใหม่';
    user.updatedAt = new Date().toISOString();
    addAuditLog(user.name, user.role, 'รีเซ็ตความคืบหน้าการเรียนของตนเอง');
    saveDB();
    return sendJson(res, 200, { user: sanitizeUser(user) });
  }

  // =====================================================================
  // STRICT TEACHER-ONLY RBAC ENDPOINTS (Students get HTTP 403 Forbidden!)
  // =====================================================================
  if (pathname.startsWith('/api/teacher/')) {
    if (user.role !== 'teacher') {
      addAuditLog(user.name, user.role, `ถูกบล็อกการเข้าถึงสิทธิ์ครู: ${pathname} (403 Forbidden)`);
      saveDB();
      return sendJson(res, 403, { error: 'Forbidden: สิทธิ์ผู้เรียนไม่สามารถเข้าถึงข้อมูลส่วนของครูผู้สอนได้' });
    }

    // 11. Teacher Realtime Monitoring Dashboard
    if (req.method === 'GET' && pathname === '/api/teacher/dashboard') {
      const students = db.users.filter(u => u.role === 'student').map(summarizeStudentProgress);
      const introPassed = students.filter(s => s.introDone).length;
      const avgVideoPct = students.length ? Math.round(students.reduce((a, b) => a + b.avgVideoPct, 0) / students.length) : 0;

      const preStudents = students.filter(s => s.preCount > 0);
      const postStudents = students.filter(s => s.postCount > 0);
      const avgPre = preStudents.length ? Number((preStudents.reduce((a, b) => a + b.preSum, 0) / preStudents.length).toFixed(1)) : 0;
      const avgPost = postStudents.length ? Number((postStudents.reduce((a, b) => a + b.postSum, 0) / postStudents.length).toFixed(1)) : 0;

      const lessonAnalytics = LESSONS.map((l, idx) => {
        const vAvg = students.length ? Math.round(students.reduce((a, s) => a + s.lessons[idx].videoPct, 0) / students.length) : 0;
        const preVals = students.map(s => s.lessons[idx].preScore).filter(v => v !== null);
        const postVals = students.map(s => s.lessons[idx].postScore).filter(v => v !== null);
        return {
          lessonId: l.id,
          num: l.num,
          shortTitle: l.shortTitle,
          avgVideoPct: vAvg,
          avgPre: preVals.length ? Number((preVals.reduce((a, b) => a + b, 0) / preVals.length).toFixed(1)) : 0,
          avgPost: postVals.length ? Number((postVals.reduce((a, b) => a + b, 0) / postVals.length).toFixed(1)) : 0,
          completedCount: students.filter(s => s.lessons[idx].fullyDone).length
        };
      });

      return sendJson(res, 200, {
        serverTime: new Date().toISOString(),
        databaseFile: 'data/database.json',
        kpis: {
          totalStudents: students.length,
          introPassed,
          avgVideoPct,
          avgPre,
          avgPost,
          avgGain: Number((avgPost - avgPre).toFixed(1))
        },
        lessonAnalytics,
        students,
        assignments: db.assignments,
        submissions: db.submissions,
        videoOverrides: db.videoOverrides,
        auditLogs: db.auditLogs.slice(0, 15)
      });
    }

    // 12. Teacher Create Assignment
    if (req.method === 'POST' && pathname === '/api/teacher/assignments') {
      const body = await readJsonBody(req);
      const title = String(body.title || '').trim();
      if (!title) return sendJson(res, 400, { error: 'กรุณาระบุชื่อใบงานหรือแบบทดสอบ' });
      const assignment = {
        id: `asg_${Date.now()}`,
        tag: String(body.type || 'ใบงาน').slice(0, 40),
        icon: body.type === 'แบบทดสอบ' ? 'help-circle' : 'layers',
        title: title.slice(0, 200),
        rooms: Array.isArray(body.rooms) && body.rooms.length ? body.rooms : ['ม.4/1', 'ม.4/2', 'ม.4/3', 'ม.4/4'],
        due: String(body.due || '30 ธ.ค.').slice(0, 60),
        maxScore: Math.max(1, Math.min(100, Number(body.maxScore) || 20)),
        status: 'กำลังเปิดรับงาน',
        tone: 'accent',
        createdBy: user.uid,
        createdAt: new Date().toISOString()
      };
      db.assignments.unshift(assignment);
      addAuditLog(user.name, 'teacher', `มอบหมายงานใหม่: ${assignment.title}`);
      saveDB();
      return sendJson(res, 201, { assignment });
    }

    // 13. Teacher Grade Submission
    const gradeMatch = pathname.match(/^\/api\/teacher\/submissions\/([^/]+)\/grade$/);
    if (req.method === 'POST' && gradeMatch) {
      const sub = db.submissions.find(s => s.id === gradeMatch[1]);
      if (!sub) return sendJson(res, 404, { error: 'ไม่พบรายการส่งงานนี้' });
      const body = await readJsonBody(req);
      const score = Math.max(0, Math.min(sub.max, Math.round(Number(body.score) || 0)));
      sub.score = score;
      sub.note = String(body.note || '').slice(0, 1000);
      sub.status = 'graded';
      sub.gradedAt = new Date().toISOString();
      addAuditLog(user.name, 'teacher', `ตรวจให้คะแนน ${sub.studentName} (${score}/${sub.max})`);
      saveDB();
      return sendJson(res, 200, { submission: sub });
    }

    // 14. Teacher Update Video URL Override
    if (req.method === 'POST' && pathname === '/api/teacher/videos') {
      const body = await readJsonBody(req);
      const key = String(body.videoKey || '').trim();
      const url = String(body.videoUrl || '').trim();
      if (!key) return sendJson(res, 400, { error: 'ไม่พบรหัสวิดีโอ' });
      if (url && !/^https?:\/\//i.test(url) && !/^videos\/[a-zA-Z0-9._/-]+$/.test(url)) {
        return sendJson(res, 400, { error: 'URL วิดีโอต้องขึ้นต้นด้วย https:// หรือ videos/...' });
      }
      db.videoOverrides[key] = url;
      addAuditLog(user.name, 'teacher', `อัปเดตวิดีโอหัวข้อ ${key} (${url || 'กลับเป็นวิดีโอสาธิตในระบบ'})`);
      saveDB();
      return sendJson(res, 200, { videoOverrides: db.videoOverrides });
    }
  }

  return sendJson(res, 404, { error: 'API endpoint not found' });
}

// =====================================================================
// HTTP SERVER (API + Static Assets + Range Streaming for .mp4)
// =====================================================================
const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    if (pathname.startsWith('/api/')) {
      return await handleApi(req, res, pathname);
    }

    const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const normalized = path.normalize(relPath).replace(/\\/g, '/');

    if (
      normalized.startsWith('..') ||
      normalized.startsWith('data/') ||
      BLOCKED_STATIC.has(normalized)
    ) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    const fullPath = path.resolve(ROOT, relPath);
    if (!fullPath.startsWith(ROOT)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    fs.stat(fullPath, (err, stat) => {
      if (err || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }

      const ext = path.extname(fullPath).toLowerCase();
      const contentType = MIME[ext] || 'application/octet-stream';
      const range = req.headers.range;

      if (range) {
        const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
        const start = parseInt(startStr, 10);
        const end = endStr ? parseInt(endStr, 10) : stat.size - 1;
        if (Number.isNaN(start) || start >= stat.size || end >= stat.size || start > end) {
          res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
          res.end();
          return;
        }
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': contentType
        });
        fs.createReadStream(fullPath, { start, end }).pipe(res);
        return;
      }

      res.writeHead(200, {
        'Accept-Ranges': 'bytes',
        'Content-Length': stat.size,
        'Content-Type': contentType
      });
      fs.createReadStream(fullPath).pipe(res);
    });
  } catch (err) {
    console.error('[Server Error]', err);
    sendJson(res, 500, { error: err.message || 'Internal Server Error' });
  }
});

// Ensure database is initialized on boot
loadDB();

server.listen(PORT, () => {
  console.log(`PC Assembly Lab Full-Stack Server running at http://localhost:${PORT}`);
});
