async function getCurrentYouTubeTab() {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs.length) return null;
    const tab = tabs[0];
    try {
        const url = new URL(tab.url);
        if (!url.hostname.includes('youtube.com') || !url.searchParams.has('v')) return null;
        return { tabId: tab.id, videoId: url.searchParams.get('v'), url: tab.url };
    } catch { return null; }
}

// ---------- Reliable copy (works even without focus) ----------
async function copyTextToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (e) {
        // Fallback: use textarea selection trick
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        const success = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!success) throw new Error('Clipboard write failed');
        return true;
    }
}

const statusEl = document.getElementById('status');
const chapterListEl = document.getElementById('chapterList');
const copyBtn = document.getElementById('copyBtn');
let chapters = [];
let selectedIndices = new Set();

function renderChapters() {
    chapterListEl.innerHTML = '';
    if (!chapters.length) {
        chapterListEl.innerHTML = '<div style="padding:12px; color:var(--text2);">No chapters found</div>';
        return;
    }
    chapters.forEach((ch, idx) => {
        const item = document.createElement('div');
        item.className = 'chapter-item';
        item.innerHTML = `
      <input type="checkbox" id="ch-${idx}" ${selectedIndices.has(idx) ? 'checked' : ''}>
      <label for="ch-${idx}" class="title">${escapeHtml(ch.title)}</label>
      <span class="time">${formatTime(ch.start)}</span>
    `;
        const checkbox = item.querySelector('input');
        checkbox.addEventListener('change', () => {
            if (checkbox.checked) selectedIndices.add(idx);
            else selectedIndices.delete(idx);
            updateCopyButton();
        });
        chapterListEl.appendChild(item);
    });
}

function updateCopyButton() {
    copyBtn.textContent = selectedIndices.size > 0 ? 'Copy Selected' : 'Copy All';
}

function escapeHtml(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
}

(async () => {
    const yt = await getCurrentYouTubeTab();
    if (!yt) {
        statusEl.textContent = 'Open a YouTube video first.';
        statusEl.style.color = 'var(--red)';
        copyBtn.disabled = true;
        return;
    }

    statusEl.textContent = 'Loading chapters...';
    try {
        const response = await chrome.tabs.sendMessage(yt.tabId, { action: 'getChapters' });
        if (response && response.success) {
            chapters = response.chapters;
            statusEl.textContent = chapters.length ? `${chapters.length} chapters loaded` : 'No chapters available';
            statusEl.style.color = chapters.length ? 'var(--green)' : 'var(--text2)';
        } else {
            chapters = [];
            statusEl.textContent = 'Could not load chapters';
            statusEl.style.color = 'var(--red)';
        }
    } catch (e) {
        chapters = [];
        statusEl.textContent = 'Could not communicate with page. Refresh and try again.';
        statusEl.style.color = 'var(--red)';
    }

    renderChapters();
    updateCopyButton();

    copyBtn.addEventListener('click', async () => {
        copyBtn.disabled = true;
        copyBtn.textContent = 'Copying...';
        const videoUrl = yt.url;
        let finalText = '';

        try {
            if (selectedIndices.size > 0) {
                const selectedChapters = Array.from(selectedIndices).sort().map(i => chapters[i]);
                const texts = [];
                for (let i = 0; i < selectedChapters.length; i++) {
                    const ch = selectedChapters[i];
                    const fullIdx = chapters.findIndex(c => c.start === ch.start && c.title === ch.title);
                    const nextChapter = fullIdx !== -1 && fullIdx < chapters.length - 1 ? chapters[fullIdx + 1] : null;
                    const endTime = nextChapter ? nextChapter.start : Infinity;

                    const params = new URLSearchParams({
                        url: videoUrl,
                        start: ch.start,
                        end: endTime === Infinity ? '' : endTime,
                        context: '1'
                    });
                    const resp = await fetch(`http://localhost:3000/api/v1/transcript?${params}`);
                    const data = await resp.json();
                    if (!data.success) throw new Error(data.error);
                    texts.push(data.contextText);
                }
                finalText = texts.join(' ');
            } else {
                const params = new URLSearchParams({
                    url: videoUrl,
                    start: '0',
                    end: '',
                    context: '1'
                });
                const resp = await fetch(`http://localhost:3000/api/v1/transcript?${params}`);
                const data = await resp.json();
                if (!data.success) throw new Error(data.error);
                finalText = data.contextText;
            }

            // Copy with robust fallback (directly in popup – no focus issues)
            await copyTextToClipboard(finalText);

            statusEl.textContent = 'Copied!';
            statusEl.style.color = 'var(--green)';
            setTimeout(() => {
                copyBtn.disabled = false;
                updateCopyButton();
            }, 2000);
        } catch (err) {
            statusEl.textContent = err.message || 'Copy failed';
            statusEl.style.color = 'var(--red)';
            copyBtn.disabled = false;
            updateCopyButton();
        }
    });
})();