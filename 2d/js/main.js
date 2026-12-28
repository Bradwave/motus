
const spaceCanvas = document.getElementById('space-canvas');
const spaceCtx = spaceCanvas.getContext('2d');

// Two plots now
const plotXCanvas = document.getElementById('plot-x-canvas');
const plotXCtx = plotXCanvas.getContext('2d');
const plotYCanvas = document.getElementById('plot-y-canvas');
const plotYCtx = plotYCanvas.getContext('2d');

const velocityCanvas = document.getElementById('velocity-canvas');
const velocityCtx = velocityCanvas.getContext('2d');
const velocityContainer = document.getElementById('velocity-container');

const recordBtn = document.getElementById('record-button');
const recordIcon = document.getElementById('record-icon');
const clearBtn = document.getElementById('clear-button');
const btnTrace = document.getElementById('btn-trace');
const btnVelocity = document.getElementById('btn-velocity');
const showBallOnPlotsCheckbox = document.getElementById('show-ball-on-plots'); 
const showCoordinatesCheckbox = document.getElementById('show-coordinates');
const btnTangent = document.getElementById('btn-tangent');
const btnGrid = document.getElementById('btn-grid');
const fullscreenBtn = document.getElementById('fullscreen-button');
const fullscreenIcon = document.getElementById('fullscreen-icon');
const rotateHint = document.getElementById('rotate-hint');
const dismissRotateHintBtn = document.getElementById('dismiss-rotate-hint');
const deleteRecBtn = document.getElementById('delete-recording-button');
const smoothingSlider = document.getElementById('smoothing-slider');
const smoothingValue = document.getElementById('smoothing-value');
const leftHandedToggle = document.getElementById('left-handed-toggle');
const trackControls = document.getElementById('track-controls');

let rawRecordings = [];

// Playback UI
const playbackOverlay = document.getElementById('playback-overlay');
const playPauseBtn = document.getElementById('play-pause-button');
const playIcon = document.getElementById('play-icon');
const playbackTimeLabel = document.getElementById('playback-time');

function togglePlaybackUI(show) {
    if (show) {
        playbackOverlay.classList.remove('hidden');
        isPlaying = false;
        playIcon.innerText = 'play_arrow';
        playbackTime = 0;
        playbackTimeLabel.innerText = '0.0s';
        if (settings.showVelocity) resize();
    } else {
        playbackOverlay.classList.add('hidden');
        isPlaying = false;
        playIcon.innerText = 'play_arrow';
    }
}

playPauseBtn.addEventListener('click', () => {
    if (selectedRecIndex === -1) return;
    if (isPlaying) {
        isPlaying = false;
        playIcon.innerText = 'play_arrow';
    } else {
        const rec = recordings[selectedRecIndex];
        const maxT = rec[rec.length-1].t;
        if (playbackTime >= maxT) playbackTime = 0;
        isPlaying = true;
        playIcon.innerText = 'pause';
        lastFrameTime = Date.now();
    }
});

// Config
const TRACE_INTERVAL_MS = 50; 
const COL_ACCENT = '#1484e6';
const COL_ACCENT_DARK = '#0f6cb8';
const COL_BG = '#ffffff';
const COL_AXIS = '#333333';
const COL_GRID = '#e0e0e0';
const COL_GRID_TEXT = '#888';
const STORAGE_KEY = 'motus2d_options';

// Settings state
const settings = {
    showTrace: true,
    showBallOnPlots: false,
    showCoordinates: false,
    showVelocity: false,
    showTangents: false,
    showGrid: true,
    leftHanded: false
};

function updateButtonState(btn, active) {
    if (active) btn.classList.add('active');
    else btn.classList.remove('active');
}

function saveOptions() {

    const options = {
        showTrace: settings.showTrace,
        showBallOnPlots: showBallOnPlotsCheckbox.checked,
        showCoordinates: showCoordinatesCheckbox.checked,
        showVelocity: settings.showVelocity,
        showTangents: settings.showTangents,
        showGrid: settings.showGrid,
        smoothing: parseInt(smoothingSlider.value, 10),
        leftHanded: leftHandedToggle.checked,
        recordings: recordings // Save recordings
    };
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
    } catch (e) {
        console.warn('Failed to save options (quota?):', e);
    }
}

function loadOptions() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            const options = JSON.parse(stored);
            if (typeof options.showTrace === 'boolean') settings.showTrace = options.showTrace;
            if (typeof options.showTrace === 'boolean') settings.showTrace = options.showTrace;
            if (typeof options.showBallOnPlots === 'boolean') showBallOnPlotsCheckbox.checked = options.showBallOnPlots;
            if (typeof options.showCoordinates === 'boolean') showCoordinatesCheckbox.checked = options.showCoordinates;
            if (typeof options.showVelocity === 'boolean') {
                settings.showVelocity = options.showVelocity;
                velocityContainer.style.display = options.showVelocity ? 'block' : 'none';
            }
            if (typeof options.showTangents === 'boolean') settings.showTangents = options.showTangents;
            if (typeof options.showGrid === 'boolean') settings.showGrid = options.showGrid;
            if (typeof options.smoothing === 'number') {
                smoothingSlider.value = options.smoothing;
                smoothingValue.innerText = options.smoothing;
            }
            if (typeof options.leftHanded === 'boolean') {
                leftHandedToggle.checked = options.leftHanded;
                applyLeftHandedMode(options.leftHanded);
            }
            if (Array.isArray(options.recordings)) {
                // Restore recordings
                recordings = options.recordings;
                rawRecordings = [...recordings]; // Approximation
                if (recordings.length > 0) {
                     selectedRecIndex = recordings.length - 1;
                     togglePlaybackUI(true);
                     drawSpace();
                     drawPlot(); // Will draw velocity too
                }
            }
        }
        updateButtonState(btnTrace, settings.showTrace);
        updateButtonState(btnTangent, settings.showTangents);
        updateButtonState(btnGrid, settings.showGrid);
        updateButtonState(btnVelocity, settings.showVelocity);
    } catch (e) {
        console.warn('Failed to load options:', e);
    }
}

