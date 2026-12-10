/* =====================================================================
   PC Assembly Lab — Full Gated Learning & Realtime Teacher Dashboard
   Student Flow: Login -> Intro Video (Anti-Skip) -> [Pre-test -> 3D Video (Anti-Skip) -> Post-test] x4
   Teacher Flow: Login -> Realtime Monitoring Dashboard (Attendance, Video %, Pre vs Post Comparison)
   ===================================================================== */

/**
 * ใส่พาธหรือ URL ไฟล์วิดีโอจริง (.mp4 / .webm) ที่นี่เมื่อพร้อมแทนที่วิดีโอตัวอย่างชั่วคราว
 * ตัวอย่าง: intro: 'videos/intro.mp4', 1: 'videos/lesson-1.mp4'
 * (หากเว้นว่าง '' ระบบจะเล่นวิดีโอตัวอย่างชั่วคราวแบบแอนิเมชันให้อัตโนมัติ)
 */
const DEFAULT_VIDEO_URLS = {
  intro: '',
  1: '',
  2: '',
  3: '',
  4: '',
};

const STORAGE_KEYS = {
  surface: 'pcal_surface',
  accent: 'pcal_accent',
  auth: 'pcal_auth_v3',
  studentData: 'pcal_student_v3',
  videos: 'pcal_videos_v3',
};

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const savedAuth = loadJSON(STORAGE_KEYS.auth, null);
const savedStudent = loadJSON(STORAGE_KEYS.studentData, {});
const savedVideos = loadJSON(STORAGE_KEYS.videos, {});

