let canvas, ctx;
let animationId;
let time = 0;
let scale = 40; // Pixels per unit
let offsetX = 0, offsetY = 0;
let currentFunc = x => Math.sin(x + time);

// Feature Flags
let showDerivative = false;
let showIntegral = false;

export function initMath(container) {
    canvas = document.createElement('canvas');
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    container.appendChild(canvas);
    ctx = canvas.getContext('2d');

    // Handle Resize
    window.addEventListener('resize', onWindowResize);

    animate();
}

function onWindowResize() {
    if (!canvas) return;
    const container = canvas.parentElement;
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
}

function drawGrid() {
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2 + offsetX;
    const cy = h / 2 + offsetY;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;

    // Vertical lines
    for (let x = cx % scale; x < w; x += scale) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }

    // Horizontal lines
    for (let y = cy % scale; y < h; y += scale) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();
}

function getDerivative(func, x) {
    const h = 0.001;
    return (func(x + h) - func(x)) / h;
}

function drawFunction(func, color, isFilled = false) {
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2 + offsetX;
    const cy = h / 2 + offsetY;

    ctx.strokeStyle = color;
    ctx.fillStyle = color; // For fill
    ctx.lineWidth = 3;
    ctx.beginPath();

    let first = true;
    for (let x = 0; x < w; x++) {
        const worldX = (x - cx) / scale;
        const worldY = func(worldX);
        const screenY = cy - (worldY * scale);

        if (first) {
            ctx.moveTo(x, screenY);
            first = false;
        } else {
            ctx.lineTo(x, screenY);
        }
    }

    if (isFilled) {
        // Close path for integral shading (from curve to x-axis)
        ctx.lineTo(w, cy);
        ctx.lineTo(0, cy);
        ctx.globalAlpha = 0.2;
        ctx.fill();
        ctx.globalAlpha = 1.0;
    } else {
        ctx.stroke();
    }
}

function animate() {
    animationId = requestAnimationFrame(animate);
    time += 0.05;

    drawGrid();

    // 1. Draw Main Function
    drawFunction(currentFunc, '#a855f7');

    // 2. Draw Derivative
    if (showDerivative) {
        const dFunc = (x) => getDerivative(currentFunc, x);
        drawFunction(dFunc, '#f97316'); // Orange
    }

    // 3. Draw Integral (Visualized as area fill)
    if (showIntegral) {
        // Technically drawing the function IS area visualization if filled
        // Let's redraw main function with fill
        drawFunction(currentFunc, '#38bdf8', true);
    }
}

export function updateMath(params) {
    if (params.zoom) scale = params.zoom;
    if (params.showDerivative !== undefined) showDerivative = params.showDerivative;
    if (params.showIntegral !== undefined) showIntegral = params.showIntegral;

    if (params.funcType) {
        switch (params.funcType) {
            case 'sin': currentFunc = x => Math.sin(x + time); break;
            case 'cos': currentFunc = x => Math.cos(x + time); break;
            case 'tan': currentFunc = x => Math.tan(x + time); break;
            case 'poly': currentFunc = x => 0.1 * x * x; break;
        }
    }
}

export function disposeMath() {
    cancelAnimationFrame(animationId);
    window.removeEventListener('resize', onWindowResize);
    if (canvas) {
        canvas.remove();
    }
    canvas = null;
    ctx = null;
}
