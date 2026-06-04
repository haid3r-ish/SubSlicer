const http = require('http');
const { URL } = require('url');
const { fetchTranscript } = require('youtube-transcript');

function getVideoId(url) {
    try { return new URL(url).searchParams.get('v') || ''; } catch { return ''; }
}

const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET');

    const parsedUrl = new URL(req.url, `http://localhost:3000`);
    if (parsedUrl.pathname !== '/api/v1/transcript') {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: 'Not found' }));
    }

    const params = parsedUrl.searchParams;
    const url = params.get('url');
    if (!url) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ success: false, error: "Missing 'url'" }));
    }

    const startSec = parseFloat(params.get('start') || '0');
    const endSec = params.get('end') ? parseFloat(params.get('end')) : Infinity;
    const includeContext = params.get('context') === '1';
    console.log("Start Sec: ", startSec);
    console.log("End Sec: ", endSec);
    console.log("Include Context: ", includeContext);

    try {
        const videoId = getVideoId(url);
        if (!videoId) throw new Error('Invalid YouTube URL');
        const transcript = await fetchTranscript(videoId);

        let startMs = startSec * 1000;
        let endMs = endSec * 1000;

        if (includeContext) {
            const indices = transcript.reduce((acc, seg, i) => {
                const segEnd = seg.offset + seg.duration;
                if (seg.offset < endMs && segEnd > startMs) acc.push(i);
                return acc;
            }, []);
            if (indices.length > 0) {
                const minIdx = Math.max(0, Math.min(...indices) - 1);
                const maxIdx = Math.min(transcript.length - 1, Math.max(...indices) + 1);
                startMs = transcript[minIdx].offset;
                endMs = transcript[maxIdx].offset + transcript[maxIdx].duration;
            }
        }

        const filtered = transcript.filter(seg => {
            const segEnd = seg.offset + seg.duration;
            return seg.offset < endMs && segEnd > startMs;
        });

        const contextText = filtered.map(seg => seg.text).join(' ');

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, contextText }));
    } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'Failed to fetch transcript' }));
    }
});

const PORT = 3000;
server.listen(PORT, () => console.log(`YSCE backend running on http://localhost:${PORT}`));