const state = {
  auth: savedAuth, // null | { role: 'student'|'teacher', id, name, room }
  role: savedAuth?.role || 'student',
  view: savedAuth?.role === 'teacher' ? 'dashboard' : 'lessons',
  surface: localStorage.getItem(STORAGE_KEYS.surface) || 'cloud',
  accent: localStorage.getItem(STORAGE_KEYS.accent) || 'blue',
  search: '',
  lessonFilter: 'all',
  roomFilter: 'all',
  reviewFilter: 'all',
  dashRoomFilter: 'all',
  notificationsRead: false,

  // ขั้นตอนที่ 2 (บังคับ): วีดิทัศน์แนะนำความสำคัญของการประกอบคอมพิวเตอร์ (Anti-Skip)
  introVideo: {
    id: 'intro',
    num: 'วิดีโอแนะนำ (บังคับ)',
    title: 'วีดิทัศน์แนะนำความสำคัญของการประกอบคอมพิวเตอร์',
    desc: 'ทำความเข้าใจเหตุผล ความสำคัญ ทักษะพื้นฐาน และภาพรวมความปลอดภัยก่อนเริ่มต้นประกอบเครื่องคอมพิวเตอร์ด้วยตนเอง',
    targetLength: '3–5 นาที',
    placeholderDuration: 10, // ตัวอย่างชั่วคราว 10 วินาที (เปลี่ยนเป็นไฟล์จริงได้ทันที)
    videoUrl: savedVideos.intro ?? DEFAULT_VIDEO_URLS.intro,
    maxWatched: savedStudent.intro?.maxWatched || 0,
    completed: Boolean(savedStudent.intro?.completed),
    accentHex: '#3B82F6',
    videoSlides: [
      { tag: 'แนะนำ 1/4', head: 'ทำไมต้องเรียนรู้การประกอบคอมพิวเตอร์?', sub: 'เข้าใจการทำงานจริงของฮาร์ดแวร์และเลือกสเปกได้คุ้มค่างบประมาณ' },
      { tag: 'แนะนำ 2/4', head: 'ทักษะการอัปเกรดและซ่อมบำรุงด้วยตนเอง', sub: 'วิเคราะห์อาการเสียเบื้องต้น เปลี่ยน RAM / SSD / การ์ดจอ ได้เองอย่างมั่นใจ' },
      { tag: 'แนะนำ 3/4', head: 'มาตรฐานความปลอดภัย (ESD & Power)', sub: 'ป้องกันไฟฟ้าสถิตและตัดไฟทุกครั้งก่อนสัมผัสแผงวงจรภายในเคส' },
      { tag: 'แนะนำ 4/4', head: 'โครงสร้างการเรียน 4 บทเรียน', sub: 'ทำ Pre-test → ดูวิดีโอ 3D ห้ามข้าม → ทำ Post-test และฝึกใน Virtual Lab' },
    ]
  },

  // 4 บทเรียนหลัก: แต่ละบทมี Pre-test (5 ข้อ) -> วิดีโอ 3D 10-15 นาที (ห้ามข้าม) -> Post-test (5 ข้อ)
  lessons: [
    {
      id: 1,
      num: 'บทที่ 01',
      icon: 'cpu',
      title: 'ทำความรู้จักอุปกรณ์หลัก การเตรียมความพร้อม และการจัดการพื้นที่ทำงาน',
      shortTitle: 'อุปกรณ์หลักและการเตรียมพื้นที่ทำงาน',
      desc: 'รู้จักหน้าที่ของ CPU, Mainboard, RAM, M.2, GPU, PSU การเตรียมเครื่องมือ และการป้องกันไฟฟ้าสถิต (ESD)',
      targetLength: '15 นาที',
      placeholderDuration: 15,
      videoUrl: savedVideos[1] ?? DEFAULT_VIDEO_URLS[1],
      preScore: savedStudent.lessons?.[1]?.preScore ?? null,
      preCompleted: Boolean(savedStudent.lessons?.[1]?.preCompleted),
      videoMaxWatched: savedStudent.lessons?.[1]?.videoMaxWatched || 0,
      videoPct: savedStudent.lessons?.[1]?.videoPct || 0,
      videoCompleted: Boolean(savedStudent.lessons?.[1]?.videoCompleted),
      postScore: savedStudent.lessons?.[1]?.postScore ?? null,
      postCompleted: Boolean(savedStudent.lessons?.[1]?.postCompleted),
      published: true,
      accentHex: '#3B82F6',
      videoSlides: [
        { tag: '3D Animation 1/4', head: 'แนะนำชิ้นส่วนหลัก 6 อุปกรณ์ของ PC', sub: 'CPU • Mainboard • RAM • NVMe M.2 • GPU • PSU' },
        { tag: '3D Animation 2/4', head: 'การเตรียมเครื่องมือและแยกน็อต', sub: 'ไขควงแฉกแม่เหล็ก PH2 • เคเบิลไทร์ • ถาดแม่เหล็ก' },
        { tag: '3D Animation 3/4', head: 'ความปลอดภัยจากไฟฟ้าสถิต (ESD)', sub: 'สวมสายรัดข้อมือ ESD และแตะโลหะคายประจุก่อนจับบอร์ด' },
        { tag: '3D Animation 4/4', head: 'จัดพื้นที่โต๊ะทำงานให้เหมาะสม', sub: 'พื้นผิวเรียบไม่เป็นสื่อไฟฟ้า • วางเมนบอร์ดบนกล่องกระดาษ' },
      ],
      steps: [
        'ทำความรู้จักหน้าที่ของชิ้นส่วนหลักทั้ง 6 ส่วน: CPU, Mainboard, RAM, M.2 SSD, การ์ดจอ (GPU) และแหล่งจ่ายไฟ (PSU)',
        'เตรียมอุปกรณ์ช่วยประกอบ: ไขควงแฉกแม่เหล็กขนาด PH2, กรรไกรตัดเคเบิลไทร์ และถาดแยกน็อตแต่ละขนาด',
        'ป้องกันไฟฟ้าสถิต (ESD): สวมสายรัดข้อมือป้องกันไฟฟ้าสถิต หรือแตะโครงโลหะของเคสก่อนสัมผัสแผงวงจร',
        'จัดโต๊ะทำงานให้โล่ง มีแสงสว่างเพียงพอ และวางเมนบอร์ดบนกล่องกระดาษของตัวมันเอง'
      ],
      tip: 'ตรวจเช็กความเข้ากันได้ของ Socket CPU, ชนิด RAM และขนาดเคสให้ครบก่อนแกะกล่องอุปกรณ์ทุกครั้ง',
      preQuiz: [
        { q: '1. อุปกรณ์ใดทำหน้าที่ประมวลผลคำสั่งและคำนวณหลักเปรียบเสมือนสมองของคอมพิวเตอร์?', options: ['CPU', 'PSU', 'HDD', 'Case Fan'], ans: 0 },
        { q: '2. อุปกรณ์ใดช่วยป้องกันความเสียหายจากไฟฟ้าสถิต (ESD) ขณะจับแผงวงจร?', options: ['คีมตัดลวด', 'สายรัดข้อมือป้องกันไฟฟ้าสถิต', 'แผ่นยางรองเมาส์', 'แปรงปัดฝุ่น'], ans: 1 },
        { q: '3. พื้นผิวใดเหมาะสมที่สุดสำหรับวางเมนบอร์ดเพื่อประกอบชิ้นส่วนนอกเคส?', options: ['พื้นพรม', 'แผ่นอะลูมิเนียมเปลือย', 'กล่องกระดาษของเมนบอร์ด', 'ผ้าห่ม'], ans: 2 },
        { q: '4. แหล่งจ่ายไฟ (PSU) มีหน้าที่หลักคืออะไร?', options: ['เก็บข้อมูลถาวร', 'แปลงไฟ AC เป็นไฟ DC จ่ายเลี้ยงอุปกรณ์', 'ประมวลผลกราฟิก 3 มิติ', 'ระบายความร้อนให้ RAM'], ans: 1 },
        { q: '5. เครื่องมือหลักที่จำเป็นมากที่สุดในการขันน็อตประกอบเครื่องคอมพิวเตอร์คืออะไร?', options: ['ไขควงแฉกหัวแม่เหล็ก (PH2)', 'ประแจเลื่อน', 'ค้อนยาง', 'สว่านกระแทก'], ans: 0 },
      ],
      postQuiz: [
        { q: '1. เหตุใดจึงไม่ควรวางเมนบอร์ดบนด้านนอกของถุงพลาสติกกันไฟฟ้าสถิตขณะประกอบ?', options: ['เพราะถุงลื่น', 'ผิวด้านนอกถุงอาจนำไฟฟ้าสถิตได้ ควรวางบนกล่องกระดาษแทน', 'เพราะจะทำให้สีเมนบอร์ดลอก', 'เพราะน็อตจะหาย'], ans: 1 },
        { q: '2. ก่อนซื้อ CPU และ Mainboard มาใช้งานร่วมกัน ต้องตรวจสอบสเปกใดให้ตรงกันเป็นอันดับแรก?', options: ['สีของพัดลม', 'ประเภท Socket ของ CPU และเมนบอร์ด', 'ขนาดสาย HDMI', 'ยี่ห้อของเคส'], ans: 1 },
        { q: '3. อุปกรณ์ใดทำหน้าที่เป็นแผงวงจรกลางเชื่อมต่อทุกชิ้นส่วนให้สื่อสารกันได้?', options: ['Mainboard', 'SSD', 'PSU', 'Monitor'], ans: 0 },
        { q: '4. ข้อใดคือการจัดการพื้นที่ทำงานก่อนประกอบ PC ที่ถูกต้องที่สุด?', options: ['ประกอบบนเตียงนอนเพื่อความนุ่ม', 'โต๊ะเรียบ โล่ง แสงสว่างเพียงพอ ไม่มีน้ำวางใกล้', 'เปิดเครื่องจ่ายไฟไว้ระหว่างขันน็อต', 'ถอดอุปกรณ์ทั้งหมดกองรวมกันในกล่องเดียว'], ans: 1 },
        { q: '5. RAM มีบทบาทสำคัญอย่างไรต่อการทำงานของระบบคอมพิวเตอร์?', options: ['แปลงกระแสไฟฟ้า', 'พักข้อมูลชั่วคราวความเร็วสูงให้ CPU เรียกใช้งานทันที', 'แสดงผลภาพออกจอ', 'เก็บไฟล์ระบบปฏิบัติการแบบถาวรเมื่อปิดเครื่อง'], ans: 1 },
      ]
    },
    {
      id: 2,
      num: 'บทที่ 02',
      icon: 'layers',
      title: 'การประกอบชิ้นส่วนหลักบนเมนบอร์ด (CPU, RAM, M.2) และการติดตั้งแผงวงจรหลักลงในเคส พร้อมการเชื่อมต่อสายไฟ',
      shortTitle: 'ประกอบเมนบอร์ด ติดตั้งลงเคส และต่อสายไฟ',
      desc: 'ขั้นตอนวาง CPU, เสียบ RAM Dual Channel (A2/B2), ติดตั้ง M.2 SSD, ขันน็อตลงเคส และต่อสายไฟ 24-Pin / 8-Pin / Front Panel',
      targetLength: '15 นาที',
      placeholderDuration: 15,
      videoUrl: savedVideos[2] ?? DEFAULT_VIDEO_URLS[2],
      preScore: savedStudent.lessons?.[2]?.preScore ?? null,
      preCompleted: Boolean(savedStudent.lessons?.[2]?.preCompleted),
      videoMaxWatched: savedStudent.lessons?.[2]?.videoMaxWatched || 0,
      videoPct: savedStudent.lessons?.[2]?.videoPct || 0,
      videoCompleted: Boolean(savedStudent.lessons?.[2]?.videoCompleted),
      postScore: savedStudent.lessons?.[2]?.postScore ?? null,
      postCompleted: Boolean(savedStudent.lessons?.[2]?.postCompleted),
      published: true,
      accentHex: '#10B981',
      videoSlides: [
        { tag: '3D Animation 1/4', head: 'ติดตั้ง CPU & ทาซิลิโคน + Cooler', sub: 'เล็งสามเหลี่ยมสีทองลง Socket แล้วขันยึดซิงก์แบบทแยงมุม' },
        { tag: '3D Animation 2/4', head: 'เสียบ RAM Dual Channel & M.2 SSD', sub: 'เสียบ RAM ช่อง A2/B2 จนดังคลิก + เสียบ M.2 ทำมุม 30°' },
        { tag: '3D Animation 3/4', head: 'ติดตั้งเมนบอร์ดลงบน Standoff ในเคส', sub: 'วางตรง I/O Shield และขันน็อตยึดให้ครบทุกจุด' },
        { tag: '3D Animation 4/4', head: 'ต่อสายไฟ PSU และ Front Panel', sub: '24-Pin ATX • CPU 8-Pin (4+4) • PCIe (6+2) • PWR SW' },
      ],
      steps: [
        'วาง CPU ลงใน Socket ให้มุมสามเหลี่ยมสีทองตรงกัน ปิดคันโยกล็อก ทาซิลิโคน และขันยึดซิงก์ระบายความร้อนแบบทแยงมุม',
        'เปิดสลักช่อง RAM A2 และ B2 เสียบแผง RAM ให้ตรงร่องบากจนดังคลิก และติดตั้ง NVMe M.2 SSD ทำมุม 30 องศาในช่อง M.2_1',
        'ตรวจตำแหน่งน็อตฐานรอง (Standoff) ในเคส วางเมนบอร์ดให้ตรงกับ I/O Shield แล้วขันน็อตยึดให้ครบทุกตำแหน่ง',
        'ติดตั้ง PSU และเสียบสายไฟ 24-Pin ATX, CPU 8-Pin (4+4), สายการ์ดจอ PCIe และสาย Front Panel ให้ถูกต้องตามผังบอร์ด'
      ],
      tip: 'ห้ามเสียบสาย CPU 8-Pin (4+4) สลับกับสายการ์ดจอ PCIe (6+2) เด็ดขาด และตรวจสอบสวิตช์ PSU ให้อยู่ที่ O (ปิด) ตลอดเวลาขณะต่อสาย',
      preQuiz: [
        { q: '1. หากติดตั้ง RAM จำนวน 2 แถวบนเมนบอร์ด 4 สล็อต ช่องใดมักแนะนำให้เสียบเพื่อให้ทำงานแบบ Dual Channel?', options: ['A1 และ A2', 'A2 และ B2', 'A1 และ B1 ติดกัน', 'ช่องใดก็ได้'], ans: 1 },
        { q: '2. ก่อนวาง CPU ลงบน Socket ควรสังเกตสัญลักษณ์ใดเพื่อให้วางถูกทิศทาง?', options: ['จุดหรือสามเหลี่ยมสีทองที่มุมชิป', 'สีของกล่อง', 'ความยาวของสายไฟ', 'จำนวนพัดลมเคส'], ans: 0 },
        { q: '3. สายไฟเลี้ยงเมนบอร์ดหลักขนาดใหญ่ที่สุดที่ขอบขวาเมนบอร์ดมีกี่พิน?', options: ['8-Pin', '12-Pin', '24-Pin', '40-Pin'], ans: 2 },
        { q: '4. น็อตฐานรองที่ยึดระหว่างถาดเคสกับด้านหลังเมนบอร์ดเพื่อป้องกันไฟช็อตเรียกว่าอะไร?', options: ['Standoff', 'Thermal Pad', 'Heatsink', 'PCIe Latch'], ans: 0 },
        { q: '5. การติดตั้ง NVMe M.2 SSD ควรเสียบเข้าช่องสล็อตทำมุมประมาณกี่องศาก่อนกดลงขันน็อต?', options: ['90 องศา', '30 องศา', '180 องศา', '0 องศา'], ans: 1 },
      ],
      postQuiz: [
        { q: '1. ข้อใดคือข้อควรระวังสำคัญที่สุดในการขันยึดชุดระบายความร้อน (CPU Cooler)?', options: ['ขันน็อตด้านเดียวให้สุดก่อน', 'ขันสลับแบบทแยงมุมเพื่อให้แรงกดและซิลิโคนกระจายสม่ำเสมอ', 'ไม่ต้องทาซิลิโคน', 'ขันให้แรงที่สุดจนบอร์ดแอ่น'], ans: 1 },
        { q: '2. สายไฟใดต่อไปนี้มีหน้าตาคล้ายกันแต่ห้ามเสียบสลับช่องกันเด็ดขาด?', options: ['HDMI และ USB', 'CPU 8-Pin (4+4) และ GPU PCIe 8-Pin (6+2)', 'SATA และ LAN', 'Audio และพัดลม'], ans: 1 },
        { q: '3. สวิตช์ปุ่มเปิดเครื่องที่หน้าเคสคอมพิวเตอร์ต้องนำไปเสียบเข้ากับขั้วใดบนเมนบอร์ด?', options: ['ขั้ว PWR SW ในกลุ่ม Front Panel Header', 'ช่อง PCIe x16', 'ช่อง M.2', 'ช่อง SATA'], ans: 0 },
        { q: '4. เหตุใดจึงนิยมติดตั้ง CPU, RAM และ M.2 บนเมนบอร์ดให้เสร็จก่อนนำลงเคส?', options: ['เพราะพื้นที่กว้าง ทำงานสะดวก และตรวจสอบความแน่นได้ง่าย', 'เพราะใส่ในเคสไม่ได้เลย', 'เพื่อลดน้ำหนักเครื่อง', 'เพื่อเพิ่มความเร็วอินเทอร์เน็ต'], ans: 0 },
        { q: '5. หากลืมลอกฟิล์มพลาสติกใสใต้แผ่น Thermal Pad ของฮีตซิงก์ M.2 จะเกิดผลอย่างไร?', options: ['SSD ความจุลดลง', 'การระบายความร้อนแย่ลงและเกิดความร้อนสะสมสูง', 'เปิดพัดลมไม่ได้', 'ไม่มีผลใดๆ'], ans: 1 },
      ]
    },
    {
      id: 3,
      num: 'บทที่ 03',
      icon: 'monitor',
      title: 'การตรวจสอบความเรียบร้อย การเปิดทดสอบเครื่องครั้งแรก (POST) และการตรวจสอบสถานะใน BIOS',
      shortTitle: 'ตรวจความเรียบร้อย ทดสอบ POST และเช็ก BIOS',
      desc: 'ตรวจ Pre-Boot Checklist สังเกตไฟ Debug LED ขณะทดสอบ POST และเช็กอุณหภูมิ CPU, RAM, NVMe พร้อมเปิด XMP/EXPO ใน BIOS',
      targetLength: '12 นาที',
      placeholderDuration: 15,
      videoUrl: savedVideos[3] ?? DEFAULT_VIDEO_URLS[3],
      preScore: savedStudent.lessons?.[3]?.preScore ?? null,
      preCompleted: Boolean(savedStudent.lessons?.[3]?.preCompleted),
      videoMaxWatched: savedStudent.lessons?.[3]?.videoMaxWatched || 0,
      videoPct: savedStudent.lessons?.[3]?.videoPct || 0,
      videoCompleted: Boolean(savedStudent.lessons?.[3]?.videoCompleted),
      postScore: savedStudent.lessons?.[3]?.postScore ?? null,
      postCompleted: Boolean(savedStudent.lessons?.[3]?.postCompleted),
      published: true,
      accentHex: '#6366F1',
      videoSlides: [
        { tag: '3D Animation 1/4', head: 'Pre-Boot Checklist ก่อนจ่ายไฟ', sub: 'เช็กสายไฟแน่นทุกจุด • ไม่มีสายแตะใบพัดลม • ต่อสายจอที่ GPU' },
        { tag: '3D Animation 2/4', head: 'ทดสอบเปิดเครื่องครั้งแรก (POST)', sub: 'สลับสวิตช์ PSU เป็น I แล้วเช็กไฟ Debug LED ดับครบ 4 ดวง' },
        { tag: '3D Animation 3/4', head: 'ตรวจสอบฮาร์ดแวร์ในหน้า BIOS', sub: 'กด Del / F2 เช็กชื่อ CPU, ความจุ RAM และ NVMe SSD' },
        { tag: '3D Animation 4/4', head: 'เช็กอุณหภูมิ CPU & เปิด XMP/EXPO', sub: 'Idle Temp 32–48°C • เปิดโปรไฟล์ XMP ให้ RAM วิ่งเต็มสเปก' },
      ],
      steps: [
        'ตรวจความเรียบร้อยก่อนจ่ายไฟ: เช็กหัวสายไฟทุกเส้นแน่นสนิท ไม่มีสายไฟไปขัดใบพัดลม และเสียบสายจอที่การ์ดจอแยก',
        'เปิดสวิตช์ PSU เป็น I กดปุ่ม Power และสังเกตลำดับไฟ Debug LED (CPU → DRAM → VGA → BOOT) จนผ่านขั้นตอน POST',
        'กดปุ่ม Del หรือ F2 เพื่อเข้าหน้า UEFI BIOS ตรวจสอบว่าตรวจพบ CPU, ความจุ RAM ครบถ้วน และมองเห็น NVMe SSD',
        'ตรวจสอบอุณหภูมิ CPU Idle (ปกติ 32–48°C) และเปิดใช้งานโปรไฟล์ XMP / EXPO เพื่อให้ RAM ทำงานเต็มความเร็ว'
      ],
      tip: 'หากอุณหภูมิ CPU ในหน้า BIOS สูงเกิน 70°C ทันที ให้รีบปิดเครื่องตรวจการแนบสนิทของซิงก์และพัดลม CPU_FAN ทันที',
      preQuiz: [
        { q: '1. คำว่า POST ในการเปิดคอมพิวเตอร์ครั้งแรกย่อมาจากอะไร?', options: ['Power-On Self-Test', 'Personal OS Setup Tool', 'Processor Output Speed Test', 'Primary Optical Storage Test'], ans: 0 },
        { q: '2. หากเครื่องติดตั้งการ์ดจอแยก (Discrete GPU) ควรเสียบสายจอภาพที่พอร์ตใด?', options: ['พอร์ตหลังเมนบอร์ด', 'พอร์ตของการ์ดจอแยกโดยตรง', 'ช่อง USB 3.2', 'ช่อง Audio'], ans: 1 },
        { q: '3. ปุ่มคีย์บอร์ดใดที่นิยมใช้กดเข้าสู่หน้า BIOS/UEFI ขณะเปิดเครื่อง?', options: ['Del หรือ F2', 'Spacebar', 'Ctrl + C', 'Alt + Tab'], ans: 0 },
        { q: '4. ฟีเจอร์ XMP หรือ EXPO ในหน้า BIOS มีไว้เพื่อวัตถุประสงค์ใด?', options: ['ปรับความสว่างหน้าจอ', 'ให้ RAM ทำงานที่ความเร็วบัสตามสเปกจริง', 'ล้างข้อมูลใน SSD', 'เพิ่มความเร็ว Wi-Fi'], ans: 1 },
        { q: '5. อุณหภูมิ CPU ขณะเปิดค้างในหน้า BIOS (Idle) ที่ถือว่าปกติควรอยู่ประมาณช่วงใด?', options: ['32–48 °C', '85–95 °C', '100–110 °C', '0–5 °C'], ans: 0 },
      ],
      postQuiz: [
        { q: '1. ข้อใดคือลำดับการตรวจสอบของไฟ Debug LED บนเมนบอร์ดขณะบูตเครื่อง?', options: ['CPU → DRAM → VGA → BOOT', 'BOOT → VGA → PSU → USB', 'AUDIO → LAN → FAN → CPU', 'SSD → GPU → RAM → CASE'], ans: 0 },
        { q: '2. สิ่งใดที่ควรตรวจสอบในหน้า BIOS หลังจากเปิดเครื่องติดครั้งแรก?', options: ['ชื่อรุ่น CPU, ความจุ RAM ครบ, มองเห็น SSD และอุณหภูมิ CPU ปกติ', 'ความเร็วอินเทอร์เน็ตเท่านั้น', 'จำนวนเกมในเครื่อง', 'สีของไฟเคสเท่านั้น'], ans: 0 },
        { q: '3. หากพบว่าอุณหภูมิ CPU ในหน้า BIOS พุ่งขึ้นเกิน 80°C ภายในไม่กี่วินาที สาเหตุที่เป็นไปได้มากที่สุดคืออะไร?', options: ['สาย LAN หลวม', 'ติดตั้งซิงก์ไม่แนบสนิท ลืมลอกแผ่นพลาสติก หรือพัดลม CPU_FAN ไม่หมุน', 'ตั้งเวลาเครื่องผิด', 'ลืมเสียบเมาส์'], ans: 1 },
        { q: '4. หลังจากเปิดใช้งานโปรไฟล์ XMP/EXPO ในหน้า BIOS แล้ว ต้องทำขั้นตอนใดเพื่อให้ค่าที่ตั้งไว้มีผล?', options: ['ดึงปลั๊กออกทันที', 'เลือก Save & Exit เพื่อบันทึกการตั้งค่าและรีสตาร์ต', 'ถอด RAM ออก', 'กดปิดหน้าจอ'], ans: 1 },
        { q: '5. ก่อนกดเปิดสวิตช์ไฟเข้าเครื่องครั้งแรก ควรตรวจสอบสิ่งใดบนตัว PSU?', options: ['สวิตช์หลักหลัง PSU อยู่ในตำแหน่ง I (เปิด) และเสียบปลั๊กแน่น', 'ถอดสาย 24-Pin ออกก่อน', 'ปิดพัดลมเคสทั้งหมด', 'ถอดการ์ดจอออก'], ans: 0 },
      ]
    },
    {
      id: 4,
      num: 'บทที่ 04',
      icon: 'shield-alert',
      title: 'แนวทางการวิเคราะห์และแก้ไขปัญหาเบื้องต้น (Troubleshooting) เช่น อาการเปิดไม่ติด ภาพไม่ขึ้นจอ หรืออาการจอฟ้า',
      shortTitle: 'วิเคราะห์และแก้ไขปัญหาเบื้องต้น (Troubleshooting)',
      desc: 'ไล่เช็กอย่างเป็นระบบเมื่อเครื่องเปิดไม่ติด ไฟติดแต่ภาพไม่ขึ้น อ่าน Debug LED / Beep Code ทำ Clear CMOS และแก้ปัญหาจอฟ้า (BSOD)',
      targetLength: '15 นาที',
      placeholderDuration: 15,
      videoUrl: savedVideos[4] ?? DEFAULT_VIDEO_URLS[4],
      preScore: savedStudent.lessons?.[4]?.preScore ?? null,
      preCompleted: Boolean(savedStudent.lessons?.[4]?.preCompleted),
      videoMaxWatched: savedStudent.lessons?.[4]?.videoMaxWatched || 0,
      videoPct: savedStudent.lessons?.[4]?.videoPct || 0,
      videoCompleted: Boolean(savedStudent.lessons?.[4]?.videoCompleted),
      postScore: savedStudent.lessons?.[4]?.postScore ?? null,
      postCompleted: Boolean(savedStudent.lessons?.[4]?.postCompleted),
      published: true,
      accentHex: '#D97706',
      videoSlides: [
        { tag: '3D Animation 1/4', head: 'อาการเปิดไม่ติดเลย (No Power)', sub: 'เช็กปลั๊ก • สวิตช์ PSU • สาย 24-Pin ATX • สาย PWR SW' },
        { tag: '3D Animation 2/4', head: 'ไฟติดแต่ภาพไม่ขึ้นจอ (No Display)', sub: 'อ่านไฟ Debug LED (DRAM/VGA) • เสียบ RAM และ GPU ใหม่' },
        { tag: '3D Animation 3/4', head: 'การล้างค่า BIOS (Clear CMOS)', sub: 'ถอดปลั๊กและถ่าน CR2032 ออก 1 นาทีเมื่อตั้งค่า BIOS ผิดพลาด' },
        { tag: '3D Animation 4/4', head: 'วิเคราะห์อาการจอฟ้า (BSOD)', sub: 'อ่าน Stop Code • ตรวจ RAM/XMP • อัปเดตไดรเวอร์และเช็กความร้อน' },
      ],
      steps: [
        'อาการเปิดไม่ติด (พัดลมไม่หมุน): เช็กปลั๊กไฟ สวิตช์ด้านหลัง PSU, สาย 24-Pin ATX และตำแหน่งเสียบสาย PWR SW บน Front Panel',
        'อาการไฟติดแต่ภาพไม่ขึ้นจอ: เช็กสายจอที่การ์ดจอ ดูไฟ Debug LED (หากค้าง DRAM ให้ถอดเสียบ RAM ใหม่ทีละแถวให้แน่น)',
        'กรณีเครื่องบูตวนหลังปรับค่า BIOS: ปิดสวิตช์ PSU ดึงปลั๊กไฟ และทำ Clear CMOS โดยถอดถ่าน CR2032 ประมาณ 1 นาที',
        'อาการจอฟ้า (BSOD): บันทึกรหัส Stop Code, ทดสอบปิด XMP ชั่วคราว/เช็ก RAM, ตรวจอุณหภูมิ และอัปเดตไดรเวอร์อุปกรณ์'
      ],
      tip: 'หลักการสำคัญของ Troubleshooting คือ “แก้ทีละจุด” และปิดสวิตช์ PSU + ดึงปลั๊กทุกครั้งก่อนจับแผงวงจรภายในเครื่อง',
      preQuiz: [
        { q: '1. หากกดปุ่ม Power แล้วเครื่องเงียบสนิท พัดลมไม่หมุนเลย จุดแรกที่ควรตรวจสอบคืออะไร?', options: ['ปลั๊กไฟ สวิตช์หลัง PSU สาย 24-Pin และสาย PWR SW', 'ความละเอียดหน้าจอ', 'เมาส์ไร้สาย', 'ลำโพง'], ans: 0 },
        { q: '2. อาการจอฟ้าในระบบ Windows ที่แสดงรหัส Stop Code เรียกย่อๆ ว่าอะไร?', options: ['BSOD (Blue Screen of Death)', 'POST', 'BIOS', 'UEFI'], ans: 0 },
        { q: '3. หากไฟ Debug LED บนเมนบอร์ดติดค้างที่คำว่า DRAM ควรแก้ไขเบื้องต้นอย่างไร?', options: ['ปิดเครื่อง ถอดและเสียบ RAM ใหม่ให้ลงล็อกแน่น หรือลองทีละ 1 แถว', 'เปลี่ยนคีย์บอร์ด', 'เปลี่ยนสายลำโพง', 'ถอดพัดลมเคส'], ans: 0 },
        { q: '4. การรีเซ็ตการตั้งค่า BIOS กลับเป็นค่าโรงงานเรียกว่าอะไร?', options: ['Clear CMOS', 'Overclock', 'Dual Channel', 'Cable Management'], ans: 0 },
        { q: '5. ข้อใดเป็นหลักปฏิบัติที่ถูกต้องก่อนถอดหรือเสียบอุปกรณ์เพื่อแก้ปัญหาภายในเคส?', options: ['ปิดสวิตช์ PSU และถอดปลั๊กไฟออกก่อนทุกครั้ง', 'เปิดเครื่องค้างไว้จะได้เห็นไฟติด', 'ใช้มือเปียกจับเพื่อให้คายประจุ', 'ถอดทุกชิ้นส่วนพร้อมกันทันที'], ans: 0 },
      ],
      postQuiz: [
        { q: '1. เมื่อเปิดเครื่องแล้วพัดลมหมุนปกติแต่หน้าจอมืด และไฟ Debug LED ค้างที่ VGA ควรตรวจจุดใด?', options: ['การเสียบการ์ดจอในช่อง PCIe, สายไฟเลี้ยง GPU และสายจอที่เสียบเข้าการ์ดจอ', 'สายลำโพงหน้าเคส', 'ถ่านเมาส์', 'สาย USB คีย์บอร์ด'], ans: 0 },
        { q: '2. หากเกิดอาการจอฟ้าพร้อมรหัส MEMORY_MANAGEMENT ควรสงสัยและตรวจสอบอุปกรณ์ใดเป็นอันดับแรก?', options: ['RAM หรือการตั้งค่า XMP ที่ไม่เสถียร', 'พัดลมเคส', 'ฝาข้างกระจก', 'สาย HDMI'], ans: 0 },
        { q: '3. การทำ Clear CMOS ด้วยถ่านเมนบอร์ด (CR2032) มีขั้นตอนที่ถูกต้องอย่างไร?', options: ['ปิดเครื่อง ดึงปลั๊กไฟ ถอดถ่านออกรอประมาณ 1 นาที แล้วใส่กลับเข้าไป', 'ถอดถ่านขณะเครื่องกำลังทำงาน', 'ใช้ไฟแช็กลนถ่าน', 'ถอดถ่านออกถาวรไม่ต้องใส่คืน'], ans: 0 },
        { q: '4. เหตุใดในการแก้ไขปัญหาคอมพิวเตอร์จึงควรทดสอบแก้ไข “ทีละ 1 จุด”?', options: ['เพื่อให้ระบุสาเหตุที่แท้จริงของปัญหาได้อย่างแม่นยำไม่สับสน', 'เพราะไม่มีไขควง', 'เพื่อยืดเวลาซ่อมให้นานขึ้น', 'เพราะเมนบอร์ดห้ามจับสองครั้ง'], ans: 0 },
        { q: '5. หากกดปุ่ม Power หน้าเคสไม่ติด แต่ไฟบนเมนบอร์ดยังสว่างอยู่ สาเหตุหนึ่งที่พบบ่อยคืออะไร?', options: ['เสียบหัวสาย PWR SW ของ Front Panel ผิดพินหรือหลวม', 'SSD เต็ม', 'ไม่ได้เปิดลำโพง', 'ลืมลงเกม'], ans: 0 },
      ]
    }
  ],

  // ฐานข้อมูลนักเรียนตัวอย่างสำหรับแดชบอร์ดครูผู้สอน (Row 1 จะซิงก์สดจากผู้เรียนที่ล็อกอินอยู่!)
  classRoster: [
    {
      id: '6604102', no: '02', name: 'นางสาวพิมพ์ชนก รักเรียน', room: 'ม.4/1',
      online: true, lastActive: 'กำลังเรียน (2 นาทีที่แล้ว)',
      introDone: true,
      lessonStats: [
        { pre: 3, videoPct: 100, post: 5 },
        { pre: 2, videoPct: 100, post: 5 },
        { pre: 3, videoPct: 100, post: 4 },
        { pre: 3, videoPct: 100, post: 5 },
      ]
    },
    {
      id: '6604103', no: '03', name: 'นายกิตติพงศ์ มั่นคง', room: 'ม.4/1',
      online: true, lastActive: 'กำลังดูวิดีโอบทที่ 03',
      introDone: true,
      lessonStats: [
        { pre: 2, videoPct: 100, post: 4 },
        { pre: 3, videoPct: 100, post: 4 },
        { pre: 2, videoPct: 64, post: null },
        { pre: null, videoPct: 0, post: null },
      ]
    },
    {
      id: '6604105', no: '05', name: 'นางสาวณัฐนิชา แสนสุข', room: 'ม.4/2',
      online: true, lastActive: 'เพิ่งส่ง Post-test บทที่ 02',
      introDone: true,
      lessonStats: [
        { pre: 4, videoPct: 100, post: 5 },
        { pre: 3, videoPct: 100, post: 5 },
        { pre: 3, videoPct: 25, post: null },
        { pre: null, videoPct: 0, post: null },
      ]
    },
    {
      id: '6604108', no: '08', name: 'นายภูริภัทร สุขสม', room: 'ม.4/3',
      online: false, lastActive: 'เมื่อวาน 19:20 น.',
      introDone: true,
      lessonStats: [
        { pre: 2, videoPct: 100, post: 4 },
        { pre: 2, videoPct: 48, post: null },
        { pre: null, videoPct: 0, post: null },
        { pre: null, videoPct: 0, post: null },
      ]
    },
    {
      id: '6604112', no: '12', name: 'นายชนาธิป แก้วใส', room: 'ม.4/4',
      online: false, lastActive: 'ยังไม่จบวิดีโอแนะนำ',
      introDone: false,
      lessonStats: [
        { pre: null, videoPct: 0, post: null },
        { pre: null, videoPct: 0, post: null },
        { pre: null, videoPct: 0, post: null },
        { pre: null, videoPct: 0, post: null },
      ]
    },
  ],

  // Virtual PC Assembly Lab State
  lab: {
    esdOn: true,
    selectedPart: 'ram',
    installed: { cpu: true, cooler: true, ram: false, m2: false, gpu: false, psu: false },
    postPassed: false,
    mistakes: 0,
    submitted: false,
    savedScore: 32
  },

  // Teacher Assignments
  assignments: [
    { id: 'a1', tag: 'ใบงานที่ 01', icon: 'layers', title: 'การจัดสเปกคอมพิวเตอร์ตามงบประมาณ', rooms: ['ม.4/1','ม.4/2','ม.4/3','ม.4/4'], due: '18 ธ.ค.', submitted: 144, total: 160, status: 'กำลังเปิดรับงาน', tone: 'accent', maxScore: 20 },
    { id: 'a2', tag: 'ใบงานที่ 02', icon: 'list-ordered', title: 'เรียงลำดับขั้นตอนการประกอบ PC และตรวจ BIOS', rooms: ['ม.4/1','ม.4/2','ม.4/3','ม.4/4'], due: '25 ธ.ค.', submitted: 112, total: 160, status: 'กำลังเปิดรับงาน', tone: 'warning', maxScore: 20 },
    { id: 'a3', tag: 'แบบทดสอบ', icon: 'help-circle', title: 'แบบทดสอบวิเคราะห์ปัญหา (Troubleshooting)', rooms: ['ม.4/1','ม.4/2','ม.4/3','ม.4/4'], due: 'เปิดตลอดภาคเรียน', submitted: 156, total: 160, status: 'เปิดใช้งานอยู่', tone: 'success', maxScore: 20 },
  ],

  // Teacher Submissions Queue
  submissions: [
    { id: 's1', no: '01', name: 'นายธนกฤต ใจดี', room: 'ม.4/1', task: 'ใบงานที่ 01: จัดสเปกตามงบประมาณ', time: '10 ธ.ค. 14:05 น.', status: 'graded', score: 20, max: 20, note: 'เลือกชิ้นส่วนเข้ากันได้ 100% คุ้มค่างบประมาณ', summary: 'CPU i5-14400F + B760M + DDR5 32GB + RTX 4060 + PSU 650W (รวม 27,890 บาท)' },
    { id: 's2', no: '02', name: 'นางสาวพิมพ์ชนก รักเรียน', room: 'ม.4/1', task: 'ใบงานที่ 01: จัดสเปกตามงบประมาณ', time: 'วันนี้ 10:15 น.', status: 'pending', score: null, max: 20, note: '', summary: 'CPU Ryzen 5 7500F + B650M + DDR5 32GB + RTX 4060 + PSU 650W (รวม 28,400 บาท)' },
    { id: 's3', no: '03', name: 'นายกิตติพงศ์ มั่นคง', room: 'ม.4/1', task: 'ใบงานที่ 01: จัดสเปกตามงบประมาณ', time: 'วันนี้ 09:42 น.', status: 'pending', score: null, max: 20, note: '', summary: 'CPU i5-13400F + H610M + DDR4 16GB + RX 7600 + PSU 600W (รวม 23,500 บาท)' },
    { id: 's4', no: '05', name: 'นางสาวณัฐนิชา แสนสุข', room: 'ม.4/1', task: 'ปฏิบัติการจำลองประกอบ PC', time: 'เมื่อวาน 16:20 น.', status: 'pending', score: null, max: 40, note: '', summary: 'ประกอบครบ 6 ขั้นตอน ผ่าน POST Test สำเร็จ ไม่พบข้อผิดพลาด (ESD Safety ผ่าน)' },
    { id: 's5', no: '12', name: 'นายชนาธิป แก้วใส', room: 'ม.4/1', task: 'ใบงานที่ 01: จัดสเปกตามงบประมาณ', time: 'ยังไม่ส่ง', status: 'missing', score: null, max: 20, note: 'ใกล้ครบกำหนดส่ง', summary: 'ยังไม่มีไฟล์ส่งในระบบ' },
  ],

  notifications: [
    { title: 'ขั้นตอนเริ่มต้นสำหรับผู้เรียน', desc: 'กรุณารับชมวีดิทัศน์แนะนำให้จบก่อนเพื่อปลดล็อกทั้ง 4 บทเรียน', time: 'เมื่อสักครู่', unread: true },
    { title: 'ระบบ Pre-test → วิดีโอ 3D → Post-test', desc: 'แต่ละบทเรียนจะบันทึกเวลาดูวิดีโอและเปรียบเทียบคะแนนให้อัตโนมัติ', time: '1 ชั่วโมงที่แล้ว', unread: true },
  ]
};

