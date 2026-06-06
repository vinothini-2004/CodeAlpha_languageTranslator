
// ── DOM refs ──────────────────────────────────────────────────
const sourceText     = document.getElementById('sourceText');
const outputBox      = document.getElementById('outputBox');
const sourceLang     = document.getElementById('sourceLang');
const targetLang     = document.getElementById('targetLang');
const translateBtn   = document.getElementById('translateBtn');
const swapBtn        = document.getElementById('swapBtn');
const clearBtn       = document.getElementById('clearBtn');
const pasteBtn       = document.getElementById('pasteBtn');
const copyBtn        = document.getElementById('copyBtn');
const srcTtsBtn      = document.getElementById('srcTtsBtn');
const tgtTtsBtn      = document.getElementById('tgtTtsBtn');
const charCount      = document.getElementById('charCount');
const toast          = document.getElementById('toast');
const apiStatus      = document.getElementById('apiStatus');
const apiStatusText  = document.getElementById('apiStatusText');
const detectedLang   = document.getElementById('detectedLang');
const detectedLangName = document.getElementById('detectedLangName');
const historySection = document.getElementById('historySection');
const historyList    = document.getElementById('historyList');
const clearHistoryBtn= document.getElementById('clearHistoryBtn');

// ── State ─────────────────────────────────────────────────────
let currentTranslation = '';
let translationHistory = JSON.parse(localStorage.getItem('lf2_history') || '[]');
let toastTimer = null;
let speaking   = false;

// ── Language names map ────────────────────────────────────────
const LANG_NAMES = {
  auto:'Auto Detect', en:'English', ta:'Tamil', hi:'Hindi',
  es:'Spanish', fr:'French', de:'German', it:'Italian',
  pt:'Portuguese', ru:'Russian', ja:'Japanese', ko:'Korean',
  'zh-CN':'Chinese', ar:'Arabic', nl:'Dutch', pl:'Polish',
  sv:'Swedish', tr:'Turkish', vi:'Vietnamese', th:'Thai',
  uk:'Ukrainian', bn:'Bengali', ml:'Malayalam', te:'Telugu',
  kn:'Kannada', mr:'Marathi', gu:'Gujarati', pa:'Punjabi',
  ur:'Urdu', id:'Indonesian', ms:'Malay'
};

// ── TTS language codes ────────────────────────────────────────
const TTS_CODES = {
  en:'en-US', ta:'ta-IN', hi:'hi-IN', es:'es-ES', fr:'fr-FR',
  de:'de-DE', it:'it-IT', pt:'pt-BR', ru:'ru-RU', ja:'ja-JP',
  ko:'ko-KR', 'zh-CN':'zh-CN', ar:'ar-SA', nl:'nl-NL', pl:'pl-PL',
  sv:'sv-SE', tr:'tr-TR', vi:'vi-VN', th:'th-TH', uk:'uk-UA',
  bn:'bn-BD', ml:'ml-IN', te:'te-IN', kn:'kn-IN', mr:'mr-IN',
  gu:'gu-IN', pa:'pa-IN', ur:'ur-PK', id:'id-ID', ms:'ms-MY',
  auto:'en-US'
};

// ── Init ─────────────────────────────────────────────────────
renderHistory();

// ── Character counter ─────────────────────────────────────────
sourceText.addEventListener('input', () => {
  const n = sourceText.value.length;
  charCount.textContent = `${n} / 500`;
  charCount.style.color = n > 450 ? '#f87171' : '';
});

// ── Keyboard shortcut ─────────────────────────────────────────
sourceText.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    handleTranslate();
  }
});

// ── Translate button ──────────────────────────────────────────
translateBtn.addEventListener('click', handleTranslate);

async function handleTranslate() {
  const text = sourceText.value.trim();

  if (!text) {
    showToast('Please enter some text to translate.');
    sourceText.focus();
    return;
  }
  if (text.length > 500) {
    showToast('Text too long (max 500 characters).');
    return;
  }

  const src = sourceLang.value;
  const tgt = targetLang.value;

  if (src !== 'auto' && src === tgt) {
    showToast('Source and target languages are the same!');
    return;
  }

  setLoading(true);
  hideApiStatus();

  try {
    // PRIMARY: Google Translate (fast, accurate)
    const result = await translateWithGoogle(text, src, tgt);
    displayResult(result, text, src, tgt);
  } catch (err1) {
    console.warn('Google Translate failed, trying fallback...', err1);

    try {
      // FALLBACK: MyMemory API
      const result = await translateWithMyMemory(text, src, tgt);
      displayResult(result, text, src, tgt);
      showApiStatus('Using fallback API (MyMemory). Results may vary.');
    } catch (err2) {
      console.error('All APIs failed:', err2);
      outputBox.innerHTML = `<span style="color:#f87171">
        ⚠ Translation failed.<br><br>
        Possible reasons:<br>
        • No internet connection<br>
        • Daily API limit reached<br>
        • Try again in a few seconds
      </span>`;
      showToast('Translation failed. Check internet connection.', true);
    }
  } finally {
    setLoading(false);
  }
}

