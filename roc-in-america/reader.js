(() => {
  'use strict';
  const viewer = document.getElementById('viewer');
  if (!viewer || !viewer.showModal) return;
  const find = selector => viewer.querySelector(selector);
  const pictures = Array.from(document.querySelectorAll('article .image'));
  const grid = find('.contact');
  const slide = find('.slide');
  const display = find('.stage img');
  const description = find('.description');
  const counter = find('.counter');
  const all = find('.view-index');
  const close = find('.close');
  const prev = find('.prev');
  const next = find('.next');
  const collection = document.querySelector('.collection');
  const number = n => String(n).padStart(2, '0');
  let current = 0;
  let touch;
  let opener;
  function start(source) {
    if (!viewer.open) {
      opener = source;
      viewer.showModal();
    }
  }
  function show(index, source) {
    if (index < 0 || index >= pictures.length) return;
    const link = pictures[index];
    const wasGrid = !grid.hidden;
    current = index;
    grid.hidden = true;
    slide.hidden = false;
    all.disabled = false;
    display.alt = link.querySelector('img').alt;
    display.src = link.href;
    description.textContent = link.nextElementSibling.textContent.trim();
    description.scrollTop = 0;
    counter.textContent = number(index + 1) + ' / ' + number(pictures.length);
    prev.disabled = index === 0;
    next.disabled = index === pictures.length - 1;
    start(source);
    if (source || wasGrid) close.focus({preventScroll:true});
    else if (document.activeElement === document.body || document.activeElement === viewer) {
      (next.disabled ? prev : next).focus({preventScroll:true});
    }
  }
  function overview(source) {
    grid.hidden = false;
    slide.hidden = true;
    all.disabled = true;
    counter.textContent = '';
    start(source);
    grid.children[current].focus({preventScroll:true});
    grid.children[current].scrollIntoView({block:'nearest',behavior:'instant'});
  }
  pictures.forEach((link,index) => {
    const thumb = document.createElement('button');
    thumb.type = 'button';
    const img = new Image();
    img.alt = link.querySelector('img').alt;
    img.src = link.href.replace(/\.jpg$/, '-small.jpg');
    img.loading = 'lazy';
    thumb.setAttribute('aria-label', number(index+1) + ' · ' + img.alt);
    thumb.append(img);
    thumb.addEventListener('click', () => show(index));
    grid.append(thumb);
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      show(index, link);
    });
  });
  collection.addEventListener('click', () => overview(collection));
  all.addEventListener('click', () => overview());
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => {
    if (opener) opener.focus({preventScroll:true});
    display.removeAttribute('src');
    touch = null;
  });
  prev.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  viewer.addEventListener('keydown', event => {
    if (!grid.hidden || event.metaKey || event.altKey || event.ctrlKey) return;
    const dest = {ArrowLeft:current-1, ArrowRight:current+1, Home:0, End:pictures.length-1};
    if (Object.hasOwn(dest,event.key)) {
      event.preventDefault();
      show(dest[event.key]);
    }
  });
  const stage = find('.stage');
  stage.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 ? e.touches[0] : null;
  },{passive:true});
  stage.addEventListener('touchcancel', () => { touch = null; },{passive:true});
  stage.addEventListener('touchend', e => {
    if (!touch || e.touches.length || (window.visualViewport && window.visualViewport.scale > 1)) return;
    const x = e.changedTouches[0].clientX - touch.clientX;
    const y = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(x) > 48 && Math.abs(x) > 1.5 * Math.abs(y)) show(current + (x < 0 ? 1 : -1));
  },{passive:true});
  document.documentElement.classList.add('ready');
})();