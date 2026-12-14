(function portfolioApp() {
  'use strict';
  const photos = window.PHOTOS || [];
  const photoMap = new Map(photos.map(photo => [photo.id, photo]));
  const collections = {
    roc: 'ROC traditions in America',
    line: 'On the line',
    transit: 'In transit',
    street: 'Street',
    still: 'Stillness'
  };
  const stories = {
    roc: {
      title: 'A Country, Carried', subject: 'Double Tenth in Boston / October 2026', cover: 78,
      sequence: [63, 70, 103, 78, 80, 104, 91, 101],
      deck: 'In Boston, a republic takes its place among the folding chairs.',
      intro: 'Above the gate to Boston’s Chinatown, four gold characters speak of a world held in common. In October 2026, the Boston branch of the Kuomintang (KMT) gathered for Double Tenth, the national day of the Republic of China (ROC). Inside, beneath strings of American and ROC flags, a white sun fills the back of a shirt. A woman in pink leans over a seated man to help his hand find a sleeve.',
      passages: {
        78: 'In brief interviews at the gathering, some older KMT members told me they found it hard to accept the political course of Taiwan’s Democratic Progressive Party (DPP). They saw in its policies an attempt to erase the Republic of China. They also spoke of the People’s Republic of China (PRC) on the mainland as a reality they had to reckon with.',
        80: 'For these members, the Republic of China had come to mean something increasingly distinct from China as a place on a map. Here in the United States, it had a life of its own as a political symbol and a cultural inheritance. Its name still held, for them, the democratic promise of a young republic shaped by Sun Yat-sen’s ideas.',
        101: 'Under the Double Tenth banner, a man raises a little red camera. His picture will hold the singers. Mine holds him, too. Out on the street, a fold of the flag catches the sun. The face of the person carrying it stays in shadow.'
      }
    },
    line: {
      title: 'On the Line', subject: 'Casino workers on strike / Encore Boston Harbor', cover: 61,
      sequence: [53,61,48,51,56,62,60],
      deck: 'The casino writes its name in light. The workers write by hand.',
      intro: 'In September 2026, workers at Encore Boston Harbor in Everett, Massachusetts, went on strike for higher pay and to protect their jobs and health benefits. Outside the casino after dark, a white placard rises above the crosswalk. “Our team deserves five stars.” A voice carries across the road through a megaphone. A drumstick blurs above a blue drum. Headlights sweep the length of the picket line. When the drummers sit down, a handwritten sign at the curb leaves the next beat to a passing driver.'
    },
    transit: {
      title: 'Between Stops', subject: 'An essay across railway journeys', cover: 29,
      sequence: [38,10,12,21,29,40],
      deck: 'For a few stops, we belong to the same hour.',
      intro: 'On one platform, it is 6:34. The minute holds still while a train blurs past. On another journey, a passenger rests their head on folded arms, close enough for us to trace the seams of a black coat. We could travel like this for miles without knowing one another’s names. Above a row of empty seats, a window frames someone still on the platform. For a moment, they seem to be coming with us.'
    }
  };
  const storyKeys = Object.keys(stories);
  const allSequence = photos.map(photo => photo.id).sort((a, b) => a - b);
  const byId = id => photoMap.get(Number(id));
  const pad = number => String(number).padStart(2, '0');
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const selectedView = document.getElementById('selected-view');
  const storyView = document.getElementById('story-view');
  const archiveView = document.getElementById('archive-view');
  const notesView = document.getElementById('notes-view');
  const viewer = document.getElementById('viewer');
  const grid = document.getElementById('photo-grid');
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let currentFilter = 'all';
  let currentStory = null;
  let renderedStory = null;
  let renderedFilter = null;
  let viewingSequence = [];
  let viewingIndex = 0;
  let viewerLabel = '';
  let lastFocus = null;
  let touchStart = null;

  function imageMarkup(photo, thumbnail = false, eager = false) {
    if (!photo) return '';
    const stem = `images/${pad(photo.id)}`;
    const thumbnailWidth = photo.thumbnailWidth || Math.round(700 * photo.width / Math.max(photo.width, photo.height));
    return `<img src="${stem}${thumbnail ? '-small' : ''}.jpg"${thumbnail ? '' : ` srcset="${stem}-small.jpg ${thumbnailWidth}w, ${stem}.jpg ${photo.width}w" sizes="(max-width: 700px) 90vw, 80vw"`} width="${photo.width}" height="${photo.height}" alt="${escape(photo.alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"${eager ? ' fetchpriority="high"' : ''}>`;
  }

  function figure(id, index = false) {
    const photo = byId(id);
    if (!photo) return '';
    return `<figure class="${index ? 'index-photo' : 'story-photo'}"><button class="photo-button" data-photo="${photo.id}" aria-label="${escape('View photograph: ' + photo.alt)}">${imageMarkup(photo, index)}<span class="enlarge" aria-hidden="true">View photograph</span></button><figcaption>${escape(index ? collections[photo.group] || 'Photographs' : photo.alt)}</figcaption></figure>`;
  }

  document.getElementById('nav-count').textContent = `(${photos.length})`;
  document.getElementById('story-list').innerHTML = storyKeys.map((key, index) => {
    const story = stories[key];
    return `<article class="story-card"><a href="#story/${key}" class="story-cover" aria-label="${escape('Read ' + story.title)}">${imageMarkup(byId(story.cover), false, index === 0)}</a><div class="story-card-copy"><p class="eyebrow">${escape(story.subject)}</p><h3><a href="#story/${key}">${escape(story.title)}</a></h3><p class="story-deck">${escape(story.deck)}</p><p class="metadata">${story.sequence.length} PHOTOGRAPHS</p><a href="#story/${key}" class="text-link" aria-label="${escape('Read ' + story.title)}">Read the story</a></div></article>`;
  }).join('');
  document.getElementById('filters').innerHTML = [['all', 'All'], ...Object.entries(collections)].map(([key, title]) => {
    const count = key === 'all' ? photos.length : photos.filter(photo => photo.group === key).length;
    return `<button data-filter="${key}" aria-pressed="${key === 'all'}">${escape(title)} <span>(${count})</span></button>`;
  }).join('');

  function renderStory(key) {
    if (renderedStory === key) return;
    const story = stories[key];
    const sequence = story.sequence.filter(id => byId(id));
    const passages = story.passages || {};
    let gallery = '';
    for (let i = 0; i < sequence.length; i++) {
      const photo = byId(sequence[i]);
      const next = byId(sequence[i + 1]);
      if (photo.height > photo.width && next && next.height > next.width && !passages[photo.id]) {
        gallery += `<div class="gallery-row portrait-pair">${figure(photo.id)}${figure(next.id)}</div>`;
        i++;
      } else {
        gallery += `<div class="gallery-row${photo.height > photo.width ? ' portrait-single' : ''}">${figure(photo.id)}</div>`;
      }
      const passage = passages[sequence[i]];
      if (passage) gallery += `<p class="story-passage">${escape(passage)}</p>`;
    }
    const nextKey = storyKeys[(storyKeys.indexOf(key) + 1) % storyKeys.length];
    storyView.innerHTML = `<a class="text-link story-back" href="#work">Back to selected stories</a><header class="story-heading"><p class="eyebrow">${escape(story.subject)}</p><h1 id="story-title" tabindex="-1">${escape(story.title)}</h1><p class="story-lead">${escape(story.deck)}</p><div class="story-intro"><span class="metadata">${story.sequence.length} PHOTOGRAPHS</span><p>${escape(story.intro)}</p></div></header><div class="story-gallery">${gallery}</div><nav class="story-end" aria-label="Story navigation"><a class="text-link" href="#work">Back to selected stories</a><a class="next-story" href="#story/${nextKey}"><span class="eyebrow">NEXT STORY</span><span>${escape(stories[nextKey].title)}</span></a></nav>`;
    renderedStory = key;
  }

  function renderIndex(filter) {
    currentFilter = collections[filter] ? filter : 'all';
    if (renderedFilter !== currentFilter) {
      const sequence = currentFilter === 'all' ? allSequence : photos.filter(photo => photo.group === currentFilter).map(photo => photo.id);
      grid.innerHTML = sequence.map(id => figure(id, true)).join('');
      document.getElementById('result-count').textContent = `${sequence.length} PHOTOGRAPHS`;
      renderedFilter = currentFilter;
    }
    document.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === currentFilter)));
  }

  function route(initial = false) {
    const hash = location.hash.slice(1);
    const [page, key] = hash.split('/');
    const isStory = page === 'story' && Boolean(stories[key]);
    const isIndex = page === 'index';
    const isNotes = page === 'about';
    const previousIndex = !archiveView.hidden;
    selectedView.hidden = isStory || isIndex || isNotes;
    storyView.hidden = !isStory;
    archiveView.hidden = !isIndex;
    notesView.hidden = !isNotes;
    currentStory = isStory ? key : null;
    if (viewer.open) viewer.close();
    let title = 'Pavel Hu — Here, then gone.';
    let focusTarget;
    if (isStory) {
      renderStory(key);
      title = `Pavel Hu — ${stories[key].title}`;
      focusTarget = document.getElementById('story-title');
    } else if (isIndex) {
      renderIndex(key);
      title = `Pavel Hu — ${currentFilter === 'all' ? 'The index' : collections[currentFilter]}`;
      focusTarget = document.getElementById('archive-title');
    } else if (isNotes) {
      title = 'Pavel Hu — Notes';
      focusTarget = document.getElementById('about-title');
    } else {
      focusTarget = document.getElementById(page === 'work' ? 'work-title' : 'main');
    }
    document.title = title;
    document.querySelectorAll('[data-nav]').forEach(link => {
      const active = link.dataset.nav === (isIndex ? 'index' : isNotes ? 'about' : 'work');
      if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
    if (!initial && !(isIndex && previousIndex)) focusTarget.focus({preventScroll:true});
    if (page === 'work') {
      requestAnimationFrame(() => document.getElementById('work').scrollIntoView({behavior:'instant'}));
    } else if (!(isIndex && previousIndex)) {
      window.scrollTo({top:0, behavior:'instant'});
    }
  }

  function updateViewer() {
    const photo = byId(viewingSequence[viewingIndex]);
    if (!photo) return;
    const image = document.getElementById('viewer-image');
    image.src = `images/${pad(photo.id)}.jpg`;
    image.alt = photo.alt;
    image.width = photo.width;
    image.height = photo.height;
    document.getElementById('viewer-caption').textContent = photo.alt;
    document.getElementById('viewer-category').textContent = viewerLabel;
    document.getElementById('viewer-count').textContent = `${viewingIndex + 1} / ${viewingSequence.length}`;
    document.getElementById('viewer-prev').disabled = viewingIndex === 0;
    document.getElementById('viewer-next').disabled = viewingIndex === viewingSequence.length - 1;
    for (const offset of [-1, 1]) {
      const id = viewingSequence[viewingIndex + offset];
      if (id) { const prefetch = new Image(); prefetch.src = `images/${pad(id)}.jpg`; }
    }
  }

  function step(direction) {
    viewingIndex = Math.min(viewingSequence.length - 1, Math.max(0, viewingIndex + direction));
    updateViewer();
  }

  document.addEventListener('click', event => {
    if (event.target.closest('.skip')) {
      event.preventDefault();
      document.getElementById('main').focus({preventScroll:true});
      window.scrollTo({top:0, behavior:'instant'});
      return;
    }
    if (event.target.closest('.footer-top')) {
      event.preventDefault();
      window.scrollTo({top:0, behavior:reducedMotion() ? 'instant' : 'smooth'});
      document.getElementById('main').focus({preventScroll:true});
      return;
    }
    const photoButton = event.target.closest('[data-photo]');
    if (photoButton) {
      lastFocus = photoButton;
      viewingSequence = currentStory ? stories[currentStory].sequence.filter(id => byId(id)) : currentFilter === 'all' ? allSequence : photos.filter(photo => photo.group === currentFilter).map(photo => photo.id);
      viewerLabel = currentStory ? stories[currentStory].title : currentFilter === 'all' ? 'Complete index' : collections[currentFilter];
      viewingIndex = viewingSequence.indexOf(Number(photoButton.dataset.photo));
      if (viewingIndex < 0) return;
      updateViewer();
      viewer.showModal();
      document.body.classList.add('viewer-open');
      document.getElementById('viewer-close').focus();
    }
    const filter = event.target.closest('[data-filter]');
    if (filter) location.hash = filter.dataset.filter === 'all' ? 'index' : `index/${filter.dataset.filter}`;
  });
  document.getElementById('viewer-close').addEventListener('click', () => viewer.close());
  document.getElementById('viewer-prev').addEventListener('click', () => step(-1));
  document.getElementById('viewer-next').addEventListener('click', () => step(1));
  viewer.addEventListener('close', () => {
    document.body.classList.remove('viewer-open');
    if (lastFocus && lastFocus.isConnected && lastFocus.getClientRects().length) lastFocus.focus({preventScroll:true});
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
    if (event.key === 'Home') { event.preventDefault(); viewingIndex = 0; updateViewer(); }
    if (event.key === 'End') { event.preventDefault(); viewingIndex = viewingSequence.length - 1; updateViewer(); }
  });
  viewer.addEventListener('touchstart', event => {
    const touch = event.changedTouches[0];
    touchStart = {x:touch.clientX, y:touch.clientY};
  }, {passive:true});
  viewer.addEventListener('touchend', event => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const difference = touch.clientX - touchStart.x;
    if (Math.abs(difference) > 65 && Math.abs(difference) > Math.abs(touch.clientY - touchStart.y)) step(difference > 0 ? -1 : 1);
    touchStart = null;
  }, {passive:true});
  window.addEventListener('hashchange', () => route());
  route(true);
})();
