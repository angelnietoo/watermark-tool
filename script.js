const mediaInput = document.getElementById("mediaInput");
const watermarkInput = document.getElementById("watermarkInput");

const opacityInput = document.getElementById("opacityInput");
const sizeInput = document.getElementById("sizeInput");
const marginInput = document.getElementById("marginInput");
const positionInput = document.getElementById("positionInput");

const embeddedModeInput = document.getElementById("embeddedModeInput");
const repairXInput = document.getElementById("repairXInput");
const repairYInput = document.getElementById("repairYInput");
const repairWInput = document.getElementById("repairWInput");
const repairHInput = document.getElementById("repairHInput");

const opacityValue = document.getElementById("opacityValue");
const sizeValue = document.getElementById("sizeValue");
const marginValue = document.getElementById("marginValue");

const repairXValue = document.getElementById("repairXValue");
const repairYValue = document.getElementById("repairYValue");
const repairWValue = document.getElementById("repairWValue");
const repairHValue = document.getElementById("repairHValue");

const showWatermarkBtn = document.getElementById("showWatermarkBtn");
const hideWatermarkBtn = document.getElementById("hideWatermarkBtn");
const playPauseBtn = document.getElementById("playPauseBtn");
const toggleRepairBoxBtn = document.getElementById("toggleRepairBoxBtn");
const resetRepairBtn = document.getElementById("resetRepairBtn");
const downloadCleanBtn = document.getElementById("downloadCleanBtn");
const downloadWatermarkedBtn = document.getElementById("downloadWatermarkedBtn");

const statusText = document.getElementById("statusText");
const progressValue = document.getElementById("progressValue");
const progressFill = document.getElementById("progressFill");

const fileInfo = document.getElementById("fileInfo");
const typeBadge = document.getElementById("typeBadge");
const emptyState = document.getElementById("emptyState");

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const videoElement = document.getElementById("videoElement");

const repairCanvas = document.createElement("canvas");
const repairCtx = repairCanvas.getContext("2d");

let originalFile = null;
let originalImage = null;
let watermarkImage = null;
let mediaType = null;
let mediaObjectUrl = null;
let watermarkVisible = true;
let repairBoxVisible = true;
let isExporting = false;
let previewAnimationId = null;

disableButtons();

mediaInput.addEventListener("change", handleMediaUpload);
watermarkInput.addEventListener("change", handleWatermarkUpload);

opacityInput.addEventListener("input", updateControls);
sizeInput.addEventListener("input", updateControls);
marginInput.addEventListener("input", updateControls);
positionInput.addEventListener("change", redrawPreview);

embeddedModeInput.addEventListener("change", function () {
    repairBoxVisible = embeddedModeInput.value !== "none";
    redrawPreview();
});

repairXInput.addEventListener("input", updateControls);
repairYInput.addEventListener("input", updateControls);
repairWInput.addEventListener("input", updateControls);
repairHInput.addEventListener("input", updateControls);

showWatermarkBtn.addEventListener("click", function () {
    watermarkVisible = true;
    redrawPreview();
});

hideWatermarkBtn.addEventListener("click", function () {
    watermarkVisible = false;
    redrawPreview();
});

toggleRepairBoxBtn.addEventListener("click", function () {
    repairBoxVisible = !repairBoxVisible;
    redrawPreview();
});

resetRepairBtn.addEventListener("click", function () {
    repairXInput.value = 70;
    repairYInput.value = 80;
    repairWInput.value = 25;
    repairHInput.value = 10;
    updateControls();
});

playPauseBtn.addEventListener("click", toggleVideoPlayback);
downloadCleanBtn.addEventListener("click", downloadCleanFile);
downloadWatermarkedBtn.addEventListener("click", downloadWatermarkedFile);