function applyLeftHandedMode(enabled) {
    if (enabled) document.body.classList.add('left-handed');
    else document.body.classList.remove('left-handed');
}

// Smoothing default and Initialization
if (!localStorage.getItem(STORAGE_KEY)) {
    smoothingSlider.value = 5; 
    smoothingValue.innerText = '5';
} else if (localStorage.getItem(STORAGE_KEY)) {
    const d = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (typeof d.smoothing === 'number') {
       smoothingValue.innerText = d.smoothing;
    }
}

// Ensure listener updates text
smoothingSlider.addEventListener('input', () => {
    smoothingValue.innerText = smoothingSlider.value;
    saveOptions();
});

applyLeftHandedMode(leftHandedToggle.checked);

// Event Listeners
btnGrid.addEventListener('click', () => {
    settings.showGrid = !settings.showGrid;
    updateButtonState(btnGrid, settings.showGrid);
    saveOptions();
    resize(); 
});
btnTrace.addEventListener('click', () => {
    settings.showTrace = !settings.showTrace;
    updateButtonState(btnTrace, settings.showTrace);
    saveOptions();
});
btnTangent.addEventListener('click', () => {
    settings.showTangents = !settings.showTangents;
    updateButtonState(btnTangent, settings.showTangents);
    saveOptions();
});
showBallOnPlotsCheckbox.addEventListener('change', saveOptions);
showCoordinatesCheckbox.addEventListener('change', saveOptions);
btnVelocity.addEventListener('click', () => {
    settings.showVelocity = !settings.showVelocity;
    updateButtonState(btnVelocity, settings.showVelocity);
    velocityContainer.style.display = settings.showVelocity ? 'block' : 'none';
    requestAnimationFrame(resize);
    saveOptions();
});
leftHandedToggle.addEventListener('change', () => {
    applyLeftHandedMode(leftHandedToggle.checked);
    saveOptions();
});

loadOptions();

// State (2D)
let ballPos = { x: 0.0, y: 0.0 }; 
let draggingPtrId = null; 
// Lazy Brush State
let brush = { x: 0.0, y: 0.0 };
let pointerPos = { x: 0.0, y: 0.0 };
let isDragging = false; 

let isRecording = false;
let recordings = []; // Array of arrays of {t, x, y}
let currentRec = [];
let recStartTime = 0;

// Playback State
let selectedRecIndex = -1; 
let isPlaying = false;
let playbackTime = 0.0;
let lastFrameTime = 0;

// Hover State
let hoverTime = null; 
let isHoveringAnyPlot = false; 

// Resize
const resizeObserver = new ResizeObserver(() => resize());
resizeObserver.observe(document.getElementById('main-container'));

function resize() {
    const dpr = window.devicePixelRatio || 1;
    
    // Space
    const rect = spaceCanvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
        spaceCanvas.width = rect.width * dpr;
        spaceCanvas.height = rect.height * dpr;
        spaceCtx.resetTransform();
        spaceCtx.scale(dpr, dpr);
    }
    
    handleOrientationLayout();

    // Plots
    resizePlotCanvas(plotXCanvas, dpr);
    resizePlotCanvas(plotYCanvas, dpr);
    if (settings.showVelocity && velocityContainer.style.display !== 'none') {
        resizePlotCanvas(velocityCanvas, dpr);
    }
}

function resizePlotCanvas(canvas, dpr) {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        const ctx = canvas.getContext('2d');
        ctx.resetTransform();
        ctx.scale(dpr, dpr);
    }
}

// Mobile Layout: Simplified to CSS-only where possible
function handleOrientationLayout() {
    // We no longer move elements around via DOM manipulation to avoid the jumping issues.
    // CSS media queries in style.css should handle positioning.
    
    // Just ensure the classes are correct if needed, but for now we do nothing.
    // We kept the logic structure if we need specific JS sizing, but for button placement allow CSS.
}

// 2D Logic
// 2D Logic
let viewScale = 1;
let visibleRange = { minX: -5, maxX: 5, minY: -5, maxY: 5 };

function valToSpace(val) {
    const w = spaceCanvas.width / window.devicePixelRatio;
    const h = spaceCanvas.height / window.devicePixelRatio;
    
    // Scale: Fit [-5, 5] (10 units) into the *smaller* dimension.
    // This ensures at least -5 to 5 is always visible.
    const padding = 40;
    const effectiveW = w - 2 * padding;
    const effectiveH = h - 2 * padding;
    const shortDim = Math.min(effectiveW, effectiveH);
    
    viewScale = shortDim / 10; // pixels per unit
    
    const centerX = w / 2;
    const centerY = h / 2;
    
    // Update visible range for grid drawing
    visibleRange.minX = -(centerX / viewScale);
    visibleRange.maxX = (w - centerX) / viewScale;
    visibleRange.minY = -(h - centerY) / viewScale; // Top is positive Y relative to center in screen coords? No.
    // Screen Y increases down. CenterY - val.y * scale.
    // val.y = (centerY - screenY) / scale.
    // screenY = 0 => val.y = centerY/scale (Top limit)
    // screenY = h => val.y = (centerY - h)/scale (Bottom limit)
    visibleRange.maxY = centerY / viewScale;
    visibleRange.minY = (centerY - h) / viewScale;

    return {
        x: centerX + val.x * viewScale,
        y: centerY - val.y * viewScale
    };
}

function spaceToVal(x, y) {
    const w = spaceCanvas.width / window.devicePixelRatio;
    const h = spaceCanvas.height / window.devicePixelRatio;
    
    const centerX = w / 2;
    const centerY = h / 2;
    // viewScale calculated in valToSpace (or could be recalc here)
    // Let's recalc to be stateless
    const padding = 40;
    const effectiveW = w - 2 * padding;
    const effectiveH = h - 2 * padding;
    const shortDim = Math.min(effectiveW, effectiveH);
    const scale = shortDim / 10;
    
    let vx = (x - centerX) / scale;
    let vy = (centerY - y) / scale;
    
    return { x: vx, y: vy };
}

