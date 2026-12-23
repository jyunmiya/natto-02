/* =========================================================
   いばらき納豆 日本一奪還プロジェクト
   - ループカルーセル（メインビジュアル / 特集 / 納豆レシピ）
   - SP メニュー
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- ループカルーセル ----------
     data-carousel="名前"      : カルーセル本体
     data-align="start"        : 表示中のカードを viewport の左パディング位置に揃える（省略時は中央）
     data-autoplay="ミリ秒"     : 自動送り
     [data-controls="名前"]     : 本体の外に置いた矢印・ドット（PC/SP で複数可）
     元のカードを前後に複製して並べ、端まで送ったら複製から本物へ瞬間移動して無限ループにしている */
  function Carousel(root) {
    this.root = root;
    this.name = root.getAttribute('data-carousel');
    this.align = root.getAttribute('data-align') || 'center';
    this.viewport = root.querySelector('.carousel__viewport');
    this.track = root.querySelector('.carousel__track');
    this.originals = Array.prototype.slice.call(this.track.children);
    this.count = this.originals.length;
    this.index = 0;          // 0 〜 count-1（本物の番号）
    this.pos = this.count;   // track 上の位置（複製込み）
    this.busy = false;
    this.timer = null;
    this.autoplay = parseInt(root.getAttribute('data-autoplay'), 10) || 0;
    if (this.count < 2) {
      // カードが1枚のときは動かさない。矢印・ドット（本体の外の data-controls も）を隠す
      root.classList.add('is-static');
      document.querySelectorAll('[data-controls="' + this.name + '"]').forEach(function (el) { el.hidden = true; });
      return;
    }
    this.build();
    this.bind();
    this.update(false);
    this.start();
  }

  Carousel.prototype.build = function () {
    var self = this;
    var before = document.createDocumentFragment();
    var after = document.createDocumentFragment();
    this.originals.forEach(function (item) {
      before.appendChild(self.cloneItem(item));
      after.appendChild(self.cloneItem(item));
    });
    this.track.insertBefore(before, this.track.firstChild);
    this.track.appendChild(after);
    this.items = Array.prototype.slice.call(this.track.children);

    // 矢印・ドット（本体の中＋外側の data-controls）
    var scopes = [this.root].concat(Array.prototype.slice.call(
      document.querySelectorAll('[data-controls="' + this.name + '"]')));
    this.prevBtns = [];
    this.nextBtns = [];
    this.dots = [];
    scopes.forEach(function (scope) {
      var own = scope === self.root ? ':scope > ' : '';
      var prev = scope.querySelector(own + '.carousel__prev');
      var next = scope.querySelector(own + '.carousel__next');
      if (prev) self.prevBtns.push(prev);
      if (next) self.nextBtns.push(next);
      var dotsWrap = scope.querySelector(own + '.carousel__dots');
      if (dotsWrap) {
        var list = [];
        for (var i = 0; i < self.count; i++) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'carousel__dot';
          b.setAttribute('aria-label', (i + 1) + '枚目を表示');
          b.dataset.index = i;
          dotsWrap.appendChild(b);
          list.push(b);
        }
        self.dots.push(list);
      }
    });
  };

  Carousel.prototype.cloneItem = function (item) {
    var c = item.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    c.classList.add('is-clone');
    c.querySelectorAll('a, button').forEach(function (el) { el.setAttribute('tabindex', '-1'); });
    c.querySelectorAll('img').forEach(function (img) { img.alt = ''; img.loading = 'lazy'; });
    return c;
  };

  Carousel.prototype.offsetFor = function (pos) {
    var item = this.items[pos];
    var vpStyle = getComputedStyle(this.viewport);
    var padL = parseFloat(vpStyle.paddingLeft) || 0;
    if (this.align === 'start') return -item.offsetLeft;
    var inner = this.viewport.clientWidth;
    return (inner - item.offsetWidth) / 2 - padL - item.offsetLeft;
  };

  // 左寄せの列で本物のカードが全部表示幅に収まるときは、複製と矢印・ドットを出さずに並べるだけにする
  Carousel.prototype.checkFit = function () {
    if (this.align !== 'start') return;
    var vp = getComputedStyle(this.viewport);
    var inner = this.viewport.clientWidth - (parseFloat(vp.paddingLeft) || 0) - (parseFloat(vp.paddingRight) || 0);
    var total = 0;
    this.originals.forEach(function (item, i) {
      total += item.offsetWidth;
      if (i < this.count - 1) total += parseFloat(getComputedStyle(item).marginRight) || 0;
    }, this);
    var fits = total <= inner + 1;
    this.fits = fits;
    this.root.classList.toggle('is-static', fits);
    document.querySelectorAll('[data-controls="' + this.name + '"]').forEach(function (el) { el.hidden = fits; });
    if (fits) { this.pos = this.count; this.index = 0; }
  };

  Carousel.prototype.update = function (animate) {
    var self = this;
    this.checkFit();
    this.track.classList.toggle('is-animating', !!animate && !reduceMotion);
    this.track.style.transform = 'translate3d(' + (this.fits ? 0 : this.offsetFor(this.pos)) + 'px,0,0)';
    this.dots.forEach(function (list) {
      list.forEach(function (d, i) {
        var on = i === self.index;
        d.classList.toggle('is-active', on);
        if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
    });
    this.items.forEach(function (item, i) {
      var visible = i === self.pos;
      if (!item.classList.contains('is-clone')) {
        item.querySelectorAll('.hero-slide__cta').forEach(function (a) { a.tabIndex = visible ? 0 : -1; });
      }
    });
    if (!animate || reduceMotion) this.busy = false;
  };

  Carousel.prototype.go = function (step) {
    if (this.busy || this.fits) return;
    this.busy = !reduceMotion;
    this.pos += step;
    this.index = ((this.pos - this.count) % this.count + this.count) % this.count;
    this.update(true);
    if (reduceMotion) this.normalize();
  };

  Carousel.prototype.goTo = function (i) {
    if (i === this.index) return;
    this.go(i - this.index);
  };

  Carousel.prototype.normalize = function () {
    // 複製の位置にいたら本物の位置へ瞬間移動
    this.busy = false;
    if (this.pos < this.count || this.pos >= this.count * 2) {
      this.pos = this.index + this.count;
      this.update(false);
      void this.track.offsetWidth;
    }
  };

  Carousel.prototype.start = function () {
    var self = this;
    if (!this.autoplay || reduceMotion) return;
    this.stop();
    this.timer = setInterval(function () {
      if (!document.hidden) self.go(1);
    }, this.autoplay);
  };
  Carousel.prototype.stop = function () {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  };

  Carousel.prototype.bind = function () {
    var self = this;
    this.prevBtns.forEach(function (b) { b.addEventListener('click', function () { self.go(-1); self.start(); }); });
    this.nextBtns.forEach(function (b) { b.addEventListener('click', function () { self.go(1); self.start(); }); });
    this.dots.forEach(function (list) {
      list.forEach(function (d) {
        d.addEventListener('click', function () { self.goTo(+d.dataset.index); self.start(); });
      });
    });
    this.track.addEventListener('transitionend', function (e) {
      if (e.target === self.track) self.normalize();
    });
    window.addEventListener('resize', function () { self.update(false); });

    // 自動送りの一時停止
    this.root.addEventListener('mouseenter', function () { self.stop(); });
    this.root.addEventListener('mouseleave', function () { self.start(); });
    this.root.addEventListener('focusin', function () { self.stop(); });
    this.root.addEventListener('focusout', function () { self.start(); });

    // スワイプ・ドラッグ
    var startX = 0, startY = 0, dx = 0, dragging = false, moved = false, baseX = 0;
    this.viewport.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (self.busy || self.fits) return;
      dragging = true; moved = false; dx = 0;
      startX = e.clientX; startY = e.clientY;
      baseX = self.offsetFor(self.pos);
      self.stop();
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - startY)) moved = true;
      if (moved) {
        self.track.classList.remove('is-animating');
        self.track.style.transform = 'translate3d(' + (baseX + dx) + 'px,0,0)';
      }
    });
    function end() {
      if (!dragging) return;
      dragging = false;
      if (moved) {
        if (dx < -50) self.go(1);
        else if (dx > 50) self.go(-1);
        else self.update(true);
      }
      self.start();
    }
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    // ドラッグ直後のクリックでリンクに飛ばない
    this.viewport.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
  };

  function initCarousels() {
    document.querySelectorAll('[data-carousel]').forEach(function (el) { new Carousel(el); });
  }

  /* ---------- SP メニュー ---------- */
  function initMenu() {
    var menu = document.getElementById('mobile-menu');
    if (!menu) return;
    var openBtn = document.querySelector('.sp-header .menu-toggle');
    var closeBtn = menu.querySelector('.menu-toggle');

    function open() {
      menu.hidden = false;
      void menu.offsetWidth;
      menu.classList.add('is-open');
      closeBtn.classList.add('is-open'); // 三本線 → × のアニメーション
      document.body.classList.add('is-menu-open');
      openBtn.setAttribute('aria-expanded', 'true');
      closeBtn.focus();
    }
    function close(returnFocus) {
      menu.classList.remove('is-open');
      closeBtn.classList.remove('is-open');
      document.body.classList.remove('is-menu-open');
      openBtn.setAttribute('aria-expanded', 'false');
      var hide = function () { menu.hidden = true; };
      if (reduceMotion) hide(); else setTimeout(hide, 250);
      if (returnFocus) openBtn.focus();
    }
    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', function () { close(true); });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) close(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) close(true);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1200 && !menu.hidden) close(false);
    });
  }

  /* ---------- コンテンツ表示アニメーション ----------
     対象に data-reveal を付け、画面に入ったら .is-inview でふわっと表示する。
     [セレクタ, 種類, 同じ親の中で順番に出すときの間隔(秒)]
     表示し終わったら data-reveal を外し、各要素の hover 用 transition を元に戻す */
  var REVEAL_TARGETS = [
    ['.hero-slider', 'fade', 0],
    ['.project__title', 'up', 0],
    ['.pillar', 'up', .15],
    ['.project__overview > .more-link', 'up', 0],
    ['.participation:not(.participation--menu) .participation__lead', 'up', 0],
    ['.participation:not(.participation--menu) .campaign-card', 'up', .15],
    ['.news__heading', 'up', 0],
    ['.news__intro .more-link', 'up', 0],
    ['.news__list > li', 'up', .12],
    ['.news__footer', 'up', 0],
    ['.features__heading', 'up', 0],
    ['.features .section-head .carousel-controls', 'fade', 0],
    ['.features__carousel', 'slide', 0],
    ['.features .section-foot', 'up', 0],
    ['.directory__heading', 'up', 0],
    ['.directory__book', 'fade', 0],
    ['.directory__list > li', 'zoom', .15],
    ['.recipes__heading', 'up', 0],
    ['.recipes .section-head .carousel-controls', 'fade', 0],
    ['.recipes__lead > span', 'down', .2],
    ['.recipes__carousel', 'slide', 0],
    ['.recipes .section-foot', 'up', 0]
  ];

  function initReveal() {
    // HTML に最初から data-reveal が書いてある要素（プロジェクトについてページ：公開サイトから移植）
    var preset = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (reduceMotion || !('IntersectionObserver' in window)) {
      preset.forEach(function (el) { el.removeAttribute('data-reveal'); });
      return;
    }
    var els = preset.slice();
    REVEAL_TARGETS.forEach(function (t) {
      var counts = new Map();
      document.querySelectorAll(t[0]).forEach(function (el) {
        var parent = el.parentNode;
        var n = counts.get(parent) || 0;
        counts.set(parent, n + 1);
        el.setAttribute('data-reveal', t[1]);
        if (t[2]) el.style.setProperty('--reveal-delay', (n * t[2]) + 's');
        els.push(el);
      });
    });

    function done(el) {
      el.removeAttribute('data-reveal');
      el.classList.remove('is-inview');
      el.style.removeProperty('--reveal-delay');
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);
        el.classList.add('is-inview');
        if (el.getAttribute('data-reveal') === 'photo') return; // 中のドット・写真だけが動くので、外さずに残す
        el.addEventListener('transitionend', function handler(e) {
          if (e.target !== el || e.propertyName !== 'opacity') return;
          el.removeEventListener('transitionend', handler);
          done(el);
        });
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    els.forEach(function (el) { io.observe(el); });
  }

  // DOM はこの時点で読み込み済み（body 末尾で読み込み）。描画前に隠しておくため即実行
  initReveal();

  /* ---------- 固定ヘッダー：スクロールしたらロゴを帯の中へ ---------- */
  function initHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    function update() {
      var y = window.pageYOffset;
      if (y > 40) header.classList.add('is-scrolled');
      else if (y < 10) header.classList.remove('is-scrolled');
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }
  initHeader();

  document.addEventListener('DOMContentLoaded', function () {
    initCarousels();
    initMenu();
  });
})();