// ── PRIMARY: Google Translate (free, unofficial, very accurate) ──
async function translateWithGoogle(text, src, tgt) {
  /**
   * Google Translate free API — no key needed.
   * client=gtx is the public JSONP endpoint used by browser extensions.
   * Returns nested arrays: result[0] = translation segments
   */
  const srcParam = src === 'auto' ? 'auto' : src;
  const url = `https://translate.googleapis.com/translate_a/single` +
    `?client=gtx` +
    `&sl=${encodeURIComponent(srcParam)}` +
    `&tl=${encodeURIComponent(tgt)}` +
    `&dt=t` +
    `&dt=ld` +     // detected language
    `&q=${encodeURIComponent(text)}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();

  // data[0] = array of [translated_chunk, original_chunk, ...]
  // Concatenate all translation chunks
  let translated = '';
  if (Array.isArray(data[0])) {
    for (const segment of data[0]) {
      if (segment && segment[0]) {
        translated += segment[0];
      }
    }
  }

  if (!translated) {
    throw new Error('Empty translation returned');
  }

  // data[2] = detected source language code
  const detected = data[2] || src;

  return {
    translatedText: translated.trim(),
    detectedLang: detected,
    source: 'google'
  };
}

// ── FALLBACK: MyMemory API ─────────────────────────────────────
async function translateWithMyMemory(text, src, tgt) {
  const srcParam = src === 'auto' ? 'en' : src;
  const langPair = `${srcParam}|${tgt}`;
  const url = `https://api.mymemory.translated.net/get` +
    `?q=${encodeURIComponent(text)}` +
    `&langpair=${encodeURIComponent(langPair)}`;

  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const data = await response.json();

  if (data.responseStatus !== 200) {
    throw new Error(data.responseMessage || 'MyMemory error');
  }

  const translated = data.responseData.translatedText;
  if (!translated || translated === text) {
    throw new Error('No translation returned');
  }

  return {
    translatedText: translated,
    detectedLang: src,
    source: 'mymemory'
  };
}

// ── Display result ────────────────────────────────────────────
function displayResult(result, originalText, src, tgt) {
  currentTranslation = result.translatedText;

  // Show translated text
  outputBox.textContent = result.translatedText;

  // Show detected language if auto-detect was used
  if (src === 'auto' && result.detectedLang && result.detectedLang !== 'auto') {
    const langName = LANG_NAMES[result.detectedLang] || result.detectedLang.toUpperCase();
    detectedLangName.textContent = langName;
    detectedLang.style.display = 'flex';

    // Auto-set source dropdown to detected language
    const option = sourceLang.querySelector(`option[value="${result.detectedLang}"]`);
    if (option) sourceLang.value = result.detectedLang;
  } else {
    detectedLang.style.display = 'none';
  }

  // Enable buttons
  copyBtn.disabled = false;
  tgtTtsBtn.disabled = false;

  // Save to history
  saveHistory(originalText, result.translatedText, src, tgt);
}

// ── Swap ──────────────────────────────────────────────────────
swapBtn.addEventListener('click', () => {
  const srcVal = sourceLang.value === 'auto' ? 'en' : sourceLang.value;
  const tgtVal = targetLang.value;

  // Swap selects (only if both options exist)
  const newSrcOption = sourceLang.querySelector(`option[value="${tgtVal}"]`);
  const newTgtOption = targetLang.querySelector(`option[value="${srcVal}"]`);

  if (newSrcOption) sourceLang.value = tgtVal;
  if (newTgtOption) targetLang.value = srcVal;

  // Swap text content
  const srcText = sourceText.value.trim();
  const tgtText = currentTranslation;

  if (tgtText) {
    sourceText.value = tgtText;
    charCount.textContent = `${tgtText.length} / 500`;
    currentTranslation = srcText;
    outputBox.textContent = srcText || '';
    if (!srcText) {
      outputBox.innerHTML = '<span class="placeholder-text">Translation will appear here...</span>';
      copyBtn.disabled = true;
      tgtTtsBtn.disabled = true;
    }
  }

  detectedLang.style.display = 'none';
  hideApiStatus();
});

// ── Clear ─────────────────────────────────────────────────────
clearBtn.addEventListener('click', () => {
  sourceText.value = '';
  currentTranslation = '';
  charCount.textContent = '0 / 500';
  charCount.style.color = '';
  outputBox.innerHTML = '<span class="placeholder-text">Translation will appear here...</span>';
  copyBtn.disabled = true;
  tgtTtsBtn.disabled = true;
  detectedLang.style.display = 'none';
  hideApiStatus();
  sourceText.focus();
});

// ── Paste ─────────────────────────────────────────────────────
pasteBtn.addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    sourceText.value = text.slice(0, 500);
    charCount.textContent = `${sourceText.value.length} / 500`;
    sourceText.focus();
    showToast('✓ Text pasted!');
  } catch {
    showToast('Clipboard access denied — paste manually (Ctrl+V).', true);
  }
});