spaceCanvas.addEventListener('pointerdown', (e) => {
    if (draggingPtrId !== null || isPlaying) return; 
    const rect = spaceCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const val = spaceToVal(x, y);
    const canvasPos = valToSpace(val);
    
    // Check hit
    const dist = Math.sqrt(Math.pow(x - canvasPos.x, 2) + Math.pow(y - canvasPos.y, 2));
    if (dist < 50) {
        // Dragging Ball
        draggingPtrId = e.pointerId;
        spaceCanvas.setPointerCapture(e.pointerId);
        isDragging = true;
        pointerPos = val;
        
        const smVal = parseInt(smoothingSlider.value, 10);
        if (smVal === 0) {
             brush = { ...val };
             ballPos = { ...val };
        } else {
            brush = { ...val };
            ballPos = { ...val };
        }
        selectedRecIndex = -1; // Deselect recording when interacting with ball
        togglePlaybackUI(false);
        triggerHaptic('light');
    }
    // We disable clicking on traces in the plane for selection as per user request
    // "i can't click on previous recording on the plane because in makes the ball move, allow user to select recordings via the plots"
});

spaceCanvas.addEventListener('pointermove', (e) => {
    if (isDragging && e.pointerId === draggingPtrId) {
        const rect = spaceCanvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        pointerPos = spaceToVal(x, y);
    }
});

function endDrag(e) {
    if (e.pointerId === draggingPtrId) {
        draggingPtrId = null;
        isDragging = false;
    }
}
spaceCanvas.addEventListener('pointerup', endDrag);
spaceCanvas.addEventListener('pointercancel', endDrag);

function triggerHaptic(type = 'light') {
    if ('vibrate' in navigator) navigator.vibrate(type === 'heavy' ? [50,30,50] : (type === 'medium' ? 25 : 10));
}

// Recording
function startRecording() {
    if (isRecording || isPlaying) return;
    isRecording = true;
    recStartTime = Date.now();
    currentRec = [];
    recordBtn.classList.add('recording');
    recordIcon.innerText = 'stop_circle';
    triggerHaptic('medium');
    selectedRecIndex = -1;
    togglePlaybackUI(false);
}

function stopRecording() {
    if (!isRecording) return;
    isRecording = false;
    triggerHaptic('heavy');
    
    if (currentRec.length > 1) {
        rawRecordings.push(currentRec);
        // Save AS IS. Smoothing is now applied in real-time to the ball motion.
        // We do NO post-process smoothing.
        recordings.push(currentRec);
        selectedRecIndex = recordings.length - 1;
        togglePlaybackUI(true);
        
        // Hide hint
        const hint = document.getElementById('record-hint');
        if (hint) hint.style.opacity = '0';
    }
    currentRec = [];
    recordBtn.classList.remove('recording');
    recordIcon.innerText = 'fiber_manual_record';
}

function smoothRecording(rec, windowSize) {
    if (windowSize <= 1 || rec.length < windowSize) return [...rec];
    const smoothed = [];
    for (let i = 0; i < rec.length; i++) {
        const half = Math.floor(windowSize / 2);
        const start = Math.max(0, i - half);
        const end = Math.min(rec.length - 1, i + half);
        let sumX = 0, sumY = 0, count = 0;
        for (let j = start; j <= end; j++) {
            sumX += rec[j].x;
            sumY += rec[j].y;
            count++;
        }
        smoothed.push({ t: rec[i].t, x: sumX/count, y: sumY/count });
    }
    return smoothed;
}



// Removing old smoothing callback since we use real-time


deleteRecBtn.addEventListener('click', () => {
    if (selectedRecIndex !== -1) {
        recordings.splice(selectedRecIndex, 1);
        rawRecordings.splice(selectedRecIndex, 1);
        selectedRecIndex = -1;
        togglePlaybackUI(false);
        drawSpace();
        drawPlot();
    }
});

recordBtn.addEventListener('pointerdown', (e) => {
    startRecording();
    recordBtn.setPointerCapture(e.pointerId);
});
recordBtn.addEventListener('pointerup', stopRecording);
recordBtn.addEventListener('pointercancel', stopRecording); 
recordBtn.addEventListener('pointerleave', stopRecording);
document.addEventListener('keydown', (e) => { if ((e.key === 'r' || e.key === 'R') && !e.repeat) startRecording(); });
document.addEventListener('keyup', (e) => { if (e.key === 'r' || e.key === 'R') stopRecording(); });

