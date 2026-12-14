function setStatus(msg) {
  $('status').textContent = msg;
}

async function refreshSummary() {
  const sessions = await loadSessions();
  const tabs = sessions.reduce((n, s) => n + s.tabs.length, 0);
  $('summary').textContent = `保存済み: ${sessions.length} セッション / ${tabs} タブ`;
  return sessions;
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

$('exportCsv').addEventListener('click', async () => {
  const sessions = await loadSessions();
  if (!sessions.length) return setStatus('⚠ エクスポートするセッションがありません');
  download(`tab-sessions-${stamp()}.csv`, sessionsToCsv(sessions), 'text/csv;charset=utf-8');
  setStatus('✓ CSV を書き出しました');
});

$('exportJson').addEventListener('click', async () => {
  const sessions = await loadSessions();
  if (!sessions.length) return setStatus('⚠ エクスポートするセッションがありません');
  download(`tab-sessions-${stamp()}.json`, JSON.stringify(sessions, null, 2), 'application/json');
  setStatus('✓ JSON を書き出しました');
});

$('copyCsv').addEventListener('click', async () => {
  const sessions = await loadSessions();
  if (!sessions.length) return setStatus('⚠ コピーするセッションがありません');
  try {
    await navigator.clipboard.writeText(sessionsToCsv(sessions));
    setStatus('✓ CSV をコピーしました');
  } catch (e) {
    $('pasteArea').value = sessionsToCsv(sessions);
    setStatus('⚠ 自動コピー不可。下の欄から手動でコピーしてください');
  }
});

async function importText(text, fallbackName) {
  try {
    const imported = parseImport(text, fallbackName);
    if (!imported.length) return setStatus('⚠ 取り込めるURLが見つかりませんでした');
    const sessions = await loadSessions();
    const names = new Set(sessions.map((s) => s.name));
    for (const s of imported) {
      s.name = uniqueName(s.name, names);
      names.add(s.name);
      sessions.unshift(s);
    }
    await saveSessions(sessions);
    const tabs = imported.reduce((n, s) => n + s.tabs.length, 0);
    setStatus(`✓ ${imported.length} セッション / ${tabs} タブを取り込みました`);
    await refreshSummary();
  } catch (e) {
    setStatus('⚠ 取り込み失敗: ' + e.message);
  }
}

$('fileInput').addEventListener('change', async (ev) => {
  const file = ev.target.files[0];
  if (!file) return;
  const text = await file.text();
  await importText(text, file.name.replace(/\.[^.]+$/, '') || 'インポート');
  ev.target.value = '';
});

$('importPaste').addEventListener('click', async () => {
  const text = $('pasteArea').value;
  if (!text.trim()) return setStatus('⚠ 貼り付け欄が空です');
  await importText(text, `インポート ${nowStr()}`);
  $('pasteArea').value = '';
});

refreshSummary();
