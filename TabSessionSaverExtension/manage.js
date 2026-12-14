async function refreshSummary() {
  const sessions = await loadSessions();
  const tabs = sessions.reduce((n, s) => n + s.tabs.length, 0);
  $('summary').textContent = `保存済み: ${sessions.length} セッション / ${tabs} タブ`;
}

refreshSummary();
