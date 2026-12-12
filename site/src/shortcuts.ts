export function initShortcuts() {
    const menu = document.querySelector<HTMLDialogElement>('#commands')!;
    const trigger = document.getElementById('actions')!;
    const enabled = document.querySelector<HTMLInputElement>('#shortcuts')!;
    const controls = [...menu.querySelectorAll<HTMLInputElement | HTMLButtonElement>('[data-key]')];
    const preference = 'robo-mascots.shortcuts';
    try {
        enabled.checked = localStorage.getItem(preference) !== 'off';
    } catch {
        // Storage is optional; the setting still works for this visit.
    }
    for (const control of controls) {
        const key = document.createElement('kbd');
        key.textContent = control.dataset.key!;
        key.setAttribute('aria-hidden', 'true');
        (control.closest('label') ?? control).append(key);
        if (control instanceof HTMLButtonElement) {
            control.addEventListener('click', () => menu.close(), { capture: true });
        } else {
            control.onchange = () => {
                const active = controls.filter((item) => item instanceof HTMLInputElement && item.checked);
                const notice = document.getElementById('notice')!;
                notice.hidden = false;
                notice.textContent = active.length ? `Locked: ${active.map((item) => item.value).join(', ')}` : 'All locks off.';
            };
        }
    }

    function reflectPreference() {
        for (const control of [trigger, ...controls]) {
            if (enabled.checked) control.setAttribute('aria-keyshortcuts', control.dataset.key ?? '?');
            else control.removeAttribute('aria-keyshortcuts');
        }
        trigger.querySelector('kbd')!.hidden = !enabled.checked;
    }
    reflectPreference();
    enabled.onchange = () => {
        reflectPreference();
        try {
            localStorage.setItem(preference, enabled.checked ? 'on' : 'off');
        } catch {}
    };
    trigger.onclick = () => menu.showModal();
    document.getElementById('close-actions')!.onclick = () => menu.close();
    document.addEventListener('keydown', (event) => {
        if (!enabled.checked || event.defaultPrevented || event.repeat || event.isComposing ||
            event.altKey || event.ctrlKey || event.metaKey || (event.shiftKey && event.key !== '?')) return;
        if (document.querySelector('#library[open]')) return;
        if (event.target instanceof HTMLElement && (event.target.isContentEditable ||
            event.target.matches('textarea, select, input:not([type=checkbox], [type=radio], [type=range], [type=color])'))) return;
        if (event.key === '?') {
            event.preventDefault();
            if (menu.open) menu.close();
            else menu.showModal();
            return;
        }
        const control = controls.find((item) => item.dataset.key === event.key.toUpperCase());
        if (!control || control.disabled) return;
        event.preventDefault();
        control.click();
    });
}
