// --- Library --------------------------------------------------------
const STORAGE_KEY = 'managa.library.v1';

const els = {
    grid: document.getElementById('library-grid'),
    empty: document.getElementById('empty-state'),
    count: document.getElementById('library-count'),
    dialog: document.getElementById('add-series-dialog'),
    title: document.getElementById('series-title'),
    input: document.getElementById('cbz-input'),
    dropzone: document.getElementById('dropzone'),
    fileList: document.getElementById('file-list'),
    confirm: document.getElementById('confirm-add'),
    toast: document.getElementById('toast'),
};

let library = loadLibrary();
let pendingFiles = [];

function loadLibrary() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        if (!Array.isArray(saved)) return [];
        return saved.filter((item) =>
            item && typeof item.id === 'string' && typeof item.title === 'string' &&
            Array.isArray(item.chapters)
        );
    } catch {
        return [];
    }
}

function saveLibrary() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
    } catch (error) {
        console.warn('Could not save library', error);
    }
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    }[char]));
}

function coverFor(title) {
    let hue = 0;
    for (const char of title) hue = (hue * 31 + char.codePointAt(0)) % 360;
    const hue2 = (hue + 40) % 360;
    return `linear-gradient(160deg, hsl(${hue} 35% 15%), hsl(${hue} 45% 32%) 55%, hsl(${hue2} 55% 50%))`;
}

function chapterLabel(total) {
    return `${total} chapter${total === 1 ? '' : 's'}`;
}

function render() {
    const hasSeries = library.length > 0;

    els.empty.hidden = hasSeries;
    els.grid.hidden = !hasSeries;
    els.count.textContent = hasSeries ? `${library.length} series` : '';

    els.grid.innerHTML = library.map((series) => `
        <li>
            <article class="card">
                <div class="card-cover" style="--cover: ${coverFor(series.title)}">
                    <button class="card-remove" type="button" data-remove="${escapeHtml(series.id)}" aria-label="Remove ${escapeHtml(series.title)}">&times;</button>
                </div>
                <div class="card-body">
                    <p class="card-name">${escapeHtml(series.title)}</p>
                    <div class="card-meta">
                        <span>${chapterLabel(series.chapters.length)}</span>
                    </div>
                </div>
            </article>
        </li>
    `).join('');
}

let toastTimer;
function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2600);
}

// Remove a series from the library.
els.grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;

    const series = library.find((item) => item.id === button.dataset.remove);
    library = library.filter((item) => item.id !== button.dataset.remove);
    saveLibrary();
    render();
    if (series) toast(`Removed “${series.title}”`);
});

// --- Add series dialog ----------------------------------------------
function openDialog() {
    pendingFiles = [];
    els.title.value = '';
    els.input.value = '';
    els.fileList.innerHTML = '';
    els.confirm.disabled = true;
    els.dialog.showModal();
    els.title.focus();
}

function closeDialog() {
    if (els.dialog.open) els.dialog.close();
}

document.querySelectorAll('[data-add-series]').forEach((button) => {
    button.addEventListener('click', openDialog);
});

document.querySelectorAll('[data-close-dialog]').forEach((button) => {
    button.addEventListener('click', closeDialog);
});

// Clicking the dimmed backdrop closes the dialog.
els.dialog.addEventListener('click', (event) => {
    if (event.target === els.dialog) closeDialog();
});

const isCbz = (file) => /\.cbz$/i.test(file.name);

function addFiles(fileList) {
    const next = [...pendingFiles];

    for (const file of fileList) {
        if (!isCbz(file)) {
            toast(`“${file.name}” is not a .cbz file`);
            continue;
        }
        const duplicate = next.some((item) => item.name === file.name && item.size === file.size);
        if (!duplicate) next.push(file);
    }

    pendingFiles = next;
    renderFiles();
}

function renderFiles() {
    els.confirm.disabled = pendingFiles.length === 0;
    els.fileList.innerHTML = pendingFiles.map((file, index) => `
        <li class="file-chip">
            <span title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</span>
            <button type="button" data-file-index="${index}" aria-label="Remove ${escapeHtml(file.name)}">&times;</button>
        </li>
    `).join('');
}

els.fileList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-file-index]');
    if (!button) return;

    pendingFiles.splice(Number(button.dataset.fileIndex), 1);
    renderFiles();
});

els.input.addEventListener('change', () => {
    addFiles(els.input.files);
    els.input.value = '';
});

els.dropzone.addEventListener('click', (event) => {
    // The hidden file input bubbles its synthetic click back here.
    if (event.target === els.input) return;
    els.input.click();
});

els.dropzone.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    els.input.click();
});

['dragenter', 'dragover'].forEach((type) => {
    els.dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        els.dropzone.classList.add('dragover');
    });
});

['dragleave', 'drop'].forEach((type) => {
    els.dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        els.dropzone.classList.remove('dragover');
    });
});

els.dropzone.addEventListener('drop', (event) => {
    addFiles(event.dataTransfer.files);
});

els.confirm.addEventListener('click', () => {
    if (pendingFiles.length === 0) return;

    const title = els.title.value.trim() || pendingFiles[0].name.replace(/\.[^.]+$/, '');
    const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

    library.unshift({
        id,
        title,
        chapters: pendingFiles.map((file) => ({ name: file.name, size: file.size })),
        addedAt: new Date().toISOString(),
    });

    saveLibrary();
    render();
    closeDialog();
    toast(`Added “${title}”`);
});

render();

