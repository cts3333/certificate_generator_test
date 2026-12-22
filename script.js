// 获取DOM元素
const clinicNameInput = document.getElementById('clinicName');
const certYearInput = document.getElementById('certYear');
const certMonthInput = document.getElementById('certMonth');
const generateBtn = document.getElementById('generateBtn');
const downloadBtn = document.getElementById('downloadBtn');
const canvas = document.getElementById('certificateCanvas');
const ctx = canvas.getContext('2d');
const namePositionSlider = document.getElementById('namePosition');
const positionValue = document.getElementById('positionValue');

let certificateImage = null;
let nameYOffset = -17;

const CERT_TEMPLATE_WIDTH = 4724;
const CERT_TEMPLATE_HEIGHT = 3543;

// 诊所名称：与原工具一致
const CLINIC_FONT_FAMILY = '"Source Han Serif SC", "Noto Serif SC", "思源宋体", serif';
const CLINIC_FONT_SIZE_ON_CANVAS = 32;
const CLINIC_COLOR = '#294980';

// 发证年月：底图公司名为宋体（SimSun / 宋体）；年月同系、加粗。Web 端以 Noto Serif SC 作后备
const DATE_FONT_FAMILY = '"SimSun", "宋体", "NSimSun", "STSong", "Noto Serif SC", serif';
const FOOTER_TEXT_RIGHT_X_RATIO = 4020 / CERT_TEMPLATE_WIDTH;
const DATE_ANCHOR_Y_RATIO = 2896.5 / CERT_TEMPLATE_HEIGHT;
const DATE_FONT_SIZE_ON_TEMPLATE = 76;
const DATE_COLOR = '#2c2c2c';

const CERTIFICATE_IMAGE_URL =
    'https://ysbwebtencent.ysbang.cn/files/2026/12/22/59406db3-e495-4427-b665-b89ca584337e.jpg';
const CERTIFICATE_IMAGE_LOCAL = 'certificate-template.jpg';

function initDefaultIssueDate() {
    const now = new Date();
    certYearInput.value = String(now.getFullYear());
    certMonthInput.value = String(now.getMonth() + 1);
}

function resolveCertificateImageSrc() {
    const host = window.location.hostname;
    if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        window.location.protocol === 'file:'
    ) {
        return CERTIFICATE_IMAGE_LOCAL;
    }
    return CERTIFICATE_IMAGE_URL;
}

function validateCertificateDate() {
    const year = parseInt(certYearInput.value, 10);
    const month = parseInt(certMonthInput.value, 10);
    if (!Number.isFinite(year) || year < 2000 || year > 2099) {
        return false;
    }
    if (!Number.isFinite(month) || month < 1 || month > 12) {
        return false;
    }
    return true;
}

function getCertificateDateText() {
    if (!validateCertificateDate()) {
        return null;
    }
    const year = parseInt(certYearInput.value, 10);
    const month = parseInt(certMonthInput.value, 10);
    return `${year}年${String(month).padStart(2, '0')}月`;
}

function getClinicName() {
    return clinicNameInput.value.trim() || '万州乔正胜诊所';
}

function getTemplateScale(drawHeight) {
    const templateHeight =
        certificateImage && certificateImage.naturalHeight
            ? certificateImage.naturalHeight
            : CERT_TEMPLATE_HEIGHT;
    return drawHeight / templateHeight;
}

function drawClinicName(targetCtx, width, height, nameScale) {
    const fontSize = CLINIC_FONT_SIZE_ON_CANVAS * nameScale;
    targetCtx.font = `bold ${fontSize}px ${CLINIC_FONT_FAMILY}`;
    targetCtx.fillStyle = CLINIC_COLOR;
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';
    targetCtx.fillText(
        getClinicName(),
        width / 2,
        height / 2 + nameYOffset * nameScale
    );
}

function drawDateText(targetCtx, width, height) {
    const dateText = getCertificateDateText();
    if (!dateText) {
        return;
    }

    const scale = getTemplateScale(height);
    const fontSize = Math.max(12, Math.round(DATE_FONT_SIZE_ON_TEMPLATE * scale));

    targetCtx.font = `bold ${fontSize}px ${DATE_FONT_FAMILY}`;
    targetCtx.fillStyle = DATE_COLOR;
    targetCtx.textAlign = 'right';
    targetCtx.textBaseline = 'alphabetic';

    const anchorX = width * FOOTER_TEXT_RIGHT_X_RATIO;
    const anchorY = height * DATE_ANCHOR_Y_RATIO;
    const metrics = targetCtx.measureText(dateText);
    const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.85;
    const descent = metrics.actualBoundingBoxDescent || fontSize * 0.15;
    const textTop = anchorY - (ascent + descent) / 2;
    targetCtx.fillText(dateText, anchorX, textTop + ascent);
}