function handleMediaUpload() {
    const file = mediaInput.files[0];

    if (!file) return;

    resetProgress();

    originalFile = file;
    originalImage = null;

    if (mediaObjectUrl) {
        URL.revokeObjectURL(mediaObjectUrl);
    }

    mediaObjectUrl = URL.createObjectURL(file);

    if (file.type.startsWith("image/")) {
        loadImageFile(file);
    } else if (file.type.startsWith("video/")) {
        loadVideoFile(file);
    } else {
        setStatus("Formato no compatible.");
    }
}

function loadImageFile(file) {
    mediaType = "image";
    typeBadge.textContent = "Imagen";
    fileInfo.textContent = `${file.name} · ${formatBytes(file.size)}`;
    playPauseBtn.disabled = true;

    const reader = new FileReader();

    reader.onload = function (event) {
        originalImage = new Image();

        originalImage.onload = function () {
            canvas.width = originalImage.width;
            canvas.height = originalImage.height;
            emptyState.style.display = "none";
            watermarkVisible = true;

            enableButtons();
            drawFrame(watermarkVisible, true);
            setStatus("Imagen cargada.");
        };

        originalImage.src = event.target.result;
    };

    reader.readAsDataURL(file);
}

function loadVideoFile(file) {
    mediaType = "video";
    typeBadge.textContent = "Vídeo";
    fileInfo.textContent = `${file.name} · ${formatBytes(file.size)}`;
    playPauseBtn.disabled = false;

    videoElement.src = mediaObjectUrl;
    videoElement.currentTime = 0;
    videoElement.volume = 1;

    videoElement.onloadedmetadata = function () {
        canvas.width = videoElement.videoWidth;
        canvas.height = videoElement.videoHeight;
        emptyState.style.display = "none";
        watermarkVisible = true;

        enableButtons();
        drawFrame(watermarkVisible, true);
        setStatus("Vídeo cargado.");
    };

    videoElement.onplay = function () {
        playPauseBtn.textContent = "Pausar vídeo";
        startPreviewLoop();
    };

    videoElement.onpause = function () {
        playPauseBtn.textContent = "Reproducir vídeo";
    };

    videoElement.onended = function () {
        playPauseBtn.textContent = "Reproducir vídeo";
        videoElement.currentTime = 0;
    };
}

function handleWatermarkUpload() {
    const file = watermarkInput.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function (event) {
        watermarkImage = new Image();

        watermarkImage.onload = function () {
            watermarkVisible = true;
            redrawPreview();
            setStatus("Nueva marca cargada.");
        };

        watermarkImage.src = event.target.result;
    };

    reader.readAsDataURL(file);
}

function updateControls() {
    opacityValue.textContent = `${Math.round(parseFloat(opacityInput.value) * 100)}%`;
    sizeValue.textContent = `${sizeInput.value}%`;
    marginValue.textContent = `${marginInput.value}%`;

    repairXValue.textContent = `${repairXInput.value}%`;
    repairYValue.textContent = `${repairYInput.value}%`;
    repairWValue.textContent = `${repairWInput.value}%`;
    repairHValue.textContent = `${repairHInput.value}%`;

    redrawPreview();
}

function redrawPreview() {
    if (!mediaType) return;
    drawFrame(watermarkVisible, true);
}

function drawFrame(showWatermark, showRepairBox) {
    if (!mediaType) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (mediaType === "image" && originalImage) {
        ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);
    }

    if (mediaType === "video" && videoElement.readyState >= 2) {
        ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    }

    if (embeddedModeInput.value !== "none") {
        applyEmbeddedWatermarkRemoval();
    }

    if (showWatermark && watermarkImage) {
        drawWatermark();
    }

    if (showRepairBox && repairBoxVisible && embeddedModeInput.value !== "none") {
        drawRepairBox();
    }
}

