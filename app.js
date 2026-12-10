/* =====================================================================
   PC Assembly Lab — Interactive Web Application
   Student & Teacher Views · Virtual PC Assembly Lab · 5×4 Eye-Care Themes
   ===================================================================== */

const state = {
  role: 'student', // 'student' | 'teacher'
  view: 'lessons', // student: 'lessons' | 'lab' | 'grades' ; teacher: 'assign' | 'review' | 'curriculum'
  surface: localStorage.getItem('pcal_surface') || 'cloud',
  accent: localStorage.getItem('pcal_accent') || 'blue',
  search: '',
  lessonFilter: 'all',
  roomFilter: 'all',
  reviewFilter: 'all',
  notificationsRead: false,

  // Student Lessons (Full 8-lesson curriculum)
  lessons: [
    {
      id: 1, num: 'บทที่ 01', icon: 'cpu',
      title: 'โครงสร้างและอุปกรณ์หลัก PC',
      desc: 'ทำความรู้จัก CPU, Mainboard, RAM, Storage, GPU และ PSU พร้อมหน้าที่การทำงานร่วมกัน',
      time: '15 นาที', pct: 100, published: true,
      steps: [
        'CPU (หน่วยประมวลผลกลาง) ทำหน้าที่คำนวณและสั่งงานเปรียบเสมือนสมองของเครื่อง',
        'Mainboard (เมนบอร์ด) คือแผงวงจรหลักที่เชื่อมทุกชิ้นส่วนเข้าด้วยกันผ่าน Bus และ Socket',
        'RAM (หน่วยความจำหลัก) เก็บข้อมูลชั่วคราวขณะโปรแกรมกำลังทำงาน ยิ่งเร็วเครื่องยิ่งตอบสนองไว',
        'PSU (แหล่งจ่ายไฟ) แปลงไฟฟ้ากระแสสลับ (AC) เป็นกระแสตรง (DC) จ่ายเลี้ยงทุกอุปกรณ์อย่างเสถียร'
      ],
      tip: 'ก่อนเลือกซื้ออุปกรณ์ทุกครั้ง ควรตรวจสอบ Socket ของ CPU ให้ตรงกับเมนบอร์ด เช่น LGA1700 หรือ AM5'
    },
    {
      id: 2, num: 'บทที่ 02', icon: 'fan',
      title: 'การติดตั้ง CPU และซิงก์ระบายความร้อน',
      desc: 'ขั้นตอนการวางชิปประมวลผลให้ตรงสัญลักษณ์สามเหลี่ยมและการทาซิลิโคนอย่างถูกวิธี',
      time: '20 นาที', pct: 100, published: true,
      steps: [
        'ปลดคันโยกโลหะข้าง Socket บนเมนบอร์ด และยกฝาครอบโลหะขึ้นอย่างระมัดระวัง',
        'จับขอบด้านข้างของ CPU เล็งมุมสามเหลี่ยมสีทองให้ตรงกับมุมบน Socket แล้ววางลงเบาๆ ห้ามกดแรง',
        'ปิดฝาครอบและกดคันโยกล็อกให้เข้าที่ (ฝาพลาสติกกันขาจะหลุดออกเองโดยอัตโนมัติ)',
        'บีบซิลิโคนระบายความร้อนขนาดเม็ดถั่วเขียวตรงกลางกระดอง CPU แล้วขันยึดชุดระบายความร้อนแบบทแยงมุม'
      ],
      tip: 'ห้ามสัมผัสขาพิน (Pin) ในซ็อกเก็ตเมนบอร์ดเด็ดขาด เพราะหากงอหรือหักอาจทำให้เปิดเครื่องไม่ติด'
    },
    {
      id: 3, num: 'บทที่ 03', icon: 'hard-drive',
      title: 'การติดตั้ง RAM และหน่วยความจำ M.2',
      desc: 'การเลือกช่องเสียบ Dual Channel (A2/B2) และการติดตั้ง NVMe M.2 SSD ให้แน่นสนิท',
      time: '18 นาที', pct: 65, published: true,
      steps: [
        'เปิดสลักล็อกที่ปลายช่องเสียบ RAM ตำแหน่ง A2 และ B2 เพื่อให้ทำงานแบบ Dual Channel เต็มความเร็ว',
        'สังเกตร่องบาก (Notch) ใต้แผง RAM ให้ตรงกับแกนในช่องเสียบ แล้วกดลงตรงๆ จนได้ยินเสียงคลิก',
        'คลายน็อตยึดฮีตซิงก์ช่อง M.2_1 (ช่องบนสุดใกล้ CPU เพื่อความเร็วสูงสุด) และลอกแผ่นฟิล์มกันความร้อนออก',
        'เสียบ M.2 SSD ทำมุมประมาณ 30 องศา กดลงขนานกับบอร์ดแล้วล็อกสลักหรือขันน็อตยึดให้เรียบร้อย'
      ],
      tip: 'อย่าลืมลอกสติกเกอร์พลาสติกใสใต้แผ่น Thermal Pad ของฮีตซิงก์ M.2 ก่อนประกอบทุกครั้ง'
    },
    {
      id: 4, num: 'บทที่ 04', icon: 'plug',
      title: 'การเดินสายไฟ PSU และ Front Panel',
      desc: 'การเชื่อมต่อสายไฟเลี้ยง 24-Pin ATX, CPU 8-Pin, สายการ์ดจอ และหัวต่อสวิตช์เปิดเครื่อง',
      time: '22 นาที', pct: 0, published: true,
      steps: [
        'ติดตั้ง PSU ในช่องล่างของเคสโดยให้พัดลมดูดอากาศหันลงด้านล่าง (ที่มีแผ่นกรองฝุ่น)',
        'เสียบสาย 24-Pin ATX เข้าที่ขอบขวาของเมนบอร์ด และสาย 8-Pin CPU (4+4) ที่มุมซ้ายบนจนตัวล็อกคลิก',
        'เชื่อมต่อสาย USB 3.2, HD Audio และสาย Front Panel (PWR SW, RESET SW, HDD LED) ตามผังคู่มือเมนบอร์ด',
        'ตรวจสอบสวิตช์หลักหลัง PSU ให้อยู่ที่ตำแหน่ง O (ปิด) ตลอดเวลาขณะกำลังเสียบสาย'
      ],
      tip: 'สาย CPU 8-Pin (4+4) และสาย GPU PCIe (6+2) มีหน้าตาคล้ายกัน ห้ามเสียบสลับช่องเด็ดขาด!'
    },
    {
      id: 5, num: 'บทที่ 05', icon: 'layers',
      title: 'การติดตั้งการ์ดจอ (GPU) และ PCIe',
      desc: 'การติดตั้งการ์ดแสดงผลในช่อง PCIe x16 บนสุด การขันน็อตยึดเคส และต่อสายไฟเลี้ยง PCIe',
      time: '15 นาที', pct: 0, published: true,
      steps: [
        'ถอดแผ่นปิดสล็อตด้านหลังเคสให้ตรงกับช่อง PCIe x16 ช่องบนสุดของเมนบอร์ด (ปกติ 2–3 ช่อง)',
        'ปลดสลักท้ายช่อง PCIe x16 แล้วเสียบการ์ดจอลงตรงๆ จนตัวล็อกดีดกลับเข้าที่',
        'ขันน็อตยึดโครงเหล็กของการ์ดจอกับเคสให้แน่นเพื่อช่วยรับน้ำหนัก',
        'เชื่อมต่อสายไฟเลี้ยง PCIe 8-Pin หรือ 12VHPWR จาก PSU ให้สุดหัวปลั๊กไม่ให้มีช่องว่าง'
      ],
      tip: 'ควรติดตั้งการ์ดจอเป็นลำดับท้ายๆ เพื่อให้มีพื้นที่โล่งสำหรับเสียบสาย Front Panel และสายพัดลมได้สะดวก'
    },
    {
      id: 6, num: 'บทที่ 06', icon: 'sliders-horizontal',
      title: 'การจัดเก็บสายไฟและทิศทางลม',
      desc: 'หลักการ Cable Management และ Airflow ภายในเคสคอมพิวเตอร์เพื่อลดอุณหภูมิสะสม',
      time: '12 นาที', pct: 0, published: true,
      steps: [
        'ร้อยสายไฟหลักออกทางช่องยางด้านหลังถาดเมนบอร์ดเพื่อไม่ให้บังทางลมด้านหน้า',
        'ตั้งพัดลมด้านหน้าและด้านล่างเป็น Intake (ดูดลมเย็นเข้า) และด้านหลัง/ด้านบนเป็น Exhaust (เป่าลมร้อนออก)',
        'รัดสายไฟด้วยสายรัดเวลโครหรือเคเบิลไทร์ให้เป็นระเบียบ และเช็กว่าไม่มีสายแตะใบพัดลม'
      ],
      tip: 'แรงดันลมบวกเล็กน้อย (พัดลมดูดเข้ามากกว่าเป่าออก) ช่วยลดฝุ่นสะสมตามซอกเคสได้ดีขึ้น'
    },
    {
      id: 7, num: 'บทที่ 07', icon: 'monitor',
      title: 'การเปิดเครื่องตรวจ POST & BIOS',
      desc: 'ขั้นตอนเช็กสัญญาณภาพ เปิดใช้งานโปรไฟล์ RAM XMP/EXPO และการตรวจอุณหภูมิเริ่มต้น',
      time: '20 นาที', pct: 0, published: true,
      steps: [
        'เสียบสายจอ DisplayPort/HDMI เข้าที่การ์ดจอ (ไม่ใช่ช่องหลังเมนบอร์ดหากใช้ CPU รุ่นไม่มีการ์ดจอในตัว)',
        'กดปุ่มเปิดเครื่องและสังเกตไฟ Debug LED (CPU → DRAM → VGA → BOOT) ดับครบทุกดวง',
        'กดปุ่ม Del หรือ F2 เพื่อเข้าหน้า BIOS ตรวจสอบชื่อ CPU, ความจุ RAM, NVMe และอุณหภูมิ CPU Idle',
        'เปิดโปรไฟล์ XMP / EXPO เพื่อให้ RAM ทำงานที่ความเร็วตามสเปกจริง แล้วกด Save & Exit'
      ],
      tip: 'อุณหภูมิ CPU ในหน้า BIOS ที่ปกติควรอยู่ประมาณ 32–48 °C หากสูงเกิน 70 °C ให้เช็กการขันซิงก์ใหม่'
    },
    {
      id: 8, num: 'บทที่ 08', icon: 'shield-check',
      title: 'การตรวจสอบและแก้ปัญหาเบื้องต้น',
      desc: 'การวิเคราะห์ไฟ Debug LED, เสียง Beep Code และแนวทางแก้ปัญหาเปิดเครื่องไม่ติดอย่างเป็นระบบ',
      time: '25 นาที', pct: 0, published: true,
      steps: [
        'เปิดไม่ติดเลย (พัดลมไม่หมุน): เช็กสวิตช์หลัง PSU, ปลั๊กไฟ, สาย 24-Pin และสาย PWR SW ของ Front Panel',
        'ไฟติดแต่ภาพไม่ขึ้น (ไฟ DRAM ค้าง): ปิดเครื่อง ถอด RAM มาทำความสะอาดหน้าสัมผัสแล้วเสียบใหม่ให้แน่น',
        'ไฟ VGA ค้าง: ตรวจสอบว่าเสียบสายไฟเลี้ยงการ์ดจอสุดหรือไม่ และลองขยับการ์ดจอในช่อง PCIe ใหม่',
        'รีเซ็ต CMOS (ถอดถ่านเมนบอร์ด 1 นาที) หากตั้งค่า BIOS ผิดพลาดจนบูตไม่ผ่าน'
      ],
      tip: 'แก้ปัญหาทีละจุดและปิดสวิตช์ PSU + ดึงปลั๊กทุกครั้งก่อนจับแผงวงจรภายในเคส'
    }
  ],

  // Virtual PC Assembly Lab State
  lab: {
    esdOn: true,
    selectedPart: 'ram',
    installed: { cpu: true, cooler: true, ram: false, m2: false, gpu: false, psu: false },
    postPassed: false,
    mistakes: 0,
    submitted: false
  },

  // Student Grades & History (Total 100 points: 20 + 20 + 40 + 20)
  grades: [
    { id: 'pretest', tag: 'แบบทดสอบ', icon: 'file-text', title: 'แบบทดสอบก่อนเรียน (Pre-Test)', category: 'แบบทดสอบ', desc: 'พื้นฐานอุปกรณ์คอมพิวเตอร์และความปลอดภัย', date: '2 ธ.ค. 69', score: 18, max: 20, status: 'ผ่านเกณฑ์', tone: 'success', feedback: 'มีความเข้าใจพื้นฐานอุปกรณ์ฮาร์ดแวร์ดีมาก' },
    { id: 'ws1', tag: 'ใบงานที่ 1', icon: 'layers', title: 'ใบงานเลือกจัดสเปกคอมพิวเตอร์', category: 'ใบงาน', desc: 'ตรวจให้คะแนนโดยครูผู้สอนเรียบร้อยแล้ว', date: '10 ธ.ค. 69', score: 20, max: 20, status: 'ตรวจแล้ว', tone: 'success', feedback: 'เลือกชิ้นส่วนเข้ากันได้ 100% คุ้มค่างบประมาณ' },
    { id: 'lab1', tag: 'ปฏิบัติการ', icon: 'cpu', title: 'จำลองการประกอบเครื่อง PC', category: 'Virtual Lab', desc: 'ประเมินความถูกต้องของลำดับขั้นตอนการประกอบ', date: '12 ธ.ค. 69', score: 32, max: 40, status: 'บันทึกแล้ว', tone: 'accent', feedback: 'เรียงขั้นตอนถูกต้อง ทดลองประกอบครบ 6 ชิ้นและผ่าน POST Test เพื่อรับเต็ม 40 คะแนน' },
    { id: 'posttest', tag: 'แบบทดสอบ', icon: 'award', title: 'แบบทดสอบหลังเรียน (Post-Test)', category: 'แบบทดสอบ', desc: 'แบบทดสอบวัดผลสัมฤทธิ์ท้ายบทเรียน (ทำออนไลน์ได้ทันที)', date: 'ครบกำหนด 28 ธ.ค.', score: null, max: 20, status: 'รอทำแบบทดสอบ', tone: 'warning', feedback: 'คลิกเพื่อเริ่มทำแบบทดสอบหลังเรียน (5 ข้อตัวอย่าง)' },
  ],

  // Teacher Assignments
  assignments: [
    { id: 'a1', tag: 'ใบงานที่ 01', icon: 'layers', title: 'การจัดสเปกคอมพิวเตอร์ตามงบประมาณ', rooms: ['ม.4/1','ม.4/2','ม.4/3','ม.4/4'], due: '18 ธ.ค.', submitted: 144, total: 160, status: 'กำลังเปิดรับงาน', tone: 'accent', maxScore: 20 },
    { id: 'a2', tag: 'ใบงานที่ 02', icon: 'list-ordered', title: 'เรียงลำดับขั้นตอนการประกอบ PC', rooms: ['ม.4/1','ม.4/2','ม.4/3','ม.4/4'], due: '25 ธ.ค.', submitted: 112, total: 160, status: 'กำลังเปิดรับงาน', tone: 'warning', maxScore: 20 },
    { id: 'a3', tag: 'แบบทดสอบ', icon: 'help-circle', title: 'แบบทดสอบท้ายบทที่ 1-2', rooms: ['ม.4/1','ม.4/2','ม.4/3','ม.4/4'], due: 'เปิดตลอดภาคเรียน', submitted: 156, total: 160, status: 'เปิดใช้งานอยู่', tone: 'success', maxScore: 20 },
  ],

  // Teacher Student Submissions Queue
  submissions: [
    { id: 's1', no: '01', name: 'นายธนกฤต ใจดี', room: 'ม.4/1', task: 'ใบงานที่ 01: จัดสเปกตามงบประมาณ', time: '10 ธ.ค. 14:05 น.', status: 'graded', score: 20, max: 20, note: 'เลือกชิ้นส่วนเข้ากันได้ 100% คุ้มค่างบประมาณ', summary: 'CPU i5-14400F + B760M + DDR5 32GB + RTX 4060 + PSU 650W (รวม 27,890 บาท)' },
    { id: 's2', no: '02', name: 'นางสาวพิมพ์ชนก รักเรียน', room: 'ม.4/1', task: 'ใบงานที่ 01: จัดสเปกตามงบประมาณ', time: 'วันนี้ 10:15 น.', status: 'pending', score: null, max: 20, note: '', summary: 'CPU Ryzen 5 7500F + B650M + DDR5 32GB + RTX 4060 + PSU 650W (รวม 28,400 บาท)' },
    { id: 's3', no: '03', name: 'นายกิตติพงศ์ มั่นคง', room: 'ม.4/1', task: 'ใบงานที่ 01: จัดสเปกตามงบประมาณ', time: 'วันนี้ 09:42 น.', status: 'pending', score: null, max: 20, note: '', summary: 'CPU i5-13400F + H610M + DDR4 16GB + RX 7600 + PSU 600W (รวม 23,500 บาท)' },
    { id: 's4', no: '05', name: 'นางสาวณัฐนิชา แสนสุข', room: 'ม.4/1', task: 'ปฏิบัติการจำลองประกอบ PC', time: 'เมื่อวาน 16:20 น.', status: 'pending', score: null, max: 50, note: '', summary: 'ประกอบครบ 6 ขั้นตอน ผ่าน POST Test สำเร็จ ไม่พบข้อผิดพลาด (ESD Safety ผ่าน)' },
    { id: 's5', no: '08', name: 'นายภูริภัทร สุขสม', room: 'ม.4/1', task: 'ใบงานที่ 01: จัดสเปกตามงบประมาณ', time: 'เมื่อวาน 19:05 น.', status: 'pending', score: null, max: 20, note: '', summary: 'CPU i3-14100F + B760M + DDR5 16GB + RTX 3050 + PSU 550W (รวม 19,200 บาท)' },
    { id: 's6', no: '12', name: 'นายชนาธิป แก้วใส', room: 'ม.4/1', task: 'ใบงานที่ 01: จัดสเปกตามงบประมาณ', time: 'ยังไม่ส่ง', status: 'missing', score: null, max: 20, note: 'ใกล้ครบกำหนดส่ง', summary: 'ยังไม่มีไฟล์ส่งในระบบ' },
  ],

  notifications: [
    { title: 'อ.สุภาพร ตรวจใบงานที่ 1 แล้ว', desc: 'คุณได้คะแนน 20 / 20 คะแนน พร้อมข้อเสนอแนะ', time: '2 ชั่วโมงที่แล้ว', unread: true },
    { title: 'เปิดห้องปฏิบัติการจำลองประกอบ PC', desc: 'สามารถฝึกประกอบและส่งผลคะแนน Virtual Lab ได้แล้ว', time: 'เมื่อวานนี้', unread: true },
    { title: 'แจ้งเตือนกำหนดส่งใบงานที่ 1', desc: 'ครบกำหนดส่งภายในวันที่ 18 ธ.ค. เวลา 23:59 น.', time: '2 วันที่แล้ว', unread: false },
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

const POST_TEST_QUESTIONS = [
  { q: '1. หากต้องการให้หน่วยความจำ RAM จำนวน 2 แถวทำงานแบบ Dual Channel บนเมนบอร์ดที่มี 4 สล็อต ควรเสียบช่องใดเป็นลำดับแรก?', options: ['A1 และ A2', 'A2 และ B2', 'B1 และ B2', 'ช่องใดก็ได้ไม่มีผล'], ans: 1 },
  { q: '2. อุปกรณ์ใดช่วยป้องกันความเสียหายจากไฟฟ้าสถิต (ESD) ขณะจับแผงวงจรคอมพิวเตอร์?', options: ['ไขควงแม่เหล็ก', 'สายรัดข้อมือป้องกันไฟฟ้าสถิต (Anti-static Wrist Strap)', 'พัดลมตั้งโต๊ะ', 'แผ่นซิลิโคนระบายความร้อน'], ans: 1 },
  { q: '3. สายไฟเลี้ยงเมนบอร์ดหลักที่เสียบด้านข้างขวาของเมนบอร์ดมาตรฐาน ATX มีจำนวนกี่พิน?', options: ['8-Pin', '16-Pin', '24-Pin', '32-Pin'], ans: 2 },
  { q: '4. ก่อนขันยึดชุดระบายความร้อน (CPU Cooler) ลงบนกระดอง CPU ควรทำสิ่งใดก่อน?', options: ['เปิดสวิตช์ PSU', 'ทาซิลิโคนระบายความร้อน (Thermal Paste) ขนาดพอเหมาะ', 'ถอดถ่าน BIOS ออก', 'เสียบสายจอ HDMI'], ans: 1 },
  { q: '5. หากเปิดเครื่องแล้วพัดลมหมุนแต่ภาพไม่ขึ้น พร้อมไฟ Debug LED สีเหลืองค้างที่คำว่า DRAM ควรตรวจสอบสิ่งใดเป็นอันดับแรก?', options: ['ถอดและเสียบแถว RAM ใหม่ให้ลงล็อกแน่นสนิท', 'เปลี่ยนเมาส์และคีย์บอร์ด', 'เปลี่ยนสาย LAN', 'ขันน็อตฝาข้างเคสเพิ่ม'], ans: 0 },
];

// =====================================================================
// THEME & UTILITY HELPERS
// =====================================================================
function applyTheme() {
  document.documentElement.setAttribute('data-surface', state.surface);
  document.documentElement.setAttribute('data-accent', state.accent);
  localStorage.setItem('pcal_surface', state.surface);
  localStorage.setItem('pcal_accent', state.accent);

  document.querySelectorAll('.surface-swatch').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.surface === state.surface);
  });
  document.querySelectorAll('.accent-chip').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.accent === state.accent);
  });
}

