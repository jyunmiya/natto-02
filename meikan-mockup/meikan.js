/* 茨城納豆名鑑：一覧の絞り込み
   [data-filter="キー"] の中で、ボタンの data-value と li[data-item] の data-キー を突き合わせる。
   選んだ条件は URL の #キー=値 に残すので、詳細からブラウザの「戻る」で戻っても絞り込みが保たれる */
(function () {
  'use strict';

  document.querySelectorAll('[data-filter]').forEach(function (root) {
    var key = root.getAttribute('data-filter');
    var wrap = root.querySelector('[data-filter-buttons]');
    var items = Array.prototype.slice.call(root.querySelectorAll('[data-item]'));
    var count = root.querySelector('[data-filter-count]');
    var empty = root.querySelector('[data-filter-empty]');

    // 一覧にある値からボタンを作る（重複は 1 つにまとめる）
    if (wrap.hasAttribute('data-filter-auto')) {
      var seen = {};
      items.forEach(function (item) {
        var v = item.getAttribute('data-' + key);
        if (!v || seen[v]) return;
        seen[v] = true;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'meikan-chip';
        b.setAttribute('data-value', v);
        b.textContent = v;
        wrap.appendChild(b);
      });
    }
    var buttons = Array.prototype.slice.call(wrap.querySelectorAll('button'));

    function apply(value) {
      var known = buttons.some(function (b) { return b.getAttribute('data-value') === value; });
      if (!known) value = '';
      var n = 0;
      items.forEach(function (item) {
        var show = !value || item.getAttribute('data-' + key) === value;
        item.hidden = !show;
        if (show) n++;
      });
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === value));
      });
      count.textContent = n + '件';
      empty.hidden = n > 0;
    }
    function fromHash() {
      var m = location.hash.match(new RegExp('^#' + key + '=(.*)$'));
      try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; }
    }

    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var v = b.getAttribute('data-value');
      apply(v);
      history.replaceState(null, '', v ? '#' + key + '=' + encodeURIComponent(v) : location.pathname + location.search);
    });
    window.addEventListener('hashchange', function () { apply(fromHash()); });
    apply(fromHash());
  });
})();