function drawWatermark() {
    const watermarkWidth = canvas.width * (parseInt(sizeInput.value) / 100);
    const ratio = watermarkImage.height / watermarkImage.width;
    const watermarkHeight = watermarkWidth * ratio;

    const margin = canvas.width * (parseInt(marginInput.value) / 100);

    let x = 0;
    let y = 0;

    switch (positionInput.value) {
        case "bottom-right":
            x = canvas.width - watermarkWidth - margin;
            y = canvas.height - watermarkHeight - margin;
            break;

        case "bottom-left":
            x = margin;
            y = canvas.height - watermarkHeight - margin;
            break;

        case "top-right":
            x = canvas.width - watermarkWidth - margin;
            y = margin;
            break;

        case "top-left":
            x = margin;
            y = margin;
            break;

        case "center":
            x = (canvas.width - watermarkWidth) / 2;
            y = (canvas.height - watermarkHeight) / 2;
            break;
    }

    ctx.save();
    ctx.globalAlpha = parseFloat(opacityInput.value);
    ctx.drawImage(watermarkImage, x, y, watermarkWidth, watermarkHeight);
    ctx.restore();
}

function applyEmbeddedWatermarkRemoval() {
    const rect = getRepairRect();
    const mode = embeddedModeInput.value;

    if (mode === "blur") {
        blurArea(rect);
    }

    if (mode === "pixelate") {
        pixelateArea(rect);
    }

    if (mode === "fill") {
        fillAreaWithAverageColor(rect);
    }
}

function getRepairRect() {
    const xPercent = parseInt(repairXInput.value) / 100;
    const yPercent = parseInt(repairYInput.value) / 100;
    const wPercent = parseInt(repairWInput.value) / 100;
    const hPercent = parseInt(repairHInput.value) / 100;

    let x = Math.round(canvas.width * xPercent);
    let y = Math.round(canvas.height * yPercent);
    let w = Math.round(canvas.width * wPercent);
    let h = Math.round(canvas.height * hPercent);

    if (x + w > canvas.width) {
        x = canvas.width - w;
    }

    if (y + h > canvas.height) {
        y = canvas.height - h;
    }

    x = Math.max(0, x);
    y = Math.max(0, y);
    w = Math.max(1, Math.min(w, canvas.width));
    h = Math.max(1, Math.min(h, canvas.height));

    return { x, y, w, h };
}

function blurArea(rect) {
    repairCanvas.width = rect.w;
    repairCanvas.height = rect.h;

    repairCtx.clearRect(0, 0, rect.w, rect.h);
    repairCtx.drawImage(canvas, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);

    ctx.save();
    ctx.filter = "blur(18px)";
    ctx.drawImage(repairCanvas, 0, 0, rect.w, rect.h, rect.x, rect.y, rect.w, rect.h);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = getAverageBorderColor(rect);
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
}

