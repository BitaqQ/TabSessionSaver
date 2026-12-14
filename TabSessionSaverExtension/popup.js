$('saveBtn').addEventListener('click', saveCurrent);
// ファイル選択が必要な取り込み用ページ。今のタブの右隣に開く（一番下に行かないように）
$('manageBtn').addEventListener('click', async () => {
  const url = browser.runtime.getURL('manage.html');
  try {
    const [cur] = await browser.tabs.query({ active: true, currentWindow: true });
    await browser.tabs.create(cur ? { url, index: cur.index + 1 } : { url });
  } catch (e) {
    await browser.tabs.create({ url });
  }
});
document.addEventListener('DOMContentLoaded', render);

function setStatus(msg) {
  $('status').textContent = msg;
}

async function saveCurrent() {
  try {
    const tabs = await currentWindowTabs();
    if (!tabs.length) {
      setStatus('⚠ 保存できるタブがありません（サイトへのアクセス許可を確認）');
      return;
    }
    const sessions = await loadSessions();
    const names = new Set(sessions.map((s) => s.name));
    const name = uniqueName($('nameInput').value.trim() || nowStr(), names);
    sessions.unshift({ id: uid(), name, savedAt: nowStr(), tabs });
    await saveSessions(sessions);
    $('nameInput').value = '';
    setStatus(`✓ 「${name}」に ${tabs.length} 個保存しました`);
    await render();
  } catch (e) {
    setStatus('⚠ 保存に失敗: ' + e.message);
  }
}

async function restore(session) {
  try {
    const urls = session.tabs.map((t) => t.url).filter(isOpenable);
    for (const url of urls) {
      await browser.tabs.create({ url, active: false });
    }
    setStatus(`✓ ${urls.length} 個のタブを開きました`);
  } catch (e) {
    setStatus('⚠ 復元に失敗: ' + e.message);
  }
}

async function remove(id) {
  const sessions = (await loadSessions()).filter((s) => s.id !== id);
  await saveSessions(sessions);
  setStatus('✓ 削除しました');
  await render();
}

async function render() {
  try {
    const tabs = await browser.tabs.query({ currentWindow: true });
    $('tabCount').textContent = tabs.length;

    const sessions = await loadSessions();
    const list = $('sessionList');
    list.textContent = '';

    if (!sessions.length) {
      const empty = document.createElement('div');
      empty.className = 'empty card';
      empty.textContent = 'まだ保存されていません';
      list.appendChild(empty);
      return;
    }

    for (const s of sessions) {
      const card = document.createElement('div');
      card.className = 'card session';

      const name = document.createElement('div');
      name.className = 'name';
      name.textContent = s.name;

      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = `${s.tabs.length} タブ ・ ${s.savedAt}`;

      const row = document.createElement('div');
      row.className = 'row';

      const openBtn = document.createElement('button');
      openBtn.className = 'green small';
      openBtn.textContent = '↩️ 開く';
      openBtn.addEventListener('click', () => restore(s));

      const delBtn = document.createElement('button');
      delBtn.className = 'red small';
      delBtn.textContent = '🗑 削除';
      let armed = false;
      delBtn.addEventListener('click', () => {
        if (!armed) {
          armed = true;
          delBtn.textContent = '本当に削除?';
          setTimeout(() => { armed = false; delBtn.textContent = '🗑 削除'; }, 3000);
        } else {
          remove(s.id);
        }
      });

      row.append(openBtn, delBtn);
      card.append(name, meta, row);
      list.appendChild(card);
    }
  } catch (e) {
    setStatus('⚠ ' + e.message);
  }
}
