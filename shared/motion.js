// Shared by Motus 1D and 2D: record a motion, play it back, plot it.
// Each app says in `app` what is its own, then calls start():
//   key, settings       where the options are kept, and what they are at the beginning
//   plots               what to plot (see plot())
//   place(point)        puts the ball there
//   step()              moves the ball, at every frame
//   draw()              draws the ball in its space
//   finish(recording)   what to do of a new recording: returns the one to keep
//   selected(), save()  optional: a recording was chosen; what else to keep with the options

const STRIDE = 5;           // points on each side, to work out a velocity
const TRACE_STEP = 0.05;    // seconds between two dots of a trace

let app, settings;
let recordings = [];        // each one a list of points: { t, x } or { t, x, y }
let recording = null;       // the one being recorded
let selected = null;        // the one in use: its trace is shown, and it can be played
let startedAt = 0;
let playing = false;
let playhead = 0;           // seconds
let hover = null;           // seconds, under the pointer in any plot
let lastFrame = 0;

const recordButton = $('record-button');
const playButton = $('play-pause-button');

// What is worked out from a recording, kept until it gets longer
const known = new WeakMap();

function remember(points, name, work) {
    if (known.get(points)?.length !== points.length) known.set(points, { length: points.length });
    return known.get(points)[name] ??= work();
}

// The velocities of a recording: a list of points like the recording itself
function velocity(points) {
    return remember(points, 'velocity', () => {
        const list = [];
        for (let i = STRIDE; i < points.length - STRIDE; i++) {
            const before = points[i - STRIDE], after = points[i + STRIDE];
            const dt = after.t - before.t;
            if (dt <= 0) continue;
            const v = { t: points[i].t };
            for (const axis of ['x', 'y']) if (axis in after) v[axis] = (after[axis] - before[axis]) / dt;
            list.push(v);
        }
        return list;
    });
}

function largest(points, axis) {
    return remember(points, 'largest ' + axis, () => points.reduce((max, p) => Math.max(max, Math.abs(p[axis])), 0));
}

function duration(points) {
    return points.length ? points[points.length - 1].t : 0;
}

// Where it was at a time
function at(points, t) {
    if (!points.length) return null;
    if (t <= points[0].t) return points[0];
    let low = 0, high = points.length - 1;
    if (t >= points[high].t) return points[high];
    while (high - low > 1) {
        const middle = (low + high) >> 1;
        if (points[middle].t <= t) low = middle; else high = middle;
    }
    const a = points[low], b = points[high], r = (t - a.t) / (b.t - a.t || 1);
    const p = { t, x: a.x + r * (b.x - a.x) };
    if ('y' in a) p.y = a.y + r * (b.y - a.y);
    return p;
}

// Record: hold the button, or R
function startRecording() {
    if (recording || playing || app.locked?.()) return;
    select(null);
    startedAt = Date.now();
    recording = [];
    showState();
    buzz(25);
}

function stopRecording() {
    if (!recording) return;
    const done = recording;
    recording = null;
    if (done.length > 1) {
        recordings.push(app.finish(done));
        select(recordings.at(-1));
        save();
    }
    showState();
    buzz([50, 30, 50]);
}

// Holding still for two seconds, phones send a false "pointerup": with a finger, only the touch events count
let finger = null;

recordButton.addEventListener('touchstart', e => { finger = e.changedTouches[0].identifier; }, { passive: true });
recordButton.addEventListener('pointerdown', e => {
    e.preventDefault();
    startRecording();
    try { recordButton.setPointerCapture(e.pointerId); } catch { /* already lifted */ }
});
for (const type of ['pointerup', 'pointercancel']) {
    recordButton.addEventListener(type, e => { if (e.pointerType !== 'touch') stopRecording(); });
}
for (const type of ['touchend', 'touchcancel']) {
    window.addEventListener(type, e => {
        if (finger === null || ![...e.changedTouches].some(touch => touch.identifier === finger)) return;
        finger = null;
        stopRecording();
    }, { passive: true });
}
for (const type of ['contextmenu', 'dragstart']) recordButton.addEventListener(type, e => e.preventDefault());

document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'r' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.type === 'text') return;
    startRecording();
});
document.addEventListener('keyup', e => { if (e.key.toLowerCase() === 'r') stopRecording(); });
window.addEventListener('blur', stopRecording);

function buzz(pattern) {
    navigator.vibrate?.(pattern);
}

// Choose a recording and play it
function select(points, t = 0) {
    selected = points;
    playing = false;
    playhead = t;
    if (points) app.selected?.();
    showState();
}

playButton.addEventListener('click', () => {
    playing = !playing;
    if (playing && playhead >= duration(selected)) playhead = 0;
    showState();
});

$('delete-recording-button').addEventListener('click', () => {
    recordings = recordings.filter(points => points !== selected);
    select(null);
    save();
});

$('clear-button').addEventListener('click', () => {
    recordings = [];
    select(null);
    save();
});

