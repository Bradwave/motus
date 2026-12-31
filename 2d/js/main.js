// Motus 2D: a ball in the plane

const plane = paper($('space-canvas'));
const PLANE_PAD = 26;
const BALL = 13;
const EASE = 0.5;               // how much of the way the ball makes at every frame, when smoothing
let holding = null;             // the pointer that holds the ball
let pointer = { x: 0, y: 0 };   // where it is

// From -5 to 5 always fits; the longer side shows more
const unit = () => (Math.min(plane.w, plane.h) - 2 * PLANE_PAD) / 10;
const toX = x => plane.w / 2 + x * unit();
const toY = y => plane.h / 2 - y * unit();
const toPlane = e => ({ x: (e.offsetX - plane.w / 2) / unit(), y: (plane.h / 2 - e.offsetY) / unit() });

plane.canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (holding !== null || playing) return;
    holding = e.pointerId;
    plane.canvas.setPointerCapture(e.pointerId);
    pointer = toPlane(e);
    app.place(pointer);
    select(null);
    buzz(10);
});
plane.canvas.addEventListener('pointermove', e => { if (e.pointerId === holding) pointer = toPlane(e); });
for (const type of ['pointerup', 'pointercancel']) {
    plane.canvas.addEventListener(type, e => { if (e.pointerId === holding) holding = null; });
}
plane.canvas.addEventListener('contextmenu', e => e.preventDefault());

function drawPlane() {
    const { ctx, w, h } = plane;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    ctx.font = '11px "Space Mono", monospace';

    const right = Math.floor(w / 2 / unit()), top = Math.floor(h / 2 / unit());
    if (settings.showGrid) {
        for (let i = -right; i <= right; i++) line(ctx, toX(i), 0, toX(i), h, C.border);
        for (let i = -top; i <= top; i++) line(ctx, 0, toY(i), w, toY(i), C.border);
    }
    line(ctx, 0, h / 2, w, h / 2, C.ink, 1.5);
    line(ctx, w / 2, 0, w / 2, h, C.ink, 1.5);

    // Where the units are small, a number every two or five
    const every = room => [1, 2, 5].find(n => n * unit() >= room) || 10;
    const alongX = every(right > 9 ? 25 : 19), alongY = every(13);
    ctx.fillStyle = C.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = -right; i <= right; i++) if (i && i % alongX === 0 && toX(i) > 10 && toX(i) < w - 10) ctx.fillText(i, toX(i), h / 2 + 6);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = -top; i <= top; i++) if (i && i % alongY === 0 && toY(i) > 10 && toY(i) < h - 10) ctx.fillText(i, w / 2 - 6, toY(i));

    const path = (points, colour, width) => curve(ctx, points, p => toX(p.x), p => toY(p.y), colour, width);
    for (const points of recordings) if (points !== selected) path(points, fade(C.accent, 0.2), 1);

    const points = recording || selected;
    if (settings.showTrace && points) {
        path(points, fade(C.accent, 0.6), 2);
        drawTrace(points, (p, age) => dot(ctx, toX(p.x), toY(p.y), 2.2, fade(C.ink, 0.3 + 0.7 * age)));
    }
    if (settings.showCoordinates && points) {
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        let last = null;
        for (const p of points) { // only where there is room for the label
            if (last && Math.hypot((p.x - last.x) * unit() / 1.7, (p.y - last.y) * unit()) < 48) continue;
            ctx.fillText(`(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`, toX(p.x), toY(p.y) - 6);
            last = p;
        }
    }

    if (selected && hover !== null && hover <= duration(selected)) {
        const p = at(selected, hover);
        dot(ctx, toX(p.x), toY(p.y), BALL, fade(C.accent, 0.4));
    }
    dot(ctx, toX(app.ball.x), toY(app.ball.y), BALL, C.accent, 3);
}

app = {
    key: 'motus2d_options',
    settings: {
        showGrid: true, showTrace: true, showTangents: false, showVelocity: false,
        showBallOnPlot: false, showCoordinates: false, leftHanded: false, smoothing: 5
    },
    ball: { x: 0, y: 0 },
    plots: [
        plot({ canvas: 'plot-x-canvas', readout: 'plot-x-readout', axes: ['x'], limit: max => max > 5 ? Math.ceil(max * 1.1) : 5 }),
        plot({ canvas: 'plot-y-canvas', readout: 'plot-y-readout', axes: ['y'], limit: max => max > 5 ? Math.ceil(max * 1.1) : 5 }),
        plot({ canvas: 'velocity-canvas', readout: 'velocity-readout', axes: ['x', 'y'], of: velocity, velocity: true, limit: max => max > 10 ? Math.ceil(max * 1.1) : 10 })
    ],
    place: p => { app.ball = { x: p.x, y: p.y }; },

    // The ball follows the pointer on a short leash: the more the smoothing, the longer the leash
    step() {
        if (holding === null) return;
        if (!settings.smoothing) return app.place(pointer);
        const dx = pointer.x - app.ball.x, dy = pointer.y - app.ball.y;
        const far = Math.hypot(dx, dy), leash = settings.smoothing * 0.01;
        if (far <= leash) return;
        const move = EASE * (1 - leash / far);
        app.place({ x: app.ball.x + dx * move, y: app.ball.y + dy * move });
    },
    draw: drawPlane,
    finish: points => points,

    // The recordings stay for the next visit
    save: () => ({ recordings }),
    restore(saved) {
        recordings = (Array.isArray(saved?.recordings) ? saved.recordings : []).filter(points => points?.length > 1);
        if (!recordings.length) return;
        selected = recordings.at(-1);
        app.place(selected[0]);
    }
};
start();
