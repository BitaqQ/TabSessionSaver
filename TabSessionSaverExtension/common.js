// 共通処理: セッション保存、CSV/JSON の入出力
const $ = (id) => document.getElementById(id);

function isOpenable(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch (e) {
    return false;
  }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function nowStr() {
  return new Date().toLocaleString('ja-JP');
}

async function loadSessions() {
  const data = await browser.storage.local.get(['sessions', 'tab_session']);
  const sessions = Array.isArray(data.sessions) ? data.sessions : [];
  // v1 (単一セッション) からの移行
  if (data.tab_session && Array.isArray(data.tab_session.tabs)) {
    sessions.unshift({
      id: uid(),
      name: '旧セッション',
      savedAt: data.tab_session.savedAt || nowStr(),
      tabs: data.tab_session.tabs
        .filter((t) => isOpenable(t.url))
        .map((t) => ({ url: t.url, title: t.title || '' }))
    });
    await browser.storage.local.set({ sessions });
    await browser.storage.local.remove('tab_session');
  }
  return sessions;
}

async function saveSessions(sessions) {
  await browser.storage.local.set({ sessions });
}

// 現在のウィンドウのタブだけを取得
async function currentWindowTabs() {
  const tabs = await browser.tabs.query({ currentWindow: true });
  return tabs
    .filter((t) => t.url && isOpenable(t.url))
    .map((t) => ({ url: t.url, title: t.title || '' }));
}

function uniqueName(name, existingNames) {
  if (!existingNames.has(name)) return name;
  let n = 2;
  while (existingNames.has(`${name} (${n})`)) n++;
  return `${name} (${n})`;
}

// ---------- CSV ----------
const CSV_HEADER = ['session', 'saved_at', 'title', 'url'];

function csvEscape(v) {
  const s = String(v == null ? '' : v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function sessionsToCsv(sessions) {
  const rows = [CSV_HEADER.join(',')];
  for (const s of sessions) {
    for (const t of s.tabs) {
      rows.push([s.name, s.savedAt, t.title, t.url].map(csvEscape).join(','));
    }
  }
  // BOM 付き (Excel で文字化けしないように)
  return '﻿' + rows.join('\r\n') + '\r\n';
}

function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else { quoted = false; }
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      row.push(field); field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      rows.push(row); row = [];
    } else {
      field += c;
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim() !== ''));
}

// テキスト (CSV / JSON / URL 一覧) をセッション配列に変換
function parseImport(text, fallbackName) {
  const trimmed = text.trim();
  const result = [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const data = JSON.parse(trimmed);
    const list = Array.isArray(data) ? data : data.sessions;
    if (!Array.isArray(list)) throw new Error('JSON の形式が不正です');
    for (const s of list) {
      const tabs = (Array.isArray(s.tabs) ? s.tabs : [])
        .filter((t) => t && isOpenable(t.url))
        .map((t) => ({ url: String(t.url), title: String(t.title || '') }));
      if (tabs.length) {
        result.push({
          id: uid(),
          name: String(s.name || fallbackName),
          savedAt: String(s.savedAt || nowStr()),
          tabs
        });
      }
    }
    return result;
  }

  const rows = parseCsv(text);
  if (!rows.length) return result;

  let idx = { session: 0, saved_at: 1, title: 2, url: 3 };
  const head = rows[0].map((x) => x.trim().toLowerCase());
  let body = rows;
  if (head.includes('url')) {
    idx = {
      session: head.indexOf('session'),
      saved_at: head.indexOf('saved_at'),
      title: head.indexOf('title'),
      url: head.indexOf('url')
    };
    body = rows.slice(1);
  } else if (rows.every((r) => r.length === 1)) {
    // URL だけの一覧
    idx = { session: -1, saved_at: -1, title: -1, url: 0 };
  }

  const groups = new Map();
  for (const r of body) {
    const url = (r[idx.url] || '').trim();
    if (!isOpenable(url)) continue;
    const name = (idx.session >= 0 && r[idx.session] || '').trim() || fallbackName;
    if (!groups.has(name)) {
      groups.set(name, {
        id: uid(),
        name,
        savedAt: (idx.saved_at >= 0 && r[idx.saved_at] || '').trim() || nowStr(),
        tabs: []
      });
    }
    groups.get(name).tabs.push({
      url,
      title: (idx.title >= 0 && r[idx.title] || '').trim()
    });
  }
  return [...groups.values()];
}

function download(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
