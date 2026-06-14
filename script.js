const mediaInput = document.getElementById("mediaInput");
const watermarkInput = document.getElementById("watermarkInput");

const opacityInput = document.getElementById("opacityInput");
const sizeInput = document.getElementById("sizeInput");
const marginInput = document.getElementById("marginInput");
const positionInput = document.getElementById("positionInput");

const opacityValue = document.getElementById("opacityValue");
const sizeValue = document.getElementById("sizeValue");
const marginValue = document.getElementById("marginValue");

const showWatermarkBtn = document.getElementById("showWatermarkBtn");
const hideWatermarkBtn = document.getElementById("hideWatermarkBtn");
const playPauseBtn = document.getElementById("playPauseBtn");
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

let originalFile = null;
let originalImage = null;
let watermarkImage = null;
let mediaType = null;
let mediaObjectUrl = null;
let watermarkVisible = true;
let isExporting = false;
let previewAnimationId = null;

disableButtons();

mediaInput.addEventListener("change", handleMediaUpload);
watermarkInput.addEventListener("change", handleWatermarkUpload);

opacityInput.addEventListener("input", updateControls);
sizeInput.addEventListener("input", updateControls);
marginInput.addEventListener("input", updateControls);
positionInput.addEventListener("change", redrawPreview);

showWatermarkBtn.addEventListener("click", function () {
    watermarkVisible = true;
    redrawPreview();
});

hideWatermarkBtn.addEventListener("click", function () {
    watermarkVisible = false;
    redrawPreview();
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
            drawFrame(watermarkVisible);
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
        drawFrame(watermarkVisible);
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
            setStatus("Marca de agua cargada.");
        };

        watermarkImage.src = event.target.result;
    };

    reader.readAsDataURL(file);
}

function updateControls() {
    opacityValue.textContent = `${Math.round(parseFloat(opacityInput.value) * 100)}%`;
    sizeValue.textContent = `${sizeInput.value}%`;
    marginValue.textContent = `${marginInput.value}%`;

    redrawPreview();
}

function redrawPreview() {
    if (!mediaType) return;
    drawFrame(watermarkVisible);
}

function drawFrame(showWatermark) {
    if (!mediaType) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (mediaType === "image" && originalImage) {
        ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);
    }

    if (mediaType === "video" && videoElement.readyState >= 2) {
        ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    }

    if (showWatermark && watermarkImage) {
        drawWatermark();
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

        drawFrame(watermarkVisible);

        if (!videoElement.paused && !videoElement.ended) {
            previewAnimationId = requestAnimationFrame(loop);
        }
    }

    loop();
}

function downloadCleanFile() {
    if (!originalFile) return;

    if (mediaType === "image") {
        drawFrame(false);
        downloadCanvas("imagen-sin-marca.png", "image/png");
        drawFrame(watermarkVisible);
        return;
    }

    if (mediaType === "video") {
        const extension = getFileExtension(originalFile.name) || "mp4";
        downloadBlob(originalFile, `video-sin-marca.${extension}`);
    }
}

async function downloadWatermarkedFile() {
    if (!originalFile) return;

    if (!watermarkImage) {
        setStatus("Sube una marca de agua antes de exportar.");
        return;
    }

    if (mediaType === "image") {
        drawFrame(true);
        downloadCanvas("imagen-con-marca.png", "image/png");
        setStatus("Imagen con marca descargada.");
        return;
    }

    if (mediaType === "video") {
        await exportWatermarkedVideo();
    }
}

function downloadCanvas(fileName, mimeType) {
    canvas.toBlob(function (blob) {
        downloadBlob(blob, fileName);
    }, mimeType, 1);
}

async function exportWatermarkedVideo() {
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

        downloadBlob(blob, `video-con-marca.${extension}`);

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

        drawFrame(true);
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
    downloadCleanBtn.disabled = false;
    downloadWatermarkedBtn.disabled = false;
}

function disableButtons() {
    showWatermarkBtn.disabled = true;
    hideWatermarkBtn.disabled = true;
    playPauseBtn.disabled = true;
    downloadCleanBtn.disabled = true;
    downloadWatermarkedBtn.disabled = true;
}

function setExportButtonsDisabled(disabled) {
    mediaInput.disabled = disabled;
    watermarkInput.disabled = disabled;
    showWatermarkBtn.disabled = disabled;
    hideWatermarkBtn.disabled = disabled;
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

function getFileExtension(fileName) {
    const parts = fileName.split(".");
    return parts.length > 1 ? parts.pop() : "";
}