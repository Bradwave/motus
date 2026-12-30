// Motus 1D: a ball on a line, from -1 to 1

const track = paper($('space-canvas'));
const TRACK_PAD = 28;
const BALL = 13;
let holding = null; // the pointer that holds the ball

const toX = x => TRACK_PAD + (x + 1) / 2 * (track.w - 2 * TRACK_PAD);
const fromX = px => Math.max(-1, Math.min(1, 2 * (px - TRACK_PAD) / (track.w - 2 * TRACK_PAD) - 1));

track.canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (app.locked() || playing || holding !== null) return;
    holding = e.pointerId;
    track.canvas.setPointerCapture(e.pointerId);
    app.ball.x = fromX(e.offsetX);
    buzz(10);
});
track.canvas.addEventListener('pointermove', e => {
    if (e.pointerId === holding && !app.locked()) app.ball.x = fromX(e.offsetX);
});
for (const type of ['pointerup', 'pointercancel']) {
    track.canvas.addEventListener(type, e => { if (e.pointerId === holding) holding = null; });
}
track.canvas.addEventListener('contextmenu', e => e.preventDefault());

function drawTrack() {
    const { ctx, w, h } = track;
    if (!w || !h) return;
    const y = Math.round(h * 0.6);
    ctx.clearRect(0, 0, w, h);

    line(ctx, toX(-1), y, toX(1), y, C.ink, 1.5);
    ctx.font = '11px "Space Mono", monospace';
    ctx.fillStyle = C.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (let i = -10; i <= 10; i++) {
        const main = i % 5 === 0;
        if (!main && !settings.showGrid) continue;
        const x = toX(i / 10), size = main ? 8 : 4;
        line(ctx, x, y - size, x, y + size, main ? C.ink : C.thumb);
        if (main) ctx.fillText((i / 10).toFixed(1), x, y - 17);
    }

    const points = recording || selected;
    if (settings.showTrace && points) drawTrace(points, (p, age) => dot(ctx, toX(p.x), y, 3.5, fade(C.ink, 0.15 + 0.6 * age)));
    if (selected && hover !== null && hover <= duration(selected)) dot(ctx, toX(at(selected, hover).x), y, BALL, fade(C.accent, 0.4));
    dot(ctx, toX(app.ball.x), y, BALL, C.accent, 3);
}

// Smoothing: each point becomes the average of those around it. The recording as it was is kept in `raw`
const raw = new WeakMap(); // recording -> { points, smoothing }

function smooth(points, size) {
    let result = points;
    if (size > 1 && points.length >= size) {
        const half = Math.floor(size / 2);
        result = points.map((p, i) => {
            const around = points.slice(Math.max(0, i - half), i + half + 1);
            return { t: p.t, x: around.reduce((sum, q) => sum + q.x, 0) / around.length };
        });
    }
    raw.set(result = [...result], { points, smoothing: size });
    return result;
}

app = {
    key: 'motus_options',
    settings: { showGrid: true, showTrace: false, showTangents: false, showVelocity: false, showBallOnPlot: false, leftHanded: false, smoothing: 0 },
    ball: { x: 0 },
    plots: [
        plot({ canvas: 'plot-canvas', readout: 'plot-readout', axes: ['x'], limit: () => 1 }),
        plot({ canvas: 'velocity-canvas', readout: 'velocity-readout', axes: ['x'], of: velocity, velocity: true, limit: max => Math.min(20, Math.max(2, max)) })
    ],
    place: p => { app.ball.x = p.x; },
    step: () => {},
    draw: () => { drawTrack(); share(); },
    locked: () => following,
    finish: points => smooth(points, settings.smoothing),

    // The slider changes the recording in use, and shows its smoothing
    smooth() {
        if (!selected) return;
        const again = smooth(raw.get(selected).points, settings.smoothing);
        recordings[recordings.indexOf(selected)] = again;
        selected = again;
    },
    selected() {
        settings.smoothing = raw.get(selected).smoothing;
        showOptions();
    }
};
start();