function pixelateArea(rect) {
    const pixelSize = 14;
    const smallW = Math.max(1, Math.floor(rect.w / pixelSize));
    const smallH = Math.max(1, Math.floor(rect.h / pixelSize));

    repairCanvas.width = smallW;
    repairCanvas.height = smallH;

    repairCtx.imageSmoothingEnabled = true;
    repairCtx.clearRect(0, 0, smallW, smallH);
    repairCtx.drawImage(canvas, rect.x, rect.y, rect.w, rect.h, 0, 0, smallW, smallH);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(repairCanvas, 0, 0, smallW, smallH, rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
}

function fillAreaWithAverageColor(rect) {
    const color = getAverageBorderColor(rect);

    ctx.save();
    ctx.fillStyle = color;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
}

function getAverageBorderColor(rect) {
    const sampleSize = 8;

    const sx = Math.max(0, rect.x - sampleSize);
    const sy = Math.max(0, rect.y - sampleSize);
    const sw = Math.min(canvas.width - sx, rect.w + sampleSize * 2);
    const sh = Math.min(canvas.height - sy, rect.h + sampleSize * 2);

    let imageData;

    try {
        imageData = ctx.getImageData(sx, sy, sw, sh);
    } catch (error) {
        return "rgba(15, 23, 42, 0.85)";
    }

    const data = imageData.data;

    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;

    for (let y = 0; y < sh; y += 2) {
        for (let x = 0; x < sw; x += 2) {
            const absoluteX = sx + x;
            const absoluteY = sy + y;

            const insideRepairArea =
                absoluteX >= rect.x &&
                absoluteX <= rect.x + rect.w &&
                absoluteY >= rect.y &&
                absoluteY <= rect.y + rect.h;

            if (insideRepairArea) {
                continue;
            }

            const index = (y * sw + x) * 4;

            r += data[index];
            g += data[index + 1];
            b += data[index + 2];
            count++;
        }
    }

    if (count === 0) {
        return "rgba(15, 23, 42, 0.85)";
    }

    r = Math.round(r / count);
    g = Math.round(g / count);
    b = Math.round(b / count);

    return `rgb(${r}, ${g}, ${b})`;
}

function drawRepairBox() {
    const rect = getRepairRect();

    ctx.save();
    ctx.strokeStyle = "rgba(37, 99, 235, 0.95)";
    ctx.lineWidth = Math.max(3, canvas.width * 0.003);
    ctx.setLineDash([16, 10]);
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    ctx.fillStyle = "rgba(37, 99, 235, 0.12)";
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
}

function toggleVideoPlayback() {
    if (mediaType !== "video") return;

    if (videoElement.paused) {
        videoElement.play();
    } else {
        videoElement.pause();
    }
}

function startPreviewLoop() {
    cancelAnimationFrame(previewAnimationId);

    function loop() {
        if (mediaType !== "video") return;

        drawFrame(watermarkVisible, true);

        if (!videoElement.paused && !videoElement.ended) {
            previewAnimationId = requestAnimationFrame(loop);
        }
    }

    loop();
}

function downloadCleanFile() {
    if (!originalFile) return;

    if (mediaType === "image") {
        drawFrame(false, false);
        downloadCanvas("imagen-reparada.png", "image/png");
        drawFrame(watermarkVisible, true);
        setStatus("Imagen reparada descargada.");
        return;
    }

    if (mediaType === "video") {
        exportVideo(false);
    }
}

async function downloadWatermarkedFile() {
    if (!originalFile) return;

    if (mediaType === "image") {
        drawFrame(true, false);
        downloadCanvas("imagen-con-nueva-marca.png", "image/png");
        drawFrame(watermarkVisible, true);
        setStatus("Imagen con nueva marca descargada.");
        return;
    }

    if (mediaType === "video") {
        await exportVideo(true);
    }
}

function downloadCanvas(fileName, mimeType) {
    canvas.toBlob(function (blob) {
        downloadBlob(blob, fileName);
    }, mimeType, 1);
}

async function exportVideo(includeNewWatermark) {
    if (isExporting) return;

    if (!window.MediaRecorder) {
        setStatus("Tu navegador no permite exportar vídeo desde esta web.");
        return;
    }

    isExporting = true;
    setExportButtonsDisabled(true);
    setStatus("Preparando exportación...");

    videoElement.pause();
    videoElement.currentTime = 0;

    await waitForSeek(videoElement);

    const fps = 30;
    const canvasStream = canvas.captureStream(fps);
    const outputStream = new MediaStream();

    canvasStream.getVideoTracks().forEach(track => {
        outputStream.addTrack(track);
    });

    let audioAdded = false;

    try {
        if (typeof videoElement.captureStream === "function") {
            const videoStream = videoElement.captureStream();

            videoStream.getAudioTracks().forEach(track => {
                outputStream.addTrack(track);
                audioAdded = true;
            });
        }
    } catch (error) {
        audioAdded = false;
    }

    const mimeType = getSupportedVideoMimeType();

    if (!mimeType) {
        setStatus("Tu navegador no soporta la exportación de vídeo.");
        isExporting = false;
        setExportButtonsDisabled(false);
        return;
    }

    const chunks = [];
    const recorder = new MediaRecorder(outputStream, {
        mimeType: mimeType,
        videoBitsPerSecond: 8000000
    });

    recorder.ondataavailable = function (event) {
        if (event.data && event.data.size > 0) {
            chunks.push(event.data);
        }
    };

    recorder.onstop = function () {
        const blob = new Blob(chunks, { type: mimeType });
        const extension = mimeType.includes("mp4") ? "mp4" : "webm";
        const name = includeNewWatermark ? `video-con-nueva-marca.${extension}` : `video-reparado.${extension}`;

        downloadBlob(blob, name);

        isExporting = false;
        setExportButtonsDisabled(false);
        setProgress(100);
        setStatus(audioAdded ? "Vídeo exportado con audio." : "Vídeo exportado sin audio.");
    };

    videoElement.volume = 0;
    recorder.start(500);

    setStatus("Exportando vídeo...");

    function renderExportFrame() {
        if (!isExporting) return;

        drawFrame(includeNewWatermark, false);
        updateVideoProgress();

        if (videoElement.ended) {
            recorder.stop();
            return;
        }

        requestAnimationFrame(renderExportFrame);
    }

    await videoElement.play();
    renderExportFrame();
}

function getSupportedVideoMimeType() {
    const possibleTypes = [
        "video/mp4;codecs=h264,aac",
        "video/mp4",
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm"
    ];

    for (const type of possibleTypes) {
        if (MediaRecorder.isTypeSupported(type)) {
            return type;
        }
    }

    return "";
}

function waitForSeek(video) {
    return new Promise(resolve => {
        const onSeeked = function () {
            video.removeEventListener("seeked", onSeeked);
            resolve();
        };

        video.addEventListener("seeked", onSeeked);
    });
}

function updateVideoProgress() {
    if (!videoElement.duration) return;

    const percent = Math.min(100, Math.round((videoElement.currentTime / videoElement.duration) * 100));
    setProgress(percent);
}

function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 1000);
}

