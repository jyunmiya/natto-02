// レシピコンテストの特設サイトの下層ページの動き（仕様 12 の 7.1）。
// シェア（宣言の完了画面にそろえる）：端末の共有の機能があれば「このレシピをシェアする」で共有の画面に文と URL を渡す。
// 無ければ「URL をコピーする」だけ。利用者が共有の画面を閉じただけ（AbortError）なら何もしない。デモ（mock-recipe.js）から写した
(() => {
  'use strict';

  document.querySelectorAll('[data-share]').forEach((box) => {
    const data = { title: box.dataset.shareTitle, text: box.dataset.shareText, url: box.dataset.shareUrl };
    const native = box.querySelector('[data-share-native]');
    const copy = box.querySelector('[data-share-copy]');
    const hint = (kind) => box.querySelector(`[data-share-hint="${kind}"]`);
    const show = (kind) => ['copied', 'failed'].forEach((k) => { hint(k).hidden = k !== kind; });
    const canNative = typeof navigator.share === 'function' && (typeof navigator.canShare !== 'function' || navigator.canShare(data));
    if (canNative) {
      native.hidden = false;
      hint('native').hidden = false;
      native.addEventListener('click', async () => {
        try {
          await navigator.share(data);
        } catch (e) {
          if (e && e.name === 'AbortError') return;
          show('failed');
        }
      });
    }
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(data.url);
        show('copied');
      } catch {
        show('failed');
      }
    });
  });
})();
