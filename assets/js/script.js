const canvas = document.querySelector("#canvas");
const ctx = canvas.getContext("2d");
const board = document.querySelector("#board");
const imageLayer = document.querySelector("#image-layer");

const colorInput = document.querySelector("#color");
const widthInput = document.querySelector("#brush-width");
const opacityInput = document.querySelector("#opacity");

const widthValue = document.querySelector("#width-value");
const opacityValue = document.querySelector("#opacity-value");
const colorValue = document.querySelector("#color-value");

const boardWidthInput = document.querySelector("#board-width");
const boardHeightInput = document.querySelector("#board-height");

const imageWidthInput = document.querySelector("#image-width");
const imageHeightInput = document.querySelector("#image-height");

const imageUpload = document.querySelector("#image-upload");

let boardWidth = 1200;
let boardHeight = 800;

let currentTool = "brush";
let currentColor = "#303030";
let brushWidth = 4;
let opacity = 1;

let isDrawing = false;
let startPoint = null;
let lastPoint = null;
let previewCanvas = null;

let selectedImage = null;
let imageObjects = [];
let imageId = 0;

let history = [];
let historyIndex = -1;

const MAX_HISTORY = 30;

const dpr = Math.max(1, window.devicePixelRatio || 1);

function setupCanvas() {

    canvas.width = Math.round(boardWidth * dpr);
    canvas.height = Math.round(boardHeight * dpr);

    ctx = canvas.getContext("2d");

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    board.style.aspectRatio = `${boardWidth} / ${boardHeight}`;

    boardWidthInput.value = boardWidth;
    boardHeightInput.value = boardHeight;

    document.querySelector("#board-info").textContent =
        `${boardWidth} × ${boardHeight} پیکسل`;

    updateImagePositions();
}

function getPointerPosition(e) {

    const rect = canvas.getBoundingClientRect();

    return {
        x: (e.clientX - rect.left) * boardWidth / rect.width,
        y: (e.clientY - rect.top) * boardHeight / rect.height
    };
}

function applyBrushSettings() {

    ctx.lineWidth = brushWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = currentColor;
    ctx.fillStyle = currentColor;
    ctx.globalCompositeOperation = "source-over";
}

function drawShape(tool, start, end) {

    let x = end.x - start.x;
    let y = end.y - start.y;

    ctx.beginPath();

    if (tool === "line") {

        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);

    }

    else if (tool === "rect") {

        ctx.rect(start.x, start.y, x, y);

    }

    else if (tool === "square") {

        const size = Math.max(Math.abs(x), Math.abs(y));

        const sx = x < 0 ? -1 : 1;
        const sy = y < 0 ? -1 : 1;

        ctx.rect(
            start.x,
            start.y,
            size * sx,
            size * sy
        );

    }

    else if (tool === "circle") {

        const radius = Math.sqrt(x * x + y * y);

        ctx.arc(start.x, start.y, radius, 0, Math.PI * 2);

    }

    ctx.stroke();
}

canvas.addEventListener("pointerdown", (e) => {

    if (currentTool === "select") return;

    e.preventDefault();

    canvas.setPointerCapture(e.pointerId);

    isDrawing = true;

    startPoint = getPointerPosition(e);
    lastPoint = startPoint;

    applyBrushSettings();

    if (["rect", "square", "circle", "line"].includes(currentTool)) {

        previewCanvas = document.createElement("canvas");

        previewCanvas.width = boardWidth;
        previewCanvas.height = boardHeight;

        previewCanvas.getContext("2d").drawImage(
            canvas,
            0, 0,
            boardWidth,
            boardHeight
        );

    }

    else {

        ctx.beginPath();
        ctx.moveTo(startPoint.x, startPoint.y);

    }

});

