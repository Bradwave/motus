// The same file in stuff, fourier-tools, drawingfourier and motus: what a small screen and a finger need.
//   Sliders    a finger that scrolls the page over a slider does not move it
//   Tabs       on a phone the boxes of the controls become tabs of one panel, always under the plots
//              and the arrow at the end of the strip folds the panel, to leave all the room to the plots
//   About      <section class="box" data-about> among the controls opens from a button of the top strip
//   Loading    the empty boxes are there at once; while a line draws the mark of the app, the controls are printed in dots
//              from the first to the last, each under its title; then the plots, from left to right. In a page to read,
//              <main data-print> does the same with its paragraphs
//   Dots       inDots(canvas) prints what is in a canvas; the figures of a lesson do it when they come into view
//              boxInDots(box) prints a box of the page, from the top down
//   Large      <body data-large> gives each plot a button to take the place of all the others and of the controls;
//              <section class="plot-container" data-large="play-btn terms-slider"> keeps those few under it
//   Full       a button of the top strip gives the app the whole screen
// The look is in view.css.

const inItalian = () => document.documentElement.lang === 'it';

// A button with an icon, as those of ui.js
function viewButton(name, title, shape) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'icon-btn ' + name;
    button.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><path/></svg>';
    viewLabel(button, title, shape);
    return button;
}
function viewLabel(button, title, shape) {
    button.title = title;
    button.setAttribute('aria-label', title);
    button.querySelector('path').setAttribute('d', shape);
}

/* ---- Dots ---- */

const noMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Something is printed like a picture on paper: first dots of ink where there is something, then the dots open and it is
// there. No shades: a cell is ink, paper or open. Both come back when it is done
const { inDots, boxInDots } = (() => {
    const EDGE = 0.4; // how much of the way is between paper and ink, and then between ink and open
    // In which order the 64 cells of a block of 8 × 8 change: each as far as it can be from the ones before
    const ORDER = Array.from({ length: 64 }, (_, i) => {
        const x = i & 7, y = i >> 3;
        let v = 0;
        for (let b = 0; b < 3; b++) v = v << 2 | ((x ^ y) >> b & 1) << 1 | y >> b & 1;
        return (v + 0.5) / 64;
    });

    // Covers a place, { left, top, width, height } in the box where put() leaves the cover, and opens it from left to right
    // or from the top down. sketch(ctx, colour) draws what is under it, in the pixels of the page
    const print = ({ left, top, width, height }, time, down, sketch, put) => new Promise(done => {
        const cell = innerWidth < 600 ? 3 : 4, cols = Math.ceil(width / cell), rows = Math.ceil(height / cell);
        if (noMotion.matches || cols < 1 || rows < 1) return done();
        const cover = document.createElement('canvas'), ctx = cover.getContext('2d', { willReadFrequently: true });
        const css = getComputedStyle(document.documentElement), colour = name => css.getPropertyValue(name).trim();
        const [paper, ink] = ['--bg', '--accent'].map(name => {
            ctx.fillStyle = colour(name);
            ctx.fillRect(0, 0, 1, 1);
            return [...ctx.getImageData(0, 0, 1, 1).data];
        });
        Object.assign(cover, { width: cols, height: rows, className: 'dots' });
        Object.assign(cover.style, { left: left + 'px', top: top + 'px', width: cols * cell + 'px', height: rows * cell + 'px' });
        cover.style.clipPath = `inset(0 ${cols * cell - width}px ${rows * cell - height}px 0)`; // the last cells may be cut

        // How much there is in each cell: the distance from the colour of the paper, so that thin lines are seen too
        ctx.fillStyle = `rgb(${paper.slice(0, 3)})`;
        ctx.fillRect(0, 0, cols, rows);
        ctx.imageSmoothingQuality = 'medium';
        ctx.scale(1 / cell, 1 / cell);
        sketch(ctx, colour);
        const image = ctx.getImageData(0, 0, cols, rows), d = image.data;
        const tone = Float32Array.from({ length: cols * rows }, (_, i) => Math.max(...[0, 1, 2].map(c => Math.abs(d[4 * i + c] - paper[c]))) / 85);

        function step(t) {
            const front = t * (1 + 2 * EDGE);
            for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
                const order = ORDER[(y & 7) << 3 | x & 7], here = (front - (down ? y / rows : x / cols)) / EDGE;
                d.set(here - 1 > order ? [0, 0, 0, 0] : Math.min(1, here) * tone[i] > order ? ink : paper, 4 * i);
            }
            ctx.putImageData(image, 0, 0);
        }
        let first = 0;
        const next = now => {
            const t = (now - (first ||= now)) / time;
            if (t >= 1 || !cover.isConnected) {
                cover.remove();
                return done();
            }
            step(t);
            requestAnimationFrame(next);
        };
        step(0);
        put(cover);
        requestAnimationFrame(next);
    });

    function inDots(source, time = 550) {
        const { width, height } = source.getBoundingClientRect();
        if (!source.width || !source.height) return Promise.resolve();
        return print({ left: source.offsetLeft, top: source.offsetTop, width, height }, time, false,
            ctx => ctx.drawImage(source, 0, 0, width, height), cover => source.after(cover));
    }

    // The title is there from the beginning. The ink is where the controls and the words will be
    function boxInDots(box, time = 550) {
        const edge = box.getBoundingClientRect(), x = edge.left + box.clientLeft, head = box.querySelector(':scope > .box-head');
        const y = head?.offsetHeight ? head.getBoundingClientRect().bottom : edge.top + box.clientTop, bottom = Math.min(edge.top + box.clientTop + box.scrollHeight, innerHeight);
        return print({ left: 0, top: y - edge.top - box.clientTop, width: box.clientWidth, height: bottom - y }, time, true, (ctx, colour) => {
            const at = ({ left, top, width, height }) => [left - x, top - y, width, height];
            ctx.fillStyle = colour('--border');
            for (const part of box.querySelectorAll('canvas, svg, img, button, input, select, textarea')) {
                if (part.matches('canvas') && part.width && part.height) ctx.drawImage(part, ...at(part.getBoundingClientRect()));
                else ctx.fillRect(...at(part.getBoundingClientRect()));
            }
            const texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), words = document.createRange();
            while (texts.nextNode()) {
                words.selectNodeContents(texts.currentNode);
                for (const line of words.getClientRects()) ctx.fillRect(...at(line));
            }
        }, cover => box.append(cover));
    }

    return { inDots, boxInDots };
})();

