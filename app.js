import { loadPhotos, prepareApplause, playApplause, stopApplause } from './services.js';

const intro = document.querySelector('#intro');
const welcome = document.querySelector('#welcome');
const viewer = document.querySelector('#viewer');
const finale = document.querySelector('#finale');
const giftButton = document.querySelector('#giftButton');
const openGift = document.querySelector('#openGift');
const photoStage = document.querySelector('#photoStage');
const currentPhoto = document.querySelector('#currentPhoto');
const photoCounter = document.querySelector('#photoCounter');
const photoLoading = document.querySelector('#photoLoading');
const viewerProgress = document.querySelector('#viewerProgress');
const gallery = document.querySelector('#gallery');
const replayButton = document.querySelector('#replayButton');
const retryButton = document.querySelector('#retryButton');
const toast = document.querySelector('#toast');
let photos = [];
let photoIndex = 0;
let busy = false;

function showScreen(screen) {
  [intro, welcome, viewer, finale].forEach(item => item.classList.toggle('is-active', item === screen));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function announce(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(announce.timer);
  announce.timer = window.setTimeout(() => toast.classList.remove('show'), 3000);
}

function drawProgress() {
  viewerProgress.replaceChildren(...photos.map((_, index) => {
    const pip = document.createElement('i');
    if (index <= photoIndex) pip.className = 'active';
    return pip;
  }));
}

function showPhoto(index) {
  photoIndex = index;
  const last = index === photos.length - 1;
  const hint = last ? 'Chạm để xem tất cả' : 'Chạm để tiếp tục';
  photoStage.setAttribute('aria-label', hint);
  photoStage.querySelector('.photo-tap').firstChild.textContent = hint.toUpperCase() + ' ';
  currentPhoto.style.opacity = '0';
  const next = photos[index];
  const reveal = () => {
    currentPhoto.alt = `Khoảnh khắc đáng nhớ ${index + 1}`;
    currentPhoto.style.opacity = '1';
    photoCounter.textContent = `${String(index + 1).padStart(2, '0')}  /  ${String(photos.length).padStart(2, '0')}`;
    drawProgress();
  };
  currentPhoto.onload = reveal;
  currentPhoto.onerror = () => {
    currentPhoto.onload = null;
    currentPhoto.style.opacity = '1';
    announce('Ảnh này chưa thể hiển thị. Chạm để tiếp tục nhé.');
  };
  currentPhoto.src = next;
  if (currentPhoto.complete && currentPhoto.naturalWidth) reveal();
}

function createConfetti() {
  const colors = ['#f0d28b', '#c68c4e', '#fff3d4', '#a83b45', '#e9b95d'];
  for (let i = 0; i < 72; i++) {
    const piece = document.createElement('i');
    piece.className = 'confetti';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty('--fall', `${2.5 + Math.random() * 3.4}s`);
    piece.style.setProperty('--drift', `${Math.random() * 150 - 75}px`);
    piece.style.setProperty('--rot', `${Math.random() * 360}deg`);
    piece.style.setProperty('--rot-end', `${Math.random() * 1200 - 600}deg`);
    document.body.append(piece);
    window.setTimeout(() => piece.remove(), 6200);
  }
}

function showFinale() {
  stopApplause();
  playApplause();
  createConfetti();
  gallery.replaceChildren(...photos.map((src, index) => {
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.src = src;
    image.alt = `Khoảnh khắc đáng nhớ ${index + 1}`;
    image.loading = index > 1 ? 'lazy' : 'eager';
    figure.append(image);
    return figure;
  }));
  showScreen(finale);
}

async function openTheGift() {
  if (busy || intro.classList.contains('opening')) return;
  busy = true;
  try {
    // Start audio permission/loading in the same user gesture that opens the box.
    prepareApplause();
  } catch (error) {
    console.warn('Không thể chuẩn bị âm thanh vỗ tay:', error);
  }
  intro.classList.add('opening');
  await new Promise(resolve => window.setTimeout(resolve, 760));
  showScreen(welcome);
  createConfetti();
  await new Promise(resolve => window.setTimeout(resolve, 1450));
  showScreen(viewer);
  await loadAlbum();
}

async function loadAlbum() {
  busy = true;
  retryButton.hidden = true;
  photoLoading.hidden = false;
  photoLoading.textContent = 'Đang chuẩn bị món quà…';
  try {
    const loaded = await loadPhotos();
    if (!Array.isArray(loaded) || !loaded.length) throw new Error('Album chưa có ảnh.');
    photos = loaded;
    showPhoto(0);
  } catch (error) {
    console.error('Không thể tải album:', error);
    photos = [];
    photoLoading.textContent = error.message === 'Album chưa có ảnh.' ? error.message : 'Chưa thể tải album lúc này.';
    retryButton.hidden = false;
  } finally {
    if (photos.length) photoLoading.hidden = true;
    busy = false;
  }
}

function advance() {
  if (busy || !photos.length || !viewer.classList.contains('is-active')) return;
  if (photoIndex < photos.length - 1) showPhoto(photoIndex + 1);
  else showFinale();
}

function replay() {
  stopApplause();
  photos = [];
  photoIndex = 0;
  busy = false;
  intro.classList.remove('opening');
  showScreen(intro);
  currentPhoto.removeAttribute('src');
  gallery.replaceChildren();
}

giftButton.addEventListener('click', openTheGift);
openGift?.addEventListener('click', openTheGift);
document.addEventListener('click', advance);
replayButton.addEventListener('click', replay);
retryButton.addEventListener('click', loadAlbum);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopApplause();
});

