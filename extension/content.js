// ---------- Chapter scraping (UI panel) – unchanged ----------
async function scrapeChaptersFromPanel() {
    const chapterBtn = document.querySelector('.ytp-chapter-title.ytp-button');
    if (!chapterBtn) return [];
    chapterBtn.click();
    const panelSelector = '#contents.style-scope.ytd-macro-markers-list-renderer';
    let panel = null;
    for (let i = 0; i < 20; i++) {
        panel = document.querySelector(panelSelector);
        if (panel) break;
        await new Promise(r => setTimeout(r, 100));
    }
    if (!panel) { chapterBtn.click(); return []; }
    const items = panel.querySelectorAll('ytd-macro-markers-list-item-renderer');
    const chapters = [];
    items.forEach(item => {
        const titleEl = item.querySelector('h4.macro-markers');
        const timeEl = item.querySelector('#time');
        if (titleEl && timeEl) {
            const title = titleEl.textContent.trim();
            const timeStr = timeEl.textContent.trim();
            const parts = timeStr.split(':').map(Number);
            let start = 0;
            if (parts.length === 2) start = parts[0] * 60 + parts[1];
            else if (parts.length === 3) start = parts[0] * 3600 + parts[1] * 60 + parts[2];
            chapters.push({ title, start });
        }
    });
    chapterBtn.click();
    return chapters;
}

// ---------- Inline buttons (top-left corner, tiny, compact) ----------
function waitForElement(selector, timeout = 10000) {
    return new Promise((resolve, reject) => {
        const start = Date.now();
        const check = () => {
            const el = document.querySelector(selector);
            if (el) return resolve(el);
            if (Date.now() - start > timeout) return reject(new Error('Timeout'));
            setTimeout(check, 200);
        };
        check();
    });
}

(async () => {
    try {
        const video = await waitForElement('video.html5-main-video');
        const playerContainer = video.closest('.html5-video-player');
        if (!playerContainer) throw new Error('Player container not found');

        let startSec = null, endSec = null;

        function formatTime(sec) {
            const m = Math.floor(sec / 60);
            const s = Math.floor(sec % 60);
            return `${m}:${s.toString().padStart(2, '0')}`;
        }

        // Overlay – top-left corner, no margin/padding
        const overlay = document.createElement('div');
        overlay.id = 'ysce-overlay';
        overlay.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      z-index: 1000;
      display: flex;
      gap: 2px;
      background: transparent;
      padding: 0;
      margin: 0;
    `;

        function createButton(text, onClick, id, disabled = false) {
            const btn = document.createElement('button');
            btn.textContent = text;
            btn.id = id;
            btn.disabled = disabled;
            btn.style.cssText = `
        background: rgba(0, 0, 0, 0.65);
        color: white;
        border: none;
        font-size: 11px;
        padding: 2px 8px;
        border-radius: 0 0 4px 0;
        cursor: ${disabled ? 'not-allowed' : 'pointer'};
        font-family: 'YouTube Sans', 'Roboto', sans-serif;
        font-weight: 500;
        opacity: ${disabled ? '0.5' : '1'};
        transition: background 0.15s;
        letter-spacing: 0.3px;
        min-width: 40px;  /* enough space for time display */
        text-align: center;
      `;
            btn.addEventListener('click', onClick);
            btn.addEventListener('mouseenter', () => {
                if (!btn.disabled) btn.style.background = 'rgba(0, 0, 0, 0.85)';
            });
            btn.addEventListener('mouseleave', () => {
                if (!btn.disabled) btn.style.background = 'rgba(0, 0, 0, 0.65)';
            });
            return btn;
        }

        const copyHandler = async () => {
            if (startSec == null && endSec == null) return;
            const s = startSec ?? 0;
            const e = endSec ?? Infinity;
            try {
                copyBtn.textContent = '...';
                copyBtn.disabled = true;
                const params = new URLSearchParams({
                    url: window.location.href,
                    start: s,
                    end: e === Infinity ? '' : e,
                    context: '1'
                });
                const resp = await fetch(`http://localhost:3000/api/v1/transcript?${params}`);
                const data = await resp.json();
                if (!data.success) throw new Error(data.error);
                await navigator.clipboard.writeText(data.contextText);
                copyBtn.textContent = 'Copied!';
                setTimeout(() => {
                    copyBtn.textContent = 'Copy';
                    copyBtn.disabled = false;
                }, 1500);
            } catch (err) {
                alert('Copy failed: ' + err.message);
                copyBtn.textContent = 'Copy';
                copyBtn.disabled = false;
            }
        };

        const startBtn = createButton('Start', () => {
            startSec = video.currentTime;
            startBtn.textContent = formatTime(startSec);  // only time, no "Start"
            updateCopyState();
        }, 'ysce-start');

        const copyBtn = createButton('Copy', copyHandler, 'ysce-copy', true);

        const endBtn = createButton('End', () => {
            endSec = video.currentTime;
            endBtn.textContent = formatTime(endSec);      // only time, no "End"
            updateCopyState();
        }, 'ysce-end');

        function updateCopyState() {
            const hasValue = startSec !== null || endSec !== null;
            copyBtn.disabled = !hasValue;
            copyBtn.style.cursor = hasValue ? 'pointer' : 'not-allowed';
            copyBtn.style.opacity = hasValue ? '1' : '0.5';
        }

        // Order: Start, Copy, End
        overlay.appendChild(startBtn);
        overlay.appendChild(copyBtn);
        overlay.appendChild(endBtn);

        playerContainer.style.position = 'relative';
        playerContainer.appendChild(overlay);

        // Message handler for popup
        chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
            if (msg.action === 'getChapters') {
                (async () => {
                    const chapters = await scrapeChaptersFromPanel();
                    sendResponse({ success: true, chapters });
                })();
                return true;
            }
        });
    } catch (e) {
        console.error('YSCE error:', e);
    }
})();