// The figures of a lesson, the first time they are seen
function printFigures(canvases) {
    const seen = new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
            if (!isIntersecting) continue;
            seen.unobserve(target);
            requestAnimationFrame(() => inDots(target)); // it draws itself when it comes into view
        }
    }, { threshold: 0.25 });
    for (const canvas of canvases) seen.observe(canvas);
}

/* ---- Loading ---- */

// No fades and no movement: the page has its final shape from the first moment, and is filled one box at a time. Meanwhile
// a line draws the mark of the app where the first plot will be
{
    const root = document.documentElement, still = noMotion.matches;
    const DRAW = 780;               // ms for the mark
    const CONTROLS = 850;           // ms for all the controls, which are printed one after the other
    const STEP = 170, OTHERS = 800; // ms from a plot or a card to the next, and at most for all of them
    const wait = ms => new Promise(done => setTimeout(done, ms));
    const end = () => root.classList.remove('loading');
    root.classList.add('loading');
    setTimeout(end, 8000); // whatever goes wrong, the page is there

    // As soon as the page has a plot and a logo, well before the scripts are ready
    let mark = null, drawnAt = 0;
    const drawn = (async () => {
        let plot, logo;
        while (!still && !(plot && logo)) {
            const known = document.readyState !== 'loading', use = document.querySelector('.topbar .logo use');
            plot = document.querySelector('main > .plot-container');
            logo = use && document.querySelector(use.getAttribute('href') + ' g');
            if (known) break;
            await wait(10);
        }
        if (!plot || !logo) return;
        mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        mark.setAttribute('class', 'app-mark');
        mark.setAttribute('viewBox', '0 0 64 64');
        mark.setAttribute('aria-hidden', 'true');
        mark.style.setProperty('--draw', DRAW + 'ms');
        mark.innerHTML = `<g>${logo.innerHTML}</g><g class="ink">${logo.innerHTML}</g>`;
        for (const line of mark.querySelectorAll('.ink *')) line.setAttribute('pathLength', 1);
        plot.append(mark);
        drawnAt = performance.now() + DRAW;
        await wait(DRAW);
    })();

    // MathJax, where there is one
    async function formulas() {
        const script = document.getElementById('MathJax-script');
        while (script && !window.MathJax?.startup?.promise) await wait(20);
        await window.MathJax?.startup?.promise;
    }

    const seen = box => {
        const { top, bottom } = box.getBoundingClientRect();
        return Math.max(0, Math.min(bottom, innerHeight) - Math.max(top, 0));
    };

    // One pen for all of them, always at the same speed
    async function fillControls(boxes) {
        const time = Math.max(CONTROLS, drawnAt - performance.now()), heights = boxes.map(seen), all = heights.reduce((a, b) => a + b, 0);
        for (const [i, box] of boxes.entries()) {
            box.classList.add('ready');
            await boxInDots(box, time * heights[i] / all);
        }
    }

    async function fillOthers(boxes) {
        const step = Math.min(STEP, OTHERS / boxes.length), prints = [];
        for (const box of boxes) {
            const plots = box.matches('.plot-container') ? [...box.querySelectorAll('.plot-body canvas')] : [];
            box.classList.add('ready');
            prints.push(...plots.length ? plots.map(plot => inDots(plot)) : [boxInDots(box)]);
            await wait(step);
        }
        await Promise.all(prints);
    }

    document.addEventListener('DOMContentLoaded', async () => {
        // So the words and the formulas do not change shape under the eyes
        await Promise.race([Promise.all([document.fonts?.ready, formulas()]), wait(1500)]);
        const figures = new Set(document.querySelectorAll('figure[data-figure] canvas'));
        if (!still) {
            const parts = document.querySelectorAll('[data-print] > :not(.cards)');
            for (const part of parts) if (!seen(part)) part.classList.add('ready'); // no one waits for what is out of sight
            const boxes = [...document.querySelectorAll('.app-container .box, .cards > *, [data-print] > :not(.cards)')].filter(seen);
            for (const canvas of figures) if (boxes.some(box => box.contains(canvas))) figures.delete(canvas);
            await fillControls(boxes.filter(box => box.closest('.sidebar')));
            await drawn;
            mark?.remove();
            await fillOthers(boxes.filter(box => !box.closest('.sidebar')));
        }
        end();
        for (const box of document.querySelectorAll('.ready')) box.classList.remove('ready');
        printFigures(figures);
    });
}