// Interactions for Plots (Generic)
function setupPlotInteraction(canvas) {
    const handler = (clientX) => {
        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const w = canvas.width / window.devicePixelRatio;
        const padL = 40, padR = 20;
        const plotW = w - padL - padR;
        
        // Find maxTime
        let maxTime = 5;
        recordings.forEach(rec => {
            if (rec.length > 0 && rec[rec.length-1].t > maxTime) maxTime = rec[rec.length-1].t;
        });
        
        if (x >= padL && x <= w - padR) {
            hoverTime = ((x - padL) / plotW) * maxTime;
        } else {
            hoverTime = null;
        }
        isHoveringAnyPlot = (hoverTime !== null);
    };

    canvas.addEventListener('mousemove', (e) => handler(e.clientX));
    canvas.addEventListener('mouseleave', () => { hoverTime = null; isHoveringAnyPlot = false; });
    canvas.addEventListener('touchstart', (e) => { if (e.touches.length) handler(e.touches[0].clientX); }, {passive:true});
    canvas.addEventListener('touchmove', (e) => { if (e.touches.length) handler(e.touches[0].clientX); }, {passive:true});
    canvas.addEventListener('touchend', () => { setTimeout(() => { hoverTime=null; isHoveringAnyPlot=false; }, 1500); });
    
    // Click to seek
    canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const padL = 40;
        const w = canvas.width / window.devicePixelRatio;
        
        let maxTime = 5;
        recordings.forEach(rec => { if (rec.length > 0 && rec[rec.length-1].t > maxTime) maxTime = rec[rec.length-1].t; });
        
        if (x >= padL && x <= w - 20) {
            const tClick = ((x - padL) / (w - padL - 20)) * maxTime;
            playbackTime = tClick;
            
            // Find specific recording?
            // If click is close to a curve value?
            // We need to know which plot we are on (X, Y, or Velocity?)
            // This handler is generic, but we can't easily access the specific plot's data (vals)
            // UNLESS we pass 'getValue' to setupPlotInteraction? 
            // Current arch: setupPlotInteraction uses generic callbacks.
            
            // Let's iterate all recordings and see which one has a value closest to the click Y at tClick?
            // But we don't know if we are X or Y plot here.
            
            // We can infer canvas ID.
            let getValue = null;
            let rangeY = 5; // default +/- 5
            
            // Re-calculate range per plot logic to match drawing
            let maxY = 5;
            recordings.forEach(rec => { rec.forEach(p => { if(Math.abs(p.x)>maxY) maxY=Math.abs(p.x); if(Math.abs(p.y)>maxY) maxY=Math.abs(p.y); }); });
            if (isRecording) currentRec.forEach(p => { if(Math.abs(p.x)>maxY) maxY=Math.abs(p.x); if(Math.abs(p.y)>maxY) maxY=Math.abs(p.y); });
            maxY = Math.ceil(maxY * 1.1);
            
            if (canvas.id === 'plot-x-canvas') getValue = (p) => p.x;
            if (canvas.id === 'plot-y-canvas') getValue = (p) => p.y;
            
            if (getValue) {
                 const plotH = (canvas.height/window.devicePixelRatio) - 45; // approximates padT+padB
                 // Reverse map click Y to value
                 // y_screen = (h-padB) - norm * plotH
                 // norm = ((h-padB) - y_click) / plotH
                 // val = norm * 2*maxY - maxY
                 
                 const yClick = (e.clientY - rect.top);
                 const hC = canvas.height/window.devicePixelRatio;
                 const norm = ((hC - 25) - yClick) / ((hC - 45));
                 const valClick = -maxY + norm * (2*maxY);

                 let bestIdx = -1;
                 let bestDiff = maxY * 0.2; // Threshold
                 
                 recordings.forEach((rec, i) => {
                     const p = interpolatePos(rec, tClick);
                     if (p) {
                         const v = getValue(p);
                         const diff = Math.abs(v - valClick);
                         if (diff < bestDiff) {
                             bestDiff = diff;
                             bestIdx = i;
                         }
                     }
                 });
                 if (bestIdx !== -1) {
                     selectedRecIndex = bestIdx;
                 }
            }
            
            togglePlaybackUI(true);
            if (selectedRecIndex !== -1) {
                 const val = interpolatePos(recordings[selectedRecIndex], playbackTime);
                 if (val) ballPos = val;
            }
        }
    });
}
setupPlotInteraction(plotXCanvas);
setupPlotInteraction(plotYCanvas);
setupPlotInteraction(velocityCanvas);


// Loop
function loop() {
    const now = Date.now();
    const dt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    
    update(dt);
    drawSpace();
    
    // Draw both plots
    const showBall = settings.showBallOnPlot; 
    // For plots, if showBall is true, we want to see the ball's current x or y value as a line or dot?
    // We'll pass logic to drawSinglePlot
    
    drawSinglePlot(plotXCanvas, plotXCtx, (p) => p.x, 'X');
    drawSinglePlot(plotYCanvas, plotYCtx, (p) => p.y, 'Y');
    
    if (settings.showVelocity) drawVelocity();
    
    requestAnimationFrame(loop);
}

function update(dt) {
    // Lazy Brush Logic
    if (isDragging) {
        // pointerPos is target
        // brush is current
        // ballPos tracks brush
        
        const smVal = parseInt(smoothingSlider.value, 10);
        // Map 0-20 slider to something physical?
        // drawxy logic: if dist > radius, move. 
        // Here, user said "smoothing slider tunes changes the smoothing radius (0 by default)"
        
        // Radius in value space [-1, 1]. A slider of 20 could mean radius 0.2?
        const radius = smVal * 0.01; 
        
        const dx = pointerPos.x - brush.x;
        const dy = pointerPos.y - brush.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        if (smVal === 0) {
            brush.x = pointerPos.x;
            brush.y = pointerPos.y;
        } else if (dist > radius) {
            // Move brush towards pointer until dist == radius
            // Vector pointing to pointer
            const angle = Math.atan2(dy, dx);
            const tx = pointerPos.x - Math.cos(angle) * radius;
            const ty = pointerPos.y - Math.sin(angle) * radius;
            
            // Apply some friction/ease? User referenced drawxy lazy brush.
            // drawxy: brush.x += (targetX - brush.x) * friction
            const friction = 0.5; // Fixed for now
            brush.x += (tx - brush.x) * friction;
            brush.y += (ty - brush.y) * friction;
        }
        
        ballPos.x = brush.x;
        ballPos.y = brush.y;
    }

    if (isRecording) {
        const t = (Date.now() - recStartTime) / 1000;
        currentRec.push({ t: t, x: ballPos.x, y: ballPos.y });
    } else if (isPlaying && selectedRecIndex !== -1) {
        const rec = recordings[selectedRecIndex];
        const maxT = rec[rec.length-1].t;
        playbackTime += dt;
        if (playbackTime > maxT) {
            playbackTime = maxT;
            isPlaying = false;
            playIcon.innerText = 'play_arrow';
        }
        const val = interpolatePos(rec, playbackTime);
        if (val) ballPos = val;
        playbackTimeLabel.innerText = playbackTime.toFixed(1) + 's';
    }
}

// Helpers
function interpolatePos(rec, t) {
    if (t <= rec[0].t) return { x: rec[0].x, y: rec[0].y };
    if (t >= rec[rec.length-1].t) return { x: rec[rec.length-1].x, y: rec[rec.length-1].y };
    
    // Binary search
    let lo = 0, hi = rec.length - 1;
    while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (rec[mid].t < t) lo = mid + 1;
        else hi = mid - 1;
    }
    const idx = lo;
    const p1 = rec[idx-1], p2 = rec[idx];
    const range = p2.t - p1.t;
    if (range === 0) return { x: p1.x, y: p1.y };
    const frac = (t - p1.t) / range;
    return {
        x: p1.x + (p2.x - p1.x) * frac,
        y: p1.y + (p2.y - p1.y) * frac
    };
}