let toastTimer;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

function openModal({ badge = '', tone = 'accent', title = '', bodyHTML = '', footerHTML = '' }) {
  document.getElementById('modalBadgeWrap').innerHTML = badge ? `<span class="badge badge-${tone}">${badge}</span>` : '';
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHTML;
  document.getElementById('modalFooter').innerHTML = footerHTML;
  document.getElementById('modalOverlay').hidden = false;
  refreshIcons();
}

function closeModal() {
  document.getElementById('modalOverlay').hidden = true;
}

function getCourseProgress() {
  const doneCount = state.lessons.filter(l => l.pct === 100).length;
  const avg = Math.round(state.lessons.reduce((s, l) => s + l.pct, 0) / state.lessons.length);
  return { doneCount, total: state.lessons.length, pct: avg };
}

function getLabStats() {
  const installedKeys = Object.keys(state.lab.installed).filter(k => state.lab.installed[k]);
  const count = installedKeys.length;
  const pct = Math.round((count / 6) * 100);
  const watts = 45 + LAB_PARTS.filter(p => state.lab.installed[p.key]).reduce((s, p) => s + p.watts, 0);
  const score = Math.max(0, Math.min(40, Math.round((count / 6) * 35) + (state.lab.postPassed ? 5 : 0) - state.lab.mistakes * 2));
  return { count, pct, watts, score };
}