/* ---- Sliders ---- */

// With a finger the slider itself does not get the touch (view.css): its row does, and lets the page scroll up and
// down. Only a movement to the side, or a clean tap, changes the value; and the handle never jumps under the finger
{
    const SLOP = 6;
    let held = null, tapped = null, swallow = false;

    const guarded = input => getComputedStyle(input).pointerEvents === 'none' && !input.disabled;

    // The slider under a point: of two on the same line, the one with the nearest handle
    function under(e) {
        let best = null;
        for (const input of e.target.parentElement ? document.querySelectorAll('input[type="range"]') : []) {
            if (!input.parentElement.contains(e.target) || e.target.closest('button, a, input:not([type="range"])')) continue;
            const box = input.getBoundingClientRect();
            if (!box.width || e.clientX < box.left - 8 || e.clientX > box.right + 8 || e.clientY < box.top - 4 || e.clientY > box.bottom + 4) continue;
            if (!guarded(input)) continue;
            const min = +input.min || 0, max = input.max === '' ? 100 : +input.max;
            const far = Math.abs(e.clientX - box.left - (input.value - min) / (max - min) * box.width);
            if (!best || far < best.far) best = { input, box, min, max, far };
        }
        return best;
    }

    function set({ input }, value) {
        const before = input.value;
        input.value = value;
        if (input.value !== before) input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const settle = ({ input }) => input.dispatchEvent(new Event('change', { bubbles: true }));

    document.addEventListener('pointerdown', e => {
        tapped = null;
        swallow = false;
        if (!e.isPrimary) { held = null; return; } // two fingers: a zoom
        if (e.button) return;
        const found = under(e);
        held = found && { ...found, id: e.pointerId, x: e.clientX, y: e.clientY, from: +found.input.value, moving: false };
    });
    document.addEventListener('pointermove', e => {
        if (!held || e.pointerId !== held.id) return;
        const dx = e.clientX - held.x, dy = e.clientY - held.y;
        if (!held.moving) {
            if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
            if (Math.abs(dy) > Math.abs(dx)) { held = null; return; }
            Object.assign(held, { moving: true, x: e.clientX });
            held.input.classList.add('moving');
            return;
        }
        set(held, held.from + dx / held.box.width * (held.max - held.min));
    });
    for (const type of ['pointerup', 'pointercancel']) {
        document.addEventListener(type, e => {
            if (!held || e.pointerId !== held.id) return;
            held.input.classList.remove('moving');
            if (held.moving) { settle(held); swallow = true; }
            else if (type === 'pointerup') tapped = held;
            held = null;
        });
    }
    // The browser sends no click when a tap only stops a page that was still scrolling
    document.addEventListener('click', e => {
        if (tapped && e.isTrusted) {
            const { box, min, max } = tapped;
            e.preventDefault();
            set(tapped, min + Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)) * (max - min));
            settle(tapped);
        } else if (swallow) {
            e.preventDefault();
            e.stopPropagation();
        }
        tapped = null;
        swallow = false;
    }, true);
}