const LAB_PARTS = [
  { key: 'cpu', order: 1, name: 'Intel Core i5-14400F', spec: 'Socket LGA1700 • 10C/16T', watts: 65, icon: 'cpu', slotName: 'CPU Socket LGA1700', tip: 'วางชิป CPU ให้มุมสามเหลี่ยมตรงกับซ็อกเก็ตก่อนปิดคันโยกล็อก' },
  { key: 'cooler', order: 2, name: 'Air Cooler 120mm', spec: 'TDP 180W • ทาซิลิโคนแล้ว', watts: 10, icon: 'fan', slotName: 'ชุดระบายความร้อนเหนือ CPU', requires: ['cpu'], tip: 'ต้องติดตั้ง CPU ก่อน จากนั้นทาซิลิโคนและขันยึดซิงก์แบบทแยงมุม' },
  { key: 'ram', order: 3, name: 'DDR5 32GB (16GB×2)', spec: '6000MHz • Dual Channel', watts: 15, icon: 'layers', slotName: 'ช่อง RAM Dual-Channel (A2, B2)', requires: ['cpu'], tip: 'เสียบ RAM ลงช่อง A2 และ B2 จนสลักล็อกดังคลิกเพื่อเปิด Dual Channel' },
  { key: 'm2', order: 4, name: 'NVMe M.2 SSD 1TB', spec: 'PCIe Gen4 x4 • 5000MB/s', watts: 8, icon: 'hard-drive', slotName: 'ช่อง M.2_1 NVMe PCIe 4.0', requires: ['cpu'], tip: 'เสียบ M.2 SSD ทำมุม 30 องศาแล้วขันน็อตยึดให้แนบกับแผ่นระบายความร้อน' },
  { key: 'gpu', order: 5, name: 'GeForce RTX 4060 8GB', spec: 'PCIe 4.0 x16 • 115W', watts: 115, icon: 'monitor', slotName: 'ช่อง PCIe 4.0 x16 (GPU)', requires: ['cpu', 'ram'], tip: 'ติดตั้งการ์ดจอลงช่อง PCIe x16 บนสุดจนสลักท้ายล็อกเข้าที่' },
  { key: 'psu', order: 6, name: 'PSU 650W 80+ Gold', spec: 'ATX 3.0 • Full Modular', watts: 0, icon: 'plug', slotName: 'ช่อง PSU Shroud ด้านล่าง', requires: ['cpu', 'cooler', 'ram', 'm2', 'gpu'], tip: 'ติดตั้ง PSU และเชื่อมต่อสายไฟ 24-Pin ATX, CPU 8-Pin และ PCIe ให้ครบก่อนทดสอบเปิดเครื่อง' },
];

let activeVideoCleanup = null;

// =====================================================================
// PERSISTENCE, COMPUTATIONS & HELPERS
// =====================================================================
function persistStudentData() {
  const lessonsMap = {};
  state.lessons.forEach(l => {
    lessonsMap[l.id] = {
      preScore: l.preScore,
      preCompleted: l.preCompleted,
      videoMaxWatched: l.videoMaxWatched,
      videoPct: l.videoPct,
      videoCompleted: l.videoCompleted,
      postScore: l.postScore,
      postCompleted: l.postCompleted,
    };
  });
  localStorage.setItem(STORAGE_KEYS.studentData, JSON.stringify({
    intro: { maxWatched: state.introVideo.maxWatched, completed: state.introVideo.completed },
    lessons: lessonsMap,
  }));
}

function persistVideos() {
  const payload = { intro: state.introVideo.videoUrl && !state.introVideo.videoUrl.startsWith('blob:') ? state.introVideo.videoUrl : '' };
  state.lessons.forEach(l => {
    payload[l.id] = l.videoUrl && !l.videoUrl.startsWith('blob:') ? l.videoUrl : '';
  });
  localStorage.setItem(STORAGE_KEYS.videos, JSON.stringify(payload));
}

function getLessonCompletionPct(l) {
  const prePart = l.preCompleted ? 20 : 0;
  const vidPart = Math.round((l.videoCompleted ? 100 : l.videoPct) * 0.6);
  const postPart = l.postCompleted ? 20 : 0;
  return Math.min(100, prePart + vidPart + postPart);
}

function isLessonFullyDone(l) {
  return l.preCompleted && l.videoCompleted && l.postCompleted;
}

function getCourseProgress() {
  const visible = state.lessons.filter(l => l.published);
  const total = visible.length || 1;
  const doneCount = visible.filter(isLessonFullyDone).length;
  const pct = Math.round(visible.reduce((s, l) => s + getLessonCompletionPct(l), 0) / total);
  return { doneCount, total: visible.length, pct };
}

function getCurrentStudentLiveRecord() {
  const isLoggedStudent = state.auth?.role === 'student';
  const name = isLoggedStudent ? state.auth.name : 'นายธนกฤต ใจดี';
  const id = isLoggedStudent ? state.auth.id : '6604101';
  const room = isLoggedStudent ? state.auth.room : 'ม.4/1';
  const activeLesson = state.lessons.find(l => !isLessonFullyDone(l));
  const statusDesc = !state.introVideo.completed
    ? 'กำลังดูวิดีโอแนะนำ'
    : activeLesson
      ? `กำลังเรียน${activeLesson.num}`
      : 'เรียนจบครบทั้ง 4 บทแล้ว';
  return {
    id, no: '01', name: `${name} (ผู้เรียนปัจจุบัน)`, rawName: name, room,
    online: true, lastActive: statusDesc,
    introDone: state.introVideo.completed,
    lessonStats: state.lessons.map(l => ({
      pre: l.preScore,
      videoPct: l.videoCompleted ? 100 : l.videoPct,
      post: l.postScore,
    }))
  };
}

function getAllMonitoredStudents() {
  return [getCurrentStudentLiveRecord(), ...state.classRoster];
}

function summarizeStudent(stu) {
  const avgVideo = Math.round(stu.lessonStats.reduce((s, x) => s + x.videoPct, 0) / 4);
  const preVals = stu.lessonStats.filter(x => x.pre !== null).map(x => x.pre);
  const postVals = stu.lessonStats.filter(x => x.post !== null).map(x => x.post);
  const preSum = preVals.reduce((a, b) => a + b, 0);
  const postSum = postVals.reduce((a, b) => a + b, 0);
  const doneLessons = stu.lessonStats.filter(x => x.pre !== null && x.videoPct === 100 && x.post !== null).length;
  // Compare only on lessons where BOTH Pre and Post exist for fair delta
  let pairedPre = 0, pairedPost = 0, pairedCount = 0;
  stu.lessonStats.forEach(x => {
    if (x.pre !== null && x.post !== null) {
      pairedPre += x.pre;
      pairedPost += x.post;
      pairedCount++;
    }
  });
  const delta = pairedCount > 0 ? pairedPost - pairedPre : null;
  return { avgVideo, preSum, preCount: preVals.length, postSum, postCount: postVals.length, doneLessons, delta };
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function applyTheme() {
  document.documentElement.setAttribute('data-surface', state.surface);
  document.documentElement.setAttribute('data-accent', state.accent);
  localStorage.setItem(STORAGE_KEYS.surface, state.surface);
  localStorage.setItem(STORAGE_KEYS.accent, state.accent);
  document.querySelectorAll('.surface-swatch').forEach(b => b.classList.toggle('active', b.dataset.surface === state.surface));
  document.querySelectorAll('.accent-chip').forEach(b => b.classList.toggle('active', b.dataset.accent === state.accent));
}

let toastTimer;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3400);
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
}

function openModal({ badge = '', tone = 'accent', title = '', bodyHTML = '', footerHTML = '', wide = false }) {
  if (activeVideoCleanup) { activeVideoCleanup(); activeVideoCleanup = null; }
  const dialog = document.querySelector('#modalOverlay .modal-dialog');
  dialog.classList.toggle('modal-wide', wide);
  document.getElementById('modalBadgeWrap').innerHTML = badge ? `<span class="badge badge-${tone}">${badge}</span>` : '';
  document.getElementById('modalTitle').textContent = title;
  const mb = document.getElementById('modalBody');
  mb.innerHTML = bodyHTML;
  mb.scrollTop = 0;
  document.getElementById('modalFooter').innerHTML = footerHTML;
  document.getElementById('modalOverlay').hidden = false;
  refreshIcons();
}

function closeModal() {
  if (activeVideoCleanup) { activeVideoCleanup(); activeVideoCleanup = null; }
  document.getElementById('modalOverlay').hidden = true;
}

function getLabStats() {
  const count = Object.keys(state.lab.installed).filter(k => state.lab.installed[k]).length;
  const watts = 45 + LAB_PARTS.filter(p => state.lab.installed[p.key]).reduce((s, p) => s + p.watts, 0);
  const score = Math.max(0, Math.min(40, Math.round((count / 6) * 35) + (state.lab.postPassed ? 5 : 0) - state.lab.mistakes * 2));
  return { count, watts, score };
}

// =====================================================================
// LOGIN SCREEN CONTROLLER
// =====================================================================
let pendingLoginRole = 'student';

function syncLoginFormUI() {
  document.querySelectorAll('.login-role-tab').forEach(b => {
    const act = b.dataset.loginRole === pendingLoginRole;
    b.classList.toggle('active', act);
    b.setAttribute('aria-selected', String(act));
  });
  const idInput = document.getElementById('loginUserId');
  const nameInput = document.getElementById('loginUserName');
  const roomGroup = document.getElementById('loginRoomGroup');
  const hint = document.getElementById('loginFlowHint');

  if (pendingLoginRole === 'student') {
    document.getElementById('loginIdLabel').textContent = 'รหัสนักเรียน';
    idInput.value = '6604101';
    nameInput.value = 'นายธนกฤต ใจดี';
    roomGroup.style.display = 'flex';
    document.getElementById('loginSubmitText').textContent = 'เข้าสู่ระบบในฐานะนักเรียน';
    hint.innerHTML = '<strong>ขั้นตอนการเรียนสำหรับผู้เรียน</strong>รับชมวีดิทัศน์แนะนำ (ห้ามข้าม) → ทำแบบทดสอบก่อนเรียน (Pre-test) → ดูวิดีโอ 3D ประจำบท (ห้ามข้าม) → ทำแบบทดสอบหลังเรียน (Post-test)';
  } else {
    document.getElementById('loginIdLabel').textContent = 'รหัสผู้สอน';
    idInput.value = 'T-001';
    nameInput.value = 'อ.สุภาพร วงศ์สวัสดิ์';
    roomGroup.style.display = 'none';
    document.getElementById('loginSubmitText').textContent = 'เข้าสู่ระบบในฐานะครูผู้สอน';
    hint.innerHTML = '<strong>สิทธิ์สำหรับผู้สอน</strong>เข้าสู่หน้า Dashboard ติดตามข้อมูลแบบเรียลไทม์ ตรวจสอบเวลาดูวิดีโอ และเปรียบเทียบคะแนน Pre-test / Post-test รายบุคคล';
  }
}

function showLoginScreen(defaultRole = 'student') {
  pendingLoginRole = defaultRole;
  syncLoginFormUI();
  document.getElementById('loginOverlay').hidden = false;
  refreshIcons();
}

// =====================================================================
// SIDEBAR & SHELL RENDERING
// =====================================================================
const NAV_CONFIG = {
  student: {
    sectionLabel: 'เมนูสำหรับผู้เรียน',
    items: [
      { id: 'lessons', icon: 'book-open', title: 'สื่อการสอน (4 บท)', sub: 'Pre-test → วิดีโอ 3D → Post-test' },
      { id: 'lab', icon: 'cpu', title: 'จำลองประกอบ PC', sub: 'ห้องปฏิบัติการเสมือนจริง' },
      { id: 'grades', icon: 'award', title: 'ตรวจสอบคะแนน', sub: 'เปรียบเทียบ Pre-test / Post-test' },
    ]
  },
  teacher: {
    sectionLabel: 'เมนูสำหรับผู้สอน',
    items: [
      { id: 'dashboard', icon: 'activity', title: 'แดชบอร์ดเรียลไทม์', sub: 'ติดตามการเรียนและ Pre/Post รายคน' },
      { id: 'assign', icon: 'file-plus', title: 'มอบหมายงาน', sub: 'สร้างและจัดการใบงานในชั้นเรียน' },
      { id: 'review', icon: 'users', title: 'ดูงานนักเรียน', sub: 'ตรวจใบงานและบันทึกคะแนน' },
      { id: 'curriculum', icon: 'video', title: 'คลังบทเรียน & วิดีโอ', sub: 'เปลี่ยนไฟล์วิดีโอแนะนำ + 4 บทเรียน' },
    ]
  }
};

function renderSidebar() {
  const cfg = NAV_CONFIG[state.role];
  document.getElementById('navSectionLabel').textContent = cfg.sectionLabel;

  const isStu = state.role === 'student';
  const profName = isStu
    ? (state.auth?.role === 'student' ? state.auth.name : 'นายธนกฤต ใจดี')
    : (state.auth?.role === 'teacher' ? state.auth.name : 'อ.สุภาพร วงศ์สวัสดิ์');
  const profRoom = state.auth?.role === 'student' ? state.auth.room : 'ม.4/1';

  document.getElementById('profileAvatar').textContent = isStu ? 'นร' : 'คร';
  document.getElementById('profileName').textContent = profName;
  document.getElementById('profileRoleText').textContent = isStu ? `นักเรียน • ชั้น ${profRoom}` : 'ครูผู้สอน • วิชาคอมพิวเตอร์';

  document.querySelectorAll('.role-tab').forEach(tab => {
    const isAct = tab.dataset.role === state.role;
    tab.classList.toggle('active', isAct);
    tab.setAttribute('aria-selected', String(isAct));
  });

  const navEl = document.getElementById('sidebarNav');
  navEl.innerHTML = cfg.items.map(item => `
    <button class="nav-item ${state.view === item.id ? 'active' : ''}" data-view="${item.id}">
      <span class="nav-icon-box"><i data-lucide="${item.icon}"></i></span>
      <span class="nav-item-text">
        <div class="nav-item-title">${item.title}</div>
        <div class="nav-item-sub">${item.sub}</div>
      </span>
    </button>
  `).join('');

  navEl.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      state.search = '';
      document.getElementById('globalSearch').value = '';
      closeMobileSidebar();
      renderAll();
    });
  });

  const widget = document.getElementById('sidebarWidget');
  if (isStu) {
    const prog = getCourseProgress();
    widget.innerHTML = `
      <div class="widget-row"><span>ความคืบหน้ารายวิชา</span><span class="widget-pct">${prog.pct}%</span></div>
      <div class="progress-track"><div class="progress-fill ${prog.pct === 100 ? 'success' : ''}" style="width:${prog.pct}%"></div></div>
      <div class="widget-note">${state.introVideo.completed ? `เรียนครบทั้ง 3 ขั้นตอนแล้ว ${prog.doneCount}/${prog.total} บท` : '🔒 กรุณาดูวิดีโอแนะนำให้จบก่อน'}</div>
    `;
  } else {
    const all = getAllMonitoredStudents();
    const introDone = all.filter(s => s.introDone).length;
    widget.innerHTML = `
      <div class="widget-row"><span>เข้าเรียน (ผ่านวิดีโอแนะนำ)</span><span class="widget-pct">${introDone}/${all.length} คน</span></div>
      <div class="progress-track"><div class="progress-fill success" style="width:${Math.round(introDone / all.length * 100)}%"></div></div>
      <div class="widget-note">ข้อมูลเชื่อมต่อผู้เรียนแบบเรียลไทม์</div>
    `;
  }

  const currentNav = cfg.items.find(i => i.id === state.view);
  document.getElementById('headerTitle').textContent = currentNav ? currentNav.title : '';
  document.getElementById('globalSearch').placeholder = isStu ? 'ค้นหาบทเรียน, อุปกรณ์...' : 'ค้นหานักเรียน หรือรหัส...';
}