// =====================================================================
// SIDEBAR & SHELL RENDERING
// =====================================================================
const NAV_CONFIG = {
  student: {
    sectionLabel: 'เมนูสำหรับนักเรียน',
    profile: { initials: 'นร', name: 'นายธนกฤต ใจดี', meta: 'นักเรียน • ชั้น ม.4/1' },
    items: [
      { id: 'lessons', icon: 'book-open', title: 'สื่อการสอน', sub: 'บทเรียนและขั้นตอนการประกอบ' },
      { id: 'lab', icon: 'cpu', title: 'จำลองประกอบ PC', sub: 'ห้องปฏิบัติการเสมือนจริง (ใหม่)' },
      { id: 'grades', icon: 'award', title: 'ตรวจสอบคะแนน', sub: 'ผลคะแนนแบบทดสอบและใบงาน' },
    ]
  },
  teacher: {
    sectionLabel: 'เมนูสำหรับครูผู้สอน',
    profile: { initials: 'คร', name: 'อ.สุภาพร วงศ์สวัสดิ์', meta: 'ครูผู้สอน • วิชาคอมพิวเตอร์' },
    items: [
      { id: 'assign', icon: 'file-plus', title: 'มอบหมายงาน', sub: 'สร้างและจัดการใบงานในชั้นเรียน' },
      { id: 'review', icon: 'users', title: 'ดูงานนักเรียน', sub: 'ตรวจงานและบันทึกคะแนนนักเรียน' },
      { id: 'curriculum', icon: 'library', title: 'คลังบทเรียน & ข้อสอบ', sub: 'จัดการสื่อการสอนและแบบทดสอบ' },
    ]
  }
};