/* ---- About ---- */

// Before the tabs, which must not count it
addEventListener('DOMContentLoaded', () => {
    const about = document.querySelector('.sidebar [data-about]'), bar = document.querySelector('.topbar');
    if (!about || !bar) return;
    const dialog = document.createElement('dialog'), head = document.createElement('div'), title = document.createElement('h2');
    const open = viewButton('about-btn', 'About', 'M12 3A9 9 0 0 1 12 21A9 9 0 0 1 12 3ZM12 11V16.5M12 7.4V7.6');
    const close = viewButton('close-btn', 'Close', 'M5 5L19 19M19 5L5 19');
    dialog.className = 'about-box';
    title.textContent = bar.querySelector('h1').textContent;
    title.id = 'about-title';
    dialog.setAttribute('aria-labelledby', title.id);
    head.className = 'about-head';
    head.append(title, close);
    dialog.append(head, about);
    document.body.append(dialog);
    bar.querySelector('nav, .space').after(open);
    open.addEventListener('click', () => dialog.showModal());
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); }); // outside of it
});

/* ---- Tabs ---- */

addEventListener('DOMContentLoaded', () => {
    const panel = document.querySelector('.sidebar');
    if (!panel || panel.querySelectorAll(':scope > .box').length + document.querySelectorAll('.plot-container[data-tab]').length < 2) return;
    const phone = matchMedia('(max-width: 768px), (max-height: 480px) and (max-width: 1000px) and (pointer: coarse)'), strip = document.createElement('div');
    strip.className = 'tabs';
    strip.setAttribute('role', 'tablist');
    panel.prepend(strip);

    // A plot that is also a control (data-tab) is with the controls on a phone, and with the plots on a large screen
    const guests = [...document.querySelectorAll('.plot-container[data-tab]')].map(plot => {
        const home = document.createComment('');
        plot.before(home);
        return { plot, home };
    });
    let chosen = 0;

    // The arrow folds and opens the panel: it presses the button of the top strip, which each app looks after
    const main = document.getElementById('toggle-sidebar-btn'), folder = document.createElement('button');
    const folded = () => document.body.classList.contains('sidebar-collapsed');
    folder.type = 'button';
    folder.className = 'folder';
    folder.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><path d="M5 9L12 16L19 9"/></svg>';
    folder.addEventListener('click', () => main.click());
    const says = () => {
        folder.title = folded() ? 'Show controls' : 'Hide controls';
        folder.setAttribute('aria-label', folder.title);
        folder.setAttribute('aria-expanded', !folded());
    };
    says();
    let was = folded();
    new MutationObserver(() => {
        if (folded() === was) return;
        was = folded();
        says();
        level();
        requestAnimationFrame(() => dispatchEvent(new Event('resize'))); // the plots take the new room
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const tabs = () => [...strip.querySelectorAll('[role="tab"]')];

    const boxes = () => [...panel.querySelectorAll(':scope > .box')];
    function choose(n) {
        chosen = n;
        boxes().forEach((box, i) => box.classList.toggle('chosen', i === n));
        tabs().forEach((tab, i) => {
            tab.setAttribute('aria-selected', i === n);
            tab.tabIndex = i === n ? 0 : -1;
        });
        tabs()[n].scrollIntoView({ block: 'nearest', inline: 'nearest' });
        panel.scrollTop = 0;
        level();
        requestAnimationFrame(() => dispatchEvent(new Event('resize'))); // what was hidden had no size
    }
    // Tabs of a similar height share one, that of the longest of them, so going from one to the other moves nothing.
    // A longer tab gets the height it needs, up to the limit in view.css
    const ALIKE = 96;
    let given = 0;
    function level() {
        if (!phone.matches || folded()) return;
        const all = boxes(), scrolled = panel.scrollTop;
        const needs = all.map(box => {
            all.forEach(other => other.classList.toggle('chosen', other === box));
            return box.offsetHeight;
        });
        all.forEach((box, i) => box.classList.toggle('chosen', i === chosen));
        given = 0;
        for (const need of [...needs].sort((a, b) => b - a)) {
            if (need < needs[chosen]) break;
            if (!given || given - need > ALIKE) given = need;
        }
        panel.style.setProperty('--level', strip.offsetHeight + given + 'px');
        panel.scrollTop = scrolled;
    }
    // An open tab can grow (one more wave), but gets smaller only at the next change: nothing moves under a finger
    const grows = new ResizeObserver(() => {
        if (!phone.matches || folded() || !(boxes()[chosen]?.offsetHeight > given)) return;
        level();
        requestAnimationFrame(() => dispatchEvent(new Event('resize')));
    });
    function arrange() {
        for (const { plot, home } of guests) {
            if (phone.matches) panel.querySelector(':scope > .box').after(plot);
            else home.after(plot);
        }
        strip.replaceChildren(...boxes().map((box, i) => {
            const tab = document.createElement('button'), title = box.querySelector('h2');
            tab.type = 'button';
            tab.setAttribute('role', 'tab');
            tab.textContent = box.dataset.tab || title.textContent;
            tab.addEventListener('click', () => {
                choose(i);
                if (folded()) main.click();
            });
            return tab;
        }), ...main ? [folder] : []);
        choose(0);
        for (const box of boxes()) grows.observe(box);
    }
    strip.addEventListener('keydown', e => {
        const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key], many = tabs().length;
        if (!by || e.target === folder) return;
        e.stopPropagation();
        choose((chosen + by + many) % many);
        tabs()[chosen].focus();
    });
    phone.addEventListener('change', arrange);
    arrange();
    addEventListener('load', level); // the words have their final width
    let width = innerWidth;
    addEventListener('resize', () => {
        if (innerWidth === width) return;
        width = innerWidth;
        level();
    });
});

/* ---- Large plots ---- */

// The top strip stays, and so do the few controls that the plot asks for
addEventListener('DOMContentLoaded', () => {
    if (!('large' in document.body.dataset)) return;
    const bar = document.querySelector('.topbar'), controls = document.getElementById('toggle-sidebar-btn');
    let open = null; // { plot, button, few, back }

    const label = (button, on) => on
        ? viewLabel(button, inItalian() ? 'Torna a tutti i grafici' : 'Back to all the plots', 'M20 10H14V4M14 10L20.5 3.5M4 14H10V20M10 14L3.5 20.5')
        : viewLabel(button, inItalian() ? 'Ingrandisci' : 'Larger', 'M14 4H20V10M20 4L13.5 10.5M10 20H4V14M4 20L10.5 13.5');
    const resized = () => requestAnimationFrame(() => dispatchEvent(new Event('resize')));
    const under = () => document.body.style.setProperty('--strip', Math.max(0, bar.getBoundingClientRect().bottom) + 'px');

    function enter(plot, button) {
        leave();
        const few = document.createElement('div'), back = [];
        few.className = 'large-bar';
        for (const id of (plot.dataset.large || '').split(' ').filter(Boolean)) {
            const control = document.getElementById(id), part = control.closest('.row') || control, home = document.createComment('');
            part.before(home);
            few.append(part);
            back.push([part, home]);
        }
        if (back.length) plot.append(few);
        under();
        plot.classList.add('large');
        document.body.classList.add('has-large');
        label(button, true);
        open = { plot, button, few, back };
        resized();
    }
    function leave() {
        if (!open) return;
        const { plot, button, few, back } = open;
        open = null;
        for (const [part, home] of back) home.replaceWith(part);
        few.remove();
        plot.classList.remove('large');
        document.body.classList.remove('has-large');
        label(button, false);
        resized();
    }

    for (const plot of document.querySelectorAll('.plot-container')) {
        const button = viewButton('large-btn', '', '');
        label(button, false);
        button.addEventListener('click', () => open?.plot === plot ? leave() : enter(plot, button));
        plot.querySelector('.box-head').append(button);
    }
    addEventListener('resize', () => { if (open) under(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) leave(); });
    // Who asks for all the controls gets them, with all the plots
    controls?.addEventListener('click', e => {
        if (!open) return;
        leave();
        if (!document.body.classList.contains('sidebar-collapsed')) e.stopImmediatePropagation();
    }, true);
});

/* ---- Full screen ---- */

// iPhones cannot do it: better no button than one that does nothing
addEventListener('DOMContentLoaded', () => {
    const theme = document.querySelector('.topbar #theme-toggle');
    if (!theme || !document.querySelector('.app-container') || !document.fullscreenEnabled) return;
    const button = viewButton('full-btn', '', '');
    const label = () => document.fullscreenElement
        ? viewLabel(button, inItalian() ? 'Esci da schermo intero' : 'Leave full screen', 'M9 4V9H4M20 9H15V4M15 20V15H20M4 15H9V20')
        : viewLabel(button, inItalian() ? 'Schermo intero' : 'Full screen', 'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15');
    label();
    theme.before(button);
    button.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => {});
    });
    document.addEventListener('fullscreenchange', label);
});
