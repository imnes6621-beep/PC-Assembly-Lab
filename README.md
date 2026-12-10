# PC Assembly Lab — Interactive 3D Hardware Studio (Full-Stack)

เว็บแอปพลิเคชันสื่อการสอนประกอบคอมพิวเตอร์แบบ Interactive ที่ออกแบบใหม่ทั้งหมดให้ **เน้นภาพกราฟิก 3 มิติ ลดตัวอักษร แยกสิทธิ์ครู/นักเรียนจริงผ่าน Backend + Database** และแบ่งบทเรียนเป็นหัวข้อย่อย (Micro-Learning) พร้อมวิดีโอสาธิตสมบูรณ์และระบบล็อกการข้าม (Anti-Skip)

---

## สิ่งที่ปรับปรุงตามข้อเสนอแนะอาจารย์

1. **ออกแบบ UI ใหม่แบบ Visual-First (Original Top-Nav Hardware Studio)**
   - เปลี่ยนจากเลย์เอาต์ Sidebar ทั่วไป มาเป็น **Floating Glass Top Navbar + Visual 3D Cover Cards (2×2)** ที่มีภาพประกอบ 3 มิติเฉพาะของแต่ละบท (`assets/hero-workbench.jpg`, `assets/lesson-1.jpg`–`lesson-4.jpg`)
   - ลดข้อความยาว ๆ เปลี่ยนเป็น **การ์ดภาพจำ (Visual Cards) + Do/Don't Infographic + Mini Concept Check** ก่อนเข้าทำ Post-test
2. **แยกสิทธิ์ครูผู้สอน / นักเรียนจริง (Real Auth & Server-Enforced RBAC)**
   - **ลบแท็บสลับสิทธิ์ครู/นักเรียนออกถาวร** — หน้าเข้าสู่ระบบแบบ Split-Screen แยกช่อง **นักเรียน** และ **ครูผู้สอน**
   - บัญชีนักเรียนไม่สามารถเข้าหน้าครูได้ และหากเรียก API `/api/teacher/*` ฝั่งเซิร์ฟเวอร์จะปฏิเสธด้วย **HTTP 403 Forbidden** พร้อมบันทึก Audit Log
   - การสมัครบัญชีครูผู้สอนต้องใส่รหัสเชิญฝั่งเซิร์ฟเวอร์ (`TEACHER-PC2026`)
   - เปลี่ยนโทนสีแถบนำทางอัตโนมัติ (นักเรียน: น้ำเงิน Studio • ครูผู้สอน: กรมท่า-เขียว Command Center)
3. **Backend REST API + Persistent Database จริง (`server.js` + `db.js` + `data/database.json`)**
   - เข้ารหัสรหัสผ่านด้วย **Salted `crypto.scrypt`** และยืนยันตัวตนด้วย **HMAC-SHA256 Signed Bearer Token**
   - **ตรวจคะแนน Pre-test / Post-test ฝั่งเซิร์ฟเวอร์** (ไม่ส่งเฉลยมาที่เบราว์เซอร์)
   - บันทึกเวลาการรับชมวิดีโอแบบ Anti-Skip และผลคะแนนลง `data/database.json` แบบถาวร พร้อมหน้า **Backend & Audit Logs** ในมุมมองครู
4. **แบ่งเนื้อหา 4 บทเป็น 12 หัวข้อย่อย + วิดีโอสาธิตสมบูรณ์ (หัวข้อย่อย 1.1)**
   - **วิดีโอปฐมนิเทศ (บังคับ Anti-Skip)** → ปลดล็อกทั้ง 4 บทเรียน
   - **บทที่ 01:** อุปกรณ์หลักและการเตรียมพื้นที่ทำงาน (**1.1 วิดีโอสาธิตสมบูรณ์ 6 ฉาก 3D Spotlight + เสียงบรรยายไทย**, 1.2 ความเข้ากันได้, 1.3 ESD และพื้นที่ทำงาน)
   - **บทที่ 02:** การประกอบ CPU/Cooler, RAM/M.2 และติดตั้งลงเคสพร้อมเดินสายไฟ (`2.1`, `2.2`, `2.3`)
   - **บทที่ 03:** ตรวจสอบก่อนจ่ายไฟ, POST/Debug LED และ UEFI BIOS (`3.1`, `3.2`, `3.3`)
   - **บทที่ 04:** วิเคราะห์และแก้ไขปัญหาเปิดไม่ติด จอมืด และ BSOD (`4.1`, `4.2`, `4.3`)

---

## บัญชีทดสอบระบบ (Demo Credentials)

| บทบาท | รหัสผู้ใช้ | รหัสผ่าน | หมายเหตุ |
|---|---|---|---|
| **นักเรียน (เริ่มใหม่ 0%)** | `6604101` | `123456` | ใช้ทดสอบโฟลว์ตั้งแต่ Intro Video → Pre-test → 3 หัวข้อย่อย → Post-test |
| **นักเรียน (มีข้อมูลเรียนแล้ว)** | `6604102` | `123456` | เรียนจบครบ 4 บทแล้ว |
| **ครูผู้สอน (Command Center)** | `T-001` | `teacher123` | ดู Dashboard เรียลไทม์, ตรวจงาน, เปลี่ยนลิงก์วิดีโอ 13 คลิป, ดู Audit Logs |
| **รหัสเชิญสมัครครูใหม่** | `TEACHER-PC2026` | — | ตรวจสอบฝั่ง Backend (`POST /api/auth/register`) |

---

## วิธีรันใช้งานบนเครื่อง (Local)

```bash
npm start
# หรือ
node server.js
```

เปิดเบราว์เซอร์ที่ `http://localhost:4173` (ไม่ต้อง `npm install` เพิ่มเติม ใช้ Node.js Built-in 100%)

---

## วิธี Deploy ขึ้น Render.com ให้ Backend + Database ทำงานออนไลน์จริง

> **สำคัญ:** เนื่องจากระบบมี Backend REST API (`/api/*`) แล้ว บน Render.com ต้องสร้างเป็น **Web Service** (ไม่ใช่ Static Site) เพื่อให้ `node server.js` ทำงานได้จริง

1. อัปโหลดไฟล์ทั้งหมดขึ้น GitHub (รวมโฟลเดอร์ `assets/` และไฟล์ใหม่ `server.js`, `db.js`, `curriculum-data.js`, `render.yaml`, `index.html`, `styles.css`, `app.js`, `package.json`)
2. บน Render.com กด **New +** → **Web Service** → เชื่อมต่อ Repo `PC-Assembly-Lab`
3. ตั้งค่า:
   - **Runtime:** `Node`
   - **Build Command:** *(เว้นว่างได้)*
   - **Start Command:** `node server.js`
   - **Environment Variables:** `TEACHER_INVITE_CODE` = `TEACHER-PC2026`
4. กด **Create Web Service** รอจนสถานะขึ้น `Live`
