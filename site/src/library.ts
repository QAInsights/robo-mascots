import { designKey, parseDesign } from './design.ts';
import type { Job } from './export.ts';
import { mascotSvg } from './render.ts';

const storageKey = 'robo-mascots.favourites';
const prefix = '#design=';

function readFavourites(): Job[] {
    try {
        const keys: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
        if (Array.isArray(keys)) return keys.map(parseDesign).filter((job) => job !== null);
    } catch {
        // The rest of the editor works even when the browser blocks storage.
    }
    return [];
}

export function initLibrary(options: {
    current: () => Job;
    open: (job: Job) => void;
    exportSummary: () => string | null;
    download: (jobs: Job[]) => void;
    onShare?: () => void;
}) {
    const button = (id: string) => document.getElementById(id) as HTMLButtonElement;
    const library = document.getElementById('library') as HTMLDialogElement;
    const grid = document.getElementById('saved-grid')!;
    const info = document.getElementById('selection-info')!;
    const notice = document.getElementById('notice')!;
    const url = document.getElementById('share-url') as HTMLInputElement;
    const quickSave = button('quick-save');
    const quickShare = button('quick-share');
    const shareLabel = quickShare.querySelector('span')!;
    let copyTimer: number | undefined;
    let items = readFavourites();
    let comparing = false;
    let linkedKey: string | null = null;

    function announce(text: string) {
        notice.textContent = text;
        notice.hidden = !text;
    }

    function clearLink() {
        if (location.hash.startsWith(prefix)) history.replaceState(null, '', location.pathname + location.search);
        linkedKey = null;
    }

    function refresh() {
        const key = designKey(options.current());
        if (linkedKey && linkedKey !== key) clearLink();
        const saved = items.some((item) => designKey(item) === key);
        document.getElementById('save-label')!.textContent = saved ? 'Saved in favourites' : 'Save favourite';
        quickSave.querySelector('span')!.textContent = saved ? 'Saved' : 'Save';
        quickSave.disabled = button('save-design').disabled = saved;
        shareLabel.textContent = 'Share';
        document.getElementById('favourites-label')!.textContent = `View favourites (${items.length})`;
        announce('');
        url.hidden = true;
    }

    function store(jobs: Job[]) {
        try {
            localStorage.setItem(storageKey, JSON.stringify(jobs.map(designKey)));
        } catch {
            const error = 'Could not update favourites. Check browser storage or copy an editable link instead.';
            if (library.open) info.textContent = error;
            else {
                announce(error);
                notice.scrollIntoView({ block: 'nearest' });
            }
            return false;
        }
        items = jobs;
        refresh();
        return true;
    }

    quickSave.onclick = button('save-design').onclick = () => {
        const job = options.current();
        const key = designKey(job);
        const others = readFavourites().filter((item) => designKey(item) !== key);
        if (store([job, ...others])) announce('Saved to favourites in this browser.');
    };
    quickShare.onclick = button('share').onclick = async () => {
        const key = designKey(options.current());
        const link = location.origin + location.pathname + prefix + key;
        clearTimeout(copyTimer);
        shareLabel.textContent = 'Share';
        url.hidden = true;
        try {
            await navigator.clipboard.writeText(link);
            if (key !== designKey(options.current())) return;
            announce('Editable link copied.');
            shareLabel.textContent = 'Copied';
            copyTimer = window.setTimeout(() => { shareLabel.textContent = 'Share'; }, 2000);
            options.onShare?.();
        } catch {
            if (key !== designKey(options.current())) return;
            announce('Copy this editable link:');
            url.value = link;
            url.hidden = false;
            url.scrollIntoView({ block: 'nearest' });
            url.select();
            url.oncopy = () => {
                options.onShare?.();
                url.oncopy = null;
            };
        }
    };

    function selected() {
        return [...grid.querySelectorAll<HTMLInputElement>('input:checked')].map((input) => items[+input.value]!);
    }

    function updateSelection() {
        const count = selected().length;
        if (count < 2) comparing = false;
        grid.querySelectorAll<HTMLElement>('.saved-item').forEach((card) => {
            card.hidden = comparing && !card.querySelector('input:checked');
        });
        const summary = options.exportSummary();
        info.textContent = !items.length ? 'Use Save in the editor to add a design.'
            : summary ? `${count} selected · ${summary}` : 'Choose formats and sizes in the editor before downloading.';
        button('compare').disabled = count < 2;
        button('compare').textContent = comparing ? 'Show all' : 'Compare selected';
        button('remove').disabled = !count;
        button('download-saved').disabled = !count || !summary;
    }

    function render() {
        grid.innerHTML = items.map(({ robot, look }, index) => `
            <div class="saved-item">
                <button type="button" data-index="${index}" aria-label="Edit ${robot.name} ${index + 1}">
                    ${mascotSvg(robot, look, { id: `fav${index}`, size: 232, animate: true })}
                    ${robot.name}
                </button>
                <label><input type="checkbox" value="${index}" aria-label="Select ${robot.name} ${index + 1}">${look.color}</label>
            </div>`).join('');
        updateSelection();
    }

    button('favourites').onclick = () => {
        render();
        library.showModal();
    };
    button('close-library').onclick = () => library.close();
    grid.onchange = updateSelection;
    grid.onclick = (event) => {
        const card = (event.target as Element).closest<HTMLButtonElement>('button[data-index]');
        if (!card) return;
        library.close();
        options.open({ ...items[Number(card.dataset.index)]! });
    };
    button('compare').onclick = () => {
        comparing = !comparing;
        updateSelection();
        library.scrollTop = 0;
    };
    button('remove').onclick = () => {
        const remove = new Set(selected().map(designKey));
        if (!confirm(`Remove ${remove.size} from favourites?`)) return;
        if (store(readFavourites().filter((job) => !remove.has(designKey(job))))) render();
    };
    button('download-saved').onclick = () => {
        library.close();
        options.download(selected());
    };
    window.addEventListener('storage', (event) => {
        if (event.key && event.key !== storageKey) return;
        items = readFavourites();
        refresh();
        if (library.open) render();
    });

    function openLink() {
        if (!location.hash.startsWith(prefix)) return;
        linkedKey = location.hash.slice(prefix.length);
        const job = parseDesign(linkedKey);
        if (job) options.open(job);
        else announce('This design link is invalid or unsupported.');
        document.querySelector('.editor')!.scrollIntoView({ block: 'start' });
    }
    window.addEventListener('hashchange', openLink);
    return { refresh, openLink, clearLink };
}
