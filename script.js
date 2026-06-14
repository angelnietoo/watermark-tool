const imageInput = document.getElementById("imageInput");
const watermarkInput = document.getElementById("watermarkInput");
const opacityInput = document.getElementById("opacityInput");
const sizeInput = document.getElementById("sizeInput");
const positionInput = document.getElementById("positionInput");

const showWatermarkBtn = document.getElementById("showWatermarkBtn");
const removeWatermarkBtn = document.getElementById("removeWatermarkBtn");
const downloadWithBtn = document.getElementById("downloadWithBtn");
const downloadWithoutBtn = document.getElementById("downloadWithoutBtn");

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let originalImage = null;
let watermarkImage = null;
let watermarkVisible = false;

imageInput.addEventListener("change", function () {
    const file = imageInput.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function (event) {
        originalImage = new Image();

        originalImage.onload = function () {
            canvas.width = originalImage.width;
            canvas.height = originalImage.height;
            drawCanvas(false);
        };

        originalImage.src = event.target.result;
    };

    reader.readAsDataURL(file);
});

watermarkInput.addEventListener("change", function () {
    const file = watermarkInput.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function (event) {
        watermarkImage = new Image();

        watermarkImage.onload = function () {
            drawCanvas(watermarkVisible);
        };

        watermarkImage.src = event.target.result;
    };

    reader.readAsDataURL(file);
});

opacityInput.addEventListener("input", function () {
    drawCanvas(watermarkVisible);
});

sizeInput.addEventListener("input", function () {
    drawCanvas(watermarkVisible);
});

positionInput.addEventListener("change", function () {
    drawCanvas(watermarkVisible);
});

showWatermarkBtn.addEventListener("click", function () {
    watermarkVisible = true;
    drawCanvas(true);
});

removeWatermarkBtn.addEventListener("click", function () {
    watermarkVisible = false;
    drawCanvas(false);
});

downloadWithBtn.addEventListener("click", function () {
    drawCanvas(true);
    downloadImage("imagen-con-marca.png");
});

downloadWithoutBtn.addEventListener("click", function () {
    drawCanvas(false);
    downloadImage("imagen-sin-marca.png");
});

function drawCanvas(showWatermark) {
    if (!originalImage) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(originalImage, 0, 0);

    if (showWatermark && watermarkImage) {
        const watermarkWidth = parseInt(sizeInput.value);
        const watermarkRatio = watermarkImage.height / watermarkImage.width;
        const watermarkHeight = watermarkWidth * watermarkRatio;

        const padding = 30;
        let x = 0;
        let y = 0;

        switch (positionInput.value) {
            case "bottom-right":
                x = canvas.width - watermarkWidth - padding;
                y = canvas.height - watermarkHeight - padding;
                break;

            case "bottom-left":
                x = padding;
                y = canvas.height - watermarkHeight - padding;
                break;

            case "top-right":
                x = canvas.width - watermarkWidth - padding;
                y = padding;
                break;

            case "top-left":
                x = padding;
                y = padding;
                break;

            case "center":
                x = (canvas.width - watermarkWidth) / 2;
                y = (canvas.height - watermarkHeight) / 2;
                break;
        }

        ctx.globalAlpha = parseFloat(opacityInput.value);
        ctx.drawImage(watermarkImage, x, y, watermarkWidth, watermarkHeight);
        ctx.globalAlpha = 1;
    }
}

function downloadImage(fileName) {
    if (!originalImage) return;

    const link = document.createElement("a");
    link.download = fileName;
    link.href = canvas.toDataURL("image/png");
    link.click();
}