function renderSidebar() {
  const cfg = NAV_CONFIG[state.role];
  document.getElementById('navSectionLabel').textContent = cfg.sectionLabel;
  document.getElementById('profileAvatar').textContent = cfg.profile.initials;
  document.getElementById('profileName').textContent = cfg.profile.name;
  document.getElementById('profileRoleText').textContent = cfg.profile.meta;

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

  // Sidebar Widget
  const widget = document.getElementById('sidebarWidget');
  if (state.role === 'student') {
    const prog = getCourseProgress();
    widget.innerHTML = `
      <div class="widget-row"><span>ความคืบหน้ารายวิชา</span><span class="widget-pct">${prog.pct}%</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${prog.pct}%"></div></div>
      <div class="widget-note">เรียนจบแล้ว ${prog.doneCount} จาก ${prog.total} บทเรียน</div>
    `;
  } else {
    const pending = state.submissions.filter(s => s.status === 'pending').length;
    widget.innerHTML = `
      <div class="widget-row"><span>งานรอตรวจให้คะแนน</span><span class="widget-pct">${pending} รายการ</span></div>
      <div class="progress-track"><div class="progress-fill success" style="width:90%"></div></div>
      <div class="widget-note">ส่งงานเฉลี่ย 4 ห้องเรียนอยู่ที่ 89.5%</div>
    `;
  }

  const currentNav = cfg.items.find(i => i.id === state.view);
  document.getElementById('headerTitle').textContent = currentNav ? currentNav.title : '';
  document.getElementById('globalSearch').placeholder = state.role === 'student'
    ? 'ค้นหาบทเรียน, อุปกรณ์...'
    : 'ค้นหานักเรียน หรือใบงาน...';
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
// VIEW 1: STUDENT — สื่อการสอน (8 Lessons + Search + Filter + Reader)
// =====================================================================
function renderStudentLessons() {
  const prog = getCourseProgress();
  const nextLesson = state.lessons.find(l => l.pct > 0 && l.pct < 100) || state.lessons.find(l => l.pct === 0) || state.lessons[0];

  const q = state.search.trim().toLowerCase();
  const filtered = state.lessons.filter(l => {
    if (!l.published) return false;
    if (state.lessonFilter === 'inprogress' && !(l.pct > 0 && l.pct < 100)) return false;
    if (state.lessonFilter === 'done' && l.pct !== 100) return false;
    if (state.lessonFilter === 'todo' && l.pct !== 0) return false;
    if (q && !(l.title.toLowerCase().includes(q) || l.desc.toLowerCase().includes(q) || l.num.toLowerCase().includes(q))) return false;
    return true;
  });

  const cAll = state.lessons.filter(l => l.published).length;
  const cProg = state.lessons.filter(l => l.published && l.pct > 0 && l.pct < 100).length;
  const cDone = state.lessons.filter(l => l.published && l.pct === 100).length;
  const cTodo = state.lessons.filter(l => l.published && l.pct === 0).length;

  return `
    <div class="workspace-inner">
      <section class="hero-card">
        <div class="hero-left">
          <div><span class="badge badge-accent"><i data-lucide="layout-grid"></i> มุมมองนักเรียน · สื่อการสอน</span></div>
          <h2 class="hero-title">สื่อการสอนประกอบคอมพิวเตอร์ (PC Hardware Assembly)</h2>
          <p class="hero-desc">เข้าถึงบทเรียนส่วนประกอบฮาร์ดแวร์ การเลือกจัดสเปก และขั้นตอนการประกอบคอมพิวเตอร์ทีละขั้นตอนพร้อมแบบฝึกหัดและห้องปฏิบัติการจำลอง</p>
          <div class="hero-actions">
            <button class="btn btn-primary" data-open-lesson="${nextLesson.id}">
              <i data-lucide="play-circle"></i>
              <span>เรียนต่อ${nextLesson.num}: ${nextLesson.title}</span>
            </button>
            <button class="btn btn-soft" data-goto-view="lab">
              <i data-lucide="cpu"></i>
              <span>เปิดห้องจำลองประกอบ PC</span>
            </button>
          </div>
        </div>
        <div class="hero-stats">
          <div class="stat-box">
            <span class="stat-label">บทเรียนทั้งหมด</span>
            <span class="stat-value">${cAll} บท</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">ความคืบหน้า</span>
            <span class="stat-value" style="color:var(--accent-text);">${prog.pct}%</span>
          </div>
        </div>
      </section>

      <div class="toolbar-row">
        <div class="filter-chips">
          <button class="chip ${state.lessonFilter === 'all' ? 'active' : ''}" data-lfilter="all">ทั้งหมด (${cAll})</button>
          <button class="chip ${state.lessonFilter === 'inprogress' ? 'active' : ''}" data-lfilter="inprogress">กำลังเรียน (${cProg})</button>
          <button class="chip ${state.lessonFilter === 'done' ? 'active' : ''}" data-lfilter="done">เรียนจบแล้ว (${cDone})</button>
          <button class="chip ${state.lessonFilter === 'todo' ? 'active' : ''}" data-lfilter="todo">ยังไม่เริ่ม (${cTodo})</button>
        </div>
        <span class="badge badge-warning"><i data-lucide="clock"></i> ใกล้กำหนดส่ง: ใบงานที่ 1 จัดสเปก PC • 18 ธ.ค.</span>
      </div>

      <div class="section-header">
        <div class="section-title-group">
          <span class="section-bar"></span>
          <h3 class="section-title">บทเรียนประกอบคอมพิวเตอร์ทั้งหมด (${filtered.length} รายการ)</h3>
        </div>
        <span class="section-sub">หลักสูตร ม.4 • พื้นฐานวิศวกรรมคอมพิวเตอร์</span>
      </div>

      <section class="card-grid-4">
        ${filtered.length === 0 ? `<div class="panel-card" style="grid-column:1/-1;text-align:center;color:var(--text-muted);">ไม่พบบทเรียนที่ตรงกับคำค้นหา</div>` : filtered.map(l => {
          const isDone = l.pct === 100;
          const isProg = l.pct > 0 && l.pct < 100;
          const statusLabel = isDone ? 'เรียนจบแล้ว' : isProg ? `กำลังเรียน ${l.pct}%` : 'พร้อมเข้าเรียน';
          const badgeTone = isDone ? 'success' : isProg ? 'accent' : 'neutral';
          const cta = isDone ? 'ทบทวนบทเรียน' : isProg ? 'เรียนต่อเลย' : 'เข้าเรียน';
          return `
            <article class="content-card ${isProg ? 'highlight' : ''}" data-open-lesson="${l.id}">
              <div class="card-top">
                <div class="card-meta-row">
                  <div class="card-icon ${isDone ? 'success' : ''}"><i data-lucide="${l.icon}"></i></div>
                  <span class="badge badge-neutral">${l.num}</span>
                </div>
                <h4 class="card-title">${l.title}</h4>
                <p class="card-desc">${l.desc}</p>
              </div>
              <div class="card-bottom">
                <div class="card-progress-meta">
                  <span class="badge badge-${badgeTone}">${statusLabel}</span>
                  <span>${l.time}</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill ${isDone ? 'success' : ''}" style="width:${l.pct}%"></div>
                </div>
                <div class="card-divider"></div>
                <div class="card-footer-row">
                  <span class="card-cta-text">${cta}</span>
                  <span class="card-arrow"><i data-lucide="arrow-up-right"></i></span>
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
// VIEW 2: STUDENT — จำลองประกอบ PC (Interactive Virtual PC Assembly Lab!)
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
            const tone = done ? 'success' : active ? 'accent' : 'neutral';
            return `<span class="badge badge-${tone}">${p.order}. ${p.key.toUpperCase()}${done ? ' ✓' : ''}</span>`;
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
        <!-- COL 1: Hardware Parts Tray -->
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
                <div>
                  <span class="badge badge-${done ? 'success' : active ? 'accent' : 'neutral'}">
                    ${done ? 'ติดตั้งแล้ว' : active ? 'กำลังเลือก' : 'รอติดตั้ง'}
                  </span>
                </div>
              </button>
            `;
          }).join('')}
        </section>

        <!-- COL 2: Interactive Motherboard & Case Blueprint -->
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

                <!-- CPU & Cooler Combined Interactive Slot -->
                <button class="lab-slot ${state.lab.installed.cpu && state.lab.installed.cooler ? 'installed' : (state.lab.selectedPart === 'cpu' || state.lab.selectedPart === 'cooler') ? 'target-glow' : ''}" data-install-slot="${state.lab.installed.cpu ? 'cooler' : 'cpu'}">
                  <div class="cpu-fan-ring">
                    <i data-lucide="${state.lab.installed.cooler ? 'fan' : 'cpu'}" class="${state.lab.postPassed ? 'spin-slow' : ''}"></i>
                  </div>
                  <strong>${state.lab.installed.cooler ? '✓ i5-14400F + Air Cooler' : state.lab.installed.cpu ? '✓ i5-14400F (คลิกติด Cooler)' : 'CPU Socket LGA1700 (คลิกติดตั้ง)'}</strong>
                </button>

                <!-- 4x DDR5 RAM Dual Channel Slot -->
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
                  <!-- M.2 NVMe Slot -->
                  <button class="lab-slot ${state.lab.installed.m2 ? 'installed' : state.lab.selectedPart === 'm2' ? 'target-glow' : ''}" data-install-slot="m2" style="padding:10px 14px;">
                    <span>${state.lab.installed.m2 ? '✓ NVMe M.2 SSD 1TB (PCIe 4.0) ติดตั้งแล้ว' : 'M.2_1 NVMe PCIe 4.0 Slot (คลิกติดตั้ง SSD)'}</span>
                  </button>
                  <!-- PCIe x16 GPU Slot -->
                  <button class="lab-slot ${state.lab.installed.gpu ? 'installed' : state.lab.selectedPart === 'gpu' ? 'target-glow' : ''}" data-install-slot="gpu" style="padding:14px;">
                    <strong>${state.lab.installed.gpu ? '✓ GeForce RTX 4060 8GB (PCIe 4.0 x16)' : 'PCIe 4.0 x16 Slot (คลิกติดตั้งการ์ดจอ GPU)'}</strong>
                  </button>
                </div>
                <div class="mobo-chipset">B760<br/>CHIPSET</div>
              </div>

              <div class="mobo-fp-strip">HD AUDIO &nbsp;•&nbsp; USB 3.2 HEADER &nbsp;•&nbsp; SYS_FAN &nbsp;•&nbsp; FRONT PANEL (PWR/RST)</div>
            </div>

            <!-- PSU Shroud -->
            <button class="lab-slot psu-shroud ${state.lab.installed.psu ? 'installed' : state.lab.selectedPart === 'psu' ? 'target-glow' : ''}" data-install-slot="psu">
              <strong>${state.lab.installed.psu ? '✓ PSU 650W 80+ Gold พร้อมเดินสายไฟครบทุกเส้น' : 'ช่องติดตั้งแหล่งจ่ายไฟ (PSU Shroud · 650W ATX 3.0)'}</strong>
              <span style="font-size:10.5px;opacity:0.85;">${state.lab.installed.psu ? '24-Pin ATX • CPU 8-Pin • PCIe 8-Pin เชื่อมต่อสมบูรณ์' : 'ติดตั้งเป็นขั้นตอนสุดท้ายและเชื่อมสายไฟเลี้ยงเมนบอร์ด + การ์ดจอ'}</span>
            </button>

            ${state.lab.postPassed ? `
              <div class="post-banner">
                <div>
                  <strong>BIOS POST PASSED — เปิดเครื่องติดสมบูรณ์!</strong>
                  <div style="font-size:11px;opacity:0.9;">CPU 36°C • DDR5 32GB Dual-Channel 6000MHz • NVMe 1TB OK • RTX 4060 OK</div>
                </div>
                <span class="badge badge-success">พร้อมส่งงาน</span>
              </div>
            ` : ''}
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="font-size:12px;font-weight:600;color:${state.lab.mistakes === 0 ? 'var(--status-success)' : 'var(--status-warning)'};">
              ${state.lab.mistakes === 0 ? 'ความถูกต้อง: 100% (ไม่พบข้อผิดพลาด)' : `พบข้อผิดพลาด ${state.lab.mistakes} ครั้ง (แก้ไขแล้ว)`}
            </span>
            <div style="display:flex;gap:8px;">
              ${allInstalled && !state.lab.postPassed ? `
                <button id="runPostBtn" class="btn btn-primary"><i data-lucide="power"></i> ทดสอบเปิดเครื่อง (POST Test)</button>
              ` : !allInstalled ? `
                <button id="quickInstallBtn" class="btn btn-primary"><i data-lucide="zap"></i> ติดตั้ง ${selPart.key.toUpperCase()} ลงช่องที่แนะนำ</button>
              ` : ''}
            </div>
          </div>
        </section>

        <!-- COL 3: Step Guide & Live Telemetry -->
        <div style="display:flex;flex-direction:column;gap:14px;">
          <section class="lab-panel" style="border-color:var(--accent-border);">
            <div><span class="badge badge-accent">ขั้นตอนที่ ${selPart.order} / 6</span></div>
            <h3 class="section-title">${allInstalled ? 'ติดตั้งอุปกรณ์ครบทั้งหมดแล้ว!' : `ติดตั้ง ${selPart.name}`}</h3>
            <p class="card-desc">${allInstalled ? 'คลิกปุ่ม "ทดสอบเปิดเครื่อง (POST Test)" เพื่อตรวจสอบการทำงานของระบบและบันทึกคะแนนปฏิบัติการ' : selPart.tip}</p>
            <div class="tip-callout">
              <strong>เคล็ดลับความปลอดภัย</strong>
              ตรวจสอบสวิตช์ PSU และสวมสายรัดข้อมือ ESD ก่อนจับแผงวงจรอิเล็กทรอนิกส์ทุกครั้ง
            </div>
          </section>

          <section class="lab-panel">
            <h3 class="section-title">ตรวจความเข้ากันได้อัตโนมัติ</h3>
            <div class="compat-row"><span>CPU / Mainboard</span><span class="compat-ok">LGA1700 ตรงกัน</span></div>
            <div class="compat-row"><span>RAM / Mainboard</span><span class="compat-ok">DDR5 6000MHz</span></div>
            <div class="compat-row"><span>GPU / Case Length</span><span class="compat-ok">242 / 340mm</span></div>
            <div class="mini-stat-card" style="padding:10px 12px;">
              <div class="widget-row" style="font-size:11.5px;">
                <span style="color:var(--text-muted);">กำลังไฟโดยประมาณ</span>
                <span>${stats.watts}W / 650W</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill success" style="width:${Math.min(100, Math.round(stats.watts / 650 * 100))}%"></div>
              </div>
            </div>
          </section>

          <section class="lab-panel">
            <span class="stat-label">คะแนนปฏิบัติการจำลอง</span>
            <div style="display:flex;align-items:baseline;gap:8px;">
              <span class="stat-value" style="color:var(--accent-text);">${stats.score} / 40</span>
              <span style="font-size:12px;color:var(--text-muted);">คะแนน (${Math.round(stats.score / 40 * 100)}%)</span>
            </div>
            <button id="submitLabBtn" class="btn ${state.lab.postPassed ? 'btn-primary' : 'btn-soft'}" style="width:100%;">
              <i data-lucide="send"></i> ${state.lab.submitted ? 'อัปเดตผลปฏิบัติการอีกครั้ง' : 'ส่งผลปฏิบัติการให้ครูผู้สอน'}
            </button>
          </section>
        </div>
      </div>
    </div>
  `;
}

// =====================================================================
// VIEW 3: STUDENT — ตรวจสอบคะแนน (Grades & Interactive Post-Test)
// =====================================================================
function renderStudentGrades() {
  const totalScore = state.grades.reduce((s, g) => s + (g.score || 0), 0);
  const maxPossible = state.grades.reduce((s, g) => s + g.max, 0);
  const pct = Math.round((totalScore / maxPossible) * 100);
  const gpa = pct >= 80 ? '4.0 (ดีเยี่ยม)' : pct >= 75 ? '3.5 (ดีมาก)' : pct >= 70 ? '3.0 (ดี)' : '2.5 (พอใช้)';

  return `
    <div class="workspace-inner">
      <section class="hero-card">
        <div class="hero-left">
          <div><span class="badge badge-accent"><i data-lucide="award"></i> มุมมองนักเรียน · ตรวจสอบคะแนน</span></div>
          <h2 class="hero-title">ระบบตรวจสอบคะแนนและผลการประเมิน</h2>
          <p class="hero-desc">สรุปคะแนนแบบทดสอบก่อน-หลังเรียน ใบงานรายบท และคะแนนปฏิบัติการจำลองประกอบเครื่อง พร้อมข้อเสนอแนะรายบุคคลจากครูผู้สอน</p>
        </div>
        <div class="hero-stats">
          <div class="stat-box"><span class="stat-label">คะแนนรวมสะสม</span><span class="stat-value">${totalScore} / ${maxPossible}</span></div>
          <div class="stat-box"><span class="stat-label">เกรดคาดการณ์</span><span class="stat-value" style="color:var(--accent-text);">${gpa}</span></div>
          <div class="stat-box"><span class="stat-label">สถานะงาน</span><span class="stat-value" style="color:var(--status-success);">ส่งครบแล้ว</span></div>
        </div>
      </section>

      <div class="section-header">
        <div class="section-title-group">
          <span class="section-bar"></span>
          <h3 class="section-title">สรุปรายการประเมินหลัก (4 หมวดคะแนน)</h3>
        </div>
      </div>

      <section class="card-grid-4">
        ${state.grades.map(g => `
          <article class="content-card" data-grade-action="${g.id}">
            <div class="card-top">
              <div class="card-meta-row">
                <div class="card-icon ${g.tone === 'success' ? 'success' : g.tone === 'warning' ? 'warning' : ''}"><i data-lucide="${g.icon}"></i></div>
                <span class="badge badge-neutral">${g.tag}</span>
              </div>
              <h4 class="card-title">${g.title}</h4>
              <p class="card-desc">${g.desc}</p>
            </div>
            <div class="card-bottom">
              <div class="card-divider"></div>
              <div class="card-footer-row">
                <span class="badge badge-${g.tone}">${g.score !== null ? `${g.score} / ${g.max} คะแนน` : g.status}</span>
                <span class="card-arrow"><i data-lucide="arrow-up-right"></i></span>
              </div>
            </div>
          </article>
        `).join('')}
      </section>

      <section class="table-card">
        <div class="table-card-header">
          <h3 class="section-title">ประวัติการส่งงานและข้อเสนอแนะจากครูผู้สอน</h3>
          <button id="printGradeBtn" class="btn btn-secondary btn-sm"><i data-lucide="printer"></i> พิมพ์ใบสรุปคะแนน</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>รายการประเมิน</th>
                <th>หมวดหมู่</th>
                <th>วันที่ส่ง</th>
                <th>คะแนนที่ได้</th>
                <th>สถานะ</th>
                <th>ข้อเสนอแนะจากครูผู้สอน</th>
              </tr>
            </thead>
            <tbody>
              ${state.grades.map(g => `
                <tr>
                  <td><strong>${g.title}</strong></td>
                  <td style="color:var(--text-muted);">${g.category}</td>
                  <td style="color:var(--text-muted);">${g.date}</td>
                  <td><strong style="color:${g.score !== null ? 'var(--accent-text)' : 'var(--text-muted)'};">${g.score !== null ? `${g.score} / ${g.max}` : `— / ${g.max}`}</strong></td>
                  <td><span class="badge badge-${g.tone}">${g.status}</span></td>
                  <td style="color:var(--text-muted);">${g.feedback}</td>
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
// VIEW 4: TEACHER — มอบหมายงาน (Assign & Manage Work)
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
          <div><span class="badge badge-accent"><i data-lucide="file-plus"></i> มุมมองครูผู้สอน · มอบหมายงาน</span></div>
          <h2 class="hero-title">จัดการและมอบหมายงานประกอบคอมพิวเตอร์</h2>
          <p class="hero-desc">สร้างใบงาน กำหนดหัวข้อแบบฝึกหัด ตั้งค่ากำหนดส่งงาน และติดตามอัตราการส่งงานของนักเรียนแต่ละห้องเรียนแบบเรียลไทม์</p>
          <div class="hero-actions">
            <button id="openCreateAssignBtn" class="btn btn-primary"><i data-lucide="plus-circle"></i> มอบหมายใบงาน / แบบทดสอบใหม่</button>
            <button class="btn btn-secondary" data-goto-view="curriculum"><i data-lucide="library"></i> จัดการคลังบทเรียน</button>
          </div>
        </div>
        <div class="hero-stats">
          <div class="stat-box"><span class="stat-label">งานที่เปิดรับ</span><span class="stat-value">${state.assignments.length} รายการ</span></div>
          <div class="stat-box"><span class="stat-label">ห้องเรียนที่สอน</span><span class="stat-value">4 ห้อง</span></div>
        </div>
      </section>

      <div class="toolbar-row">
        <div class="filter-chips">
          ${[['all','ทุกห้องเรียน (4)'],['ม.4/1','ม.4/1'],['ม.4/2','ม.4/2'],['ม.4/3','ม.4/3'],['ม.4/4','ม.4/4']].map(([val, lbl]) => `
            <button class="chip ${state.roomFilter === val ? 'active' : ''}" data-rfilter="${val}">${lbl}</button>
          `).join('')}
        </div>
        <span class="section-sub">ภาคเรียนที่ 2 / 2569 • รายวิชา ว31282</span>
      </div>

      <div class="section-header">
        <div class="section-title-group">
          <span class="section-bar"></span>
          <h3 class="section-title">รายการใบงานและแบบทดสอบที่มอบหมาย</h3>
        </div>
      </div>

      <section class="card-grid-4">
        <article class="content-card create-card" id="createAssignCard">
          <div class="card-top">
            <div class="card-meta-row">
              <div class="card-icon solid"><i data-lucide="plus"></i></div>
              <span class="badge badge-accent">สร้างใหม่</span>
            </div>
            <h4 class="card-title">+ มอบหมายใบงาน / แบบทดสอบ</h4>
            <p class="card-desc">เพิ่มหัวข้องานใหม่ กำหนดห้องเรียน คะแนนเต็ม และวันครบกำหนดส่งให้นักเรียนทันที</p>
          </div>
          <div class="card-bottom">
            <div class="card-footer-row">
              <span class="card-cta-text">คลิกเพื่อสร้าง</span>
              <span class="card-arrow"><i data-lucide="arrow-up-right"></i></span>
            </div>
          </div>
        </article>

        ${filtered.map(a => {
          const pct = Math.round((a.submitted / a.total) * 100);
          return `
            <article class="content-card" data-goto-view="review">
              <div class="card-top">
                <div class="card-meta-row">
                  <div class="card-icon"><i data-lucide="${a.icon}"></i></div>
                  <span class="badge badge-neutral">${a.tag}</span>
                </div>
                <h4 class="card-title">${a.title}</h4>
                <p class="card-desc">มอบหมายให้ ${a.rooms.join(', ')} • กำหนดส่ง ${a.due} (${a.maxScore} คะแนน)</p>
              </div>
              <div class="card-bottom">
                <div class="card-progress-meta">
                  <span>ส่งแล้ว ${a.submitted} / ${a.total} คน</span>
                  <strong>${pct}%</strong>
                </div>
                <div class="progress-track">
                  <div class="progress-fill ${a.tone === 'success' ? 'success' : a.tone === 'warning' ? 'warning' : ''}" style="width:${pct}%"></div>
                </div>
                <div class="card-footer-row">
                  <span class="card-cta-text">${a.status}</span>
                  <span class="card-arrow"><i data-lucide="arrow-up-right"></i></span>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </section>

      <section class="panel-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <h3 class="section-title">ภาพรวมอัตราการส่งงานแยกตามห้องเรียน (ม.4/1 - ม.4/4)</h3>
          <span class="badge badge-success">เฉลี่ยทั้งระดับชั้น 89.5%</span>
        </div>
        <div class="card-grid-4">
          ${[['ม.4/1','36 / 40 คน',90],['ม.4/2','34 / 40 คน',85],['ม.4/3','38 / 40 คน',95],['ม.4/4','35 / 40 คน',88]].map(([rm, cnt, p]) => `
            <div class="mini-stat-card">
              <div class="widget-row"><span>ห้อง ${rm}</span><span class="widget-pct">${p}%</span></div>
              <div class="progress-track"><div class="progress-fill ${p >= 90 ? 'success' : ''}" style="width:${p}%"></div></div>
              <div class="widget-note">ส่งงานแล้ว ${cnt}</div>
            </div>
          `).join('')}
        </div>
      </section>
    </div>
  `;
}

// =====================================================================
// VIEW 5: TEACHER — ดูงานนักเรียน (Gradebook + Quick Grading + CSV Export)
// =====================================================================
function renderTeacherReview() {
  const pendingCount = state.submissions.filter(s => s.status === 'pending').length;
  const gradedCount = state.submissions.filter(s => s.status === 'graded').length;
  const missingCount = state.submissions.filter(s => s.status === 'missing').length;
  const q = state.search.trim().toLowerCase();

  const filtered = state.submissions.filter(s => {
    if (state.reviewFilter !== 'all' && s.status !== state.reviewFilter) return false;
    if (q && !(s.name.toLowerCase().includes(q) || s.task.toLowerCase().includes(q))) return false;
    return true;
  });

  return `
    <div class="workspace-inner">
      <section class="hero-card">
        <div class="hero-left">
          <div><span class="badge badge-accent"><i data-lucide="users"></i> มุมมองครูผู้สอน · ดูงานนักเรียน</span></div>
          <h2 class="hero-title">ติดตามการส่งงานและตรวจให้คะแนนนักเรียน</h2>
          <p class="hero-desc">ตรวจสอบสถานะการส่งงานของนักเรียนรายบุคคล ตรวจใบงานจัดสเปกคอมพิวเตอร์ และบันทึกผลคะแนนพร้อมข้อเสนอแนะลงระบบ</p>
        </div>
        <div class="hero-stats">
          <div class="stat-box"><span class="stat-label">ส่งงานแล้ว</span><span class="stat-value">36 / 40 คน</span></div>
          <div class="stat-box"><span class="stat-label">รอตรวจให้คะแนน</span><span class="stat-value" style="color:var(--status-warning);">${pendingCount} รายการ</span></div>
          <div class="stat-box"><span class="stat-label">คะแนนเฉลี่ยห้อง</span><span class="stat-value" style="color:var(--status-success);">84.5%</span></div>
        </div>
      </section>

      <div class="toolbar-row">
        <div class="filter-chips">
          <button class="chip ${state.reviewFilter === 'all' ? 'active' : ''}" data-revfilter="all">ทั้งหมด (${state.submissions.length})</button>
          <button class="chip ${state.reviewFilter === 'pending' ? 'active' : ''}" data-revfilter="pending">รอตรวจ (${pendingCount})</button>
          <button class="chip ${state.reviewFilter === 'graded' ? 'active' : ''}" data-revfilter="graded">ตรวจแล้ว (${gradedCount})</button>
          <button class="chip ${state.reviewFilter === 'missing' ? 'active' : ''}" data-revfilter="missing">ยังไม่ส่ง (${missingCount})</button>
        </div>
        <button id="exportCsvBtn" class="btn btn-secondary btn-sm"><i data-lucide="download"></i> ส่งออกรายงานคะแนน (CSV)</button>
      </div>

      <section class="card-grid-4">
        ${state.submissions.slice(0, 3).map(s => `
          <article class="content-card ${s.status === 'pending' ? 'highlight' : ''}" data-grade-sub="${s.id}">
            <div class="card-top">
              <div class="card-meta-row">
                <div class="card-icon ${s.status === 'graded' ? 'success' : ''}"><i data-lucide="${s.status === 'graded' ? 'user-check' : 'file-text'}"></i></div>
                <span class="badge badge-neutral">เลขที่ ${s.no}</span>
              </div>
              <h4 class="card-title">${s.name} (${s.room})</h4>
              <p class="card-desc">${s.summary}</p>
            </div>
            <div class="card-bottom">
              <div class="card-divider"></div>
              <div class="card-footer-row">
                <span class="badge badge-${s.status === 'graded' ? 'success' : 'warning'}">
                  ${s.status === 'graded' ? `ตรวจแล้ว (${s.score}/${s.max})` : 'รอตรวจให้คะแนน'}
                </span>
                <span class="card-arrow"><i data-lucide="arrow-up-right"></i></span>
              </div>
            </div>
          </article>
        `).join('')}

        <article class="content-card" id="summaryExportCard">
          <div class="card-top">
            <div class="card-meta-row">
              <div class="card-icon"><i data-lucide="bar-chart-2"></i></div>
              <span class="badge badge-neutral">ภาพรวมห้อง</span>
            </div>
            <h4 class="card-title">สรุปผลการส่งงานทั้งห้อง ม.4/1</h4>
            <p class="card-desc">ส่งออกตารางคะแนนรวมทั้งห้องเป็นไฟล์ CSV สำหรับเปิดใน Microsoft Excel หรือ Google Sheets</p>
          </div>
          <div class="card-bottom">
            <div class="card-divider"></div>
            <div class="card-footer-row">
              <span class="badge badge-accent">ส่งออกรายงานทันที</span>
              <span class="card-arrow"><i data-lucide="download"></i></span>
            </div>
          </div>
        </article>
      </section>

      <section class="table-card">
        <div class="table-card-header">
          <h3 class="section-title">คิวตรวจงานและบันทึกคะแนนอย่างรวดเร็ว (ห้อง ม.4/1)</h3>
          <span class="badge badge-warning">รอตรวจ ${pendingCount} รายการ</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>เลขที่</th>
                <th>ชื่อ-สกุล นักเรียน</th>
                <th>ชื่องานที่ส่ง</th>
                <th>เวลาที่ส่ง</th>
                <th>สถานะ</th>
                <th>คะแนน</th>
                <th>ดำเนินการ</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(s => `
                <tr>
                  <td style="color:var(--text-muted);font-weight:600;">${s.no}</td>
                  <td><strong>${s.name}</strong></td>
                  <td style="color:var(--text-muted);">${s.task}</td>
                  <td style="color:var(--text-muted);">${s.time}</td>
                  <td>
                    <span class="badge badge-${s.status === 'graded' ? 'success' : s.status === 'pending' ? 'warning' : 'danger'}">
                      ${s.status === 'graded' ? 'ตรวจแล้ว' : s.status === 'pending' ? 'รอตรวจ' : 'ยังไม่ส่ง'}
                    </span>
                  </td>
                  <td><strong style="color:${s.status === 'graded' ? 'var(--status-success)' : 'var(--text-muted)'};">${s.score !== null ? `${s.score} / ${s.max}` : `— / ${s.max}`}</strong></td>
                  <td>
                    ${s.status === 'missing'
                      ? `<button class="btn btn-secondary btn-sm" data-remind-sub="${s.name}">ส่งแจ้งเตือน</button>`
                      : `<button class="btn ${s.status === 'pending' ? 'btn-primary' : 'btn-secondary'} btn-sm" data-grade-sub="${s.id}">${s.status === 'pending' ? 'ตรวจให้คะแนน' : 'แก้ไขคะแนน'}</button>`}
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
// VIEW 6: TEACHER — คลังบทเรียน & ข้อสอบ (Curriculum Manager — Bonus!)
// =====================================================================
function renderTeacherCurriculum() {
  return `
    <div class="workspace-inner">
      <section class="hero-card">
        <div class="hero-left">
          <div><span class="badge badge-accent"><i data-lucide="library"></i> มุมมองครูผู้สอน · คลังบทเรียน & ข้อสอบ</span></div>
          <h2 class="hero-title">จัดการสื่อการสอนประกอบคอมพิวเตอร์ (8 บทเรียน)</h2>
          <p class="hero-desc">ควบคุมการเปิด-ปิดการเข้าถึงบทเรียนสำหรับนักเรียน ดูตัวอย่างเนื้อหา และจัดการคลังข้อสอบท้ายบทเรียน</p>
        </div>
        <div class="hero-stats">
          <div class="stat-box"><span class="stat-label">เผยแพร่แล้ว</span><span class="stat-value">${state.lessons.filter(l => l.published).length} / 8 บท</span></div>
          <div class="stat-box"><span class="stat-label">คลังข้อสอบ</span><span class="stat-value">45 ข้อ</span></div>
        </div>
      </section>

      <section class="table-card">
        <div class="table-card-header">
          <h3 class="section-title">รายการบทเรียนทั้งหมดในหลักสูตร</h3>
          <span class="section-sub">สลับสถานะการเผยแพร่จะมีผลกับหน้าจอนักเรียนทันที</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>บทที่</th>
                <th>ชื่อบทเรียน</th>
                <th>ระยะเวลา</th>
                <th>สถานะเผยแพร่</th>
                <th>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              ${state.lessons.map(l => `
                <tr>
                  <td><span class="badge badge-neutral">${l.num}</span></td>
                  <td><strong>${l.title}</strong><div style="font-size:11.5px;color:var(--text-muted);">${l.desc}</div></td>
                  <td style="color:var(--text-muted);">${l.time}</td>
                  <td><span class="badge badge-${l.published ? 'success' : 'neutral'}">${l.published ? 'เปิดให้นักเรียนเรียน' : 'ซ่อนไว้ชั่วคราว'}</span></td>
                  <td>
                    <div style="display:flex;gap:8px;">
                      <button class="btn btn-secondary btn-sm" data-open-lesson="${l.id}">ดูตัวอย่าง</button>
                      <button class="btn btn-soft btn-sm" data-toggle-pub="${l.id}">${l.published ? 'ซ่อนบทเรียน' : 'เปิดเผยแพร่'}</button>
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
// INTERACTIVE MODALS & EVENT WIRING
// =====================================================================
function openLessonModal(lessonId) {
  const l = state.lessons.find(x => x.id === Number(lessonId));
  if (!l) return;
  openModal({
    badge: `${l.num} • ระยะเวลา ${l.time}`,
    tone: l.pct === 100 ? 'success' : 'accent',
    title: l.title,
    bodyHTML: `
      <p style="margin:0;color:var(--text-muted);">${l.desc}</p>
      <div class="mini-stat-card">
        <strong>ขั้นตอนและสาระสำคัญของบทเรียน</strong>
        <ol class="step-list">
          ${l.steps.map(s => `<li>${s}</li>`).join('')}
        </ol>
      </div>
      <div class="tip-callout">
        <strong>ข้อควรระวังและเทคนิคจากครูผู้สอน</strong>
        ${l.tip}
      </div>
    `,
    footerHTML: `
      <button class="btn btn-secondary" id="modalCancelBtn">ปิดหน้าต่าง</button>
      ${state.role === 'student' ? `
        <button class="btn btn-soft" id="modalGoLabBtn"><i data-lucide="cpu"></i> ไปฝึกในห้องจำลอง</button>
        <button class="btn btn-primary" id="modalCompleteLessonBtn">
          <i data-lucide="check-circle-2"></i> ${l.pct === 100 ? 'เรียนจบแล้ว (ทบทวนเสร็จสิ้น)' : 'ทำเครื่องหมายว่าเรียนจบแล้ว (100%)'}
        </button>
      ` : ''}
    `
  });

  document.getElementById('modalCancelBtn').onclick = closeModal;
  const goLab = document.getElementById('modalGoLabBtn');
  if (goLab) goLab.onclick = () => { closeModal(); state.view = 'lab'; renderAll(); };
  const doneBtn = document.getElementById('modalCompleteLessonBtn');
  if (doneBtn) {
    doneBtn.onclick = () => {
      l.pct = 100;
      closeModal();
      renderAll();
      showToast(`บันทึกความคืบหน้า ${l.num} เรียนจบแล้ว (100%)`);
    };
  }
}

function openPostTestModal() {
  openModal({
    badge: 'แบบทดสอบหลังเรียน (Post-Test • 20 คะแนน)',
    tone: 'accent',
    title: 'แบบทดสอบวัดผลสัมฤทธิ์การประกอบคอมพิวเตอร์',
    bodyHTML: `
      <p style="margin:0;color:var(--text-muted);">ตอบคำถามทั้ง 5 ข้อด้านล่าง (ข้อละ 4 คะแนน รวม 20 คะแนน) ระบบจะตรวจและอัปเดตคะแนนทันที</p>
      <form id="postTestForm" style="display:flex;flex-direction:column;gap:14px;">
        ${POST_TEST_QUESTIONS.map((item, qi) => `
          <div class="mini-stat-card">
            <strong>${item.q}</strong>
            ${item.options.map((opt, oi) => `
              <label class="quiz-option">
                <input type="radio" name="q${qi}" value="${oi}" required />
                <span>${opt}</span>
              </label>
            `).join('')}
          </div>
        `).join('')}
      </form>
    `,
    footerHTML: `
      <button class="btn btn-secondary" id="modalCancelBtn">ยกเลิก</button>
      <button class="btn btn-primary" id="submitQuizBtn"><i data-lucide="check"></i> ส่งคำตอบและตรวจคะแนน</button>
    `
  });

  document.getElementById('modalCancelBtn').onclick = closeModal;
  document.getElementById('submitQuizBtn').onclick = () => {
    const form = document.getElementById('postTestForm');
    if (!form.reportValidity()) return;
    let correct = 0;
    POST_TEST_QUESTIONS.forEach((item, qi) => {
      const checked = form.querySelector(`input[name="q${qi}"]:checked`);
      if (checked && Number(checked.value) === item.ans) correct++;
    });
    const score = correct * 4;
    const post = state.grades.find(g => g.id === 'posttest');
    post.score = score;
    post.date = 'วันนี้ (ตรวจอัตโนมัติ)';
    post.status = score >= 12 ? 'ผ่านเกณฑ์' : 'ควรทบทวน';
    post.tone = score >= 12 ? 'success' : 'warning';
    post.feedback = `ตอบถูก ${correct} จาก 5 ข้อ — ระบบบันทึกคะแนนเรียบร้อยแล้ว`;
    closeModal();
    renderAll();
    showToast(`ส่งแบบทดสอบสำเร็จ! คุณได้ ${score} / 20 คะแนน`);
  };
}

function openCreateAssignmentModal() {
  openModal({
    badge: 'มอบหมายงานใหม่',
    tone: 'accent',
    title: 'สร้างใบงาน / แบบทดสอบให้นักเรียน',
    bodyHTML: `
      <form id="createAssignForm" style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-group">
          <label>ชื่อใบงานหรือแบบทดสอบ</label>
          <input class="form-control" name="title" placeholder="เช่น ใบงานที่ 03: ออกแบบ Airflow และคำนวณวัตต์ PSU" required />
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label>ประเภทงาน</label>
            <select class="form-control" name="type">
              <option value="ใบงาน">ใบงาน</option>
              <option value="แบบทดสอบ">แบบทดสอบ</option>
              <option value="ปฏิบัติการ">ปฏิบัติการ (Virtual Lab)</option>
            </select>
          </div>
          <div class="form-group">
            <label>คะแนนเต็ม</label>
            <input class="form-control" type="number" name="maxScore" value="20" min="5" max="100" required />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label>ห้องเรียนเป้าหมาย</label>
            <select class="form-control" name="room">
              <option value="all">ทุกห้อง (ม.4/1 - ม.4/4)</option>
              <option value="ม.4/1">เฉพาะ ม.4/1</option>
              <option value="ม.4/2">เฉพาะ ม.4/2</option>
              <option value="ม.4/3">เฉพาะ ม.4/3</option>
              <option value="ม.4/4">เฉพาะ ม.4/4</option>
            </select>
          </div>
          <div class="form-group">
            <label>กำหนดส่ง</label>
            <input class="form-control" name="due" value="30 ธ.ค." required />
          </div>
        </div>
      </form>
    `,
    footerHTML: `
      <button class="btn btn-secondary" id="modalCancelBtn">ยกเลิก</button>
      <button class="btn btn-primary" id="saveAssignBtn"><i data-lucide="plus"></i> บันทึกและมอบหมายงาน</button>
    `
  });

  document.getElementById('modalCancelBtn').onclick = closeModal;
  document.getElementById('saveAssignBtn').onclick = () => {
    const form = document.getElementById('createAssignForm');
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const roomChoice = fd.get('room');
    const rooms = roomChoice === 'all' ? ['ม.4/1','ม.4/2','ม.4/3','ม.4/4'] : [roomChoice];
    state.assignments.unshift({
      id: 'a' + Date.now(),
      tag: fd.get('type'),
      icon: fd.get('type') === 'แบบทดสอบ' ? 'help-circle' : 'layers',
      title: fd.get('title'),
      rooms,
      due: fd.get('due'),
      submitted: 0,
      total: rooms.length * 40,
      status: 'กำลังเปิดรับงาน',
      tone: 'accent',
      maxScore: Number(fd.get('maxScore'))
    });
    closeModal();
    renderAll();
    showToast('มอบหมายงานใหม่เรียบร้อยแล้ว');
  };
}

function openQuickGradeModal(subId) {
  const s = state.submissions.find(x => x.id === subId);
  if (!s) return;
  openModal({
    badge: `เลขที่ ${s.no} • ${s.room}`,
    tone: s.status === 'graded' ? 'success' : 'warning',
    title: `ตรวจให้คะแนน: ${s.name}`,
    bodyHTML: `
      <div class="mini-stat-card">
        <strong>${s.task}</strong>
        <span style="color:var(--text-muted);font-size:12px;">เวลาที่ส่ง: ${s.time}</span>
        <div style="margin-top:4px;font-size:12.5px;">${s.summary}</div>
      </div>
      <form id="gradeSubForm" style="display:flex;flex-direction:column;gap:12px;">
        <div class="form-group">
          <label>คะแนนที่ได้ (เต็ม ${s.max} คะแนน)</label>
          <input class="form-control" type="number" name="score" min="0" max="${s.max}" value="${s.score !== null ? s.score : Math.round(s.max * 0.9)}" required />
        </div>
        <div class="form-group">
          <label>ข้อเสนอแนะถึงนักเรียน</label>
          <textarea class="form-control" name="note" rows="3" placeholder="เช่น จัดสเปกได้เหมาะสมและรองรับการอัปเกรดได้ดี">${s.note || 'เลือกอุปกรณ์เข้ากันได้ดีมาก อธิบายเหตุผลชัดเจน'}</textarea>
        </div>
      </form>
    `,
    footerHTML: `
      <button class="btn btn-secondary" id="modalCancelBtn">ยกเลิก</button>
      <button class="btn btn-primary" id="saveGradeBtn"><i data-lucide="check"></i> บันทึกคะแนน</button>
    `
  });

  document.getElementById('modalCancelBtn').onclick = closeModal;
  document.getElementById('saveGradeBtn').onclick = () => {
    const form = document.getElementById('gradeSubForm');
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    s.score = Number(fd.get('score'));
    s.note = fd.get('note');
    s.status = 'graded';
    closeModal();
    renderAll();
    showToast(`บันทึกคะแนนของ ${s.name} (${s.score}/${s.max}) เรียบร้อยแล้ว`);
  };
}

function exportGradesCsv() {
  const header = ['เลขที่', 'ชื่อ-สกุล', 'ห้อง', 'ชื่องาน', 'เวลาส่ง', 'สถานะ', 'คะแนน', 'คะแนนเต็ม', 'ข้อเสนอแนะ'];
  const rows = state.submissions.map(s => [
    s.no, s.name, s.room, s.task, s.time,
    s.status === 'graded' ? 'ตรวจแล้ว' : s.status === 'pending' ? 'รอตรวจ' : 'ยังไม่ส่ง',
    s.score ?? '', s.max, s.note
  ]);
  const csv = '\uFEFF' + [header, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'PC-Assembly-Lab-Gradebook-M4-1.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('ส่งออกไฟล์รายงานคะแนน CSV เรียบร้อยแล้ว');
}

// =====================================================================
// VIRTUAL LAB INTERACTION LOGIC
// =====================================================================
function tryInstallPart(slotKey) {
  if (!state.lab.esdOn) {
    state.lab.mistakes++;
    showToast('คำเตือนความปลอดภัย! กรุณากดสวมสายรัดป้องกันไฟฟ้าสถิต (ESD) ก่อนจับอุปกรณ์');
    renderWorkspace();
    return;
  }
  const part = LAB_PARTS.find(p => p.key === slotKey);
  if (!part) return;
  if (state.lab.installed[slotKey]) {
    showToast(`${part.name} ติดตั้งเรียบร้อยแล้ว`);
    return;
  }
  if (part.requires && part.requires.some(req => !state.lab.installed[req])) {
    state.lab.mistakes++;
    const missing = part.requires.find(req => !state.lab.installed[req]);
    const mp = LAB_PARTS.find(p => p.key === missing);
    showToast(`ลำดับยังไม่ถูกต้อง: กรุณาติดตั้ง ${mp.name} ก่อนติดตั้ง ${part.name}`);
    renderWorkspace();
    return;
  }

  state.lab.installed[slotKey] = true;
  const nextUninstalled = LAB_PARTS.find(p => !state.lab.installed[p.key]);
  if (nextUninstalled) state.lab.selectedPart = nextUninstalled.key;
  showToast(`ติดตั้ง ${part.name} ลงใน ${part.slotName} สำเร็จ!`);
  renderAll();
}

// =====================================================================
// MAIN WORKSPACE RENDER + EVENT BINDING
// =====================================================================
function renderWorkspace() {
  const ws = document.getElementById('mainWorkspace');
  if (state.role === 'student') {
    if (state.view === 'lessons') ws.innerHTML = renderStudentLessons();
    else if (state.view === 'lab') ws.innerHTML = renderStudentLab();
    else ws.innerHTML = renderStudentGrades();
  } else {
    if (state.view === 'assign') ws.innerHTML = renderTeacherAssign();
    else if (state.view === 'review') ws.innerHTML = renderTeacherReview();
    else ws.innerHTML = renderTeacherCurriculum();
  }

  refreshIcons();
  bindWorkspaceEvents();
}

function bindWorkspaceEvents() {
  const ws = document.getElementById('mainWorkspace');

  // Navigation shortcuts
  ws.querySelectorAll('[data-goto-view]').forEach(el => {
    el.addEventListener('click', () => {
      state.view = el.dataset.gotoView;
      renderAll();
    });
  });

  // Lesson filters & reader
  ws.querySelectorAll('[data-lfilter]').forEach(btn => {
    btn.addEventListener('click', () => { state.lessonFilter = btn.dataset.lfilter; renderWorkspace(); });
  });
  ws.querySelectorAll('[data-open-lesson]').forEach(el => {
    el.addEventListener('click', () => openLessonModal(el.dataset.openLesson));
  });

  // Virtual Lab handlers
  ws.querySelectorAll('[data-select-part]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.lab.selectedPart = btn.dataset.selectPart;
      renderWorkspace();
    });
  });
  ws.querySelectorAll('[data-install-slot]').forEach(btn => {
    btn.addEventListener('click', () => {
      const slot = btn.dataset.installSlot;
      state.lab.selectedPart = slot;
      tryInstallPart(slot);
    });
  });
  const toggleEsd = document.getElementById('toggleEsdBtn');
  if (toggleEsd) {
    toggleEsd.onclick = () => {
      state.lab.esdOn = !state.lab.esdOn;
      showToast(state.lab.esdOn ? 'สวมสายรัดป้องกันไฟฟ้าสถิตเรียบร้อยแล้ว' : 'ถอดสายรัด ESD ออกแล้ว (ระวังไฟฟ้าสถิต)');
      renderWorkspace();
    };
  }
  const quickInstall = document.getElementById('quickInstallBtn');
  if (quickInstall) {
    quickInstall.onclick = () => tryInstallPart(state.lab.selectedPart);
  }
  const runPost = document.getElementById('runPostBtn');
  if (runPost) {
    runPost.onclick = () => {
      state.lab.postPassed = true;
      showToast('POST Test ผ่านสมบูรณ์! เครื่องบูตเข้าหน้า BIOS ได้ปกติ');
      renderWorkspace();
    };
  }
  const resetLab = document.getElementById('resetLabBtn');
  if (resetLab) {
    resetLab.onclick = () => {
      state.lab = { esdOn: true, selectedPart: 'cpu', installed: { cpu: false, cooler: false, ram: false, m2: false, gpu: false, psu: false }, postPassed: false, mistakes: 0, submitted: false };
      showToast('รีเซ็ตห้องจำลองประกอบ PC เรียบร้อย เริ่มประกอบตั้งแต่ขั้นตอนที่ 1 ได้เลย');
      renderAll();
    };
  }
  const submitLab = document.getElementById('submitLabBtn');
  if (submitLab) {
    submitLab.onclick = () => {
      const stats = getLabStats();
      state.lab.submitted = true;
      const labGrade = state.grades.find(g => g.id === 'lab1');
      if (labGrade) {
        labGrade.score = stats.score;
        labGrade.date = 'วันนี้ (Virtual Lab)';
        labGrade.status = state.lab.postPassed ? 'ผ่าน POST Test' : 'บันทึกแล้ว';
        labGrade.tone = state.lab.postPassed ? 'success' : 'accent';
        labGrade.feedback = state.lab.postPassed
          ? `ประกอบครบ 6 อุปกรณ์ ผ่าน POST Test สำเร็จ (${stats.score}/40 คะแนน)`
          : `ติดตั้งแล้ว ${stats.count}/6 อุปกรณ์ สามารถกลับมาทำต่อให้ผ่าน POST Test ได้`;
      }
      showToast(`บันทึกคะแนนปฏิบัติการ ${stats.score} / 40 คะแนน ลงในหน้าตรวจสอบคะแนนแล้ว`);
      renderWorkspace();
    };
  }

  // Grades handlers
  ws.querySelectorAll('[data-grade-action]').forEach(el => {
    el.addEventListener('click', () => {
      const id = el.dataset.gradeAction;
      if (id === 'posttest') openPostTestModal();
      else if (id === 'lab1') { state.view = 'lab'; renderAll(); }
      else showToast('แสดงรายละเอียดคะแนนในตารางด้านล่างเรียบร้อยแล้ว');
    });
  });
  const printBtn = document.getElementById('printGradeBtn');
  if (printBtn) printBtn.onclick = () => window.print();

  // Teacher Assign handlers
  ws.querySelectorAll('[data-rfilter]').forEach(btn => {
    btn.addEventListener('click', () => { state.roomFilter = btn.dataset.rfilter; renderWorkspace(); });
  });
  const openCreate1 = document.getElementById('openCreateAssignBtn');
  const openCreate2 = document.getElementById('createAssignCard');
  if (openCreate1) openCreate1.onclick = openCreateAssignmentModal;
  if (openCreate2) openCreate2.onclick = openCreateAssignmentModal;

  // Teacher Review handlers
  ws.querySelectorAll('[data-revfilter]').forEach(btn => {
    btn.addEventListener('click', () => { state.reviewFilter = btn.dataset.revfilter; renderWorkspace(); });
  });
  ws.querySelectorAll('[data-grade-sub]').forEach(el => {
    el.addEventListener('click', () => openQuickGradeModal(el.dataset.gradeSub));
  });
  ws.querySelectorAll('[data-remind-sub]').forEach(el => {
    el.addEventListener('click', () => showToast(`ส่งการแจ้งเตือนกำหนดส่งงานถึง ${el.dataset.remindSub} แล้ว`));
  });
  const csvBtn = document.getElementById('exportCsvBtn');
  const sumCard = document.getElementById('summaryExportCard');
  if (csvBtn) csvBtn.onclick = exportGradesCsv;
  if (sumCard) sumCard.onclick = exportGradesCsv;

  // Teacher Curriculum toggle
  ws.querySelectorAll('[data-toggle-pub]').forEach(btn => {
    btn.addEventListener('click', () => {
      const l = state.lessons.find(x => x.id === Number(btn.dataset.togglePub));
      if (!l) return;
      l.published = !l.published;
      showToast(`${l.published ? 'เปิดเผยแพร่' : 'ซ่อน'} ${l.num} เรียบร้อยแล้ว`);
      renderWorkspace();
    });
  });
}

function renderAll() {
  applyTheme();
  renderSidebar();
  renderNotifications();
  renderWorkspace();
}

// =====================================================================
// GLOBAL SHELL LISTENERS (Role Switch, Popovers, Search, Mobile Drawer)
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
    pop.style.top = 'auto';
    pop.style.right = 'auto';
    pop.style.left = '14px';
    pop.style.bottom = '84px';
  } else {
    const rect = anchorEl.getBoundingClientRect();
    pop.style.bottom = 'auto';
    pop.style.left = 'auto';
    pop.style.top = `${rect.bottom + 8}px`;
    pop.style.right = `${Math.max(16, window.innerWidth - rect.right)}px`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Role Switcher
  document.querySelectorAll('.role-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const nextRole = tab.dataset.role;
      if (nextRole === state.role) return;
      state.role = nextRole;
      state.view = nextRole === 'student' ? 'lessons' : 'assign';
      state.search = '';
      document.getElementById('globalSearch').value = '';
      renderAll();
      showToast(`สลับเป็นมุมมอง${nextRole === 'student' ? 'นักเรียน' : 'ครูผู้สอน'}แล้ว`);
    });
  });

  // Theme Popover Triggers & Swatches
  document.getElementById('topThemeBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleThemePopover(e.currentTarget, false);
  });
  document.getElementById('sidebarThemeBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleThemePopover(e.currentTarget, true);
  });
  document.getElementById('closeThemePopover').addEventListener('click', () => {
    document.getElementById('themePopover').hidden = true;
  });

  document.querySelectorAll('.surface-swatch').forEach(btn => {
    btn.addEventListener('click', () => {
      state.surface = btn.dataset.surface;
      applyTheme();
    });
  });
  document.querySelectorAll('.accent-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      state.accent = btn.dataset.accent;
      applyTheme();
    });
  });

  // Notifications Popover
  document.getElementById('notifBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('themePopover').hidden = true;
    const np = document.getElementById('notifPopover');
    np.hidden = !np.hidden;
  });
  document.getElementById('markAllReadBtn').addEventListener('click', () => {
    state.notificationsRead = true;
    renderNotifications();
    showToast('อ่านการแจ้งเตือนทั้งหมดแล้ว');
  });

  // Close popovers on outside click
  document.addEventListener('click', (e) => {
    const tp = document.getElementById('themePopover');
    const np = document.getElementById('notifPopover');
    if (!tp.hidden && !tp.contains(e.target)) tp.hidden = true;
    if (!np.hidden && !np.contains(e.target)) np.hidden = true;
  });

  // Global Search
  document.getElementById('globalSearch').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderWorkspace();
  });

  // Modal Close
  document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'modalOverlay') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      document.getElementById('themePopover').hidden = true;
      document.getElementById('notifPopover').hidden = true;
    }
  });

  // Mobile Drawer
  document.getElementById('openSidebarBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('open');
  });
  document.getElementById('closeSidebarBtn').addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebarOverlay').addEventListener('click', closeMobileSidebar);

  renderAll();
});
