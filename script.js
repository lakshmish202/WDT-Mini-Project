/* script.js
  Carousel layout, XML loader, watchlist/favourites, hover preview autoplay (muted),
  localStorage persistence.
*/
const xmlPath = 'movies.xml';
let movies = [];
let featured = null;

// DOM
const contentArea = document.getElementById('contentArea');
const languageFilter = document.getElementById('languageFilter');
const genreFilter = document.getElementById('genreFilter');
const searchInput = document.getElementById('search');
const sortSelect = document.getElementById('sortSelect');
const heroImage = document.getElementById('heroImage');
const heroTitle = document.getElementById('heroTitle');
const heroSynopsis = document.getElementById('heroSynopsis');
const playHeroBtn = document.getElementById('playHero');
const detailsHeroBtn = document.getElementById('detailsHero');

const loginBtn = document.getElementById('loginBtn');
const loginModal = document.getElementById('loginModal');
const closeLogin = document.getElementById('closeLogin');
const loginForm = document.getElementById('loginForm');

const detailModal = document.getElementById('detailModal');
const closeDetail = document.getElementById('closeDetail');
const closeDetail2 = document.getElementById('closeDetail2');
const detailPoster = document.getElementById('detailPoster');
const detailTitle = document.getElementById('detailTitle');
const detailMeta = document.getElementById('detailMeta');
const detailSynopsis = document.getElementById('detailSynopsis');
const detailCast = document.getElementById('detailCast');
const playTrailerBtn = document.getElementById('playTrailer');
const trailerContainer = document.getElementById('trailerContainer');
const trailerIframe = document.getElementById('trailerIframe');

const themeToggle = document.getElementById('themeToggle');
const toast = document.getElementById('toast');
const tabs = document.querySelectorAll('.tab');
const listTabBtn = document.getElementById('listTabBtn');

let watchlist = JSON.parse(localStorage.getItem('watchlist_v1') || '[]');
let favourites = JSON.parse(localStorage.getItem('favs_v1') || '[]');

document.addEventListener('DOMContentLoaded', () => {
  loadXML();
  hookEvents();
});

function hookEvents(){
  loginBtn.addEventListener('click', ()=> openModal(loginModal));
  closeLogin.addEventListener('click', ()=> closeModal(loginModal));
  loginForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    closeModal(loginModal);
    toastMsg('Signed in (demo)');
    loginForm.reset();
  });

  closeDetail.addEventListener('click', ()=> closeModal(detailModal));
  closeDetail2.addEventListener('click', ()=> closeModal(detailModal));
  playTrailerBtn.addEventListener('click', playTrailerInDetail);

  themeToggle.addEventListener('click', toggleTheme);
  searchInput.addEventListener('input', buildCarousels);
  languageFilter.addEventListener('change', buildCarousels);
  genreFilter.addEventListener('change', buildCarousels);
  sortSelect.addEventListener('change', buildCarousels);

  tabs.forEach(t=>{
    t.addEventListener('click', ()=> {
      tabs.forEach(x=>x.classList.remove('active'));
      t.classList.add('active');
      buildCarousels();
    });
  });
  listTabBtn.addEventListener('click', ()=> {
    document.querySelector('.tab[data-tab="watchlist"]').click();
  });
}

function toastMsg(txt, timeout=2000){
  toast.textContent = txt;
  toast.style.display = 'block';
  setTimeout(()=> toast.style.display = 'none', timeout);
}

function toggleTheme(){
  const body = document.body;
  if (body.dataset.theme === 'light'){
    body.removeAttribute('data-theme');
    themeToggle.textContent = '🌙';
  } else {
    body.dataset.theme = 'light';
    themeToggle.textContent = '☀️';
  }
}

// modal helpers
function openModal(el){ el.setAttribute('aria-hidden','false'); }
function closeModal(el){ el.setAttribute('aria-hidden','true'); trailerIframe.src=''; trailerContainer.hidden=true; }

// load XML
async function loadXML(){
  try {
    const res = await fetch(xmlPath);
    if (!res.ok) throw new Error('Failed to load XML. Run through a local server.');
    const text = await res.text();
    const parser = new DOMParser();
    const xml = parser.parseFromString(text, 'application/xml');
    const movieNodes = Array.from(xml.querySelectorAll('movie'));
    movies = movieNodes.map(node => ({
      id: node.getAttribute('id'),
      title: getText(node,'title'),
      year: parseInt(getText(node,'year')) || 0,
      language: getText(node,'language'),
      genres: getText(node,'genres').split(',').map(s=>s.trim()),
      rating: parseFloat(getText(node,'rating')) || 0,
      poster: getText(node,'poster'),
      trailerId: getText(node,'trailerId'),
      synopsis: getText(node,'synopsis'),
      cast: getText(node,'cast')
    }));

    populateFilters();
    // choose featured
    featured = movies[Math.floor(Math.random()*movies.length)];
    setHero(featured);
    buildCarousels();
  } catch (err){
    console.error(err);
    alert('Error loading movies.xml. Make sure you run this via a local web server (Live Server) and that movies.xml is in the same folder.');
  }
}