// Drawing Functions
function drawSpace() {
    const w = spaceCanvas.width / window.devicePixelRatio;
    const h = spaceCanvas.height / window.devicePixelRatio;
    spaceCtx.clearRect(0, 0, w, h);
    
    const padding = 40;
    
    // Draw Grid
    // Calculate range for grid (needed later for numbers too)
    const startX = Math.floor(visibleRange.minX);
    const endX = Math.ceil(visibleRange.maxX);
    const startY = Math.floor(visibleRange.minY);
    const endY = Math.ceil(visibleRange.maxY);

    if (settings.showGrid) {
        spaceCtx.strokeStyle = COL_GRID;
        spaceCtx.lineWidth = 1;
        
        // Draw grid lines for full visible range

        spaceCtx.lineWidth = 1;

        // Vertical lines
        for (let i = startX; i <= endX; i++) {
            let p1 = valToSpace({x: i, y: visibleRange.minY});
            let p2 = valToSpace({x: i, y: visibleRange.maxY});
            spaceCtx.beginPath();
            spaceCtx.moveTo(p1.x, p1.y); 
            spaceCtx.lineTo(p2.x, p2.y);
            spaceCtx.stroke();
        }
        
        // Horizontal lines
        for (let i = startY; i <= endY; i++) {
            let p1 = valToSpace({x: visibleRange.minX, y: i});
            let p2 = valToSpace({x: visibleRange.maxX, y: i});
            spaceCtx.beginPath();
            spaceCtx.moveTo(p1.x, p1.y); 
            spaceCtx.lineTo(p2.x, p2.y);
            spaceCtx.stroke();
        }
    }
    
    // Axes
    const origin = valToSpace({x:0, y:0});
    spaceCtx.strokeStyle = COL_AXIS;
    spaceCtx.lineWidth = 2;
    spaceCtx.beginPath();
    spaceCtx.moveTo(padding, origin.y); spaceCtx.lineTo(w-padding, origin.y); // X axis
    spaceCtx.moveTo(origin.x, padding); spaceCtx.lineTo(origin.x, h-padding); // Y axis
    spaceCtx.stroke();
    
    // Trace
    if (settings.showTrace) {
        const drawTrace = (rec, isCurrent) => {
            spaceCtx.lineWidth = 2;
            spaceCtx.strokeStyle = isCurrent ? COL_ACCENT_DARK : 'rgba(20, 132, 230, 0.4)';
            spaceCtx.beginPath();
            if (rec.length > 0) {
                const start = valToSpace(rec[0]);
                spaceCtx.moveTo(start.x, start.y);
                for (let i=1; i<rec.length; i++) {
                    const p = valToSpace(rec[i]);
                    spaceCtx.lineTo(p.x, p.y);
                }
            }
            spaceCtx.stroke();
            
            // Sampled Points
            spaceCtx.fillStyle = 'lightblue'; // Light blue dots
            const step = Math.max(1, Math.floor(rec.length / 50)); // Limit points
            const showCoords = showCoordinatesCheckbox.checked;
            
            for (let i=0; i<rec.length; i+=step) {
                const ptVal = rec[i];
                const p = valToSpace(ptVal);
                spaceCtx.beginPath(); 
                spaceCtx.arc(p.x, p.y, 2, 0, Math.PI*2); 
                spaceCtx.fill();
                
                if (showCoords) {
                    spaceCtx.fillStyle = '#666';
                    spaceCtx.font = '9px monospace';
                    spaceCtx.textAlign = 'center';
                    spaceCtx.textBaseline = 'bottom';
                    spaceCtx.fillText(`(${ptVal.x.toFixed(1)}, ${ptVal.y.toFixed(1)})`, p.x, p.y - 4);
                    spaceCtx.fillStyle = 'lightblue';
                }
            }
        };
        
        if (selectedRecIndex !== -1) drawTrace(recordings[selectedRecIndex], false);
        if (isRecording) drawTrace(currentRec, true);
    }
    
    // Ghost Ball on Hover (Always active if hovering plots)
    if (hoverTime !== null && selectedRecIndex !== -1) {
        const rec = recordings[selectedRecIndex];
        const pGhost = interpolatePos(rec, hoverTime);
        if (pGhost) {
            const screenP = valToSpace(pGhost);
            spaceCtx.globalAlpha = 0.5;
            spaceCtx.beginPath();
            spaceCtx.arc(screenP.x, screenP.y, 16, 0, Math.PI*2);
            spaceCtx.fillStyle = COL_ACCENT; 
            spaceCtx.fill();
            spaceCtx.strokeStyle = '#fff';
            spaceCtx.lineWidth = 3;
            spaceCtx.stroke();
            spaceCtx.globalAlpha = 1.0;
        }
    }
    
    // Faint trace of previous recordings
    recordings.forEach((rec, idx) => {
        if (idx !== selectedRecIndex) {
            spaceCtx.beginPath();
            spaceCtx.strokeStyle = 'rgba(20, 132, 230, 0.1)';
            spaceCtx.lineWidth = 1;
            if (rec.length > 0) {
                 const start = valToSpace(rec[0]);
                 spaceCtx.moveTo(start.x, start.y);
                 for (let i=1; i<rec.length; i++) {
                     const p = valToSpace(rec[i]);
                     spaceCtx.lineTo(p.x, p.y);
                 }
            }
            spaceCtx.stroke();
        }
    });

    // Ball
    const pos = valToSpace(ballPos);
    spaceCtx.beginPath();
    spaceCtx.arc(pos.x, pos.y, 16, 0, Math.PI * 2);
    spaceCtx.fillStyle = COL_ACCENT; 
    spaceCtx.fill();
    spaceCtx.strokeStyle = '#fff';
    spaceCtx.lineWidth = 3;
    spaceCtx.stroke();
    
        // Grid Numbers 
        spaceCtx.fillStyle = COL_GRID_TEXT;
        spaceCtx.textAlign = 'right';
        spaceCtx.textBaseline = 'middle';
        
        for (let i = startY; i <= endY; i++) {
            if (i === 0) continue; 
            const p = valToSpace({x: 0, y: i});
            // Ensure label is within canvas
            if (p.y > 10 && p.y < h - 10)
                spaceCtx.fillText(i, w/2 - 6, p.y);
        }
        
        spaceCtx.textAlign = 'center';
        spaceCtx.textBaseline = 'top';
        for (let i = startX; i <= endX; i++) {
            if (i === 0) continue;
            const p = valToSpace({x: i, y: 0});
            if (p.x > 10 && p.x < w - 10)
                spaceCtx.fillText(i, p.x, h/2 + 6);
        }
}

