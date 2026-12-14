// インポート / エクスポート UI (popup と manage ページで共通)
function ioStatus(msg) {
  const el = $('status');
  if (el) el.textContent = msg;
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

function on(id, ev, fn) {
  const el = $(id);
  if (el) el.addEventListener(ev, fn);
}

// 共有できない場合の代替: テキスト欄に出して手動コピー
function showOut(text, msg) {
  const area = $('outArea');
  if (!area) return;
  area.hidden = false;
  area.value = text;
  area.focus();
  area.select();
  ioStatus(msg);
}

// ダウンロード用の一時URLは使わない (Safari で WebKitBlobResource エラーになるため)。
// 共有シート (ファイルに保存) を使い、使えなければテキスト欄にフォールバックする。
async function exportFile(kind) {
  const sessions = await loadSessions();
  if (!sessions.length) return ioStatus('⚠ エクスポートするセッションがありません');

  const isCsv = kind === 'csv';
  const text = isCsv ? sessionsToCsv(sessions) : JSON.stringify(sessions, null, 2);
  const name = `tab-sessions-${stamp()}.${kind}`;

  try {
    const file = new File([text], name, { type: isCsv ? 'text/csv' : 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file] });
      return ioStatus('✓ 共有しました');
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return ioStatus('キャンセルしました');
  }
  showOut(text, '⚠ 共有できないため、下の欄の内容をコピーしてメモなどに保存してください');
}

async function copyCsv() {
  const sessions = await loadSessions();
  if (!sessions.length) return ioStatus('⚠ コピーするセッションがありません');
  const text = sessionsToCsv(sessions);
  try {
    await navigator.clipboard.writeText(text);
    ioStatus('✓ CSV をコピーしました');
  } catch (e) {
    showOut(text, '⚠ 自動コピー不可。下の欄から手動でコピーしてください');
  }
}

async function importText(text, fallbackName) {
  try {
    const imported = parseImport(text, fallbackName);
    if (!imported.length) return ioStatus('⚠ 取り込めるURLが見つかりませんでした');
    const sessions = await loadSessions();
    const names = new Set(sessions.map((s) => s.name));
    for (const s of imported) {
      s.name = uniqueName(s.name, names);
      names.add(s.name);
      sessions.unshift(s);
    }
    await saveSessions(sessions);
    const tabs = imported.reduce((n, s) => n + s.tabs.length, 0);
    ioStatus(`✓ ${imported.length} セッション / ${tabs} タブを取り込みました`);
    if (typeof render === 'function') render();
    if (typeof refreshSummary === 'function') refreshSummary();
  } catch (e) {
    ioStatus('⚠ 取り込み失敗: ' + e.message);
  }
}

on('exportCsv', 'click', () => exportFile('csv'));
on('exportJson', 'click', () => exportFile('json'));
on('copyCsv', 'click', copyCsv);

on('fileInput', 'change', async (ev) => {
  const file = ev.target.files[0];
  if (!file) return;
  const text = await file.text();
  await importText(text, file.name.replace(/\.[^.]+$/, '') || 'インポート');
  ev.target.value = '';
});

on('importPaste', 'click', async () => {
  const area = $('pasteArea');
  if (!area.value.trim()) return ioStatus('⚠ 貼り付け欄が空です');
  await importText(area.value, `インポート ${nowStr()}`);
  area.value = '';
});