function getText(node, tag){
  const t = node.querySelector(tag);
  return t ? t.textContent.trim() : '';
}

function populateFilters(){
  const languages = new Set();
  const genres = new Set();
  movies.forEach(m=>{
    languages.add(m.language);
    m.genres.forEach(g=>genres.add(g));
  });
  languageFilter.innerHTML = '<option value="All">All Languages</option>';
  Array.from(languages).sort().forEach(l=>{
    const opt = document.createElement('option');
    opt.value = l; opt.textContent = l;
    languageFilter.appendChild(opt);
  });
  genreFilter.innerHTML = '<option value="All">All Genres</option>';
  Array.from(genres).sort().forEach(g=>{
    const opt = document.createElement('option');
    opt.value = g; opt.textContent = g;
    genreFilter.appendChild(opt);
  });
}

// build carousels grouped by rows (Featured, Top Rated, by Language)
function buildCarousels(){
  const activeTab = document.querySelector('.tab.active').dataset.tab;
  let list = movies.slice();

  // apply search/language/genre/sort filters if in browse tab
  if (activeTab === 'browse'){
    const s = (searchInput.value||'').trim().toLowerCase();
    if (languageFilter.value !== 'All') list = list.filter(m=>m.language === languageFilter.value);
    if (genreFilter.value !== 'All') list = list.filter(m=>m.genres.map(g=>g.toLowerCase()).includes(genreFilter.value.toLowerCase()));
    if (s) list = list.filter(m=> m.title.toLowerCase().includes(s) || m.cast.toLowerCase().includes(s) || m.genres.join(' ').toLowerCase().includes(s) || m.synopsis.toLowerCase().includes(s));
    // sort
    const sort = sortSelect.value;
    if (sort === 'ratingDesc') list.sort((a,b)=>b.rating - a.rating);
    else if (sort === 'ratingAsc') list.sort((a,b)=>a.rating - b.rating);
    else if (sort === 'yearDesc') list.sort((a,b)=>b.year - a.year);
    else if (sort === 'yearAsc') list.sort((a,b)=>a.year - b.year);
    else if (sort === 'titleAsc') list.sort((a,b)=>a.title.localeCompare(b.title));
    else if (sort === 'titleDesc') list.sort((a,b)=>b.title.localeCompare(a.title));
  } else if (activeTab === 'watchlist'){
    list = movies.filter(m=> watchlist.includes(m.id));
  } else if (activeTab === 'favourites'){
    list = movies.filter(m=> favourites.includes(m.id));
  }

  // create sections
  contentArea.innerHTML = '';
  // Featured
  const featuredRow = createCarousel('Featured', [featured, ...list.filter(m=>m.id !== featured.id).slice(0,11)]);
  contentArea.appendChild(featuredRow);

  // Top Rated
  const topRated = list.slice().sort((a,b)=>b.rating - a.rating).slice(0,12);
  contentArea.appendChild(createCarousel('Top Rated', topRated));

  // By languages (limit to main languages present)
  const langs = Array.from(new Set(movies.map(m=>m.language))).slice(0,5);
  langs.forEach(lang=>{
    const items = list.filter(m=>m.language === lang).slice(0,12);
    if (items.length) contentArea.appendChild(createCarousel(lang + ' Movies', items));
  });
}