function drawSinglePlot(canvas, ctx, getValue, axisName) {
    const w = canvas.width / window.devicePixelRatio;
    const h = canvas.height / window.devicePixelRatio;
    ctx.clearRect(0, 0, w, h);
    
    const padL = 40, padR = 20, padT = 20, padB = 25;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    
    let maxTime = 5;
    const allRecs = [...recordings];
    if (isRecording) allRecs.push(currentRec);
    allRecs.forEach(rec => { if (rec.length > 0 && rec[rec.length-1].t > maxTime) maxTime = rec[rec.length-1].t; });
    
    // Draw Grid/Axes
    // Auto-Scale Logic
    let maxY = 5;
    allRecs.forEach(rec => {
        rec.forEach(p => {
             const val = Math.abs(getValue(p));
             if (val > maxY) maxY = val;
        });
    });
    // Add 10% padding and round up
    maxY = Math.ceil(maxY * 1.1);
    
    // Draw Grid/Axes
    // Y Axis (Value -maxY to maxY)
    ctx.strokeStyle = '#f0f0f0';
    ctx.lineWidth = 1;
    
    for(let val = -maxY; val <= maxY; val++) {
         const norm = (val + maxY) / (2 * maxY);
         const y = (h - padB) - norm * plotH;
         
         ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w-padR, y); ctx.stroke();
         ctx.fillStyle = COL_GRID_TEXT; ctx.font = '10px Space Mono'; ctx.textAlign = 'right';
         ctx.fillText(val, padL - 5, y);
    }
    
    // X Axis (Time)
    let tStep = maxTime > 30 ? 5 : (maxTime > 10 ? 2 : 1);
    for (let t=0; t<=Math.ceil(maxTime); t+=tStep) {
        if (t > maxTime) break;
        const x = padL + (t/maxTime) * plotW;
        ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, h-padB); ctx.stroke();
        ctx.fillStyle = COL_GRID_TEXT; ctx.textAlign='center'; ctx.textBaseline='top';
        ctx.fillText(t+'s', x, h-padB+5);
    }
    
    // Draw Data
    const drawCurve = (rec, color, lw) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.beginPath();
        if (rec.length === 0) return;
        
        const getPt = (i) => {
            const val = getValue(rec[i]);
            // Normalize val (-maxY to maxY) -> 0 to 1
            const norm = (val + maxY) / (2 * maxY);
            return {
                x: padL + (rec[i].t / maxTime) * plotW,
                y: (h - padB) - norm * plotH
            };
        };
        
        let p = getPt(0);
        ctx.moveTo(p.x, p.y);
        for(let i=1; i<rec.length; i++) {
             p = getPt(i);
             ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
    };
    
    recordings.forEach((rec, i) => {
        const isSel = i === selectedRecIndex;
        drawCurve(rec, isSel ? COL_ACCENT : 'rgba(20, 132, 230, 0.3)', isSel ? 2 : 1);
    });
    if (isRecording) drawCurve(currentRec, COL_ACCENT_DARK, 2);
    
    // Playhead & Ball on Curve (Always during playback)
    if ((isPlaying || selectedRecIndex !== -1) && playbackTime >= 0) { // >= 0
        const x = padL + (playbackTime / maxTime) * plotW;
        if (x <= w - padR) { // includes edge
            ctx.strokeStyle = COL_ACCENT_DARK;
            ctx.setLineDash([4, 4]);
            ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, h-padB); ctx.stroke();
            ctx.setLineDash([]);
            
            // Draw Ball on Curve
            if (selectedRecIndex !== -1) {
                 const p = interpolatePos(recordings[selectedRecIndex], playbackTime);
                 if (p) {
                     const val = getValue(p);
                     if (Math.abs(val) <= maxY * 1.5) {
                         const norm = (val + maxY) / (2 * maxY);
                         const y = (h - padB) - norm * plotH;
                         ctx.fillStyle = COL_ACCENT;
                         ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI*2); ctx.fill();
                         
                         // Tangent at playback position
                         if (settings.showTangents && isPlaying) {
                             const rec = recordings[selectedRecIndex];
                             const t0 = Math.max(0, playbackTime - 0.1);
                             const t1 = Math.min(rec[rec.length-1].t, playbackTime + 0.1);
                             const p0 = interpolatePos(rec, t0);
                             const p1 = interpolatePos(rec, t1);
                             
                             if (p0 && p1 && Math.abs(t1 - t0) > 0.001) {
                                 const v0 = getValue(p0);
                                 const v1 = getValue(p1);
                                 const dv = v1 - v0;
                                 const dt = t1 - t0;
                                 const slopeVal = dv / dt;
                                 
                                  const scaleY = plotH / (2*maxY);
                                  const scaleX = plotW / maxTime;
                                  const slopeScreen = (-slopeVal * scaleY) / scaleX;
                                  const ang = Math.atan(slopeScreen);
                                  
                                  ctx.strokeStyle = '#000000';
                                  ctx.lineWidth = 2;
                                  ctx.beginPath(); 
                                  const len = 20;
                                  ctx.moveTo(x - len*Math.cos(ang), y - len*Math.sin(ang));
                                  ctx.lineTo(x + len*Math.cos(ang), y + len*Math.sin(ang));
                                  ctx.stroke();
                                  
                                  // Label
                                  ctx.fillStyle = '#000000';
                                  ctx.font = '12px Space Mono'; 
                                  ctx.textAlign = 'left';
                                  ctx.fillText(`v = ${slopeVal.toFixed(2)}`, x + 10, y);
                             }
                         }
                     }
                 }
            }
        }
    }

    // Axis Marker (Linked to current Ball Position)
    // Always visible if toggle is on
    if (settings.showBallOnPlots) {
         const val = getValue(ballPos); 
         // Check if within visible range
         if (Math.abs(val) <= maxY * 1.5) {
             const norm = (val + maxY) / (2 * maxY);
             const y = (h - padB) - norm * plotH;
             
             // Ball on Vertical Axis
             ctx.fillStyle = COL_ACCENT_DARK;
             ctx.beginPath(); ctx.arc(padL, y, 4, 0, Math.PI*2); ctx.fill();
         }
    }
    
    // Hover
    if (hoverTime !== null && hoverTime >= 0 && hoverTime <= maxTime) {
        const hx = padL + (hoverTime / maxTime) * plotW;
        // Don't draw vertical line if not dragging/hovering specifically? 
        // User wants "vertical dotted line" so keep it.
        ctx.strokeStyle = '#666'; ctx.setLineDash([2,2]); 
        ctx.beginPath(); ctx.moveTo(hx, padT); ctx.lineTo(hx, h-padB); ctx.stroke(); ctx.setLineDash([]);
        
        // Move text to right of line
        ctx.fillStyle = '#333'; ctx.textAlign = 'left';
        ctx.fillText(hoverTime.toFixed(2)+'s', hx + 4, padT+10);
        
        if (selectedRecIndex !== -1) {
            const rec = recordings[selectedRecIndex];
            const p = interpolatePos(rec, hoverTime); 
            // Only strictly valid if within time range, but standard interpolate clamps, which is fine
            if (p) {
                const val = getValue(p);
                 const norm = (val + maxY) / (2 * maxY);
                 const y = (h - padB) - norm * plotH;
                 
                 ctx.strokeStyle = COL_ACCENT;
                 ctx.lineWidth = 1;
                 ctx.beginPath(); ctx.arc(hx, y, 5, 0, Math.PI*2); ctx.stroke();
                 
                 // Tangent?
                 if (settings.showTangents) {
                     // Calc slope
                     // numerical diff
                     // Use a slightly larger delta for stability? 0.1 is fine.
                     const t0 = Math.max(0, hoverTime - 0.1);
                     const t1 = Math.min(rec[rec.length-1].t, hoverTime + 0.1);
                     
                     const p0 = interpolatePos(rec, t0);
                     const p1 = interpolatePos(rec, t1);
                     
                     if (p0 && p1 && Math.abs(t1 - t0) > 0.001) {
                         const v0 = getValue(p0);
                         const v1 = getValue(p1);
                         const dv = v1 - v0;
                         const dt = t1 - t0;
                         const slopeVal = dv / dt;
                         
                          // Slope in screen space
                          // y = (h - padB) - ((val + maxY) / (2*maxY)) * plotH
                          // dy_screen = - ( dVal / (2*maxY) ) * plotH
                          // dx_screen = ( dt / maxTime ) * plotW
                          
                          // slopeScreen = dy_screen / dx_screen
                          // = ( -dVal * plotH / (2*maxY) ) / ( dt * plotW / maxTime )
                          // = - (dVal/dt) * (plotH * maxTime) / (2*maxY * plotW)
                          // = - slopeVal * (plotH * maxTime) / (2*maxY * plotW)
                          
                          const scaleY = plotH / (2*maxY);
                          const scaleX = plotW / maxTime;
                          const slopeScreen = (-slopeVal * scaleY) / scaleX;
                          
                          const ang = Math.atan(slopeScreen);
                          
                          ctx.strokeStyle = '#000000'; // Black for tangent visibility
                          ctx.lineWidth = 2;
                          ctx.beginPath(); 
                          // Draw a line of length 40 centered at point
                          const len = 20;
                          ctx.moveTo(hx - len*Math.cos(ang), y - len*Math.sin(ang));
                          ctx.lineTo(hx + len*Math.cos(ang), y + len*Math.sin(ang));
                          ctx.stroke();
                          
                          // Display slope v = ...
                          ctx.textAlign = 'left';
                          ctx.fillText(`v = ${slopeVal.toFixed(2)}`, hx + 10, y);
                     }
                 }
            }
        }
    }
}

