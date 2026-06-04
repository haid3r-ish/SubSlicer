# SubSlicer

**Copy exactly the transcript you need from a YouTube video – no more, no less – to feed an LLM with perfect context.**

---

## Why?

- You’re watching a 2‑hour lecture but only need **3 minutes of transcript** for your prompt.
- You want the **whole chapter** on a specific topic, not the entire video.
- You don’t want to waste tokens or trigger hallucinations with irrelevant text.

SubSlicer lets you grab **timed slices or full chapters** from any YouTube video that has subtitles (including auto‑generated ones).  
It automatically includes one extra subtitle line before and after your selection so your AI never loses context.

---

## How to use
<!-- ## How to use (one‑time setup) -->

### 1. You need **Node.js** installed
[Download Node.js](https://nodejs.org/) (v16 or newer).

### 2. Pull the repo
Pull Repo: `git pull https://github.com/haid3r-ish/SubSlicer.git`

### 3. Start the Server(Manually)
```bash
cd SubSlicer/backend
npm install
npm start
 ```
(Leave the terminal open – the server must be running)

<del>

### 4. Run the setup wizard
- **Windows:** double‑click `setup.bat`  
- **macOS / Linux:** open a terminal in the project folder and run `./setup.sh`  
  *(make it executable first: `chmod +x setup.sh`)*

The wizard will:
- Install the only dependency (`youtube-transcript`)
- Let you choose between **manual toggle** (desktop shortcut) or **automatic start** (runs whenever you log in)
- Show you how to load the browser extension

### 5. Add the browser extension
1. Open Chrome / Edge and go to `chrome://extensions` (or `edge://extensions`)
2. Turn on **Developer mode** (top right)
3. Click **Load unpacked** and select the `extension` folder from this project

</del>

You’re done. The server runs locally on `http://localhost:3000`.

---

## How you use it every day

### Grab a time slice (inline buttons)
On any YouTube video you’ll see three tiny buttons in the **top‑left corner** of the player:

- **Start** – click when the section you want begins
- **End** – click when it ends
- **Copy** – copies the transcript of that exact time range (plus one subtitle of context before/after)

You only need to press **Start** and then **Copy** if you want everything from that point to the end.  
Same for **End** and **Copy** – it will copy from the beginning until that point.

### Copy whole chapters
Click the extension icon (SubSlicer).  
If the video has chapters, you’ll see them listed with checkboxes.  
Select the chapters you want and click **Copy Selected**.  
Or click **Copy All** to copy the complete transcript.

---

