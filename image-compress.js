// ฟังก์ชันสำหรับ compress และ resize รูปภาพก่อนอัปโหลด
// ใช้เพื่อลดขนาดไฟล์ให้ไม่เกิน 49 KB (50,000 characters)

/**
 * Compress และ resize รูปภาพ
 * @param {File} file - ไฟล์รูปภาพ
 * @param {number} maxSizeKB - ขนาดสูงสุด (KB) default: 40
 * @param {number} maxWidth - ความกว้างสูงสุด (px) default: 1200
 * @param {number} quality - JPEG quality (0-1) default: 0.7
 * @returns {Promise<string>} - base64 data URL
 */
async function compressImage(file, maxSizeKB = 40, maxWidth = 1200, quality = 0.7) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            const img = new Image();
            
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                
                // Resize ถ้าใหญ่เกิน maxWidth
                if (width > maxWidth || height > maxWidth) {
                    if (width > height) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    } else {
                        width = (width * maxWidth) / height;
                        height = maxWidth;
                    }
                }
                
                canvas.width = width;
                canvas.height = height;
                
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                
                // ลอง compress ด้วย quality ต่างๆ จนได้ขนาดที่ต้องการ
                let currentQuality = quality;
                let dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
                let sizeKB = (dataUrl.length * 3) / 4 / 1024; // ประมาณขนาด base64
                
                // ถ้ายังใหญ่เกินไป ให้ลด quality
                if (sizeKB > maxSizeKB) {
                    const maxAttempts = 10;
                    let attempts = 0;
                    
                    while (sizeKB > maxSizeKB && currentQuality > 0.1 && attempts < maxAttempts) {
                        currentQuality -= 0.1;
                        dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
                        sizeKB = (dataUrl.length * 3) / 4 / 1024;
                        attempts++;
                    }
                    
                    // ถ้ายังใหญ่เกินไป ให้ resize อีกครั้ง
                    if (sizeKB > maxSizeKB) {
                        const scale = Math.sqrt(maxSizeKB / sizeKB) * 0.9; // 0.9 = safety margin
                        width = Math.floor(width * scale);
                        height = Math.floor(height * scale);
                        
                        canvas.width = width;
                        canvas.height = height;
                        ctx.drawImage(img, 0, 0, width, height);
                        dataUrl = canvas.toDataURL('image/jpeg', 0.7);
                    }
                }
                
                console.log(`Image compressed: ${Math.round((dataUrl.length * 3) / 4 / 1024)} KB`);
                resolve(dataUrl);
            };
            
            img.onerror = () => {
                reject(new Error('Failed to load image'));
            };
            
            img.src = e.target.result;
        };
        
        reader.onerror = () => {
            reject(new Error('Failed to read file'));
        };
        
        reader.readAsDataURL(file);
    });
}

/**
 * ตัวอย่างการใช้งาน:
 * 
 * const fileInput = document.getElementById('slipImage');
 * const file = fileInput.files[0];
 * 
 * if (file) {
 *     const compressedImage = await compressImage(file, 40); // max 40 KB
 *     // ส่ง compressedImage ไปยัง server
 * }
 */