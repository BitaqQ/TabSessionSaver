const $ = (id) => document.getElementById(id);

$('saveBtn').addEventListener('click', saveSession);
$('restoreBtn').addEventListener('click', restoreSession);
$('deleteBtn').addEventListener('click', deleteSession);
document.addEventListener('DOMContentLoaded', updateSessionInfo);

async function saveSession() {
  try {
    const tabs = await browser.tabs.query({});
    const usable = tabs.filter((t) => t.url);
    const session = {
      tabs: usable.map((t) => ({ url: t.url, title: t.title || '' })),
      savedAt: new Date().toLocaleString('ja-JP'),
      tabCount: usable.length
    };
    await browser.storage.local.set({ tab_session: session });
    showStatus(`✓ ${usable.length} 個のタブを保存しました`);
  } catch (e) {
    showStatus('⚠ 保存に失敗: ' + e.message);
  }
}

async function restoreSession() {
  try {
    const { tab_session } = await browser.storage.local.get('tab_session');
    if (!tab_session || !tab_session.tabs.length) {
      showStatus('⚠ 保存されたセッションがありません');
      return;
    }
    for (const t of tab_session.tabs) {
      await browser.tabs.create({ url: t.url, active: false });
    }
    showStatus(`✓ ${tab_session.tabs.length} 個のタブを復元しました`);
  } catch (e) {
    showStatus('⚠ 復元に失敗: ' + e.message);
  }
}

async function deleteSession() {
  try {
    await browser.storage.local.remove('tab_session');
    showStatus('✓ セッションを削除しました');
  } catch (e) {
    showStatus('⚠ 削除に失敗: ' + e.message);
  }
}

function showStatus(message) {
  $('status').textContent = message;
  updateSessionInfo(false);
}

async function updateSessionInfo(resetStatus = true) {
  try {
    const tabs = await browser.tabs.query({});
    $('tabCount').textContent = tabs.length;
    const { tab_session } = await browser.storage.local.get('tab_session');
    const list = $('sessionList');
    list.textContent = '';

    if (tab_session && tab_session.tabs) {
      $('savedTime').textContent = `保存: ${tab_session.savedAt}`;
      for (const t of tab_session.tabs) {
        const item = document.createElement('div');
        item.className = 'session-item';
        item.title = t.url;
        item.textContent = (t.title || t.url).substring(0, 40);
        list.appendChild(item);
      }
      if (resetStatus) $('status').textContent = `${tab_session.tabs.length} 個のタブが保存されています`;
    } else {
      $('savedTime').textContent = '';
      if (resetStatus) $('status').textContent = 'セッションなし';
    }
  } catch (e) {
    $('status').textContent = '⚠ ' + e.message;
  }
}