function showState() {
    setIcon(recordButton, recording ? 'stop' : 'record');
    recordButton.classList.toggle('on', !!recording);
    $('play').hidden = !selected;
    setIcon(playButton, playing ? 'pause' : 'play');
    playButton.title = playing ? 'Pause' : 'Play';
    playButton.setAttribute('aria-label', playButton.title);
    $('empty').hidden = !!recording || recordings.length > 0;
    $('clear-button').disabled = !recordings.length;
}

// Options: each checkbox names its own in data-option
const checks = document.querySelectorAll('[data-option]');
const smoothing = $('smoothing-slider');

function showOptions() {
    for (const check of checks) check.checked = settings[check.dataset.option];
    smoothing.value = settings.smoothing;
    $('smoothing-value').textContent = settings.smoothing;
    $('velocity-container').hidden = !settings.showVelocity;
    document.body.classList.toggle('left-handed', settings.leftHanded);
}

function save() {
    try {
        localStorage.setItem(app.key, JSON.stringify({ ...settings, ...app.save?.() }));
    } catch (e) {
        console.warn('No room to keep the options:', e);
    }
}

function load() {
    settings = { ...app.settings };
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(app.key)); } catch { /* not readable: start afresh */ }
    for (const name in settings) if (typeof saved?.[name] === typeof settings[name]) settings[name] = saved[name];
    return saved;
}

for (const check of checks) {
    check.addEventListener('change', () => {
        settings[check.dataset.option] = check.checked;
        showOptions();
        save();
    });
}

smoothing.addEventListener('input', () => {
    settings.smoothing = Number(smoothing.value);
    showOptions();
    app.smooth?.();
});
smoothing.addEventListener('change', save);

// A canvas as large as its box, sharp on every screen
function paper(canvas) {
    const sheet = { canvas, ctx: canvas.getContext('2d'), w: 0, h: 0 };
    new ResizeObserver(() => {
        const ratio = window.devicePixelRatio || 1;
        sheet.w = canvas.clientWidth;
        sheet.h = canvas.clientHeight;
        canvas.width = sheet.w * ratio;
        canvas.height = sheet.h * ratio;
        sheet.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }).observe(canvas);
    return sheet;
}

function dot(ctx, x, y, r, colour, ring = 0) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    if (!ring) return;
    ctx.strokeStyle = C.bg;
    ctx.lineWidth = ring;
    ctx.stroke();
}

function line(ctx, x1, y1, x2, y2, colour, width = 1, dash = []) {
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.setLineDash([]);
}

function curve(ctx, points, toX, toY, colour, width) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(toX(p), toY(p));
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.stroke();
}

// Plots against time. `axes` are the coordinates to draw, the first in the accent colour, the second in ink;
// `of` gives the points to draw from a recording; `limit(max)` how far the vertical axis goes, up and down
const PAD = { left: 40, right: 16, top: 14, bottom: 24 };

function plot({ canvas, readout, axes, limit, of = points => points, velocity = false }) {
    const sheet = paper($(canvas));
    const self = { sheet, axes, of, velocity, readout: $(readout) };

    // The scales, as they are now
    self.scales = () => {
        const all = recording ? [...recordings, recording] : recordings;
        const time = Math.max(5, ...all.map(duration));
        const top = limit(Math.max(0, ...all.flatMap(points => axes.map(axis => largest(of(points), axis)))));
        const wide = sheet.w - PAD.left - PAD.right, high = sheet.h - PAD.top - PAD.bottom;
        return {
            time, top,
            x: t => PAD.left + t / time * wide,
            y: v => PAD.top + (1 - v / top) / 2 * high,
            t: x => (x - PAD.left) / wide * time,
            v: y => (1 - 2 * (y - PAD.top) / high) * top,
            slope: v => -v * (high / 2 / top) / (wide / time)
        };
    };

    const point = e => {
        const box = sheet.canvas.getBoundingClientRect();
        const s = self.scales();
        const t = s.t(e.clientX - box.left);
        return { t, v: s.v(e.clientY - box.top), top: s.top, inside: t >= 0 && t <= s.time };
    };
    const follow = e => { const p = point(e); hover = p.inside ? p.t : null; };
    sheet.canvas.addEventListener('pointerdown', follow);
    sheet.canvas.addEventListener('pointermove', follow);
    sheet.canvas.addEventListener('pointerleave', () => { hover = null; });

    // A click chooses the curve under the pointer, and moves the playhead there. On no curve: only the playhead
    sheet.canvas.addEventListener('click', e => {
        if (recording) return;
        const { t, v, top, inside } = point(e);
        let nearest = null, least = top * 0.15;
        if (inside) {
            for (const points of recordings) {
                const value = t <= duration(points) && at(of(points), t);
                if (!value) continue;
                for (const axis of axes) {
                    const far = Math.abs(value[axis] - v);
                    if (far < least) [nearest, least] = [points, far];
                }
            }
        }
        const chosen = nearest || (inside && selected && t <= duration(selected) ? selected : null);
        select(chosen, chosen ? t : 0);
        if (chosen) app.place(at(chosen, t));
    });

    return self;
}