function renderNotifications() {
  const unreadCount = state.notificationsRead ? 0 : state.notifications.filter(n => n.unread).length;
  document.getElementById('notifDot').style.display = unreadCount > 0 ? 'block' : 'none';
  document.getElementById('notifList').innerHTML = state.notifications.map(n => `
    <div class="notif-item ${!state.notificationsRead && n.unread ? 'unread' : ''}">
      <strong>${n.title}</strong>
      <span style="color:var(--text-muted);font-size:11.5px;">${n.desc}</span>
      <span class="notif-time">${n.time}</span>
    </div>
  `).join('');
}

// =====================================================================
// STUDENT VIEW 1: สื่อการสอน (Intro Video Gate + 4 Gated 3-Stage Lessons)
// =====================================================================
function renderStudentLessons() {
  const prog = getCourseProgress();
  const introDone = state.introVideo.completed;
  const introPct = introDone ? 100 : Math.min(99, Math.round((state.introVideo.maxWatched / state.introVideo.placeholderDuration) * 100));
  const nextLesson = state.lessons.find(l => l.published && !isLessonFullyDone(l)) || state.lessons[0];

  const q = state.search.trim().toLowerCase();
  const visible = state.lessons.filter(l => l.published);
  const filtered = visible.filter(l => {
    const pct = getLessonCompletionPct(l);
    if (state.lessonFilter === 'inprogress' && !(pct > 0 && pct < 100)) return false;
    if (state.lessonFilter === 'done' && pct !== 100) return false;
    if (state.lessonFilter === 'todo' && pct !== 0) return false;
    if (q && !(l.title.toLowerCase().includes(q) || l.desc.toLowerCase().includes(q) || l.num.toLowerCase().includes(q))) return false;
    return true;
  });

  const cAll = visible.length;
  const cProg = visible.filter(l => { const p = getLessonCompletionPct(l); return p > 0 && p < 100; }).length;
  const cDone = visible.filter(isLessonFullyDone).length;
  const cTodo = visible.filter(l => getLessonCompletionPct(l) === 0).length;

  return `
    <div class="workspace-inner">
      ${!introDone ? `
        <!-- STEP 2 MANDATORY INTRO VIDEO GATE -->
        <section class="intro-gate-card">
          <div class="intro-gate-left">
            <div><span class="badge badge-warning"><i data-lucide="lock"></i> ขั้นตอนบังคับก่อนเข้าสู่บทเรียน (Video Anti-Skip)</span></div>
            <h2 class="intro-gate-title">${state.introVideo.title}</h2>
            <p class="intro-gate-desc">${state.introVideo.desc} — <strong>หากดูไม่จบจะยังไม่สามารถเข้าสู่บทเรียนทั้ง 4 บทได้</strong> (ความยาวเป้าหมาย ${state.introVideo.targetLength} • ตัวอย่างทดสอบ ${state.introVideo.placeholderDuration} วินาที)</p>
            <div style="max-width:420px;display:flex;flex-direction:column;gap:5px;">
              <div class="widget-row" style="font-size:11.5px;"><span>ความคืบหน้าวิดีโอแนะนำ</span><span class="widget-pct">${introPct}%</span></div>
              <div class="progress-track"><div class="progress-fill" style="width:${introPct}%"></div></div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;">
            <button id="openIntroVideoBtn" class="btn btn-primary" style="padding:12px 20px;font-size:13.5px;">
              <i data-lucide="play-circle"></i>
              <span>รับชมวีดิทัศน์แนะนำ (ห้ามข้าม)</span>
            </button>
            <span style="font-size:11px;color:var(--text-muted);">ดูจบแล้วปลดล็อกทั้ง 4 บทเรียนทันที</span>
          </div>
        </section>
      ` : ''}

      <section class="hero-card">
        <div class="hero-left">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <span class="badge badge-accent"><i data-lucide="graduation-cap"></i> โฟลว์การเรียน: Pre-test → วิดีโอ 3D ห้ามข้าม → Post-test</span>
            ${introDone ? `<span class="badge badge-success"><i data-lucide="check-circle-2"></i> ผ่านวิดีโอแนะนำแล้ว</span>` : ''}
          </div>
          <h2 class="hero-title">สื่อการสอนประกอบคอมพิวเตอร์ (PC Hardware Assembly)</h2>
          <p class="hero-desc">เข้าเรียนครบ 4 บทเรียนตามลำดับ: ทำแบบทดสอบก่อนเรียนเพื่อปลดล็อกสื่อวีดิทัศน์อนิเมชั่น 3D (ความยาว 10–15 นาที · ห้ามกรอข้าม) จากนั้นทำแบบทดสอบหลังเรียนเพื่อบันทึกพัฒนาการอัตโนมัติ</p>
          <div class="hero-actions">
            ${introDone ? `
              <button class="btn btn-primary" data-open-lesson="${nextLesson.id}">
                <i data-lucide="play-circle"></i>
                <span>${isLessonFullyDone(nextLesson) ? 'ทบทวนบทเรียน' : `เข้าเรียน${nextLesson.num}: ${nextLesson.shortTitle}`}</span>
              </button>
              <button class="btn btn-secondary" id="rewatchIntroBtn"><i data-lucide="video"></i> ดูวิดีโอแนะนำซ้ำ</button>
            ` : `
              <button class="btn btn-primary" id="heroOpenIntroBtn"><i data-lucide="play-circle"></i> เริ่มดูวิดีโอแนะนำเพื่อปลดล็อกบทเรียน</button>
            `}
            <button class="btn btn-soft" data-goto-view="lab"><i data-lucide="cpu"></i> ห้องจำลองประกอบ PC</button>
            ${(introDone || prog.pct > 0) ? `<button class="btn btn-secondary btn-sm" id="resetAllProgressBtn"><i data-lucide="rotate-ccw"></i> รีเซ็ตการทดสอบ</button>` : ''}
          </div>
        </div>
        <div class="hero-stats">
          <div class="stat-box"><span class="stat-label">บทเรียนทั้งหมด</span><span class="stat-value">${cAll} บท</span></div>
          <div class="stat-box"><span class="stat-label">ผ่านครบ 3 ขั้น</span><span class="stat-value" style="color:var(--status-success);">${cDone} / ${cAll}</span></div>
          <div class="stat-box"><span class="stat-label">ความคืบหน้ารวม</span><span class="stat-value" style="color:var(--accent-text);">${prog.pct}%</span></div>
        </div>
      </section>

      <div class="toolbar-row">
        <div class="filter-chips">
          <button class="chip ${state.lessonFilter === 'all' ? 'active' : ''}" data-lfilter="all">ทั้งหมด (${cAll})</button>
          <button class="chip ${state.lessonFilter === 'inprogress' ? 'active' : ''}" data-lfilter="inprogress">กำลังเรียน (${cProg})</button>
          <button class="chip ${state.lessonFilter === 'done' ? 'active' : ''}" data-lfilter="done">ผ่านแล้ว (${cDone})</button>
          <button class="chip ${state.lessonFilter === 'todo' ? 'active' : ''}" data-lfilter="todo">ยังไม่เริ่ม (${cTodo})</button>
        </div>
        <span class="badge badge-${introDone ? 'accent' : 'warning'}">
          <i data-lucide="${introDone ? 'unlock' : 'lock'}"></i>
          ${introDone ? 'ปลดล็อกบทเรียนแล้ว • กดเข้าบทเรียนเพื่อเริ่มทำ Pre-test' : 'บทเรียนถูกล็อก — ต้องดูวีดิทัศน์แนะนำให้จบก่อน'}
        </span>
      </div>

      <section class="card-grid-4">
        ${filtered.map(l => {
          const pct = getLessonCompletionPct(l);
          const done = isLessonFullyDone(l);
          const locked = !introDone;
          const nextStepText = locked
            ? 'ดูวิดีโอแนะนำก่อน'
            : !l.preCompleted
              ? 'ขั้นที่ 1: ทำ Pre-test'
              : !l.videoCompleted
                ? `ขั้นที่ 2: ดูวิดีโอ 3D (${l.videoPct}%)`
                : !l.postCompleted
                  ? 'ขั้นที่ 3: ทำ Post-test'
                  : 'ผ่านครบทุกขั้นแล้ว';

          return `
            <article class="content-card ${locked ? 'locked-card' : pct > 0 && !done ? 'highlight' : ''}" data-open-lesson="${l.id}">
              <div class="card-top">
                <div class="card-meta-row">
                  <div class="card-icon ${done ? 'success' : locked ? 'warning' : ''}"><i data-lucide="${locked ? 'lock' : l.icon}"></i></div>
                  <span class="badge badge-neutral">${l.num}</span>
                </div>
                <h4 class="card-title">${l.title}</h4>
                <p class="card-desc">${l.desc}</p>
              </div>
              <div class="card-bottom">
                <div class="stage-pills-row">
                  <span class="stage-mini-pill ${l.preCompleted ? 'done' : !locked ? 'active' : ''}">
                    ${l.preCompleted ? `Pre ${l.preScore}/5` : '1. Pre'}
                  </span>
                  <span class="stage-mini-pill ${l.videoCompleted ? 'done' : l.preCompleted ? 'active' : ''}">
                    ${l.videoCompleted ? 'วิดีโอ ✓' : l.preCompleted ? `วิดีโอ ${l.videoPct}%` : '2. วิดีโอ'}
                  </span>
                  <span class="stage-mini-pill ${l.postCompleted ? 'done' : l.videoCompleted ? 'active' : ''}">
                    ${l.postCompleted ? `Post ${l.postScore}/5` : '3. Post'}
                  </span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill ${done ? 'success' : ''}" style="width:${pct}%"></div>
                </div>
                <div class="card-divider"></div>
                <div class="card-footer-row">
                  <span class="card-cta-text" style="color:${locked ? 'var(--text-muted)' : done ? 'var(--status-success)' : 'var(--accent-text)'};">${nextStepText}</span>
                  <span class="card-arrow"><i data-lucide="${locked ? 'lock' : done ? 'check' : 'arrow-up-right'}"></i></span>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </section>
    </div>
  `;
}

// =====================================================================
// STUDENT VIEW 2: ห้องจำลองประกอบ PC (Virtual Lab)
// =====================================================================
function renderStudentLab() {
  const stats = getLabStats();
  const selPart = LAB_PARTS.find(p => p.key === state.lab.selectedPart) || LAB_PARTS[0];
  const allInstalled = stats.count === 6;

  return `
    <div class="workspace-inner">
      <div class="lab-toolbar">
        <div class="lab-steps">
          ${LAB_PARTS.map(p => {
            const done = state.lab.installed[p.key];
            const active = state.lab.selectedPart === p.key && !done;
            return `<span class="badge badge-${done ? 'success' : active ? 'accent' : 'neutral'}">${p.order}. ${p.key.toUpperCase()}${done ? ' ✓' : ''}</span>`;
          }).join('')}
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <button id="toggleEsdBtn" class="badge ${state.lab.esdOn ? 'badge-success' : 'badge-danger'}" style="cursor:pointer;border:none;">
            <i data-lucide="shield-check"></i>
            <span>${state.lab.esdOn ? 'ESD Safety: สวมสายรัดข้อมือแล้ว' : 'คำเตือน: ยังไม่ได้สวมสายรัด ESD! (คลิกเพื่อสวม)'}</span>
          </button>
          <button id="resetLabBtn" class="btn btn-secondary btn-sm"><i data-lucide="rotate-ccw"></i> เริ่มใหม่</button>
        </div>
      </div>

      <div class="lab-grid">
        <section class="lab-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h3 class="section-title">คลังอุปกรณ์ฮาร์ดแวร์</h3>
            <span class="badge badge-neutral">${stats.count} / 6</span>
          </div>
          ${LAB_PARTS.map(p => {
            const done = state.lab.installed[p.key];
            const active = state.lab.selectedPart === p.key;
            return `
              <button class="part-item ${done ? 'installed' : active ? 'selected' : ''}" data-select-part="${p.key}">
                <div class="part-item-head">
                  <i data-lucide="${p.icon}" style="color:${done ? 'var(--status-success)' : active ? 'var(--accent-text)' : 'var(--text-muted)'}"></i>
                  <span>${p.name}</span>
                </div>
                <div class="part-item-spec">${p.spec}</div>
                <div><span class="badge badge-${done ? 'success' : active ? 'accent' : 'neutral'}">${done ? 'ติดตั้งแล้ว' : active ? 'กำลังเลือก' : 'รอติดตั้ง'}</span></div>
              </button>
            `;
          }).join('')}
        </section>

        <section class="lab-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div>
              <h3 class="section-title">พื้นที่จำลองเคสและเมนบอร์ด (ATX Mid-Tower)</h3>
              <div style="font-size:11.5px;color:var(--text-muted);">คลิกตำแหน่งสล็อตที่ไฮไลต์สีฟ้าเพื่อติดตั้งชิ้นส่วนที่เลือก</div>
            </div>
            <span class="badge badge-accent">Interactive 2D Blueprint</span>
          </div>

          <div class="pc-case-canvas">
            <div class="mobo-pcb">
              <div class="mobo-label">
                <span>ASUS B760M-PRO · ATX MOTHERBOARD</span>
                <span>LGA1700 • DDR5 • PCIe 4.0</span>
              </div>
              <div class="mobo-top-row">
                <div class="mobo-vrm">I/O<br/>VRM</div>
                <button class="lab-slot ${state.lab.installed.cpu && state.lab.installed.cooler ? 'installed' : (state.lab.selectedPart === 'cpu' || state.lab.selectedPart === 'cooler') ? 'target-glow' : ''}" data-install-slot="${state.lab.installed.cpu ? 'cooler' : 'cpu'}">
                  <div class="cpu-fan-ring"><i data-lucide="${state.lab.installed.cooler ? 'fan' : 'cpu'}" class="${state.lab.postPassed ? 'spin-slow' : ''}"></i></div>
                  <strong>${state.lab.installed.cooler ? '✓ i5-14400F + Air Cooler' : state.lab.installed.cpu ? '✓ i5-14400F (คลิกติด Cooler)' : 'CPU Socket LGA1700'}</strong>
                </button>
                <button class="lab-slot ${state.lab.installed.ram ? 'installed' : state.lab.selectedPart === 'ram' ? 'target-glow' : ''}" data-install-slot="ram">
                  <span style="font-size:10px;font-weight:600;">${state.lab.installed.ram ? '✓ RAM Dual-Channel' : 'คลิกวาง RAM (A2, B2)'}</span>
                  <div class="dimm-bars">
                    ${['A1','A2','B1','B2'].map(d => {
                      const isDual = d === 'A2' || d === 'B2';
                      const cls = isDual ? (state.lab.installed.ram ? 'dual-installed' : state.lab.selectedPart === 'ram' ? 'dual-target' : '') : '';
                      return `<span class="dimm-stick ${cls}">${d}</span>`;
                    }).join('')}
                  </div>
                </button>
              </div>
              <div class="mobo-mid-row">
                <div style="display:flex;flex-direction:column;gap:10px;">
                  <button class="lab-slot ${state.lab.installed.m2 ? 'installed' : state.lab.selectedPart === 'm2' ? 'target-glow' : ''}" data-install-slot="m2" style="padding:10px 14px;">
                    <span>${state.lab.installed.m2 ? '✓ NVMe M.2 SSD 1TB (PCIe 4.0) ติดตั้งแล้ว' : 'M.2_1 NVMe PCIe 4.0 Slot (คลิกติดตั้ง SSD)'}</span>
                  </button>
                  <button class="lab-slot ${state.lab.installed.gpu ? 'installed' : state.lab.selectedPart === 'gpu' ? 'target-glow' : ''}" data-install-slot="gpu" style="padding:14px;">
                    <strong>${state.lab.installed.gpu ? '✓ GeForce RTX 4060 8GB (PCIe 4.0 x16)' : 'PCIe 4.0 x16 Slot (คลิกติดตั้งการ์ดจอ GPU)'}</strong>
                  </button>
                </div>
                <div class="mobo-chipset">B760<br/>CHIPSET</div>
              </div>
              <div class="mobo-fp-strip">HD AUDIO &nbsp;•&nbsp; USB 3.2 HEADER &nbsp;•&nbsp; SYS_FAN &nbsp;•&nbsp; FRONT PANEL (PWR/RST)</div>
            </div>
            <button class="lab-slot psu-shroud ${state.lab.installed.psu ? 'installed' : state.lab.selectedPart === 'psu' ? 'target-glow' : ''}" data-install-slot="psu">
              <strong>${state.lab.installed.psu ? '✓ PSU 650W 80+ Gold พร้อมเดินสายไฟครบทุกเส้น' : 'ช่องติดตั้งแหล่งจ่ายไฟ (PSU Shroud · 650W ATX 3.0)'}</strong>
              <span style="font-size:10.5px;opacity:0.85;">${state.lab.installed.psu ? '24-Pin ATX • CPU 8-Pin • PCIe 8-Pin เชื่อมต่อสมบูรณ์' : 'ติดตั้งเป็นขั้นตอนสุดท้ายและเชื่อมสายไฟเลี้ยงเมนบอร์ด + การ์ดจอ'}</span>
            </button>
            ${state.lab.postPassed ? `<div class="post-banner"><div><strong>BIOS POST PASSED — เปิดเครื่องติดสมบูรณ์!</strong><div style="font-size:11px;opacity:0.9;">CPU 36°C • DDR5 32GB Dual-Channel • NVMe 1TB OK • RTX 4060 OK</div></div><span class="badge badge-success">พร้อมส่งงาน</span></div>` : ''}
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="font-size:12px;font-weight:600;color:${state.lab.mistakes === 0 ? 'var(--status-success)' : 'var(--status-warning)'};">
              ${state.lab.mistakes === 0 ? 'ความถูกต้อง: 100% (ไม่พบข้อผิดพลาด)' : `พบข้อผิดพลาด ${state.lab.mistakes} ครั้ง`}
            </span>
            <div style="display:flex;gap:8px;">
              ${allInstalled && !state.lab.postPassed
                ? `<button id="runPostBtn" class="btn btn-primary"><i data-lucide="power"></i> ทดสอบเปิดเครื่อง (POST Test)</button>`
                : !allInstalled
                  ? `<button id="quickInstallBtn" class="btn btn-primary"><i data-lucide="zap"></i> ติดตั้ง ${selPart.key.toUpperCase()} ลงช่องที่แนะนำ</button>`
                  : ''}
            </div>
          </div>
        </section>

        <div style="display:flex;flex-direction:column;gap:14px;">
          <section class="lab-panel" style="border-color:var(--accent-border);">
            <div><span class="badge badge-accent">ขั้นตอนที่ ${selPart.order} / 6</span></div>
            <h3 class="section-title">${allInstalled ? 'ติดตั้งอุปกรณ์ครบทั้งหมดแล้ว!' : `ติดตั้ง ${selPart.name}`}</h3>
            <p class="card-desc">${allInstalled ? 'คลิกทดสอบเปิดเครื่อง (POST Test) เพื่อบันทึกคะแนนปฏิบัติการ' : selPart.tip}</p>
            <div class="tip-callout"><strong>เคล็ดลับความปลอดภัย</strong>ตรวจสอบสวิตช์ PSU และสวมสายรัดข้อมือ ESD ก่อนจับแผงวงจรทุกครั้ง</div>
          </section>
          <section class="lab-panel">
            <h3 class="section-title">ตรวจความเข้ากันได้อัตโนมัติ</h3>
            <div class="compat-row"><span>CPU / Mainboard</span><span class="compat-ok">LGA1700 ตรงกัน</span></div>
            <div class="compat-row"><span>RAM / Mainboard</span><span class="compat-ok">DDR5 6000MHz</span></div>
            <div class="compat-row"><span>GPU / Case</span><span class="compat-ok">242 / 340mm</span></div>
            <div class="mini-stat-card" style="padding:10px 12px;">
              <div class="widget-row" style="font-size:11.5px;"><span style="color:var(--text-muted);">กำลังไฟโดยประมาณ</span><span>${stats.watts}W / 650W</span></div>
              <div class="progress-track"><div class="progress-fill success" style="width:${Math.min(100, Math.round(stats.watts / 650 * 100))}%"></div></div>
            </div>
          </section>
          <section class="lab-panel">
            <span class="stat-label">คะแนนปฏิบัติการจำลอง</span>
            <div style="display:flex;align-items:baseline;gap:8px;">
              <span class="stat-value" style="color:var(--accent-text);">${stats.score} / 40</span>
              <span style="font-size:12px;color:var(--text-muted);">คะแนน (${Math.round(stats.score / 40 * 100)}%)</span>
            </div>
            <button id="submitLabBtn" class="btn ${state.lab.postPassed ? 'btn-primary' : 'btn-soft'}" style="width:100%;"><i data-lucide="send"></i> ส่งผลปฏิบัติการ</button>
          </section>
        </div>
      </div>
    </div>
  `;
}

// =====================================================================
// STUDENT VIEW 3: ตรวจสอบคะแนน (Pre-test vs Post-test รายบทอัตโนมัติ)
// =====================================================================
function renderStudentGrades() {
  const me = summarizeStudent(getCurrentStudentLiveRecord());
  return `
    <div class="workspace-inner">
      <section class="hero-card">
        <div class="hero-left">
          <div><span class="badge badge-accent"><i data-lucide="award"></i> มุมมองผู้เรียน · ผลคะแนนและพัฒนาการ</span></div>
          <h2 class="hero-title">สรุปคะแนน Pre-test / Post-test และเวลาดูวิดีโอ</h2>
          <p class="hero-desc">ระบบบันทึกคะแนนก่อนเรียน ความคืบหน้าวิดีโอ 3D และคะแนนหลังเรียนของทั้ง 4 บทให้อัตโนมัติ พร้อมแสดงค่าพัฒนาการที่เพิ่มขึ้น</p>
        </div>
        <div class="hero-stats">
          <div class="stat-box"><span class="stat-label">Pre-test รวม</span><span class="stat-value">${me.preSum} / 20</span></div>
          <div class="stat-box"><span class="stat-label">Post-test รวม</span><span class="stat-value" style="color:var(--accent-text);">${me.postSum} / 20</span></div>
          <div class="stat-box"><span class="stat-label">พัฒนาการ (Δ)</span><span class="stat-value" style="color:var(--status-success);">${me.delta === null ? '—' : `${me.delta >= 0 ? '+' : ''}${me.delta} คะแนน`}</span></div>
        </div>
      </section>

      <section class="table-card">
        <div class="table-card-header">
          <h3 class="section-title">ตารางเปรียบเทียบคะแนนก่อนเรียน–หลังเรียน (4 บทเรียน)</h3>
          <button id="printGradeBtn" class="btn btn-secondary btn-sm"><i data-lucide="printer"></i> พิมพ์ใบสรุปคะแนน</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>บทเรียน</th>
                <th>Pre-test (5 คะแนน)</th>
                <th>การดูวิดีโอ 3D (ห้ามข้าม)</th>
                <th>Post-test (5 คะแนน)</th>
                <th>พัฒนาการ</th>
                <th>ดำเนินการ</th>
              </tr>
            </thead>
            <tbody>
              ${state.lessons.map(l => {
                const d = (l.preScore !== null && l.postScore !== null) ? l.postScore - l.preScore : null;
                return `
                  <tr>
                    <td><strong>${l.num}: ${l.shortTitle}</strong></td>
                    <td>${l.preScore !== null ? `<strong>${l.preScore} / 5</strong>` : '<span style="color:var(--text-muted);">ยังไม่ทำ</span>'}</td>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;min-width:130px;">
                        <div class="progress-track" style="flex:1;"><div class="progress-fill ${l.videoCompleted ? 'success' : ''}" style="width:${l.videoCompleted ? 100 : l.videoPct}%"></div></div>
                        <span style="font-size:11.5px;font-weight:600;">${l.videoCompleted ? '100%' : `${l.videoPct}%`}</span>
                      </div>
                    </td>
                    <td>${l.postScore !== null ? `<strong style="color:var(--accent-text);">${l.postScore} / 5</strong>` : '<span style="color:var(--text-muted);">ล็อกจนกว่าดูวิดีโอจบ</span>'}</td>
                    <td>${d === null ? '<span class="delta-pill flat">—</span>' : `<span class="delta-pill ${d > 0 ? 'up' : 'flat'}">${d >= 0 ? '+' : ''}${d} คะแนน</span>`}</td>
                    <td><button class="btn btn-soft btn-sm" data-open-lesson="${l.id}">${isLessonFullyDone(l) ? 'ดูผล / ทบทวน' : 'เข้าเรียนต่อ'}</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

// =====================================================================
// TEACHER VIEW 1 (DEFAULT): แดชบอร์ดติดตามผลแบบเรียลไทม์ (Pre/Post + Video %)
// =====================================================================
function renderTeacherDashboard() {
  const allStudents = getAllMonitoredStudents();
  const q = state.search.trim().toLowerCase();
  const filtered = allStudents.filter(s => {
    if (state.dashRoomFilter !== 'all' && s.room !== state.dashRoomFilter) return false;
    if (q && !(s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q))) return false;
    return true;
  });

  const introPassed = allStudents.filter(s => s.introDone).length;
  const summaries = allStudents.map(summarizeStudent);
  const avgVideoAll = Math.round(summaries.reduce((a, b) => a + b.avgVideo, 0) / summaries.length);

  // Average Pre & Post across lessons with scores
  const preStudents = summaries.filter(x => x.preCount > 0);
  const postStudents = summaries.filter(x => x.postCount > 0);
  const avgPre = preStudents.length ? (preStudents.reduce((a, b) => a + b.preSum, 0) / preStudents.length).toFixed(1) : '0.0';
  const avgPost = postStudents.length ? (postStudents.reduce((a, b) => a + b.postSum, 0) / postStudents.length).toFixed(1) : '0.0';
  const avgGain = (Number(avgPost) - Number(avgPre)).toFixed(1);

  return `
    <div class="workspace-inner">
      <section class="hero-card">
        <div class="hero-left">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span class="live-pill"><span class="live-dot"></span> อัปเดตข้อมูลแบบเรียลไทม์</span>
            <span class="badge badge-accent">มุมมองผู้สอน · Realtime Monitoring Dashboard</span>
          </div>
          <h2 class="hero-title">แดชบอร์ดติดตามการเรียน วิดีโอ และคะแนน Pre-test / Post-test</h2>
          <p class="hero-desc">ตรวจสอบสถานะการเข้าเรียน การผ่านวิดีโอแนะนำ ความคืบหน้าการดูวิดีโอ 3D ห้ามข้าม และเปรียบเทียบผลสัมฤทธิ์ก่อนเรียน–หลังเรียนของนักเรียนแต่ละคนได้ทันที</p>
        </div>
        <div class="hero-stats">
          <div class="stat-box"><span class="stat-label">ผ่านวิดีโอแนะนำ</span><span class="stat-value">${introPassed} / ${allStudents.length} คน</span></div>
          <div class="stat-box"><span class="stat-label">ดูวิดีโอเฉลี่ย</span><span class="stat-value" style="color:var(--accent-text);">${avgVideoAll}%</span></div>
          <div class="stat-box"><span class="stat-label">Pre → Post เฉลี่ย</span><span class="stat-value" style="color:var(--status-success);">${avgPre} → ${avgPost}</span></div>
        </div>
      </section>

      <!-- Per-Lesson Watch & Pre vs Post Analytics (4 Cards) -->
      <div class="section-header">
        <div class="section-title-group">
          <span class="section-bar"></span>
          <h3 class="section-title">เปรียบเทียบคะแนน Pre-test / Post-test และความคืบหน้าวิดีโอแยกตามบทเรียน</h3>
        </div>
        <span class="section-sub">พัฒนาการเฉลี่ยรวม ${Number(avgGain) >= 0 ? '+' : ''}${avgGain} คะแนน</span>
      </div>

      <section class="card-grid-4">
        ${state.lessons.map((l, idx) => {
          const vAvg = Math.round(allStudents.reduce((s, stu) => s + stu.lessonStats[idx].videoPct, 0) / allStudents.length);
          const preList = allStudents.map(s => s.lessonStats[idx].pre).filter(v => v !== null);
          const postList = allStudents.map(s => s.lessonStats[idx].post).filter(v => v !== null);
          const pPre = preList.length ? (preList.reduce((a, b) => a + b, 0) / preList.length) : 0;
          const pPost = postList.length ? (postList.reduce((a, b) => a + b, 0) / postList.length) : 0;
          return `
            <article class="panel-card" style="padding:16px;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="badge badge-neutral">${l.num}</span>
                <span class="badge badge-accent">ดูวิดีโอเฉลี่ย ${vAvg}%</span>
              </div>
              <h4 class="card-title" style="font-size:13px;">${l.shortTitle}</h4>
              <div class="dual-bar-wrap">
                <div class="dual-bar-row">
                  <span>Pre-test</span>
                  <div class="progress-track"><div class="progress-fill warning" style="width:${Math.round(pPre / 5 * 100)}%"></div></div>
                  <strong>${pPre.toFixed(1)}/5</strong>
                </div>
                <div class="dual-bar-row">
                  <span>Post-test</span>
                  <div class="progress-track"><div class="progress-fill success" style="width:${Math.round(pPost / 5 * 100)}%"></div></div>
                  <strong>${pPost.toFixed(1)}/5</strong>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </section>

      <!-- Classroom Filter + Export -->
      <div class="toolbar-row">
        <div class="filter-chips">
          ${[['all','ทุกห้องเรียน'],['ม.4/1','ม.4/1'],['ม.4/2','ม.4/2'],['ม.4/3','ม.4/3'],['ม.4/4','ม.4/4']].map(([val, lbl]) => `
            <button class="chip ${state.dashRoomFilter === val ? 'active' : ''}" data-dashroom="${val}">${lbl}</button>
          `).join('')}
        </div>
        <button id="exportRealtimeCsvBtn" class="btn btn-secondary btn-sm"><i data-lucide="download"></i> ส่งออกรายงาน Pre/Post & วิดีโอ (CSV)</button>
      </div>

      <!-- Realtime Student Monitoring Table -->
      <section class="table-card">
        <div class="table-card-header">
          <h3 class="section-title">ติดตามสถานะการเข้าเรียน วิดีโอ และคะแนน Pre/Post รายบุคคล (${filtered.length} คน)</h3>
          <span class="section-sub">แถวแรกซิงก์ข้อมูลสดจากฝั่งนักเรียนทันที</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>รหัส / ชื่อนักเรียน</th>
                <th>ห้อง</th>
                <th>วิดีโอแนะนำ</th>
                <th>ความคืบหน้าดูวิดีโอ</th>
                <th>Pre-test รวม</th>
                <th>Post-test รวม</th>
                <th>พัฒนาการ</th>
                <th>รายละเอียด</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(stu => {
                const sm = summarizeStudent(stu);
                return `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;">
                        <span class="status-dot" style="background:${stu.online ? 'var(--status-success)' : 'var(--border-color)'};"></span>
                        <div>
                          <strong>${stu.name}</strong>
                          <div style="font-size:11px;color:var(--text-muted);">${stu.id} • ${stu.lastActive}</div>
                        </div>
                      </div>
                    </td>
                    <td><span class="badge badge-neutral">${stu.room}</span></td>
                    <td><span class="badge badge-${stu.introDone ? 'success' : 'warning'}">${stu.introDone ? 'ดูจบแล้ว' : 'ยังไม่จบ'}</span></td>
                    <td>
                      <div style="display:flex;align-items:center;gap:8px;min-width:125px;">
                        <div class="progress-track" style="flex:1;"><div class="progress-fill ${sm.avgVideo === 100 ? 'success' : ''}" style="width:${sm.avgVideo}%"></div></div>
                        <strong style="font-size:11.5px;">${sm.avgVideo}%</strong>
                      </div>
                    </td>
                    <td><strong>${sm.preCount > 0 ? `${sm.preSum} / ${sm.preCount * 5}` : '—'}</strong></td>
                    <td><strong style="color:var(--accent-text);">${sm.postCount > 0 ? `${sm.postSum} / ${sm.postCount * 5}` : '—'}</strong></td>
                    <td>
                      ${sm.delta === null
                        ? '<span class="delta-pill flat">รอ Post-test</span>'
                        : `<span class="delta-pill ${sm.delta > 0 ? 'up' : 'flat'}">${sm.delta >= 0 ? '+' : ''}${sm.delta} คะแนน</span>`}
                    </td>
                    <td><button class="btn btn-soft btn-sm" data-inspect-student="${stu.id}">ดูรายบท</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

// =====================================================================
// TEACHER OTHER VIEWS (Assign, Review, Curriculum & Video Manager)
// =====================================================================
function renderTeacherAssign() {
  const q = state.search.trim().toLowerCase();
  const filtered = state.assignments.filter(a => {
    if (state.roomFilter !== 'all' && !a.rooms.includes(state.roomFilter)) return false;
    if (q && !(a.title.toLowerCase().includes(q) || a.tag.toLowerCase().includes(q))) return false;
    return true;
  });
  return `
    <div class="workspace-inner">
      <section class="hero-card">
        <div class="hero-left">
          <div><span class="badge badge-accent"><i data-lucide="file-plus"></i> มุมมองผู้สอน · มอบหมายงาน</span></div>
          <h2 class="hero-title">จัดการและมอบหมายงานประกอบคอมพิวเตอร์</h2>
          <p class="hero-desc">สร้างใบงาน กำหนดหัวข้อแบบฝึกหัด และตั้งค่ากำหนดส่งงานให้นักเรียนแต่ละห้องเรียน</p>
          <div class="hero-actions">
            <button id="openCreateAssignBtn" class="btn btn-primary"><i data-lucide="plus-circle"></i> มอบหมายใบงาน / แบบทดสอบใหม่</button>
            <button class="btn btn-secondary" data-goto-view="curriculum"><i data-lucide="video"></i> จัดการวิดีโอ 5 คลิป</button>
          </div>
        </div>
        <div class="hero-stats">
          <div class="stat-box"><span class="stat-label">งานที่เปิดรับ</span><span class="stat-value">${state.assignments.length} รายการ</span></div>
          <div class="stat-box"><span class="stat-label">ห้องเรียนที่สอน</span><span class="stat-value">4 ห้อง</span></div>
        </div>
      </section>
      <section class="card-grid-4">
        <article class="content-card create-card" id="createAssignCard">
          <div class="card-top">
            <div class="card-meta-row"><div class="card-icon solid"><i data-lucide="plus"></i></div><span class="badge badge-accent">สร้างใหม่</span></div>
            <h4 class="card-title">+ มอบหมายใบงาน / แบบทดสอบ</h4>
            <p class="card-desc">เพิ่มหัวข้องานใหม่ กำหนดห้องเรียน คะแนนเต็ม และวันครบกำหนดส่ง</p>
          </div>
          <div class="card-bottom"><div class="card-footer-row"><span class="card-cta-text">คลิกเพื่อสร้าง</span><span class="card-arrow"><i data-lucide="arrow-up-right"></i></span></div></div>
        </article>
        ${filtered.map(a => {
          const pct = Math.round((a.submitted / a.total) * 100);
          return `
            <article class="content-card" data-goto-view="review">
              <div class="card-top">
                <div class="card-meta-row"><div class="card-icon"><i data-lucide="${a.icon}"></i></div><span class="badge badge-neutral">${a.tag}</span></div>
                <h4 class="card-title">${a.title}</h4>
                <p class="card-desc">มอบหมายให้ ${a.rooms.join(', ')} • กำหนดส่ง ${a.due}</p>
              </div>
              <div class="card-bottom">
                <div class="card-progress-meta"><span>ส่งแล้ว ${a.submitted}/${a.total} คน</span><strong>${pct}%</strong></div>
                <div class="progress-track"><div class="progress-fill ${a.tone === 'success' ? 'success' : ''}" style="width:${pct}%"></div></div>
              </div>
            </article>
          `;
        }).join('')}
      </section>
    </div>
  `;
}

function renderTeacherReview() {
  const pendingCount = state.submissions.filter(s => s.status === 'pending').length;
  return `
    <div class="workspace-inner">
      <section class="hero-card">
        <div class="hero-left">
          <div><span class="badge badge-accent"><i data-lucide="users"></i> มุมมองผู้สอน · ตรวจงานนักเรียน</span></div>
          <h2 class="hero-title">ตรวจใบงานและบันทึกคะแนนนักเรียน</h2>
          <p class="hero-desc">ตรวจสอบใบงานจัดสเปกและผลปฏิบัติการจำลองพร้อมบันทึกคะแนนและข้อเสนอแนะ</p>
        </div>
        <div class="hero-stats">
          <div class="stat-box"><span class="stat-label">รอตรวจให้คะแนน</span><span class="stat-value" style="color:var(--status-warning);">${pendingCount} รายการ</span></div>
        </div>
      </section>
      <section class="table-card">
        <div class="table-card-header">
          <h3 class="section-title">คิวตรวจงานและบันทึกคะแนน (ห้อง ม.4/1)</h3>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>เลขที่</th><th>ชื่อ-สกุล</th><th>ชื่องาน</th><th>สถานะ</th><th>คะแนน</th><th>ดำเนินการ</th></tr></thead>
            <tbody>
              ${state.submissions.map(s => `
                <tr>
                  <td>${s.no}</td>
                  <td><strong>${s.name}</strong></td>
                  <td style="color:var(--text-muted);">${s.task}</td>
                  <td><span class="badge badge-${s.status === 'graded' ? 'success' : s.status === 'pending' ? 'warning' : 'danger'}">${s.status === 'graded' ? 'ตรวจแล้ว' : s.status === 'pending' ? 'รอตรวจ' : 'ยังไม่ส่ง'}</span></td>
                  <td><strong>${s.score !== null ? `${s.score}/${s.max}` : `—/${s.max}`}</strong></td>
                  <td>${s.status === 'missing' ? '<span style="color:var(--text-muted);font-size:12px;">รอส่งงาน</span>' : `<button class="btn ${s.status === 'pending' ? 'btn-primary' : 'btn-secondary'} btn-sm" data-grade-sub="${s.id}">${s.status === 'pending' ? 'ตรวจให้คะแนน' : 'แก้ไข'}</button>`}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

function renderTeacherCurriculum() {
  return `
    <div class="workspace-inner">
      <section class="hero-card">
        <div class="hero-left">
          <div><span class="badge badge-accent"><i data-lucide="video"></i> มุมมองผู้สอน · จัดการสื่อวีดิทัศน์ทั้งหมด (5 คลิป)</span></div>
          <h2 class="hero-title">คลังวิดีโอแนะนำและสื่อวีดิทัศน์อนิเมชั่น 3D ทั้ง 4 บท</h2>
          <p class="hero-desc">สามารถเปลี่ยนลิงก์หรือเลือกไฟล์ .mp4 จริงมาแทนที่วิดีโอตัวอย่างชั่วคราวได้ทุกคลิป ระบบ Anti-Skip จะล็อกการข้ามให้อัตโนมัติตามความยาวจริงของไฟล์วิดีโอ</p>
        </div>
        <div class="hero-stats">
          <div class="stat-box"><span class="stat-label">วิดีโอทั้งหมด</span><span class="stat-value">5 คลิป</span></div>
          <div class="stat-box"><span class="stat-label">โหมดล็อก</span><span class="stat-value" style="color:var(--status-warning);font-size:16px;">Anti-Skip</span></div>
        </div>
      </section>

      <section class="table-card">
        <div class="table-card-header">
          <h3 class="section-title">รายการวิดีโอแนะนำ + 4 บทเรียน (แก้ไขถาวรได้ที่ DEFAULT_VIDEO_URLS ใน app.js)</h3>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>รายการ</th><th>ชื่อสื่อวีดิทัศน์</th><th>ความยาวเป้าหมาย</th><th>แหล่งวิดีโอปัจจุบัน</th><th>จัดการ</th></tr></thead>
            <tbody>
              <tr>
                <td><span class="badge badge-warning">วิดีโอแนะนำ</span></td>
                <td><strong>${state.introVideo.title}</strong></td>
                <td>${state.introVideo.targetLength}</td>
                <td><span class="badge badge-${state.introVideo.videoUrl ? 'accent' : 'warning'}">${state.introVideo.videoUrl ? (state.introVideo.videoUrl.startsWith('blob:') ? 'ไฟล์ทดสอบจากเครื่อง' : state.introVideo.videoUrl) : 'ตัวอย่างชั่วคราว (10 วิ)'}</span></td>
                <td>
                  <div style="display:flex;gap:8px;">
                    <button class="btn btn-primary btn-sm" data-edit-video="intro"><i data-lucide="video"></i> เปลี่ยนวิดีโอ</button>
                    <button class="btn btn-secondary btn-sm" id="teacherPreviewIntroBtn">ดูตัวอย่าง</button>
                  </div>
                </td>
              </tr>
              ${state.lessons.map(l => `
                <tr>
                  <td><span class="badge badge-neutral">${l.num}</span></td>
                  <td><strong>${l.title}</strong></td>
                  <td>${l.targetLength}</td>
                  <td><span class="badge badge-${l.videoUrl ? 'accent' : 'warning'}">${l.videoUrl ? (l.videoUrl.startsWith('blob:') ? 'ไฟล์ทดสอบจากเครื่อง' : l.videoUrl) : 'ตัวอย่างชั่วคราว (15 วิ)'}</span></td>
                  <td>
                    <div style="display:flex;gap:8px;">
                      <button class="btn btn-primary btn-sm" data-edit-video="${l.id}"><i data-lucide="video"></i> เปลี่ยนวิดีโอ</button>
                      <button class="btn btn-secondary btn-sm" data-open-lesson="${l.id}">ดูตัวอย่าง</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

// =====================================================================
// ANTI-SKIP VIDEO PLAYER ENGINE (Used for BOTH Intro Video & 4 Lesson Videos)
// =====================================================================
function drawPlaceholderFrame(ctx, w, h, item, currentTime, duration, isPlaying) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#0B1224');
  grad.addColorStop(1, '#16213A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const cx = 140 + progress * (w - 280);
  const rad = ctx.createRadialGradient(cx, h * 0.5, 10, cx, h * 0.5, 220);
  rad.addColorStop(0, `${item.accentHex}3A`);
  rad.addColorStop(1, 'transparent');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  const slides = item.videoSlides;
  const slide = slides[Math.min(slides.length - 1, Math.floor(progress * slides.length))];

  const cardX = 56, cardY = 74, cardW = w - 112, cardH = h - 142;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
  ctx.strokeStyle = `${item.accentHex}88`;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(cardX, cardY, cardW, cardH, 18); ctx.fill(); ctx.stroke();

  ctx.fillStyle = `${item.accentHex}33`;
  ctx.beginPath(); ctx.roundRect(cardX + 26, cardY + 24, 210, 30, 99); ctx.fill();
  ctx.fillStyle = '#93C5FD';
  ctx.font = '600 14px Prompt, sans-serif';
  ctx.fillText(`${item.num} • ${slide.tag}`, cardX + 42, cardY + 44);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 26px Prompt, sans-serif';
  ctx.fillText(slide.head, cardX + 26, cardY + 102);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 17px Prompt, sans-serif';
  ctx.fillText(slide.sub, cardX + 26, cardY + 138);

  const barBaseY = cardY + cardH - 34;
  for (let i = 0; i < 18; i++) {
    const wave = isPlaying ? 10 + Math.abs(Math.sin(currentTime * 5 + i * 0.7)) * 26 : 8;
    ctx.fillStyle = i / 18 <= progress ? item.accentHex : 'rgba(148, 163, 184, 0.25)';
    ctx.beginPath(); ctx.roundRect(cardX + 26 + i * 16, barBaseY - wave, 9, wave, 4); ctx.fill();
  }

  const remain = Math.max(0, Math.ceil(duration - currentTime));
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 14px Prompt, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(remain > 0 ? `กำลังเล่น... เหลืออีก ${remain} วินาที` : 'รับชมวิดีโอจบสมบูรณ์แล้ว ✓', cardX + cardW - 26, barBaseY - 8);
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
  ctx.font = '400 12.5px Prompt, sans-serif';
  ctx.fillText(`สื่อตัวอย่างชั่วคราว (ความยาวเป้าหมาย ${item.targetLength}) — เปลี่ยนเป็นไฟล์วิดีโอ .mp4 จริงได้ภายหลัง`, 56, h - 24);
}

function buildVideoPlayerHTML(item, isCompleted, watchedPct) {
  const hasReal = Boolean(item.videoUrl);
  return `
    <div class="video-player-shell" id="lessonVideoShell">
      <div class="video-stage" id="videoStage">
        <div class="video-overlay-top">
          <span class="video-lock-pill ${isCompleted ? 'unlocked' : ''}" id="videoLockPill">
            <i data-lucide="${isCompleted ? 'unlock' : 'lock'}"></i>
            <span id="videoLockText">${isCompleted ? 'รับชมครบแล้ว — กรอทบทวนได้อิสระ' : 'Video Anti-Skip: ห้ามกรอข้าม ต้องดูจนจบ'}</span>
          </span>
          <span class="video-source-pill" id="videoSourcePill">
            ${hasReal ? 'ไฟล์วิดีโอจริง (.mp4)' : `ตัวอย่าง ${item.placeholderDuration} วิ (เป้าหมาย ${item.targetLength})`}
          </span>
        </div>

        ${hasReal
          ? `<video id="realLessonVideo" src="${item.videoUrl}" playsinline preload="metadata" disablePictureInPicture controlsList="nodownload noplaybackrate"></video>`
          : `<canvas id="placeholderVideoCanvas" width="800" height="450"></canvas>`}

        <button class="video-center-play" id="videoCenterPlay" aria-label="เล่นวิดีโอ">
          <span class="video-play-circle"><i data-lucide="play"></i></span>
        </button>

        <div class="video-warning-banner" id="videoSkipWarning" hidden>
          <i data-lucide="shield-alert"></i>
          <span id="videoSkipWarningText">ไม่สามารถกรอข้ามวิดีโอได้ กรุณารับชมต่อเนื่องจนจบ</span>
        </div>
      </div>

      <div class="video-controls">
        <div class="video-seek-wrap" id="videoSeekWrap" title="ย้อนกลับช่วงที่ดูแล้วได้ (ห้ามเลื่อนข้ามไปข้างหน้า)">
          <div class="video-seek-track">
            <div class="video-seek-watched" id="videoSeekWatched" style="width:${watchedPct}%"></div>
            <div class="video-seek-current" id="videoSeekCurrent" style="width:${watchedPct}%"></div>
          </div>
          <div class="video-seek-thumb" id="videoSeekThumb" style="left:${watchedPct}%"></div>
        </div>

        <div class="video-ctrl-row">
          <div class="video-ctrl-left">
            <button class="vbtn" id="vPlayPauseBtn"><i data-lucide="play"></i> <span>เล่นวิดีโอ</span></button>
            <button class="vbtn" id="vRewindBtn"><i data-lucide="rotate-ccw"></i> -5 วิ</button>
            <span class="video-time" id="vTimeText">00:00 / ${formatTime(item.placeholderDuration)}</span>
          </div>
          <div class="video-ctrl-right">
            <span class="video-speed-lock ${isCompleted ? 'unlocked' : ''}" id="vSpeedBadge">
              ${isCompleted ? '1.0x (ปลดล็อกแล้ว)' : '1.0x ล็อกความเร็ว'}
            </span>
            <button class="vbtn" id="vFullscreenBtn" title="เต็มหน้าจอ"><i data-lucide="maximize"></i></button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function attachAntiSkipController({ item, getCompleted, getMaxWatched, onProgress, onComplete }) {
  const shell = document.getElementById('lessonVideoShell');
  const stage = document.getElementById('videoStage');
  const centerPlay = document.getElementById('videoCenterPlay');
  const playBtn = document.getElementById('vPlayPauseBtn');
  const rewindBtn = document.getElementById('vRewindBtn');
  const fsBtn = document.getElementById('vFullscreenBtn');
  const seekWrap = document.getElementById('videoSeekWrap');
  const seekWatched = document.getElementById('videoSeekWatched');
  const seekCurrent = document.getElementById('videoSeekCurrent');
  const seekThumb = document.getElementById('videoSeekThumb');
  const timeText = document.getElementById('vTimeText');
  const warnEl = document.getElementById('videoSkipWarning');
  const warnText = document.getElementById('videoSkipWarningText');
  const lockPill = document.getElementById('videoLockPill');
  const lockText = document.getElementById('videoLockText');
  const speedBadge = document.getElementById('vSpeedBadge');

  let warnTimer = null;
  function flashSkipWarning(msg = 'ไม่สามารถกรอข้ามวิดีโอได้ กรุณารับชมต่อเนื่องจนจบ') {
    warnText.textContent = msg;
    warnEl.hidden = false;
    lockPill.classList.remove('shake');
    void lockPill.offsetWidth;
    lockPill.classList.add('shake');
    clearTimeout(warnTimer);
    warnTimer = setTimeout(() => { warnEl.hidden = true; }, 2600);
  }

  function updateUI(cur, dur, playing) {
    const safeDur = dur > 0 ? dur : item.placeholderDuration;
    const completed = getCompleted();
    const maxW = completed ? safeDur : getMaxWatched();
    const curPct = Math.min(100, Math.max(0, (cur / safeDur) * 100));
    const maxPct = Math.min(100, Math.max(0, (maxW / safeDur) * 100));

    seekCurrent.style.width = `${curPct}%`;
    seekWatched.style.width = `${maxPct}%`;
    seekThumb.style.left = `${curPct}%`;
    timeText.textContent = `${formatTime(cur)} / ${formatTime(safeDur)}`;
    centerPlay.classList.toggle('hidden', playing);
    playBtn.innerHTML = playing
      ? `<i data-lucide="pause"></i> <span>พักชั่วคราว</span>`
      : `<i data-lucide="play"></i> <span>${cur >= safeDur - 0.2 ? 'ดูซ้ำอีกครั้ง' : 'เล่นวิดีโอ'}</span>`;
    onProgress(maxW, safeDur, Math.min(99, Math.floor(maxPct)));
    refreshIcons();
  }

  function finishVideo(dur) {
    lockPill.classList.add('unlocked');
    lockText.textContent = 'รับชมครบแล้ว — กรอทบทวนได้อิสระ';
    speedBadge.classList.add('unlocked');
    speedBadge.textContent = '1.0x (ปลดล็อกแล้ว)';
    onComplete(dur);
    refreshIcons();
  }

  function onKeyDown(e) {
    if (!getCompleted() && (e.key === 'ArrowRight' || e.key === 'l' || e.key === 'L')) {
      e.preventDefault();
      flashSkipWarning('ปิดใช้งานปุ่มลัดกรอไปข้างหน้า กรุณารับชมต่อเนื่องจนจบ');
    }
  }
  document.addEventListener('keydown', onKeyDown);

  fsBtn.onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (shell.requestFullscreen) shell.requestFullscreen();
  };

  const realVideo = document.getElementById('realLessonVideo');
  if (realVideo) {
    let lastValid = getMaxWatched();
    let fellBack = false;

    realVideo.addEventListener('loadedmetadata', () => {
      const dur = realVideo.duration || item.placeholderDuration;
      if (!getCompleted() && getMaxWatched() > 0 && getMaxWatched() < dur - 1) {
        realVideo.currentTime = getMaxWatched();
        lastValid = getMaxWatched();
      }
      updateUI(realVideo.currentTime, dur, !realVideo.paused);
    });
    realVideo.addEventListener('error', () => {
      if (fellBack) return;
      fellBack = true;
      showToast('โหลดไฟล์วิดีโอไม่สำเร็จ สลับเป็นวิดีโอตัวอย่างชั่วคราวให้อัตโนมัติ');
      realVideo.remove();
      const cvs = document.createElement('canvas');
      cvs.id = 'placeholderVideoCanvas'; cvs.width = 800; cvs.height = 450;
      stage.insertBefore(cvs, centerPlay);
      startCanvasEngine(cvs);
    });
    realVideo.addEventListener('ratechange', () => {
      if (!getCompleted() && realVideo.playbackRate !== 1) {
        realVideo.playbackRate = 1;
        flashSkipWarning('ล็อกความเร็วไว้ที่ 1.0x จนกว่าจะดูจบ');
      }
    });
    realVideo.addEventListener('seeking', () => {
      if (!getCompleted() && realVideo.currentTime > getMaxWatched() + 0.6) {
        realVideo.currentTime = getMaxWatched();
        flashSkipWarning();
      }
    });
    realVideo.addEventListener('timeupdate', () => {
      const dur = realVideo.duration || item.placeholderDuration;
      if (!getCompleted()) {
        if (realVideo.currentTime > lastValid + 1.5 && realVideo.currentTime > getMaxWatched() + 0.8) {
          realVideo.currentTime = getMaxWatched();
          flashSkipWarning();
          return;
        }
        lastValid = Math.max(lastValid, realVideo.currentTime);
      }
      updateUI(realVideo.currentTime, dur, !realVideo.paused);
    });
    realVideo.addEventListener('ended', () => {
      const dur = realVideo.duration || item.placeholderDuration;
      if (getCompleted() || getMaxWatched() >= dur - 1.2) finishVideo(dur);
      updateUI(dur, dur, false);
    });

    const togglePlay = () => {
      if (realVideo.paused) realVideo.play().catch(() => {});
      else realVideo.pause();
      updateUI(realVideo.currentTime, realVideo.duration || item.placeholderDuration, !realVideo.paused);
    };
    playBtn.onclick = togglePlay;
    centerPlay.onclick = togglePlay;
    rewindBtn.onclick = () => {
      realVideo.currentTime = Math.max(0, realVideo.currentTime - 5);
      updateUI(realVideo.currentTime, realVideo.duration || item.placeholderDuration, !realVideo.paused);
    };
    seekWrap.onclick = (e) => {
      const r = seekWrap.getBoundingClientRect();
      const target = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (realVideo.duration || item.placeholderDuration);
      if (!getCompleted() && target > getMaxWatched() + 0.3) { flashSkipWarning(); return; }
      realVideo.currentTime = target;
      updateUI(target, realVideo.duration || item.placeholderDuration, !realVideo.paused);
    };

    activeVideoCleanup = () => {
      document.removeEventListener('keydown', onKeyDown);
      realVideo.pause();
      persistStudentData();
      renderSidebar();
      renderWorkspace();
    };
    return;
  }

  startCanvasEngine(document.getElementById('placeholderVideoCanvas'));

  function startCanvasEngine(cvs) {
    const ctx = cvs.getContext('2d');
    const duration = item.placeholderDuration;
    let currentTime = getCompleted() ? 0 : Math.min(getMaxWatched(), duration);
    let playing = false;
    let lastTs = null;
    let rafId = null;

    function renderFrame() {
      drawPlaceholderFrame(ctx, cvs.width, cvs.height, item, currentTime, duration, playing);
      updateUI(currentTime, duration, playing);
    }

    function tick(ts) {
      if (!playing) return;
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.2, (ts - lastTs) / 1000);
      lastTs = ts;
      currentTime = Math.min(duration, currentTime + dt);

      if (currentTime > getMaxWatched()) {
        onProgress(currentTime, duration, Math.min(99, Math.floor((currentTime / duration) * 100)));
      }

      if (currentTime >= duration) {
        playing = false; lastTs = null;
        finishVideo(duration);
        renderFrame();
        return;
      }
      renderFrame();
      rafId = requestAnimationFrame(tick);
    }

    function togglePlay() {
      if (playing) {
        playing = false; lastTs = null; cancelAnimationFrame(rafId);
        persistStudentData();
        renderFrame();
      } else {
        if (currentTime >= duration - 0.05) currentTime = 0;
        playing = true; lastTs = null;
        rafId = requestAnimationFrame(tick);
        renderFrame();
      }
    }

    playBtn.onclick = togglePlay;
    centerPlay.onclick = togglePlay;
    rewindBtn.onclick = () => { currentTime = Math.max(0, currentTime - 5); renderFrame(); };
    seekWrap.onclick = (e) => {
      const r = seekWrap.getBoundingClientRect();
      const target = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * duration;
      if (!getCompleted() && target > getMaxWatched() + 0.25) { flashSkipWarning(); return; }
      currentTime = target;
      renderFrame();
    };

    renderFrame();

    activeVideoCleanup = () => {
      playing = false; cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', onKeyDown);
      persistStudentData();
      renderSidebar();
      renderWorkspace();
    };
  }
}

// =====================================================================
// MODAL 1: MANDATORY INTRO VIDEO MODAL (STEP 2)
// =====================================================================
function openIntroVideoModal() {
  const iv = state.introVideo;
  const pct = iv.completed ? 100 : Math.min(99, Math.floor((iv.maxWatched / iv.placeholderDuration) * 100));

  openModal({
    wide: true,
    badge: 'ขั้นตอนบังคับก่อนเริ่มเรียน • Video Anti-Skip',
    tone: iv.completed ? 'success' : 'warning',
    title: iv.title,
    bodyHTML: `
      ${buildVideoPlayerHTML(iv, iv.completed, pct)}
      <div class="tip-callout">
        <strong>คำชี้แจงสำหรับผู้เรียน</strong>
        รับชมวีดิทัศน์แนะนำความสำคัญของการประกอบคอมพิวเตอร์ให้จบ (ห้ามกรอข้าม) เมื่อดูจบ 100% ระบบจะปลดล็อกบทเรียนทั้ง 4 บทโดยอัตโนมัติ
      </div>
    `,
    footerHTML: `
      <button class="btn btn-secondary" id="modalCancelBtn">ปิดหน้าต่าง</button>
      <button class="btn ${iv.completed ? 'btn-primary' : 'btn-secondary'}" id="introContinueBtn" ${iv.completed ? '' : 'disabled'}>
        <i data-lucide="${iv.completed ? 'unlock' : 'lock'}"></i>
        <span id="introContinueText">${iv.completed ? 'ปลดล็อกแล้ว • เข้าสู่บทเรียนทั้ง 4 บท →' : `รับชมวิดีโอแนะนำให้จบก่อน (${pct}%)`}</span>
      </button>
    `
  });

  document.getElementById('modalCancelBtn').onclick = closeModal;
  const contBtn = document.getElementById('introContinueBtn');
  contBtn.onclick = () => {
    if (!iv.completed) return;
    closeModal();
    renderAll();
  };

  attachAntiSkipController({
    item: iv,
    getCompleted: () => iv.completed,
    getMaxWatched: () => iv.maxWatched,
    onProgress: (maxW, dur, p) => {
      if (maxW > iv.maxWatched) iv.maxWatched = maxW;
      const txt = document.getElementById('introContinueText');
      if (txt && !iv.completed) {
        const rem = Math.max(1, Math.ceil(dur - iv.maxWatched));
        txt.textContent = `รับชมวิดีโอแนะนำให้จบก่อน (${p}% • เหลือ ${rem} วิ)`;
      }
    },
    onComplete: (dur) => {
      iv.completed = true;
      iv.maxWatched = dur;
      persistStudentData();
      contBtn.disabled = false;
      contBtn.classList.remove('btn-secondary');
      contBtn.classList.add('btn-primary');
      contBtn.innerHTML = `<i data-lucide="unlock"></i> <span>ปลดล็อกแล้ว • เข้าสู่บทเรียนทั้ง 4 บท →</span>`;
      showToast('ดูวีดิทัศน์แนะนำจบแล้ว! ปลดล็อกบทเรียนทั้ง 4 บทเรียบร้อย');
      renderSidebar();
      renderWorkspace();
    }
  });
}

// =====================================================================
// MODAL 2: 3-STAGE LESSON MODAL (Pre-test -> 3D Video Anti-Skip -> Post-test)
// =====================================================================
function openLessonModal(lessonId, requestedStage = null) {
  const l = state.lessons.find(x => x.id === Number(lessonId));
  if (!l) return;

  // Enforce Step 2 Intro Video Gate for Students!
  if (state.role === 'student' && !state.introVideo.completed) {
    showToast('กรุณารับชมวีดิทัศน์แนะนำให้จบก่อนเข้าสู่บทเรียนครับ');
    openIntroVideoModal();
    return;
  }

  // Decide active stage (enforce sequential unlocking for students)
  let stage = requestedStage;
  if (!stage) {
    if (!l.preCompleted) stage = 'pre';
    else if (!l.videoCompleted) stage = 'video';
    else stage = 'post';
  }
  if (state.role === 'student') {
    if (stage === 'video' && !l.preCompleted) stage = 'pre';
    if (stage === 'post' && !l.videoCompleted) stage = l.preCompleted ? 'video' : 'pre';
  }

  const nextLesson = state.lessons.find(x => x.id === l.id + 1 && x.published);
  const stepperHTML = `
    <div class="lesson-stepper">
      <button type="button" class="stepper-btn ${stage === 'pre' ? 'active' : l.preCompleted ? 'done' : ''}" data-stage="pre">
        <span class="stepper-num">${l.preCompleted ? '✓' : '1'}</span>
        <span class="stepper-meta">
          <div class="stepper-title">แบบทดสอบก่อนเรียน</div>
          <div class="stepper-sub">${l.preCompleted ? `ได้ ${l.preScore} / 5 คะแนน` : 'Pre-test (5 ข้อ)'}</div>
        </span>
      </button>
      <button type="button" class="stepper-btn ${stage === 'video' ? 'active' : l.videoCompleted ? 'done' : ''}" data-stage="video" ${state.role === 'student' && !l.preCompleted ? 'disabled' : ''}>
        <span class="stepper-num">${l.videoCompleted ? '✓' : '2'}</span>
        <span class="stepper-meta">
          <div class="stepper-title">วิดีโอ 3D (ห้ามข้าม)</div>
          <div class="stepper-sub">${l.videoCompleted ? 'ดูครบ 100% แล้ว' : l.preCompleted ? `ดูแล้ว ${l.videoPct}%` : '🔒 ทำ Pre-test ก่อน'}</div>
        </span>
      </button>
      <button type="button" class="stepper-btn ${stage === 'post' ? 'active' : l.postCompleted ? 'done' : ''}" data-stage="post" ${state.role === 'student' && !l.videoCompleted ? 'disabled' : ''}>
        <span class="stepper-num">${l.postCompleted ? '✓' : '3'}</span>
        <span class="stepper-meta">
          <div class="stepper-title">แบบทดสอบหลังเรียน</div>
          <div class="stepper-sub">${l.postCompleted ? `ได้ ${l.postScore} / 5 คะแนน` : l.videoCompleted ? 'Post-test (5 ข้อ)' : '🔒 ดูวิดีโอให้จบก่อน'}</div>
        </span>
      </button>
    </div>
  `;

  let stageBodyHTML = '';
  let footerHTML = `<button class="btn btn-secondary" id="modalCancelBtn">ปิดหน้าต่าง</button>`;

  // ---- STAGE 1: PRE-TEST ----
  if (stage === 'pre') {
    stageBodyHTML = l.preCompleted ? `
      <div class="score-compare-banner">
        <div>
          <strong>ทำแบบทดสอบก่อนเรียน (Pre-test) เรียบร้อยแล้ว!</strong>
          <div style="font-size:12px;color:var(--text-muted);">ระบบปลดล็อกสื่อวีดิทัศน์อนิเมชั่น 3D ประจำ${l.num} ให้แล้ว</div>
        </div>
        <div class="score-chip-big"><span>คะแนน Pre-test</span><strong style="color:var(--accent-text);">${l.preScore} / 5</strong></div>
      </div>
      <div class="mini-stat-card">
        <strong>หัวข้อที่จะได้เรียนรู้ในวิดีโออนิเมชั่น 3D</strong>
        <ol class="step-list">${l.steps.map(s => `<li>${s}</li>`).join('')}</ol>
      </div>
    ` : `
      <div class="tip-callout">
        <strong>ขั้นตอนที่ 1: แบบทดสอบก่อนเรียน (Pre-test • 5 ข้อ)</strong>
        ตอบคำถามให้ครบทั้ง 5 ข้อเพื่อวัดความรู้พื้นฐานก่อนเรียนและปลดล็อกสื่อวีดิทัศน์อนิเมชั่น 3D ประจำบท
      </div>
      <form id="lessonQuizForm" style="display:flex;flex-direction:column;gap:12px;">
        ${l.preQuiz.map((item, qi) => `
          <div class="mini-stat-card">
            <strong>${item.q}</strong>
            ${item.options.map((opt, oi) => `
              <label class="quiz-option"><input type="radio" name="q${qi}" value="${oi}" required /><span>${opt}</span></label>
            `).join('')}
          </div>
        `).join('')}
      </form>
    `;
    footerHTML += l.preCompleted
      ? `<button class="btn btn-primary" id="gotoVideoStageBtn"><i data-lucide="play-circle"></i> ไปรับชมวิดีโอ 3D ประจำบท →</button>`
      : `<button class="btn btn-primary" id="submitPreQuizBtn"><i data-lucide="check"></i> ส่ง Pre-test และปลดล็อกวิดีโอ</button>`;
  }

  // ---- STAGE 2: UNSKIPPABLE 3D VIDEO ----
  if (stage === 'video') {
    const vPct = l.videoCompleted ? 100 : l.videoPct;
    stageBodyHTML = `
      ${buildVideoPlayerHTML(l, l.videoCompleted, vPct)}
      <div class="mini-stat-card">
        <strong>สรุปเนื้อหาสำคัญของ${l.num}</strong>
        <ol class="step-list">${l.steps.map(s => `<li>${s}</li>`).join('')}</ol>
      </div>
      <div class="tip-callout"><strong>ข้อควรระวังจากครูผู้สอน</strong>${l.tip}</div>
    `;
    footerHTML += `
      <button class="btn ${l.videoCompleted ? 'btn-primary' : 'btn-secondary'}" id="gotoPostStageBtn" ${l.videoCompleted || state.role === 'teacher' ? '' : 'disabled'}>
        <i data-lucide="${l.videoCompleted ? 'file-check' : 'lock'}"></i>
        <span id="gotoPostStageText">${l.videoCompleted ? 'ดูวิดีโอจบแล้ว • ไปทำ Post-test →' : `รับชมวิดีโอให้จบก่อนจึงจะทำ Post-test ได้ (${vPct}%)`}</span>
      </button>
    `;
  }

  // ---- STAGE 3: POST-TEST & RESULT COMPARISON ----
  if (stage === 'post') {
    const delta = (l.preScore !== null && l.postScore !== null) ? l.postScore - l.preScore : 0;
    stageBodyHTML = l.postCompleted ? `
      <div class="score-compare-banner">
        <div>
          <strong>ผ่าน${l.num} ครบทั้ง 3 ขั้นตอนเรียบร้อยแล้ว!</strong>
          <div style="font-size:12px;color:var(--text-muted);">ระบบบันทึกคะแนนและอัปเดตไปยังแดชบอร์ดครูผู้สอนแบบเรียลไทม์แล้ว</div>
        </div>
        <div class="score-compare-nums">
          <div class="score-chip-big"><span>Pre-test</span><strong>${l.preScore ?? 0} / 5</strong></div>
          <div class="score-chip-big"><span>Post-test</span><strong style="color:var(--accent-text);">${l.postScore} / 5</strong></div>
          <div class="score-chip-big"><span>พัฒนาการ</span><strong style="color:var(--status-success);">${delta >= 0 ? '+' : ''}${delta}</strong></div>
        </div>
      </div>
      <div class="tip-callout"><strong>สรุปสำคัญก่อนไปบทถัดไป</strong>${l.tip}</div>
    ` : `
      <div class="tip-callout">
        <strong>ขั้นตอนที่ 3: แบบทดสอบหลังเรียน (Post-test • 5 ข้อ)</strong>
        ทดสอบความเข้าใจหลังรับชมวิดีโออนิเมชั่น 3D ครบ 100% ระบบจะคำนวณคะแนนและเปรียบเทียบกับคะแนน Pre-test ให้อัตโนมัติ
      </div>
      <form id="lessonQuizForm" style="display:flex;flex-direction:column;gap:12px;">
        ${l.postQuiz.map((item, qi) => `
          <div class="mini-stat-card">
            <strong>${item.q}</strong>
            ${item.options.map((opt, oi) => `
              <label class="quiz-option"><input type="radio" name="q${qi}" value="${oi}" required /><span>${opt}</span></label>
            `).join('')}
          </div>
        `).join('')}
      </form>
    `;
    footerHTML += l.postCompleted
      ? (nextLesson
          ? `<button class="btn btn-primary" id="gotoNextLessonBtn"><i data-lucide="arrow-right"></i> ไปเรียน${nextLesson.num} ต่อเลย →</button>`
          : `<button class="btn btn-primary" id="gotoGradesBtn"><i data-lucide="award"></i> ดูสรุปคะแนนรวมทั้ง 4 บท</button>`)
      : `<button class="btn btn-primary" id="submitPostQuizBtn"><i data-lucide="check-circle-2"></i> ส่ง Post-test และบันทึกผล</button>`;
  }

  openModal({
    wide: true,
    badge: `${l.num} • ขั้นตอนที่ ${stage === 'pre' ? '1/3 Pre-test' : stage === 'video' ? '2/3 วิดีโอ 3D (ห้ามข้าม)' : '3/3 Post-test'}`,
    tone: isLessonFullyDone(l) ? 'success' : 'accent',
    title: l.title,
    bodyHTML: `${stepperHTML}${stageBodyHTML}`,
    footerHTML
  });

  // Wire Stepper tabs
  document.querySelectorAll('.lesson-stepper .stepper-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      openLessonModal(l.id, btn.dataset.stage);
    });
  });

  document.getElementById('modalCancelBtn').onclick = closeModal;

  // Stage 1 handlers
  const subPre = document.getElementById('submitPreQuizBtn');
  if (subPre) {
    subPre.onclick = () => {
      const form = document.getElementById('lessonQuizForm');
      if (!form.reportValidity()) return;
      let score = 0;
      l.preQuiz.forEach((item, qi) => {
        const checked = form.querySelector(`input[name="q${qi}"]:checked`);
        if (checked && Number(checked.value) === item.ans) score++;
      });
      l.preScore = score;
      l.preCompleted = true;
      persistStudentData();
      renderSidebar();
      renderWorkspace();
      showToast(`บันทึก Pre-test ${l.num} (${score}/5 คะแนน) ปลดล็อกวิดีโอ 3D แล้ว!`);
      openLessonModal(l.id, 'video');
    };
  }
  const goVid = document.getElementById('gotoVideoStageBtn');
  if (goVid) goVid.onclick = () => openLessonModal(l.id, 'video');

  // Stage 2 Video Controller
  if (stage === 'video') {
    const goPost = document.getElementById('gotoPostStageBtn');
    if (goPost) {
      goPost.onclick = () => {
        if (!l.videoCompleted && state.role === 'student') return;
        openLessonModal(l.id, 'post');
      };
    }

    attachAntiSkipController({
      item: l,
      getCompleted: () => l.videoCompleted,
      getMaxWatched: () => l.videoMaxWatched,
      onProgress: (maxW, dur, p) => {
        if (maxW > l.videoMaxWatched) l.videoMaxWatched = maxW;
        if (p > l.videoPct && !l.videoCompleted) l.videoPct = p;
        const txt = document.getElementById('gotoPostStageText');
        if (txt && !l.videoCompleted) {
          const rem = Math.max(1, Math.ceil(dur - l.videoMaxWatched));
          txt.textContent = `รับชมวิดีโอให้จบก่อนจึงจะทำ Post-test ได้ (${l.videoPct}% • เหลือ ${rem} วิ)`;
        }
      },
      onComplete: (dur) => {
        l.videoCompleted = true;
        l.videoMaxWatched = dur;
        l.videoPct = 100;
        persistStudentData();
        if (goPost) {
          goPost.disabled = false;
          goPost.classList.remove('btn-secondary');
          goPost.classList.add('btn-primary');
          goPost.innerHTML = `<i data-lucide="file-check"></i> <span>ดูวิดีโอจบแล้ว • ไปทำ Post-test →</span>`;
        }
        // Also enable Step 3 pill in stepper immediately
        const step3Btn = document.querySelector('.stepper-btn[data-stage="post"]');
        if (step3Btn) step3Btn.disabled = false;
        showToast(`รับชมวิดีโอ${l.num} ครบ 100% แล้ว! ปลดล็อกแบบทดสอบหลังเรียน (Post-test)`);
        renderSidebar();
        renderWorkspace();
      }
    });
  }

  // Stage 3 Post-test handlers
  const subPost = document.getElementById('submitPostQuizBtn');
  if (subPost) {
    subPost.onclick = () => {
      const form = document.getElementById('lessonQuizForm');
      if (!form.reportValidity()) return;
      let score = 0;
      l.postQuiz.forEach((item, qi) => {
        const checked = form.querySelector(`input[name="q${qi}"]:checked`);
        if (checked && Number(checked.value) === item.ans) score++;
      });
      l.postScore = score;
      l.postCompleted = true;
      persistStudentData();
      renderSidebar();
      renderWorkspace();
      showToast(`บันทึก Post-test ${l.num} (${score}/5 คะแนน) และอัปเดตความคืบหน้าเรียบร้อย!`);
      openLessonModal(l.id, 'post');
    };
  }
  const goNext = document.getElementById('gotoNextLessonBtn');
  if (goNext && nextLesson) goNext.onclick = () => openLessonModal(nextLesson.id);
  const goGrades = document.getElementById('gotoGradesBtn');
  if (goGrades) goGrades.onclick = () => { closeModal(); state.view = 'grades'; renderAll(); };
}

// =====================================================================
// TEACHER MODALS (Student Detail Breakdown, Video Editor, Assign, Grade)
// =====================================================================
function openStudentDetailModal(stuId) {
  const stu = getAllMonitoredStudents().find(s => s.id === stuId);
  if (!stu) return;
  const sm = summarizeStudent(stu);

  openModal({
    wide: true,
    badge: `รหัส ${stu.id} • ชั้น ${stu.room}`,
    tone: stu.introDone ? 'success' : 'warning',
    title: `รายงานผลรายบทเรียน: ${stu.name}`,
    bodyHTML: `
      <div class="hero-stats" style="display:grid;grid-template-columns:repeat(4,1fr);">
        <div class="stat-box" style="min-width:0;"><span class="stat-label">วิดีโอแนะนำ</span><span class="stat-value" style="font-size:15px;">${stu.introDone ? 'ผ่านแล้ว' : 'ยังไม่จบ'}</span></div>
        <div class="stat-box" style="min-width:0;"><span class="stat-label">ดูวิดีโอเฉลี่ย</span><span class="stat-value" style="font-size:17px;color:var(--accent-text);">${sm.avgVideo}%</span></div>
        <div class="stat-box" style="min-width:0;"><span class="stat-label">Pre → Post</span><span class="stat-value" style="font-size:17px;">${sm.preSum} → ${sm.postSum}</span></div>
        <div class="stat-box" style="min-width:0;"><span class="stat-label">พัฒนาการ</span><span class="stat-value" style="font-size:17px;color:var(--status-success);">${sm.delta === null ? '—' : `${sm.delta >= 0 ? '+' : ''}${sm.delta}`}</span></div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>บทเรียน</th><th>Pre-test (5)</th><th>เวลาดูวิดีโอ 3D</th><th>Post-test (5)</th><th>ผลต่าง</th></tr></thead>
          <tbody>
            ${state.lessons.map((l, idx) => {
              const st = stu.lessonStats[idx];
              const d = (st.pre !== null && st.post !== null) ? st.post - st.pre : null;
              return `
                <tr>
                  <td><strong>${l.num}: ${l.shortTitle}</strong></td>
                  <td>${st.pre !== null ? `${st.pre} / 5` : '—'}</td>
                  <td><strong>${st.videoPct}%</strong></td>
                  <td style="color:var(--accent-text);font-weight:600;">${st.post !== null ? `${st.post} / 5` : '—'}</td>
                  <td>${d === null ? '—' : `<span class="delta-pill ${d > 0 ? 'up' : 'flat'}">${d >= 0 ? '+' : ''}${d}</span>`}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `,
    footerHTML: `<button class="btn btn-primary" id="modalCancelBtn">ปิดหน้าต่าง</button>`
  });
  document.getElementById('modalCancelBtn').onclick = closeModal;
}

function openEditVideoModal(targetId) {
  const isIntro = targetId === 'intro';
  const item = isIntro ? state.introVideo : state.lessons.find(x => x.id === Number(targetId));
  if (!item) return;

  openModal({
    badge: isIntro ? 'ตั้งค่าวิดีโอแนะนำ (บังคับ)' : `${item.num} • ตั้งค่าวิดีโอ 3D`,
    tone: 'accent',
    title: `เปลี่ยนไฟล์วิดีโอ: ${item.title}`,
    bodyHTML: `
      <form id="editVideoForm" style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-group">
          <label>ลิงก์หรือพาธไฟล์วิดีโอ (.mp4 / .webm)</label>
          <input class="form-control" name="videoUrl" value="${item.videoUrl && !item.videoUrl.startsWith('blob:') ? item.videoUrl : ''}" placeholder="เช่น videos/${isIntro ? 'intro' : `lesson-${item.id}`}.mp4" />
        </div>
        <div class="form-group">
          <label>หรือเลือกไฟล์ .mp4 จากเครื่องเพื่อทดสอบทันที</label>
          <input class="form-control" type="file" id="localVideoFileInput" accept="video/mp4,video/webm,video/*" />
        </div>
        <div class="tip-callout">
          <strong>การเปลี่ยนวิดีโอถาวร</strong>
          วางไฟล์ <code>.mp4</code> ในโฟลเดอร์ <code>videos/</code> แล้วกำหนดพาธที่ <code>DEFAULT_VIDEO_URLS</code> ด้านบนสุดของไฟล์ <code>app.js</code>
        </div>
      </form>
    `,
    footerHTML: `
      <button class="btn btn-secondary" id="resetToPlaceholderBtn">ใช้วิดีโอตัวอย่างชั่วคราว</button>
      <button class="btn btn-secondary" id="modalCancelBtn">ยกเลิก</button>
      <button class="btn btn-primary" id="saveVideoBtn"><i data-lucide="check"></i> บันทึกวิดีโอ</button>
    `
  });

  let pickedBlobUrl = null;
  document.getElementById('localVideoFileInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) {
      pickedBlobUrl = URL.createObjectURL(file);
      showToast(`เลือกไฟล์ "${file.name}" พร้อมทดสอบแล้ว`);
    }
  });
  document.getElementById('modalCancelBtn').onclick = closeModal;
  document.getElementById('resetToPlaceholderBtn').onclick = () => {
    item.videoUrl = '';
    persistVideos();
    closeModal();
    renderAll();
    showToast('สลับกลับเป็นวิดีโอตัวอย่างชั่วคราวแล้ว');
  };
  document.getElementById('saveVideoBtn').onclick = () => {
    const val = document.querySelector('#editVideoForm input[name="videoUrl"]').value.trim();
    item.videoUrl = pickedBlobUrl || val;
    if (isIntro) { item.maxWatched = 0; item.completed = false; }
    else { item.videoMaxWatched = 0; item.videoPct = 0; item.videoCompleted = false; }
    persistVideos();
    persistStudentData();
    closeModal();
    renderAll();
    showToast('อัปเดตวิดีโอเรียบร้อยแล้ว');
  };
}

function openCreateAssignmentModal() {
  openModal({
    badge: 'มอบหมายงานใหม่', tone: 'accent', title: 'สร้างใบงาน / แบบทดสอบให้นักเรียน',
    bodyHTML: `
      <form id="createAssignForm" style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-group"><label>ชื่อใบงานหรือแบบทดสอบ</label><input class="form-control" name="title" placeholder="เช่น ใบงานวิเคราะห์อาการจอฟ้า BSOD" required /></div>
        <div class="form-row-2">
          <div class="form-group"><label>ประเภทงาน</label><select class="form-control" name="type"><option value="ใบงาน">ใบงาน</option><option value="แบบทดสอบ">แบบทดสอบ</option></select></div>
          <div class="form-group"><label>กำหนดส่ง</label><input class="form-control" name="due" value="30 ธ.ค." required /></div>
        </div>
      </form>
    `,
    footerHTML: `<button class="btn btn-secondary" id="modalCancelBtn">ยกเลิก</button><button class="btn btn-primary" id="saveAssignBtn">บันทึก</button>`
  });
  document.getElementById('modalCancelBtn').onclick = closeModal;
  document.getElementById('saveAssignBtn').onclick = () => {
    const f = document.getElementById('createAssignForm');
    if (!f.reportValidity()) return;
    const fd = new FormData(f);
    state.assignments.unshift({ id: 'a' + Date.now(), tag: fd.get('type'), icon: 'layers', title: fd.get('title'), rooms: ['ม.4/1','ม.4/2','ม.4/3','ม.4/4'], due: fd.get('due'), submitted: 0, total: 160, status: 'กำลังเปิดรับงาน', tone: 'accent', maxScore: 20 });
    closeModal(); renderAll(); showToast('มอบหมายงานใหม่เรียบร้อยแล้ว');
  };
}

function openQuickGradeModal(subId) {
  const s = state.submissions.find(x => x.id === subId);
  if (!s) return;
  openModal({
    badge: `เลขที่ ${s.no} • ${s.room}`, tone: 'accent', title: `ตรวจให้คะแนน: ${s.name}`,
    bodyHTML: `
      <div class="mini-stat-card"><strong>${s.task}</strong><div style="font-size:12.5px;">${s.summary}</div></div>
      <form id="gradeSubForm" style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-group"><label>คะแนนที่ได้ (เต็ม ${s.max})</label><input class="form-control" type="number" name="score" min="0" max="${s.max}" value="${s.score ?? Math.round(s.max * 0.9)}" required /></div>
        <div class="form-group"><label>ข้อเสนอแนะ</label><textarea class="form-control" name="note" rows="3">${s.note || 'ทำได้ดีมาก'}</textarea></div>
      </form>
    `,
    footerHTML: `<button class="btn btn-secondary" id="modalCancelBtn">ยกเลิก</button><button class="btn btn-primary" id="saveGradeBtn">บันทึกคะแนน</button>`
  });
  document.getElementById('modalCancelBtn').onclick = closeModal;
  document.getElementById('saveGradeBtn').onclick = () => {
    const f = document.getElementById('gradeSubForm');
    if (!f.reportValidity()) return;
    const fd = new FormData(f);
    s.score = Number(fd.get('score')); s.note = fd.get('note'); s.status = 'graded';
    closeModal(); renderAll(); showToast(`บันทึกคะแนนของ ${s.name} เรียบร้อยแล้ว`);
  };
}

function exportRealtimeDashboardCsv() {
  const header = ['รหัส', 'ชื่อ-สกุล', 'ห้อง', 'วิดีโอแนะนำ', 'ความคืบหน้าวิดีโอ(%)', 'Pre-test รวม', 'Post-test รวม', 'พัฒนาการ'];
  const rows = getAllMonitoredStudents().map(stu => {
    const sm = summarizeStudent(stu);
    return [stu.id, stu.rawName || stu.name, stu.room, stu.introDone ? 'ผ่านแล้ว' : 'ยังไม่จบ', `${sm.avgVideo}%`, sm.preSum, sm.postSum, sm.delta ?? ''];
  });
  const csv = '\uFEFF' + [header, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'PC-Assembly-Lab-Realtime-Report.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('ส่งออกรายงาน Pre/Post และความคืบหน้าวิดีโอ (CSV) แล้ว');
}

// =====================================================================
// VIRTUAL LAB LOGIC
// =====================================================================
function tryInstallPart(slotKey) {
  if (!state.lab.esdOn) { state.lab.mistakes++; showToast('กรุณาสวมสายรัดป้องกันไฟฟ้าสถิต (ESD) ก่อนจับอุปกรณ์'); renderWorkspace(); return; }
  const part = LAB_PARTS.find(p => p.key === slotKey);
  if (!part || state.lab.installed[slotKey]) return;
  if (part.requires && part.requires.some(req => !state.lab.installed[req])) {
    state.lab.mistakes++;
    const mp = LAB_PARTS.find(p => p.key === part.requires.find(req => !state.lab.installed[req]));
    showToast(`กรุณาติดตั้ง ${mp.name} ก่อนติดตั้ง ${part.name}`);
    renderWorkspace(); return;
  }
  state.lab.installed[slotKey] = true;
  const next = LAB_PARTS.find(p => !state.lab.installed[p.key]);
  if (next) state.lab.selectedPart = next.key;
  showToast(`ติดตั้ง ${part.name} สำเร็จ!`);
  renderAll();
}

// =====================================================================
// MAIN WORKSPACE RENDER & EVENT BINDING
// =====================================================================
function renderWorkspace() {
  const ws = document.getElementById('mainWorkspace');
  if (state.role === 'student') {
    if (state.view === 'lessons') ws.innerHTML = renderStudentLessons();
    else if (state.view === 'lab') ws.innerHTML = renderStudentLab();
    else ws.innerHTML = renderStudentGrades();
  } else {
    if (state.view === 'dashboard') ws.innerHTML = renderTeacherDashboard();
    else if (state.view === 'assign') ws.innerHTML = renderTeacherAssign();
    else if (state.view === 'review') ws.innerHTML = renderTeacherReview();
    else ws.innerHTML = renderTeacherCurriculum();
  }
  refreshIcons();
  bindWorkspaceEvents();
}

function bindWorkspaceEvents() {
  const ws = document.getElementById('mainWorkspace');
  ws.querySelectorAll('[data-goto-view]').forEach(el => el.addEventListener('click', () => { state.view = el.dataset.gotoView; renderAll(); }));
  ws.querySelectorAll('[data-lfilter]').forEach(b => b.addEventListener('click', () => { state.lessonFilter = b.dataset.lfilter; renderWorkspace(); }));
  ws.querySelectorAll('[data-open-lesson]').forEach(el => el.addEventListener('click', () => openLessonModal(el.dataset.openLesson)));

  ['openIntroVideoBtn', 'heroOpenIntroBtn', 'rewatchIntroBtn', 'teacherPreviewIntroBtn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.onclick = openIntroVideoModal;
  });

  const resetAll = document.getElementById('resetAllProgressBtn');
  if (resetAll) {
    resetAll.onclick = () => {
      state.introVideo.maxWatched = 0; state.introVideo.completed = false;
      state.lessons.forEach(l => {
        l.preScore = null; l.preCompleted = false;
        l.videoMaxWatched = 0; l.videoPct = 0; l.videoCompleted = false;
        l.postScore = null; l.postCompleted = false;
      });
      persistStudentData();
      renderAll();
      showToast('รีเซ็ตสถานะการเรียนทั้งหมดเป็น 0% แล้ว (พร้อมเริ่มตั้งแต่ดูวิดีโอแนะนำ)');
    };
  }

  // Virtual Lab bindings
  ws.querySelectorAll('[data-select-part]').forEach(b => b.addEventListener('click', () => { state.lab.selectedPart = b.dataset.selectPart; renderWorkspace(); }));
  ws.querySelectorAll('[data-install-slot]').forEach(b => b.addEventListener('click', () => { state.lab.selectedPart = b.dataset.installSlot; tryInstallPart(b.dataset.installSlot); }));
  const tEsd = document.getElementById('toggleEsdBtn');
  if (tEsd) tEsd.onclick = () => { state.lab.esdOn = !state.lab.esdOn; renderWorkspace(); };
  const qIns = document.getElementById('quickInstallBtn');
  if (qIns) qIns.onclick = () => tryInstallPart(state.lab.selectedPart);
  const rPost = document.getElementById('runPostBtn');
  if (rPost) rPost.onclick = () => { state.lab.postPassed = true; showToast('POST Test ผ่านสมบูรณ์!'); renderWorkspace(); };
  const rLab = document.getElementById('resetLabBtn');
  if (rLab) rLab.onclick = () => { state.lab = { esdOn: true, selectedPart: 'cpu', installed: { cpu: false, cooler: false, ram: false, m2: false, gpu: false, psu: false }, postPassed: false, mistakes: 0, submitted: false, savedScore: 0 }; renderAll(); };
  const sLab = document.getElementById('submitLabBtn');
  if (sLab) sLab.onclick = () => { state.lab.savedScore = getLabStats().score; state.lab.submitted = true; showToast(`บันทึกคะแนนปฏิบัติการ ${state.lab.savedScore}/40 แล้ว`); renderWorkspace(); };

  const pBtn = document.getElementById('printGradeBtn');
  if (pBtn) pBtn.onclick = () => window.print();

  // Teacher Dashboard & Tools
  ws.querySelectorAll('[data-dashroom]').forEach(b => b.addEventListener('click', () => { state.dashRoomFilter = b.dataset.dashroom; renderWorkspace(); }));
  ws.querySelectorAll('[data-inspect-student]').forEach(b => b.addEventListener('click', () => openStudentDetailModal(b.dataset.inspectStudent)));
  const expRt = document.getElementById('exportRealtimeCsvBtn');
  if (expRt) expRt.onclick = exportRealtimeDashboardCsv;

  const oc1 = document.getElementById('openCreateAssignBtn');
  const oc2 = document.getElementById('createAssignCard');
  if (oc1) oc1.onclick = openCreateAssignmentModal;
  if (oc2) oc2.onclick = openCreateAssignmentModal;

  ws.querySelectorAll('[data-grade-sub]').forEach(b => b.addEventListener('click', () => openQuickGradeModal(b.dataset.gradeSub)));
  ws.querySelectorAll('[data-edit-video]').forEach(b => b.addEventListener('click', () => openEditVideoModal(b.dataset.editVideo)));
}

function renderAll() {
  applyTheme();
  renderSidebar();
  renderNotifications();
  renderWorkspace();
}

// =====================================================================
// GLOBAL SHELL LISTENERS & BOOTSTRAP
// =====================================================================
function closeMobileSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('open');
}

function toggleThemePopover(anchorEl, alignBottomLeft = false) {
  const pop = document.getElementById('themePopover');
  document.getElementById('notifPopover').hidden = true;
  if (!pop.hidden) { pop.hidden = true; return; }
  pop.hidden = false;
  if (alignBottomLeft) {
    pop.style.top = 'auto'; pop.style.right = 'auto'; pop.style.left = '14px'; pop.style.bottom = '84px';
  } else {
    const r = anchorEl.getBoundingClientRect();
    pop.style.bottom = 'auto'; pop.style.left = 'auto'; pop.style.top = `${r.bottom + 8}px`; pop.style.right = `${Math.max(16, window.innerWidth - r.right)}px`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Login Screen Listeners
  document.querySelectorAll('.login-role-tab').forEach(b => {
    b.addEventListener('click', () => { pendingLoginRole = b.dataset.loginRole; syncLoginFormUI(); });
  });

  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('loginUserId').value.trim();
    const name = document.getElementById('loginUserName').value.trim();
    const room = document.getElementById('loginUserRoom').value;
    state.auth = { role: pendingLoginRole, id, name, room };
    state.role = pendingLoginRole;
    state.view = pendingLoginRole === 'teacher' ? 'dashboard' : 'lessons';
    localStorage.setItem(STORAGE_KEYS.auth, JSON.stringify(state.auth));
    document.getElementById('loginOverlay').hidden = true;
    renderAll();
    showToast(`ยินดีต้อนรับ ${name} (${pendingLoginRole === 'teacher' ? 'ผู้สอน' : 'ผู้เรียน'})`);
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    state.auth = null;
    localStorage.removeItem(STORAGE_KEYS.auth);
    showLoginScreen(state.role);
  });

  // Sidebar Quick Role Switcher (keeps Live Sync for quick presentation!)
  document.querySelectorAll('.role-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const nextRole = tab.dataset.role;
      if (nextRole === state.role) return;
      state.role = nextRole;
      state.view = nextRole === 'teacher' ? 'dashboard' : 'lessons';
      state.search = '';
      document.getElementById('globalSearch').value = '';
      renderAll();
      showToast(`สลับเป็นมุมมอง${nextRole === 'teacher' ? 'ผู้สอน (Realtime Dashboard)' : 'ผู้เรียน'}แล้ว`);
    });
  });

  document.getElementById('topThemeBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleThemePopover(e.currentTarget, false); });
  document.getElementById('sidebarThemeBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleThemePopover(e.currentTarget, true); });
  document.getElementById('closeThemePopover').addEventListener('click', () => { document.getElementById('themePopover').hidden = true; });
  document.querySelectorAll('.surface-swatch').forEach(b => b.addEventListener('click', () => { state.surface = b.dataset.surface; applyTheme(); }));
  document.querySelectorAll('.accent-chip').forEach(b => b.addEventListener('click', () => { state.accent = b.dataset.accent; applyTheme(); }));

  document.getElementById('notifBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('themePopover').hidden = true;
    const np = document.getElementById('notifPopover');
    np.hidden = !np.hidden;
  });
  document.getElementById('markAllReadBtn').addEventListener('click', () => { state.notificationsRead = true; renderNotifications(); });

  document.addEventListener('click', (e) => {
    const tp = document.getElementById('themePopover');
    const np = document.getElementById('notifPopover');
    if (!tp.hidden && !tp.contains(e.target)) tp.hidden = true;
    if (!np.hidden && !np.contains(e.target)) np.hidden = true;
  });

  document.getElementById('globalSearch').addEventListener('input', (e) => { state.search = e.target.value; renderWorkspace(); });
  document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', (e) => { if (e.target.id === 'modalOverlay') closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); document.getElementById('themePopover').hidden = true; document.getElementById('notifPopover').hidden = true; } });
  document.getElementById('openSidebarBtn').addEventListener('click', () => { document.getElementById('sidebar').classList.add('open'); document.getElementById('sidebarOverlay').classList.add('open'); });
  document.getElementById('closeSidebarBtn').addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebarOverlay').addEventListener('click', closeMobileSidebar);

  renderAll();
  if (!state.auth) {
    showLoginScreen('student');
  }
});