canvas.addEventListener("pointermove", (e) => {

    if (!isDrawing) return;

    const point = getPointerPosition(e);

    if (currentTool === "brush") {

        applyBrushSettings();

        ctx.beginPath();
        ctx.moveTo(lastPoint.x, lastPoint.y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
        lastPoint = point;
    }

    else if (currentTool === "eraser") {

        ctx.save();

        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "destination-out";
        ctx.lineWidth = brushWidth;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.beginPath();
        ctx.moveTo(lastPoint.x, lastPoint.y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();

        ctx.restore();

        lastPoint = point;

    }

    else {

        const previewCtx = canvas.getContext("2d");

        previewCtx.clearRect(0, 0, boardWidth, boardHeight);

        previewCtx.drawImage(previewCanvas, 0, 0);

        applyBrushSettings();

        drawShape(currentTool, startPoint, point);

    }

});

function stopDrawing(e) {

    if (!isDrawing) return;

    isDrawing = false;

    if (["rect", "square", "circle", "line"].includes(currentTool)) {

        const point = getPointerPosition(e);

        ctx.clearRect(0, 0, boardWidth, boardHeight);

        ctx.drawImage(previewCanvas, 0, 0);

        applyBrushSettings();

        drawShape(currentTool, startPoint, point);

    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    previewCanvas = null;

    saveHistory();

}

canvas.addEventListener("pointerup", stopDrawing);
canvas.addEventListener("pointercancel", stopDrawing);

document.querySelectorAll("[data-tool]").forEach(button => {

    button.addEventListener("click", () => {

        currentTool = button.dataset.tool;

        document.querySelectorAll("[data-tool]").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        canvas.style.cursor =
            currentTool === "select" ? "default" : "crosshair";

        if (currentTool !== "select") {
            deselectImage();
        }

    });

});

colorInput.addEventListener("input", () => {

    currentColor = colorInput.value;

    colorValue.textContent = currentColor;

});

widthInput.addEventListener("input", () => {

    brushWidth = Number(widthInput.value);

    widthValue.textContent = `${brushWidth} px`;

});

opacityInput.addEventListener("input", () => {

    opacity = Number(opacityInput.value) / 100;

    opacityValue.textContent =
        `${opacityInput.value}%`;

});

document.querySelector("#clear").addEventListener("click", () => {

    if (!confirm("آیا مطمئنی که می‌خواهی تمام نقاشی‌های بوم پاک شوند؟")) {
        return;
    }

    ctx.clearRect(0, 0, boardWidth, boardHeight);

    imageObjects.forEach(item => item.element.remove());

    imageObjects = [];

    selectedImage = null;

    updateImageInputs();
    saveHistory();
});

imageUpload.addEventListener("change", (e) => {

    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("لطفاً یک فایل تصویری انتخاب کن.");
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {

        const img = new Image();

        img.onload = () => {

            const maxWidth = boardWidth * 0.6;
            const maxHeight = boardHeight * 0.6;

            const scale = Math.min(
                1,
                maxWidth / img.naturalWidth,
                maxHeight / img.naturalHeight
            );

            const width = img.naturalWidth * scale;
            const height = img.naturalHeight * scale;

            createImageObject(
                reader.result,
                (boardWidth - width) / 2,
                (boardHeight - height) / 2,
                width,
                height
            );

            saveHistory();

        };
        img.src = reader.result;
    };

    reader.readAsDataURL(file);

    imageUpload.value = "";

});

function createImageObject(src, x, y, width, height, id = null) {

    const wrapper = document.createElement("div");

    wrapper.className = "image-object";

    const img = document.createElement("img");

    img.src = src;
    img.draggable = false;

    wrapper.appendChild(img);

    const handles = [
        "top-left",
        "top-right",
        "bottom-left",
        "bottom-right"
    ];

    handles.forEach(position => {

        const handle = document.createElement("div");

        handle.className = `resize-handle ${position}`;

        wrapper.appendChild(handle);

    });

    const object = {

        id: id ?? ++imageId,

        src,
        x,
        y,
        width,
        height,

        element: wrapper,
        img

    };

    imageId = Math.max(imageId, object.id);

    imageObjects.push(object);

    imageLayer.appendChild(wrapper);

    wrapper.addEventListener("pointerdown", (e) => {

        e.stopPropagation();

        selectImage(object);

        const handle = e.target.closest(".resize-handle");

        if (handle) {

            startImageResize(e, object, handle);

        } else {

            startImageMove(e, object);

        }

    });

    updateImagePositions();

    return object;

}

function updateImagePositions() {

    imageObjects.forEach(object => {

        object.element.style.left =
            `${object.x / boardWidth * 100}%`;

        object.element.style.top =
            `${object.y / boardHeight * 100}%`;

        object.element.style.width =
            `${object.width / boardWidth * 100}%`;

        object.element.style.height =
            `${object.height / boardHeight * 100}%`;

    });

}

function selectImage(object) {

    deselectImage();

    selectedImage = object;

    object.element.classList.add("selected");

    updateImageInputs();

}

function deselectImage() {

    imageObjects.forEach(object => {

        object.element.classList.remove("selected");

    });

    selectedImage = null;

    updateImageInputs();

}

board.addEventListener("pointerdown", (e) => {

    if (e.target === canvas || e.target === board) {
        deselectImage();
    }

});

function updateImageInputs() {

    const disabled = !selectedImage;

    imageWidthInput.disabled = disabled;
    imageHeightInput.disabled = disabled;

    if (selectedImage) {

        imageWidthInput.value = Math.round(selectedImage.width);
        imageHeightInput.value = Math.round(selectedImage.height);

    } else {

        imageWidthInput.value = "";
        imageHeightInput.value = "";

    }

}

function startImageMove(e, object) {

    e.preventDefault();

    const rect = board.getBoundingClientRect();

    const startX = e.clientX;
    const startY = e.clientY;

    const originalX = object.x;
    const originalY = object.y;

    let moved = false;

    function move(ev) {

        const dx = (ev.clientX - startX) *
            boardWidth / rect.width;

        const dy = (ev.clientY - startY) *
            boardHeight / rect.height;

        if (Math.abs(dx) + Math.abs(dy) > 1) {
            moved = true;
        }

        object.x = Math.max(
            0,
            Math.min(boardWidth - object.width, originalX + dx)
        );

        object.y = Math.max(
            0,
            Math.min(boardHeight - object.height, originalY + dy)
        );

        updateImagePositions();

    }

    function end() {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
        if (moved) saveHistory();
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);

}

function startImageResize(e, object, handle) {

    e.preventDefault();

    const rect = board.getBoundingClientRect();

    const startX = e.clientX;
    const startY = e.clientY;

    const original = {
        x: object.x,
        y: object.y,
        width: object.width,
        height: object.height
    };

    const corner = handle.classList.contains("top-left")
        ? "top-left"
        : handle.classList.contains("top-right")
        ? "top-right"
        : handle.classList.contains("bottom-left")
        ? "bottom-left"
        : "bottom-right";

    const isLeft = corner.includes("left");
    const isTop = corner.includes("top");

    let resized = false;

    function move(ev) {

        const dx = (ev.clientX - startX) *
            boardWidth / rect.width;

        const dy = (ev.clientY - startY) *
            boardHeight / rect.height;

        const minSize = 10;

        let left = original.x;
        let top = original.y;
        let right = original.x + original.width;
        let bottom = original.y + original.height;

        if (isLeft) {
            left = Math.min(
                right - minSize,
                Math.max(0, original.x + dx)
            );
        } else {
            right = Math.max(
                left + minSize,
                Math.min(boardWidth, original.x + original.width + dx)
            );
        }

        if (isTop) {
            top = Math.min(
                bottom - minSize,
                Math.max(0, original.y + dy)
            );
        } else {
            bottom = Math.max(
                top + minSize,
                Math.min(boardHeight, original.y + original.height + dy)
            );
        }

        object.x = left;
        object.y = top;
        object.width = right - left;
        object.height = bottom - top;

        resized = true;

        updateImagePositions();

    }

    function end() {

        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);

        if (resized) saveHistory();

    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);

}

document.querySelector("#apply-image-size").addEventListener("click", () => {

    if (!selectedImage) return;

    const width = Number(imageWidthInput.value);
    const height = Number(imageHeightInput.value);

    if (!Number.isFinite(width) || !Number.isFinite(height) ||
        width < 1 || height < 1 ||
        width > boardWidth || height > boardHeight) {

        alert("ابعاد تصویر باید معتبر و در محدوده بوم باشند.");
        return;

    }

    selectedImage.width = width;
    selectedImage.height = height;

    selectedImage.x = Math.min(
        selectedImage.x,
        boardWidth - width
    );

    selectedImage.y = Math.min(
        selectedImage.y,
        boardHeight - height
    );

    updateImagePositions();

    updateImageInputs();

    saveHistory();

});

document.querySelector("#delete-image").addEventListener("click", () => {

    if (!selectedImage) {
        alert("ابتدا یک تصویر را انتخاب کن.");
        return;
    }

    selectedImage.element.remove();

    imageObjects = imageObjects.filter(
        item => item !== selectedImage
    );

    selectedImage = null;

    updateImageInputs();

    saveHistory();

});

document.querySelector("#resize-board").addEventListener("click", () => {

    const newWidth = Number(boardWidthInput.value);
    const newHeight = Number(boardHeightInput.value);

    if (
        !Number.isInteger(newWidth) ||
        !Number.isInteger(newHeight) ||
        newWidth < 100 ||
        newHeight < 100 ||
        newWidth > 5000 ||
        newHeight > 5000
    ) {

        alert("عرض و ارتفاع باید عدد صحیح بین 100 تا 5000 باشند.");
        return;

    }

    const oldWidth = boardWidth;
    const oldHeight = boardHeight;

    const temp = document.createElement("canvas");

    temp.width = oldWidth;
    temp.height = oldHeight;

    temp.getContext("2d").drawImage(
        canvas,
        0, 0,
        oldWidth, oldHeight
    );

    const scaleX = newWidth / oldWidth;
    const scaleY = newHeight / oldHeight;

    boardWidth = newWidth;
    boardHeight = newHeight;

    setupCanvas();

    ctx.drawImage(
        temp,
        0, 0, oldWidth, oldHeight,
        0, 0, newWidth, newHeight
    );

    imageObjects.forEach(object => {

        object.x *= scaleX;
        object.y *= scaleY;
        object.width *= scaleX;
        object.height *= scaleY;

    });

    updateImagePositions();
    updateImageInputs();
    saveHistory();

});

function getSnapshot() {

    return {

        canvas: canvas.toDataURL("image/png"),

        images: imageObjects.map(object => ({

            id: object.id,
            src: object.src,
            x: object.x,
            y: object.y,
            width: object.width,
            height: object.height

        })),

        width: boardWidth,
        height: boardHeight

    };

}

function saveHistory() {

    history = history.slice(0, historyIndex + 1);

    history.push(getSnapshot());

    if (history.length > MAX_HISTORY) {
        history.shift();
    }

    historyIndex = history.length - 1;

}

function restoreSnapshot(snapshot) {

    boardWidth = snapshot.width;
    boardHeight = snapshot.height;

    setupCanvas();

    const img = new Image();

    img.onload = () => {

        ctx.clearRect(0, 0, boardWidth, boardHeight);

        ctx.drawImage(img, 0, 0, boardWidth, boardHeight);

    };

    img.src = snapshot.canvas;

    imageObjects.forEach(object => object.element.remove());

    imageObjects = [];
    selectedImage = null;

    snapshot.images.forEach(item => {

        createImageObject(
            item.src,
            item.x,
            item.y,
            item.width,
            item.height,
            item.id
        );

    });

    updateImageInputs();

}

document.querySelector("#undo").addEventListener("click", () => {

    if (historyIndex <= 0) return;

    historyIndex--;

    restoreSnapshot(history[historyIndex]);

});

document.querySelector("#redo").addEventListener("click", () => {

    if (historyIndex >= history.length - 1) return;

    historyIndex++;

    restoreSnapshot(history[historyIndex]);

});

document.querySelector("#save").addEventListener("click", exportImage);

document.querySelector("#export").addEventListener("click", exportImage);

function exportImage() {

    const format = document.querySelector("#format").value;

    const quality = Number(
        document.querySelector("#quality").value
    ) / 100;

    const output = document.createElement("canvas");

    output.width = boardWidth;
    output.height = boardHeight;

    const outputCtx = output.getContext("2d");

    outputCtx.fillStyle = "#ffffff";

    outputCtx.fillRect(
        0, 0,
        boardWidth,
        boardHeight
    );

    outputCtx.drawImage(
        canvas,
        0, 0,
        canvas.width,
        canvas.height,
        0, 0,
        boardWidth,
        boardHeight
    );

    imageObjects.forEach(object => {

        outputCtx.drawImage(
            object.img,
            object.x,
            object.y,
            object.width,
            object.height
        );

    });

    const extension = {
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/webp": "webp"
    };

    const mime = format;

    output.toBlob(blob => {

        if (!blob) {
            alert("خطا در ساخت فایل خروجی.");
            return;
        }

        if (format === "image/webp" &&
            blob.type !== "image/webp") {

            alert("مرورگر شما از خروجی WebP پشتیبانی نمی‌کند.");
            return;

        }

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =
            `atri-board-${Date.now()}.${extension[mime]}`;

        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    }, mime, quality);

}

const qualityInput = document.querySelector("#quality");

qualityInput.addEventListener("input", () => {

    document.querySelector("#quality-value").textContent =
        `${qualityInput.value}%`;

});

document.addEventListener("keydown", (e) => {

    if (
        e.target.matches("input, textarea, select") ||
        e.ctrlKey && e.key.toLowerCase() === "z" ||
        e.ctrlKey && e.key.toLowerCase() === "y"
    ) {

        if (e.ctrlKey && e.key.toLowerCase() === "z") {
            e.preventDefault();
            document.querySelector("#undo").click();
        }

        if (e.ctrlKey && e.key.toLowerCase() === "y") {
            e.preventDefault();
            document.querySelector("#redo").click();
        }

        return;

    }

    if (e.key === "Delete" && selectedImage) {

        document.querySelector("#delete-image").click();

    }

    if (e.key === "Escape") {

        deselectImage();

    }

});

setupCanvas();
saveHistory();