function drawVelocity() {
    // Calculates Speed (Magnitude)
    const w = velocityCanvas.width / window.devicePixelRatio;
    const h = velocityCanvas.height / window.devicePixelRatio;
    velocityCtx.clearRect(0,0,w,h);
    
    const padL = 40, padR = 20, padT = 20, padB = 25;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    
    let maxTime = 5;
    const allRecs = [...recordings];
    if (isRecording) allRecs.push(currentRec);
    allRecs.forEach(rec => { if (rec.length > 0 && rec[rec.length-1].t > maxTime) maxTime = rec[rec.length-1].t; });

    // Auto-scale Velocity
    let maxV = 10;
    allRecs.forEach(rec => {
        const stride = 5;
        for(let i=stride; i<rec.length-stride; i++) {
             const dt = rec[i+stride].t - rec[i-stride].t;
             if(dt>0.0001) {
                 const vx = (rec[i+stride].x - rec[i-stride].x) / dt;
                 const vy = (rec[i+stride].y - rec[i-stride].y) / dt;
                 if(Math.abs(vx) > maxV) maxV = Math.abs(vx);
                 if(Math.abs(vy) > maxV) maxV = Math.abs(vy);
             }
        }
    });
    maxV = Math.ceil(maxV * 1.1);
    
    // Draw Axis (0 to maxV replaced by grid below)
    velocityCtx.strokeStyle = '#aaa';
    velocityCtx.beginPath();
    velocityCtx.moveTo(padL, h-padB); velocityCtx.lineTo(padL, padT);
    velocityCtx.stroke();

    const drawCurve = (rec, color_x, color_y, isSel) => {
        if (rec.length < 10) return;
        
        const stride = 5; 
        
        const pathX = new Path2D();
        const pathY = new Path2D();
        let started = false;
        
        for(let i=stride; i<rec.length-stride; i++) {
             const p_prev = rec[i-stride];
             const p_next = rec[i+stride];
             const dt = p_next.t - p_prev.t;
             
             if (dt <= 0.0001) continue;
             
             const vx = (p_next.x - p_prev.x) / dt;
             const vy = (p_next.y - p_prev.y) / dt;
             
             const x = padL + (rec[i].t / maxTime) * plotW;
             
             const mapV = (v) => (h - padB) - ((v + maxV) / (2*maxV)) * plotH;
             
             if (!started) {
                 pathX.moveTo(x, mapV(vx));
                 pathY.moveTo(x, mapV(vy));
                 started = true;
             } else {
                 pathX.lineTo(x, mapV(vx));
                 pathY.lineTo(x, mapV(vy));
             }
        }
        
        velocityCtx.lineWidth = isSel ? 2 : 1;
        velocityCtx.strokeStyle = color_x; 
        velocityCtx.stroke(pathX);
        
        velocityCtx.strokeStyle = color_y; 
        velocityCtx.stroke(pathY);
    };
    
    // Axis Numbers - -maxV to maxV
    velocityCtx.fillStyle = COL_GRID_TEXT; 
    velocityCtx.font = '10px Space Mono';
    velocityCtx.textAlign = 'right'; velocityCtx.textBaseline = 'middle';
    
    // Axis Numbers - Dynamic Steps
    velocityCtx.fillStyle = COL_GRID_TEXT; 
    velocityCtx.font = '10px Space Mono';
    velocityCtx.textAlign = 'right'; velocityCtx.textBaseline = 'middle';
    
    // Choose step size: 1, 2, 5, 10...
    let step = 1;
    if (maxV > 10) step = 2;
    if (maxV > 20) step = 5;
    if (maxV > 50) step = 10;
    
    for(let val = -maxV; val <= maxV; val+=1) { // Iterate by 1 to check modulo
        if (Math.abs(val) % step !== 0 && val !== -maxV && val !== maxV) continue;
        
        // Ensure we don't draw outside if step makes us exceed slightly (loop condition handles it mostly)
        const y = (h - padB) - ((val + maxV) / (2*maxV)) * plotH;
        velocityCtx.fillText(val, padL - 5, y);
        velocityCtx.beginPath();
        velocityCtx.strokeStyle = (val===0) ? '#aaa' : '#eee';
        velocityCtx.moveTo(padL, y); velocityCtx.lineTo(w-padR, y); velocityCtx.stroke();
    }
    
    // X Axis (Time) for Velocity
    let tStep = maxTime > 30 ? 5 : (maxTime > 10 ? 2 : 1);
    for (let t=0; t<=Math.ceil(maxTime); t+=tStep) {
        if (t > maxTime) break;
        const x = padL + (t/maxTime) * plotW;
        velocityCtx.beginPath(); velocityCtx.moveTo(x, padT); velocityCtx.lineTo(x, h-padB); velocityCtx.stroke();
        velocityCtx.fillStyle = COL_GRID_TEXT; velocityCtx.textAlign='center'; velocityCtx.textBaseline='top';
        velocityCtx.fillText(t+'s', x, h-padB+5);
    }
    
    recordings.forEach((rec, i) => {
        const isSel = i === selectedRecIndex;
        // X = Blue (Accent), Y = Black (#000) instead of Orange as requested
        const a = isSel ? 1 : 0.2;
        drawCurve(rec, `rgba(20, 132, 230, ${a})`, `rgba(0, 0, 0, ${a})`, isSel);
    });
    if (isRecording) drawCurve(currentRec, COL_ACCENT_DARK, '#000000', true);
    
    
    // Intersections/Cursor on Velocity Plot
    if (hoverTime !== null && hoverTime >= 0 && hoverTime <= maxTime) {
         const hx = padL + (hoverTime / maxTime) * plotW;
         
         // Vertical Dotted Line
         velocityCtx.strokeStyle = '#666'; velocityCtx.setLineDash([2,2]); 
         velocityCtx.beginPath(); velocityCtx.moveTo(hx, padT); velocityCtx.lineTo(hx, h-padB); velocityCtx.stroke(); velocityCtx.setLineDash([]);
         
         // Time Text
         velocityCtx.fillStyle = '#333'; velocityCtx.textAlign = 'left'; velocityCtx.font = '10px Roboto';
         velocityCtx.fillText(hoverTime.toFixed(2)+'s', hx + 4, padT + 5); 
         
         if (selectedRecIndex !== -1) {
             const rec = recordings[selectedRecIndex];
             // Need velocity at hoverTime
             // Numerical diff +/- 0.1
             const t0 = Math.max(0, hoverTime - 0.1);
             const t1 = Math.min(rec[rec.length-1].t, hoverTime + 0.1);
             const p0 = interpolatePos(rec, t0);
             const p1 = interpolatePos(rec, t1);
             
             if (p0 && p1 && Math.abs(t1-t0) > 0.001) {
                 const dt = t1 - t0;
                 const vx = (p1.x - p0.x) / dt;
                 const vy = (p1.y - p0.y) / dt;
                 
                 const mapV = (v) => (h - padB) - ((v + maxV) / (2*maxV)) * plotH;
                 
                 // Draw dots
                 const yx = mapV(vx);
                 velocityCtx.fillStyle = COL_ACCENT; 
                 velocityCtx.beginPath(); velocityCtx.arc(hx, yx, 4, 0, Math.PI*2); velocityCtx.fill();
                 
                 const yy = mapV(vy);
                 velocityCtx.fillStyle = '#000000';
                 velocityCtx.beginPath(); velocityCtx.arc(hx, yy, 4, 0, Math.PI*2); velocityCtx.fill();
                 
                 // Optional: Text values
                 velocityCtx.textAlign = 'left'; velocityCtx.font = '10px Roboto';
                 velocityCtx.fillStyle = COL_ACCENT; velocityCtx.fillText(vx.toFixed(2), hx + 5, yx);
                 velocityCtx.fillStyle = '#000000'; velocityCtx.fillText(vy.toFixed(2), hx + 5, yy);
             }
         }
    }
}

// Fullscreen
fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
        fullscreenIcon.innerText = 'fullscreen_exit';
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
            fullscreenIcon.innerText = 'fullscreen';
        }
    }
});

clearBtn.addEventListener('click', () => {
    recordings = [];
    currentRec = [];
    selectedRecIndex = -1;
    togglePlaybackUI(false);
    isRecording = false;
});

// Start loop
loadOptions();
lastFrameTime = Date.now();
loop();
