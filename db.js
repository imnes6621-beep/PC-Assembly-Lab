/* =====================================================================
   PC Assembly Lab — Real Backend Persistent Database & Auth Security
   - Persistent storage in data/database.json
   - Salted crypto.scrypt password hashing (zero external dependencies)
   - HMAC-SHA256 signed session tokens with server-side RBAC enforcement
   ===================================================================== */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { LESSONS } = require('./curriculum-data');

const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'database.json');
const TEACHER_INVITE_CODE = process.env.TEACHER_INVITE_CODE || 'TEACHER-PC2026';

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function createEmptyProgress() {
  const lessons = {};
  for (const l of LESSONS) {
    const subVideos = {};
    for (const st of l.subTopics) {
      subVideos[st.id] = { maxWatched: 0, pct: 0, completed: false };
    }
    lessons[String(l.id)] = {
      preScore: null,
      preCompleted: false,
      subVideos,
      videoCompleted: false,
      postScore: null,
      postCompleted: false
    };
  }
  return {
    introVideo: { maxWatched: 0, pct: 0, completed: false },
    lessons,
    lab: { savedScore: 0, postPassed: false, submitted: false }
  };
}

function makeSeededProgress(spec) {
  const prog = createEmptyProgress();
  prog.introVideo = { maxWatched: spec.introDone ? 12 : 4, pct: spec.introDone ? 100 : 33, completed: Boolean(spec.introDone) };
  spec.lessons.forEach((ls, idx) => {
    const lid = String(idx + 1);
    const L = prog.lessons[lid];
    L.preScore = ls.pre;
    L.preCompleted = ls.pre !== null;
    const subKeys = Object.keys(L.subVideos);
    subKeys.forEach((sk, sIdx) => {
      const sp = ls.subPcts ? ls.subPcts[sIdx] : ls.videoPct;
      L.subVideos[sk] = {
        maxWatched: Math.round((sp / 100) * (sk === '1.1' ? 36 : 12)),
        pct: sp,
        completed: sp === 100
      };
    });
    L.videoCompleted = subKeys.every(sk => L.subVideos[sk].completed);
    L.postScore = ls.post;
    L.postCompleted = ls.post !== null;
  });
  if (spec.labScore) {
    prog.lab = { savedScore: spec.labScore, postPassed: spec.labScore >= 35, submitted: true };
  }
  return prog;
}