function tickStep(range, space, least) {
    return [0.25, 0.5, 1, 2, 5, 10, 20, 50, 100].find(step => step / range * space >= least) || 200;
}

function drawPlot(p) {
    const { ctx, w, h } = p.sheet;
    if (!w || !h) return;
    const s = p.scales();
    const bottom = h - PAD.bottom, right = w - PAD.right;
    ctx.clearRect(0, 0, w, h);
    ctx.font = '11px "Space Mono", monospace';
    ctx.fillStyle = C.muted;

    // Axes and grid
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const high = bottom - PAD.top;
    const step = tickStep(2 * s.top, high, Math.min(32, high / 2.2));
    for (let v = -Math.floor(s.top / step) * step; v <= s.top; v += step) {
        const y = Math.round(s.y(v)) + 0.5;
        line(ctx, settings.showGrid ? PAD.left : PAD.left - 4, y, settings.showGrid || !v ? right : PAD.left, y, v ? C.border : C.thumb);
        ctx.fillText(v.toFixed(step < 0.5 ? 2 : step < 1 ? 1 : 0), PAD.left - 7, y);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const seconds = Math.max(1, tickStep(s.time, right - PAD.left, 34));
    for (let t = 0; t <= s.time; t += seconds) {
        const x = Math.round(s.x(t)) + 0.5;
        line(ctx, x, settings.showGrid ? PAD.top : bottom, x, bottom + 4, t ? C.border : C.thumb);
        ctx.fillText(t + 's', x, bottom + 7);
    }

    // Curves: the first axis in blue, the second in ink. The recordings not in use are faint
    const colours = [C.accent, C.ink];
    const show = (points, strong) => p.axes.forEach((axis, i) =>
        curve(ctx, p.of(points), q => s.x(q.t), q => s.y(q[axis]), strong ? colours[i] : fade(colours[i], 0.25), strong ? 2.5 : 1.5));
    for (const points of recordings) if (points !== selected) show(points, false);
    if (selected) show(selected, true);
    if (recording) show(recording, true);

    // Where the ball is now, on the axis
    if (settings.showBallOnPlot && !p.velocity) {
        const y = s.y(app.ball[p.axes[0]]);
        line(ctx, PAD.left, y, right, y, fade(C.accent, 0.4), 1, [3, 3]);
        dot(ctx, PAD.left, y, 6, C.accent, 2);
    }

    // The moment: under the pointer, or else the one being played
    const moment = hover ?? (selected ? playhead : null);
    if (selected && hover !== null) line(ctx, s.x(playhead), PAD.top, s.x(playhead), bottom, fade(C.accent, 0.5));
    let says = '';
    if (moment !== null && moment <= s.time) {
        const x = s.x(moment);
        line(ctx, x, PAD.top, x, bottom, hover === null ? C.accent : C.muted, 1, hover === null ? [] : [4, 4]);
        says = `t ${moment.toFixed(2)}`;
        const now = selected && moment <= duration(selected) && at(p.of(selected), moment);
        if (now) {
            const speed = !p.velocity && settings.showTangents && at(velocity(selected), moment);
            p.axes.forEach((axis, i) => {
                const y = s.y(now[axis]);
                if (speed) {
                    const angle = Math.atan(s.slope(speed[axis])), dx = 45 * Math.cos(angle), dy = 45 * Math.sin(angle);
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(PAD.left, 0, w, bottom);
                    ctx.clip();
                    line(ctx, x - dx, y - dy, x + dx, y + dy, C.ink, 1.5);
                    ctx.restore();
                }
                dot(ctx, x, y, 5, colours[i], 2);
                const name = p.velocity ? (p.axes.length > 1 ? 'v' + axis : 'v') : axis;
                says += `  ${name} ${signed(now[axis])}`;
                if (speed) says += `  v ${signed(speed[axis])}`;
            });
        }
    }
    if (p.readout.textContent !== says) p.readout.textContent = says;
}

// The sign has its own place, so the numbers do not jump
function signed(v) {
    return (v < 0 ? '−' : ' ') + Math.abs(v).toFixed(2);
}

// The dots a motion leaves behind, from light to dark
function drawTrace(points, draw) {
    const end = duration(points);
    for (let t = 0; t <= end; t += TRACE_STEP) draw(at(points, t), end ? t / end : 1);
}

function frame() {
    const now = Date.now();
    const dt = (now - lastFrame) / 1000;
    lastFrame = now;

    app.step();
    if (recording && !app.locked?.()) recording.push({ t: (now - startedAt) / 1000, ...app.ball });
    if (playing) {
        playhead += dt;
        if (playhead >= duration(selected)) {
            playhead = duration(selected);
            playing = false;
            showState();
        }
        app.place(at(selected, playhead));
    }

    app.draw();
    for (const p of app.plots) if (settings.showVelocity || !p.velocity) drawPlot(p);
    requestAnimationFrame(frame);
}

function start() {
    const saved = load();
    app.restore?.(saved);
    showOptions();
    showState();
    toggleSidebar(Math.min(innerWidth, innerHeight) < 600);
    lastFrame = Date.now();
    frame();
}