function enableButtons() {
    showWatermarkBtn.disabled = false;
    hideWatermarkBtn.disabled = false;
    toggleRepairBoxBtn.disabled = false;
    resetRepairBtn.disabled = false;
    downloadCleanBtn.disabled = false;
    downloadWatermarkedBtn.disabled = false;

    if (mediaType === "video") {
        playPauseBtn.disabled = false;
    }
}

function disableButtons() {
    showWatermarkBtn.disabled = true;
    hideWatermarkBtn.disabled = true;
    playPauseBtn.disabled = true;
    toggleRepairBoxBtn.disabled = true;
    resetRepairBtn.disabled = true;
    downloadCleanBtn.disabled = true;
    downloadWatermarkedBtn.disabled = true;
}

function setExportButtonsDisabled(disabled) {
    mediaInput.disabled = disabled;
    watermarkInput.disabled = disabled;
    embeddedModeInput.disabled = disabled;
    showWatermarkBtn.disabled = disabled;
    hideWatermarkBtn.disabled = disabled;
    toggleRepairBoxBtn.disabled = disabled;
    resetRepairBtn.disabled = disabled;
    playPauseBtn.disabled = disabled || mediaType !== "video";
    downloadCleanBtn.disabled = disabled;
    downloadWatermarkedBtn.disabled = disabled;
}

function setStatus(text) {
    statusText.textContent = text;
}

function setProgress(percent) {
    progressValue.textContent = `${percent}%`;
    progressFill.style.width = `${percent}%`;
}

function resetProgress() {
    setProgress(0);
    setStatus("Cargando archivo...");
}

function formatBytes(bytes) {
    if (bytes === 0) return "0 B";

    const units = ["B", "KB", "MB", "GB"];
    const index = Math.floor(Math.log(bytes) / Math.log(1024));
    const value = bytes / Math.pow(1024, index);

    return `${value.toFixed(1)} ${units[index]}`;
}