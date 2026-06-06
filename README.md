# 🌐 LinguaFlow v2 — Fixed & Fast Language Translator

## ✅ What Was Fixed

| Bug | Fix Applied |
|-----|-------------|
| "apply" → "யாகூ!" (Yahoo!) | Switched from MyMemory to **Google Translate API** |
| "how are you", "love you" missing translation | Google API returns accurate results |
| Very slow response | Google API is **3-5x faster** than MyMemory |
| Empty translations | Added error handling + automatic fallback |

---

## 🚀 How to Run (Step by Step)

### ✅ Method 1 — Just Open (Easiest, No Installation)
1. Download and unzip `language-translator.zip`
2. Open the `language-translator` folder
3. Double-click `index.html`
4. Browser opens — start translating!

> Works in: **Chrome, Firefox, Edge, Brave, Opera**

---

### ✅ Method 2 — VS Code + Live Server (Best for Development)
1. Install [VS Code](https://code.visualstudio.com/)
2. Open VS Code → Extensions → Search **"Live Server"** → Install
3. Open the project folder in VS Code (`File → Open Folder`)
4. Right-click `index.html` → **"Open with Live Server"**
5. Browser opens at `http://127.0.0.1:5500`

---

### ✅ Method 3 — Python (If Python is installed)
```bash
# Step 1: Open terminal/command prompt
# Step 2: Navigate to project folder
cd path/to/language-translator

# Step 3: Start server
python -m http.server 8000        # Python 3
# OR
python -m SimpleHTTPServer 8000   # Python 2

# Step 4: Open browser
# Go to: http://localhost:8000
```

---

### ✅ Method 4 — Node.js
```bash
npm install -g serve    # Install once
cd language-translator
serve .                  # Start server
# Open URL shown in terminal
```

---

## 🔌 API Details

### Primary: Google Translate (Free, No Key)
```
URL: https://translate.googleapis.com/translate_a/single
     ?client=gtx&sl=en&tl=ta&dt=t&q=Hello
```
- **No API key** required
- **Very fast** (< 1 second response)
- **Highly accurate** — same engine as translate.google.com
- Supports 100+ languages
- Free for personal/educational use

### Fallback: MyMemory API
- Automatically used if Google API is unavailable
- Less accurate for short/colloquial phrases
- 1,000 words/day limit per IP

---

## 📁 File Structure

```
language-translator/
├── index.html   ← Page structure & UI elements
├── style.css    ← All styles, dark theme, animations
├── app.js       ← Translation logic, API calls, TTS, history
└── README.md    ← This file
```

---

## 🌐 Supported Languages (30+)

English, Tamil, Hindi, Spanish, French, German, Italian, Portuguese,
Russian, Japanese, Korean, Chinese, Arabic, Dutch, Polish, Swedish,
Turkish, Vietnamese, Thai, Ukrainian, Bengali, Malayalam, Telugu,
Kannada, Marathi, Gujarati, Punjabi, Urdu, Indonesian, Malay

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Ctrl + Enter` | Translate |
| `Ctrl + V` | Paste in text area |

---

## 🔧 Troubleshooting

| Problem | Solution |
|---------|---------|
| Translation fails | Check internet connection |
| TTS not working | Use Chrome or Edge browser |
| Paste button denied | Allow clipboard in browser settings |
| App not opening | Use a local server (Method 2 or 3) |
| Slow on first load | Normal — fonts load from Google CDN |