// create a single carousel DOM node
function createCarousel(title, items){
  const section = document.createElement('section');
  section.className = 'carousel-section';
  const header = document.createElement('div');
  header.className = 'carousel-header';
  header.innerHTML = `<div class="carousel-title">${title}</div><div class="carousel-meta">${items.length} titles</div>`;
  section.appendChild(header);

  const carousel = document.createElement('div');
  carousel.className = 'carousel';
  const track = document.createElement('div');
  track.className = 'carousel-track';
  carousel.appendChild(track);

  items.forEach(m=>{
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.innerHTML = `
      <div class="badge">${m.language}</div>
      <div class="card-icons">
        <div class="icon-btn" data-action="fav" title="Favourite">❤</div>
        <div class="icon-btn" data-action="watch" title="Add to Watchlist">＋</div>
      </div>
      <img class="movie-poster" src="${m.poster}" alt="${m.title}" loading="lazy"/>
      <div class="movie-title">${m.title}</div>
      <div class="movie-meta">${m.genres.join(', ')} · ${m.year} · ⭐ ${m.rating}</div>
    `;
    // events
    card.querySelector('.movie-poster').addEventListener('mouseenter', (e)=> startPreview(e, m));
    card.addEventListener('mouseleave', stopPreview);
    card.addEventListener('click', (e)=> {
      // if clicked on icon handle separately
      const act = e.target.closest('[data-action]');
      if (act) return;
      openDetail(m, false);
    });
    // icons
    card.querySelector('[data-action="fav"]').addEventListener('click', (ev)=>{
      ev.stopPropagation();
      toggleFav(m.id);
      buildCarousels();
    });
    card.querySelector('[data-action="watch"]').addEventListener('click', (ev)=>{
      ev.stopPropagation();
      toggleWatchlist(m.id);
      buildCarousels();
    });

    track.appendChild(card);
  });

  // controls
  const left = document.createElement('div');
  left.className = 'carousel-button left'; left.textContent = '◀';
  const right = document.createElement('div');
  right.className = 'carousel-button right'; right.textContent = '▶';
  section.appendChild(left);
  section.appendChild(right);
  section.appendChild(carousel);

  // attach track after buttons
  carousel.appendChild(track);

  // scrolling logic
  let pos = 0;
  const cardWidth = 182; // approx including gap
  left.addEventListener('click', ()=> {
    pos = Math.max(pos - cardWidth*4, 0);
    track.style.transform = `translateX(-${pos}px)`;
  });
  right.addEventListener('click', ()=> {
    pos = Math.min(pos + cardWidth*4, Math.max(0, track.scrollWidth - carousel.clientWidth));
    track.style.transform = `translateX(-${pos}px)`;
  });

  return section;
}

// preview handling: create iframe overlay near poster and autoplay muted
let previewTimeout = null;
function startPreview(event, movie){
  stopPreview();
  const img = event.target;
  // create overlay iframe
  const rect = img.getBoundingClientRect();
  const iframe = document.createElement('iframe');
  iframe.style.position='absolute';
  iframe.style.left = rect.left + 'px';
  iframe.style.top = rect.top + 'px';
  iframe.style.width = rect.width + 'px';
  iframe.style.height = rect.height + 'px';
  iframe.style.zIndex = 9999;
  iframe.style.borderRadius = '8px';
  iframe.src = movie.trailerId ? `https://www.youtube.com/embed/${movie.trailerId}?autoplay=1&mute=1&controls=0&rel=0` : '';
  iframe.allow = 'autoplay; encrypted-media';
  iframe.className = 'preview-iframe';
  document.body.appendChild(iframe);
  previewTimeout = setTimeout(()=> {
    // remove after 4500ms
    iframe.remove();
  }, 4500);
}

function stopPreview(){
  clearTimeout(previewTimeout);
  document.querySelectorAll('.preview-iframe').forEach(e=>e.remove());
}

function toggleWatchlist(id){
  if (watchlist.includes(id)){
    watchlist = watchlist.filter(x=>x!==id);
    toastMsg('Removed from Watchlist');
  } else {
    watchlist.push(id);
    toastMsg('Added to Watchlist');
  }
  localStorage.setItem('watchlist_v1', JSON.stringify(watchlist));
}

function toggleFav(id){
  if (favourites.includes(id)){
    favourites = favourites.filter(x=>x!==id);
    toastMsg('Removed from Favourites');
  } else {
    favourites.push(id);
    toastMsg('Added to Favourites');
  }
  localStorage.setItem('favs_v1', JSON.stringify(favourites));
}

// set hero
function setHero(m){
  if (!m) return;
  featured = m;
  heroTitle.textContent = `${m.title} (${m.year})`;
  heroSynopsis.textContent = m.synopsis;
  heroImage.style.backgroundImage = `linear-gradient(180deg, rgba(0,0,0,0.3), rgba(0,0,0,0.6)), url('${m.poster}')`;
}

function openDetail(m, autoplay=false){
  detailPoster.src = m.poster;
  detailTitle.textContent = m.title;
  detailMeta.textContent = `${m.genres.join(', ')} · ${m.year} · ${m.language} · ⭐ ${m.rating}`;
  detailSynopsis.textContent = m.synopsis;
  detailCast.textContent = m.cast;
  playTrailerBtn.dataset.trailer = m.trailerId || '';
  openModal(detailModal);
  if (autoplay && m.trailerId) playTrailerInDetail();
}

function playTrailerInDetail(){
  const id = playTrailerBtn.dataset.trailer;
  if (!id) return toastMsg('Trailer not available');
  trailerIframe.src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`;
  trailerContainer.hidden = false;
}

// close modal on backdrop click
detailModal.addEventListener('click', (e)=>{
  if (e.target === detailModal) closeModal(detailModal);
});
loginModal.addEventListener('click', (e)=>{
  if (e.target === loginModal) closeModal(loginModal);
});