function createInitialDatabase() {
  const now = new Date().toISOString();
  const secret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

  return {
    meta: {
      version: 1,
      tokenSecret: secret,
      teacherInviteCode: TEACHER_INVITE_CODE,
      createdAt: now
    },
    users: [
      {
        uid: 'usr_teacher_01',
        role: 'teacher',
        userCode: 'T-001',
        email: 'teacher@pcassembly.edu',
        name: 'อ.สุภาพร วงศ์สวัสดิ์',
        room: 'ครูผู้สอน',
        passwordHash: hashPassword('teacher123'),
        progress: createEmptyProgress(),
        lastActive: 'ผู้ดูแลรายวิชา ว31282',
        createdAt: now,
        updatedAt: now
      },
      {
        uid: 'usr_stu_01',
        role: 'student',
        userCode: '6604101',
        email: '6604101@student.pcassembly.edu',
        name: 'นายธนกฤต ใจดี',
        room: 'ม.4/1',
        passwordHash: hashPassword('123456'),
        progress: createEmptyProgress(),
        lastActive: 'พร้อมเริ่มต้นเรียน (วิดีโอแนะนำ)',
        createdAt: now,
        updatedAt: now
      },
      {
        uid: 'usr_stu_02',
        role: 'student',
        userCode: '6604102',
        email: '6604102@student.pcassembly.edu',
        name: 'นางสาวพิมพ์ชนก รักเรียน',
        room: 'ม.4/1',
        passwordHash: hashPassword('123456'),
        progress: makeSeededProgress({
          introDone: true,
          labScore: 40,
          lessons: [
            { pre: 3, videoPct: 100, post: 5 },
            { pre: 2, videoPct: 100, post: 5 },
            { pre: 3, videoPct: 100, post: 4 },
            { pre: 3, videoPct: 100, post: 5 }
          ]
        }),
        lastActive: 'เรียนจบครบทั้ง 4 บท (12 หัวข้อย่อย)',
        createdAt: now,
        updatedAt: now
      },
      {
        uid: 'usr_stu_03',
        role: 'student',
        userCode: '6604103',
        email: '6604103@student.pcassembly.edu',
        name: 'นายกิตติพงศ์ มั่นคง',
        room: 'ม.4/1',
        passwordHash: hashPassword('123456'),
        progress: makeSeededProgress({
          introDone: true,
          labScore: 32,
          lessons: [
            { pre: 2, videoPct: 100, post: 4 },
            { pre: 3, videoPct: 100, post: 5 },
            { pre: 2, subPcts: [100, 100, 45], post: null },
            { pre: null, videoPct: 0, post: null }
          ]
        }),
        lastActive: 'กำลังเรียนบทที่ 03 (หัวข้อย่อย 3.3)',
        createdAt: now,
        updatedAt: now
      },
      {
        uid: 'usr_stu_04',
        role: 'student',
        userCode: '6604105',
        email: '6604105@student.pcassembly.edu',
        name: 'นางสาวณัฐนิชา แสนสุข',
        room: 'ม.4/2',
        passwordHash: hashPassword('123456'),
        progress: makeSeededProgress({
          introDone: true,
          labScore: 36,
          lessons: [
            { pre: 4, videoPct: 100, post: 5 },
            { pre: 3, subPcts: [100, 60, 0], post: null },
            { pre: null, videoPct: 0, post: null },
            { pre: null, videoPct: 0, post: null }
          ]
        }),
        lastActive: 'กำลังเรียนบทที่ 02 (หัวข้อย่อย 2.2)',
        createdAt: now,
        updatedAt: now
      },
      {
        uid: 'usr_stu_05',
        role: 'student',
        userCode: '6604112',
        email: '6604112@student.pcassembly.edu',
        name: 'นายชนาธิป แก้วใส',
        room: 'ม.4/3',
        passwordHash: hashPassword('123456'),
        progress: makeSeededProgress({
          introDone: false,
          labScore: 0,
          lessons: [
            { pre: null, videoPct: 0, post: null },
            { pre: null, videoPct: 0, post: null },
            { pre: null, videoPct: 0, post: null },
            { pre: null, videoPct: 0, post: null }
          ]
        }),
        lastActive: 'อยู่ระหว่างรับชมวิดีโอปฐมนิเทศ',
        createdAt: now,
        updatedAt: now
      }
    ],
    videoOverrides: {},
    assignments: [
      {
        id: 'asg_01',
        tag: 'ใบงานที่ 01',
        icon: 'layers',
        title: 'จัดสเปกคอมพิวเตอร์ตามงบประมาณ 25,000 บาท',
        rooms: ['ม.4/1', 'ม.4/2', 'ม.4/3', 'ม.4/4'],
        due: '18 ธ.ค.',
        maxScore: 20,
        status: 'กำลังเปิดรับงาน',
        tone: 'accent',
        createdBy: 'usr_teacher_01',
        createdAt: now
      },
      {
        id: 'asg_02',
        tag: 'ปฏิบัติการ',
        icon: 'cpu',
        title: 'ฝึกประกอบเครื่องในห้องจำลอง Virtual PC Lab (ผ่าน POST)',
        rooms: ['ม.4/1', 'ม.4/2', 'ม.4/3', 'ม.4/4'],
        due: '25 ธ.ค.',
        maxScore: 40,
        status: 'กำลังเปิดรับงาน',
        tone: 'success',
        createdBy: 'usr_teacher_01',
        createdAt: now
      }
    ],
    submissions: [
      {
        id: 'sub_01',
        studentUid: 'usr_stu_02',
        studentCode: '6604102',
        studentName: 'นางสาวพิมพ์ชนก รักเรียน',
        room: 'ม.4/1',
        assignmentId: 'asg_01',
        task: 'ใบงานที่ 01: จัดสเปกคอมพิวเตอร์ตามงบประมาณ 25,000 บาท',
        summary: 'Intel i5-14400F + B760M + DDR5 32GB + NVMe 1TB + RTX 4060 + PSU 650W (รวม 24,890 บาท)',
        status: 'pending',
        score: null,
        max: 20,
        note: '',
        submittedAt: now,
        gradedAt: null
      },
      {
        id: 'sub_02',
        studentUid: 'usr_stu_03',
        studentCode: '6604103',
        studentName: 'นายกิตติพงศ์ มั่นคง',
        room: 'ม.4/1',
        assignmentId: 'asg_02',
        task: 'ปฏิบัติการจำลองประกอบ PC (Virtual Lab)',
        summary: 'ติดตั้งชิ้นส่วนครบ 6/6 ชิ้น ผ่าน BIOS POST Test และ ESD Safety Check',
        status: 'graded',
        score: 36,
        max: 40,
        note: 'ทำขั้นตอนครบถ้วนถูกต้อง ควรระวังการเช็กสวิตช์ PSU ก่อนติดตั้ง',
        submittedAt: now,
        gradedAt: now
      }
    ],
    auditLogs: [
      { id: 'log_init', time: now, actor: 'System', role: 'system', action: 'เริ่มต้นฐานข้อมูล PC Assembly Lab (data/database.json) พร้อมบัญชีตัวอย่าง 6 บัญชี' }
    ]
  };
}

let dbCache = null;

function loadDB() {
  if (dbCache) return dbCache;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    dbCache = createInitialDatabase();
    saveDB();
    return dbCache;
  }
  try {
    dbCache = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    dbCache = createInitialDatabase();
    saveDB();
  }
  return dbCache;
}

function saveDB() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(dbCache, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

function addAuditLog(actor, role, action) {
  const db = loadDB();
  db.auditLogs.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    time: new Date().toISOString(),
    actor,
    role,
    action
  });
  if (db.auditLogs.length > 40) db.auditLogs.length = 40;
}

function signToken(user) {
  const db = loadDB();
  const payload = {
    uid: user.uid,
    role: user.role,
    userCode: user.userCode,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', db.meta.tokenSecret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const db = loadDB();
  const [encoded, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', db.meta.tokenSecret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

module.exports = {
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
};
