document.getElementById('saveBtn').addEventListener('click', saveSession);
document.getElementById('restoreBtn').addEventListener('click', restoreSession);
document.getElementById('deleteBtn').addEventListener('click', deleteSession);

function saveSession() {
  browser.tabs.query({}, (tabs) => {
    const sessionData = {
      tabs: tabs.map(tab => ({
        url: tab.url,
        title: tab.title,
        favIconUrl: tab.favIconUrl || ''
      })),
      savedAt: new Date().toLocaleString('ja-JP'),
      tabCount: tabs.length
    };
    browser.storage.local.set({ 'tab_session': sessionData }, () => {
      showStatus('✓ セッション保存完了！');
      updateSessionInfo();
    });
  });
}

function restoreSession() {
  browser.storage.local.get(['tab_session'], (result) => {
    if (result.tab_session && result.tab_session.tabs.length > 0) {
      result.tab_session.tabs.forEach(tabData => {
        browser.tabs.create({ url: tabData.url });
      });
      showStatus(`✓ ${result.tab_session.tabCount} 個のタブを復元中...`);
    } else {
      showStatus('⚠ 保存されたセッションがありません');
    }
  });
}

function deleteSession() {
  if (!confirm('本当に削除しますか？')) return;
  browser.storage.local.remove(['tab_session'], () => {
    showStatus('✓ セッション削除完了');
    updateSessionInfo();
  });
}

function showStatus(message) {
  document.getElementById('status').textContent = message;
  setTimeout(() => { updateSessionInfo(); }, 2000);
}

function updateSessionInfo() {
  browser.tabs.query({}, (tabs) => {
    document.getElementById('tabCount').textContent = tabs.length;
  });

  browser.storage.local.get(['tab_session'], (result) => {
    const sessionList = document.getElementById('sessionList');
    const savedTimeEl = document.getElementById('savedTime');
    sessionList.innerHTML = '';

    if (result.tab_session && result.tab_session.tabs) {
      const session = result.tab_session;
      savedTimeEl.textContent = `保存: ${session.savedAt}`;
      savedTimeEl.style.color = '#999';

      session.tabs.forEach((tab) => {
        const item = document.createElement('div');
        item.className = 'session-item';
        item.title = tab.url;
        item.textContent = `${tab.title || '(無題)'}`.substring(0, 40);
        sessionList.appendChild(item);
      });

      document.getElementById('status').textContent =
        `${session.tabs.length} 個のタブが保存されています`;
    } else {
      document.getElementById('status').textContent = 'セッションなし';
      savedTimeEl.textContent = '';
    }
  });
}

document.addEventListener('DOMContentLoaded', updateSessionInfo);