function redrawCanvas() {
    if (!certificateImage || !certificateImage.complete) {
        return;
    }

    ctx.drawImage(certificateImage, 0, 0, canvas.width, canvas.height);
    drawClinicName(ctx, canvas.width, canvas.height, 1);
    drawDateText(ctx, canvas.width, canvas.height);
}

function preloadCanvasFonts(drawHeight, nameScale) {
    const scale = getTemplateScale(drawHeight);
    const dateFontSize = Math.max(12, Math.round(DATE_FONT_SIZE_ON_TEMPLATE * scale));
    const clinicFontSize = CLINIC_FONT_SIZE_ON_CANVAS * nameScale;
    if (!document.fonts || !document.fonts.load) {
        return Promise.resolve();
    }
    return Promise.all([
        document.fonts.load(`bold ${clinicFontSize}px ${CLINIC_FONT_FAMILY}`),
        document.fonts.load(`bold ${dateFontSize}px ${DATE_FONT_FAMILY}`),
    ]);
}

function loadCertificateImage() {
    certificateImage = new Image();
    certificateImage.crossOrigin = 'anonymous';

    certificateImage.onload = function () {
        preloadCanvasFonts(canvas.height, 1).finally(redrawCanvas);
    };

    certificateImage.onerror = function () {
        if (certificateImage.dataset.fallbackApplied === '1') {
            console.error('证书底图加载失败');
            alert('证书底图加载失败，请检查网络或本地 certificate-template.jpg');
            return;
        }
        certificateImage.dataset.fallbackApplied = '1';
        certificateImage.src = certificateImage.src.includes(CERTIFICATE_IMAGE_LOCAL)
            ? CERTIFICATE_IMAGE_URL
            : CERTIFICATE_IMAGE_LOCAL;
    };

    certificateImage.src = resolveCertificateImageSrc();
}

function generateCertificate() {
    const clinicName = clinicNameInput.value.trim();

    if (!clinicName) {
        alert('请输入诊所名称');
        return;
    }

    if (!certificateImage || !certificateImage.complete) {
        alert('证书模板图片尚未加载完成，请稍后再试');
        return;
    }

    if (!validateCertificateDate()) {
        alert('请填写有效的发证年月（年：2000–2099，月：1–12）');
        return;
    }

    redrawCanvas();
    downloadBtn.disabled = false;
    alert('合格证生成成功，可以下载了！');
}

function downloadCertificate() {
    if (!validateCertificateDate()) {
        alert('请填写有效的发证年月后再下载');
        return;
    }

    try {
        const link = document.createElement('a');
        link.download = '设备操作培训合格证.jpg';

        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        const scaleFactor = 2;

        tempCanvas.width = canvas.width * scaleFactor;
        tempCanvas.height = canvas.height * scaleFactor;
        tempCtx.imageSmoothingEnabled = true;
        tempCtx.imageSmoothingQuality = 'high';

        tempCtx.drawImage(certificateImage, 0, 0, tempCanvas.width, tempCanvas.height);
        drawClinicName(tempCtx, tempCanvas.width, tempCanvas.height, scaleFactor);
        drawDateText(tempCtx, tempCanvas.width, tempCanvas.height);

        link.href = tempCanvas.toDataURL('image/jpeg', 1.0);
        link.click();
    } catch (error) {
        console.error('下载失败:', error);
        alert('下载失败，请重试');
    }
}

initDefaultIssueDate();

window.addEventListener('load', loadCertificateImage);
generateBtn.addEventListener('click', generateCertificate);
downloadBtn.addEventListener('click', downloadCertificate);

clinicNameInput.addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        generateCertificate();
    }
});

[certYearInput, certMonthInput].forEach(function (input) {
    input.addEventListener('change', redrawCanvas);
    input.addEventListener('input', redrawCanvas);
});

namePositionSlider.addEventListener('input', function () {
    nameYOffset = parseInt(namePositionSlider.value, 10);
    positionValue.textContent = nameYOffset;
    redrawCanvas();
});

positionValue.textContent = nameYOffset;
namePositionSlider.value = nameYOffset;