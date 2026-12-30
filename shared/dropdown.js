// Every <select> of the page, drawn like the rest of it. The select stays underneath and keeps the value,
// so nothing else changes: same options, same value, same input and change events.
// Styles: dropdown.css, which only needs the colours --bg --border --muted --ink --accent --accent-wash and the font --mono.
// The same two files are in bradwave/fourier-tools, motus and drawingfourier.
(() => {
    if (!HTMLElement.prototype.showPopover) return;     // old browsers keep their own menu
    const value = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    let count = 0;

    function dress(select) {
        if (select.dataset.dressed) return;
        select.dataset.dressed = '';
        const box = document.createElement('span'), button = document.createElement('button'), list = document.createElement('div');
        box.className = 'dropdown';
        button.type = 'button';
        button.className = 'dropdown-button';
        button.innerHTML = '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>';
        list.className = 'dropdown-list';
        list.id = `dropdown-${++count}`;
        list.popover = 'auto';
        list.setAttribute('role', 'listbox');
        button.setAttribute('aria-haspopup', 'listbox');
        button.setAttribute('aria-expanded', 'false');
        button.popoverTargetElement = list;
        const name = select.getAttribute('aria-label') || select.labels?.[0]?.textContent.trim() || '';
        list.setAttribute('aria-label', name);
        select.after(box);
        box.append(button, list);
        select.hidden = true;
        for (const label of select.labels || []) label.addEventListener('click', e => { e.preventDefault(); button.focus(); });

        const label = () => {
            const text = select.selectedOptions[0]?.textContent || '';
            button.firstChild.textContent = text;
            button.setAttribute('aria-label', name && name !== text ? `${name}: ${text}` : text);
            button.disabled = select.disabled;
        };
        // The page may set the value or the options at any time
        Object.defineProperty(select, 'value', { get: () => value.get.call(select), set: v => { value.set.call(select, v); label(); }, configurable: true });
        new MutationObserver(label).observe(select, { childList: true, attributes: true, attributeFilter: ['disabled'] });
        select.addEventListener('change', label);
        label();

        const items = () => [...list.children];
        function choose(item) {
            const option = select.options[item.dataset.index];
            list.hidePopover();
            button.focus({ preventScroll: true });
            if (option.selected) return;
            select.selectedIndex = option.index;
            for (const type of ['input', 'change']) select.dispatchEvent(new Event(type, { bubbles: true }));
        }

        list.addEventListener('beforetoggle', e => {
            if (e.newState !== 'open') return;
            // an option without a value is only the title of the menu
            list.replaceChildren(...[...select.options].filter(o => o.value !== '').map(o => {
                const item = document.createElement('div');
                item.setAttribute('role', 'option');
                item.setAttribute('aria-selected', o.selected);
                item.tabIndex = -1;
                item.dataset.index = o.index;
                item.textContent = o.textContent;
                return item;
            }));
        });
        list.addEventListener('toggle', e => {
            const open = e.newState === 'open';
            button.setAttribute('aria-expanded', open);
            if (!open) return;
            const at = button.getBoundingClientRect(), below = innerHeight - at.bottom, up = below < Math.min(list.scrollHeight, 240) && at.top > below;
            list.style.minWidth = at.width + 'px';
            list.style.maxHeight = Math.min(320, (up ? at.top : below) - 8) + 'px';
            list.style.left = Math.max(4, Math.min(at.left, innerWidth - list.offsetWidth - 4)) + 'px';
            list.style.top = (up ? at.top - list.offsetHeight + 1 : at.bottom - 1) + 'px';
            (list.querySelector('[aria-selected="true"]') || list.firstChild)?.focus();
        });
        list.addEventListener('click', e => { const item = e.target.closest('[role="option"]'); if (item) choose(item); });
        list.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') e.target.closest('[role="option"]')?.focus({ preventScroll: true }); });
        list.addEventListener('keydown', e => {
            const all = items(), i = all.indexOf(document.activeElement);
            const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
            if (to !== undefined) all[Math.max(0, Math.min(all.length - 1, to))]?.focus();
            else if ((e.key === 'Enter' || e.key === ' ') && i >= 0) choose(all[i]);
            else if (e.key === 'Tab') return list.hidePopover();
            else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) [...all.slice(i + 1), ...all].find(o => o.textContent.toLowerCase().startsWith(e.key.toLowerCase()))?.focus();
            else return;
            e.preventDefault();
            e.stopPropagation();
        });
        button.addEventListener('keydown', e => {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
            e.preventDefault();
            e.stopPropagation();
            list.showPopover();
        });
        // it would stay behind while the page moves under it
        addEventListener('scroll', e => { if (e.target !== list && list.matches(':popover-open')) list.hidePopover(); }, { capture: true, passive: true });
        addEventListener('resize', () => { if (list.matches(':popover-open')) list.hidePopover(); });
    }

    const dressAll = () => document.querySelectorAll('select:not([data-dressed])').forEach(dress);
    dressAll();
    new MutationObserver(dressAll).observe(document.documentElement, { childList: true, subtree: true });
})();