// ── Copy ─────────────────────────────────────────────────────
copyBtn.addEventListener('click', async () => {
  if (!currentTranslation) return;
  try {
    await navigator.clipboard.writeText(currentTranslation);
    showToast('✓ Copied to clipboard!');
  } catch {
    // Fallback: select all text in outputBox
    const range = document.createRange();
    range.selectNodeContents(outputBox);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    showToast('Text selected — press Ctrl+C to copy.');
  }
});

// ── Text-to-Speech ────────────────────────────────────────────
srcTtsBtn.addEventListener('click', () => {
  const text = sourceText.value.trim();
  if (!text) { showToast('No text to speak.'); return; }
  speak(text, sourceLang.value);
});

tgtTtsBtn.addEventListener('click', () => {
  if (!currentTranslation) { showToast('No translation yet.'); return; }
  speak(currentTranslation, targetLang.value);
});

function speak(text, langCode) {
  if (!window.speechSynthesis) {
    showToast('Text-to-speech not supported in this browser.');
    return;
  }

  // Cancel any ongoing speech
  if (speaking) {
    window.speechSynthesis.cancel();
    speaking = false;
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = TTS_CODES[langCode] || 'en-US';
  utterance.rate = 0.9;
  utterance.pitch = 1;

  utterance.onstart = () => { speaking = true; };
  utterance.onend   = () => { speaking = false; };
  utterance.onerror = () => { speaking = false; };

  window.speechSynthesis.speak(utterance);
}

// ── Loading state ─────────────────────────────────────────────
function setLoading(on) {
  translateBtn.disabled = on;
  translateBtn.classList.toggle('loading', on);
  if (on) {
    outputBox.innerHTML = '';
    detectedLang.style.display = 'none';
    copyBtn.disabled = true;
    tgtTtsBtn.disabled = true;
  }
}

// ── Toast ─────────────────────────────────────────────────────
function showToast(msg, isError = false) {
  toast.textContent = msg;
  toast.className = 'toast show' + (isError ? ' error' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'error');
  }, 3000);
}

// ── API Status ────────────────────────────────────────────────
function showApiStatus(msg) {
  apiStatusText.textContent = '⚠ ' + msg;
  apiStatus.style.display = 'flex';
}
function hideApiStatus() {
  apiStatus.style.display = 'none';
}

// ── History ───────────────────────────────────────────────────
function saveHistory(src, tgt, srcLang, tgtLang) {
  // Remove duplicates
  translationHistory = translationHistory.filter(
    h => !(h.source === src && h.target === tgt)
  );

  translationHistory.unshift({
    id: Date.now(),
    source:  src,
    target:  tgt,
    srcLang: srcLang,
    tgtLang: tgtLang,
    srcName: LANG_NAMES[srcLang === 'auto' ? 'auto' : srcLang] || srcLang,
    tgtName: LANG_NAMES[tgtLang] || tgtLang
  });

  // Keep last 10 entries
  if (translationHistory.length > 10) translationHistory.pop();

  try {
    localStorage.setItem('lf2_history', JSON.stringify(translationHistory));
  } catch (e) {
    console.warn('localStorage full:', e);
  }

  renderHistory();
}

function renderHistory() {
  if (!translationHistory.length) {
    historySection.style.display = 'none';
    return;
  }

  historySection.style.display = 'block';

  historyList.innerHTML = translationHistory.map(h => `
    <div class="history-item" data-id="${h.id}" role="button" tabindex="0" title="Click to reload this translation">
      <div>
        <div class="hist-lang">${h.srcName || h.srcLang}</div>
        <div class="hist-src">${truncate(h.source, 70)}</div>
      </div>
      <div class="hist-arrow">→</div>
      <div>
        <div class="hist-lang">${h.tgtName || h.tgtLang}</div>
        <div class="hist-tgt">${truncate(h.target, 70)}</div>
      </div>
    </div>
  `).join('');

  // Click to reload history item
  historyList.querySelectorAll('.history-item').forEach(el => {
    const reload = () => {
      const id = parseInt(el.dataset.id);
      const entry = translationHistory.find(h => h.id === id);
      if (!entry) return;

      sourceText.value    = entry.source;
      sourceLang.value    = entry.srcLang;
      targetLang.value    = entry.tgtLang;
      currentTranslation  = entry.target;
      charCount.textContent = `${entry.source.length} / 500`;
      outputBox.textContent = entry.target;
      copyBtn.disabled    = false;
      tgtTtsBtn.disabled  = false;
      detectedLang.style.display = 'none';
      hideApiStatus();

      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    el.addEventListener('click', reload);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') reload(); });
  });
}

clearHistoryBtn.addEventListener('click', () => {
  if (!confirm('Clear all translation history?')) return;
  translationHistory = [];
  localStorage.removeItem('lf2_history');
  renderHistory();
});

// ── Utility ───────────────────────────────────────────────────
function truncate(str, max) {
  return str && str.length > max ? str.slice(0, max) + '…' : str || '';
}
