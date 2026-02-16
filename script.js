const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbzCt_IsG1KuXnfSm2_oaNHAsQo1XJmrm7nxjmtUpOnfeoJZnU7YU4agU7c5LNt8qlJu3A/exec"; 

const timeTable = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00", "23:00"];

// --- 1. ฟังก์ชันอัปเดตเวลาว่าง (แก้ไขให้เช็คสนามด้วย) ---
async function updateAvailableSlots() {
    const date = document.getElementById('bookingDate').value;
    const court = document.getElementById('courtId').value;
    const startSelect = document.getElementById('startTime');
    const statusMsg = document.getElementById('statusMessage');

    if (!date) return;
    statusMsg.innerText = "กำลังตรวจสอบเวลาว่าง...";

    try {
        // ดึงข้อมูล Busy Slots จาก Server
        const res = await fetch(`${WEB_APP_URL}?action=getBusySlots&date=${date}`);
        const busySlots = await res.json();

        // กรองเฉพาะเวลาที่ "ไม่ว่าง" ของสนามที่เลือก (court)
        const availableStartTimes = timeTable.filter(time => {
            const currentT = parseInt(time.replace(':', ''));
            return !busySlots.some(busy => {
                // ต้องเช็คด้วยว่าสนามตรงกันไหม (สำคัญ!)
                if (busy.courtId !== court) return false;

                const s = parseInt(busy.start.replace(':', ''));
                const e = parseInt(busy.end.replace(':', ''));
                const endVal = (busy.end === "00:00") ? 2400 : e;
                return currentT >= s && currentT < endVal;
            });
        });

        startSelect.innerHTML = availableStartTimes.length 
            ? availableStartTimes.map(t => `<option value="${t}">${t}</option>`).join('')
            : "<option disabled>สนามเต็มทุกช่วงเวลา</option>";
        
        statusMsg.innerText = "";
        updateEndTimeOptions(); 

    } catch (err) {
        statusMsg.innerText = "เกิดข้อผิดพลาดในการโหลดข้อมูล";
    }
}

// --- 2. ฟังก์ชันบีบอัดรูปภาพ (ตัวแก้ปัญหาอัปโหลดจากมือถือไม่ได้) ---
async function compressImage(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 800; // ย่อขนาดให้กว้างไม่เกิน 800px
                let width = img.width;
                let height = img.height;

                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                // ส่งค่ากลับเป็น Base64 ที่บีบอัดเหลือคุณภาพ 70%
                resolve(canvas.toDataURL('image/jpeg', 0.7));
            };
        };
    });
}

// --- 3. ฟังก์ชันส่งข้อมูลจองและสลิป (ตัวอย่างการเรียกใช้) ---
async function handleBooking() {
    const fileInput = document.getElementById('slipInput'); // ID ของช่องเลือกรูปสลิป
    
    // หากมีการเลือกไฟล์ ให้บีบอัดก่อนส่ง
    let slipBase64 = "";
    if (fileInput && fileInput.files.length > 0) {
        statusMsg.innerText = "⏳ กำลังประมวลผลรูปภาพ...";
        slipBase64 = await compressImage(fileInput.files[0]);
    }

    // ส่วนของ Payload ที่จะส่งไปหา doPost ใน Apps Script
    // (ปรับใช้ตามฟังก์ชันจองของคุณ)
}

function updateEndTimeOptions() {
    const start = document.getElementById('startTime').value;
    const endSelect = document.getElementById('endTime');
    if (!start) return;

    const startIdx = timeTable.indexOf(start);
    let options = "";
    for (let i = startIdx + 1; i < timeTable.length; i++) {
        options += `<option value="${timeTable[i]}">${timeTable[i]}</option>`;
    }
    options += `<option value="00:00">00:00</option>`;
    endSelect.innerHTML = options;
}