console.log('Tab Session Saver content script loaded');

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    console.log('Page hidden');
  } else {
    console.log('Page visible');
  }
});

window.addEventListener('beforeunload', () => {
  // ページ離脱時の処理（必要に応じて拡張）
});
