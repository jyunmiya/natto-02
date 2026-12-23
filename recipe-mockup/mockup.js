// モックアップ用（提案）：SP で、本来の投票ボタン（#vote）が画面の外にあり、
// かつフッターが見えていない間だけ、画面下に同じ投票ボタンを出す。
// 本来のボタンが画面に入ったら隠す（同じボタンが 2 つ並ばないように）。
(() => {
  'use strict';
  const float = document.querySelector('[data-vote-float]');
  const vote = document.getElementById('vote');
  const footer = document.querySelector('.site-footer');
  if (!float || !vote || !('IntersectionObserver' in window)) return;
  const mq = window.matchMedia('(max-width: 1023px)');
  let voteVisible = true;
  let footerVisible = false;
  const update = () => {
    const show = mq.matches && !voteVisible && !footerVisible;
    float.hidden = false;
    float.classList.toggle('is-show', show);
    float.querySelector('a').tabIndex = show ? 0 : -1;
    float.setAttribute('aria-hidden', show ? 'false' : 'true');
  };
  new IntersectionObserver(([e]) => {
    voteVisible = e.isIntersecting;
    update();
  }).observe(vote);
  if (footer) new IntersectionObserver(([e]) => { footerVisible = e.isIntersecting; update(); }).observe(footer);
  mq.addEventListener('change', update);
})();
