// ===== الإعدادات (غيّرها بسهولة من هنا) =====
const BIRTH_MONTH = 1;   // شهر عيد الميلاد
const BIRTH_DAY = 25;    // يوم عيد الميلاد
const TIMEZONE = 'Africa/Cairo';

const SECRET_MESSAGE = 'اكتبي هنا رسالتك الشخصية لأسماء. غيّري الكلام ده بكلامك إنتِ.';

const QUIZ = [
  { q: 'إيه اللون المفضل ليكي؟', options: ['وردي', 'بنفسجي', 'أزرق', 'أصفر'], answer: 0 },
  { q: 'إيه أكتر مشروب بتحبيه؟', options: ['شاي', 'قهوة', 'عصير', 'نسكافيه'], answer: 1 },
  { q: 'بتفضلي الصيف ولا الشتا؟', options: ['الصيف', 'الشتا'], answer: 0 }
];

const SONGS = [
  { title: 'أغنية 1', src: 'assets/song1.mp3' },
  { title: 'أغنية 2', src: 'assets/song2.mp3' }
];

// ===== أدوات الوقت بتوقيت القاهرة =====
function cairoParts(date) {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  });
  const o = {};
  f.formatToParts(date).forEach(p => { o[p.type] = p.value; });
  if (o.hour === '24') o.hour = '00';
  return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, mi: +o.minute, s: +o.second };
}

// بداية يوم معين بتوقيت القاهرة كـ timestamp
function cairoMidnight(y, m, d) {
  let guess = Date.UTC(y, m - 1, d, 0, 0, 0);
  for (let i = 0; i < 3; i++) {
    const p = cairoParts(new Date(guess));
    const shown = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s);
    guess -= shown - Date.UTC(y, m - 1, d, 0, 0, 0);
  }
  return guess;
}

// الحالة: قبل / يوم الاحتفال / بعد، وبترجع الهدف الجاي
function birthdayState() {
  const now = Date.now();
  const p = cairoParts(new Date(now));
  const start = cairoMidnight(p.y, BIRTH_MONTH, BIRTH_DAY);
  const end = cairoMidnight(p.y, BIRTH_MONTH, BIRTH_DAY + 1);
  if (now >= start && now < end) return { mode: 'party', start, end };
  const nextStart = now < start ? start : cairoMidnight(p.y + 1, BIRTH_MONTH, BIRTH_DAY);
  return { mode: 'count', target: nextStart, start: nextStart };
}

// ===== شاشة الهدية والكونفيتي =====
const giftScreen = document.getElementById('gift-screen');
const giftBox = document.getElementById('gift-box');
const site = document.getElementById('site');
const canvas = document.getElementById('confetti');
const ctx = canvas.getContext('2d');
let pieces = [];
let confettiRunning = false;
const COLORS = ['#ff6fa5', '#ffb38a', '#ffd93d', '#6ec6ff', '#b48cff', '#7fe3c1'];

function resizeCanvas() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resizeCanvas);
resizeCanvas();

function burst(n) {
  for (let i = 0; i < n; i++) {
    pieces.push({
      x: Math.random() * canvas.width, y: -20 - Math.random() * canvas.height * 0.5,
      w: 6 + Math.random() * 8, h: 8 + Math.random() * 10,
      vx: -2 + Math.random() * 4, vy: 2 + Math.random() * 4,
      rot: Math.random() * 6, vr: -0.2 + Math.random() * 0.4,
      color: COLORS[Math.floor(Math.random() * COLORS.length)]
    });
  }
  if (!confettiRunning) { confettiRunning = true; animateConfetti(); }
}

function animateConfetti() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  pieces.forEach(p => {
    p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  });
  pieces = pieces.filter(p => p.y < canvas.height + 30);
  if (pieces.length) requestAnimationFrame(animateConfetti);
  else { confettiRunning = false; ctx.clearRect(0, 0, canvas.width, canvas.height); }
}

giftScreen.addEventListener('click', () => {
  giftBox.classList.add('open');
  burst(220);
  setTimeout(() => {
    giftScreen.classList.add('leaving');
    site.classList.remove('hidden');
  }, 900);
  setTimeout(() => giftScreen.remove(), 1800);
  startMusicIfAny();
}, { once: true });

// ===== العداد بالحالات التلاتة =====
const el = id => document.getElementById(id);
let partyConfettiDone = false;

function tick() {
  const st = birthdayState();
  if (st.mode === 'party') {
    el('count-box').classList.add('hidden');
    el('count-title').classList.add('hidden');
    el('party-box').classList.remove('hidden');
    if (!partyConfettiDone) { partyConfettiDone = true; burst(160); setInterval(() => burst(25), 4000); }
  } else {
    el('count-box').classList.remove('hidden');
    el('count-title').classList.remove('hidden');
    el('party-box').classList.add('hidden');
    const s = Math.max(0, Math.floor((st.target - Date.now()) / 1000));
    el('days').textContent = Math.floor(s / 86400);
    el('hours').textContent = Math.floor(s % 86400 / 3600);
    el('minutes').textContent = Math.floor(s % 3600 / 60);
    el('seconds').textContent = s % 60;
  }
  updateSecret();
}

// ===== الرسالة المخفية =====
function updateSecret() {
  const st = birthdayState();
  const unlocked = st.mode === 'party';
  el('secret-locked').classList.toggle('hidden', unlocked);
  el('secret-open').classList.toggle('hidden', !unlocked);
  if (unlocked) {
    el('secret-text').textContent = SECRET_MESSAGE;
  } else {
    const s = Math.max(0, Math.floor((st.target - Date.now()) / 1000));
    el('secret-timer').textContent = 'باقي ' + Math.floor(s / 86400) + ' يوم و ' + Math.floor(s % 86400 / 3600) + ' ساعة';
  }
}

// ===== الذكريات (سوبابيس) =====
let db = null;
if (window.supabase && typeof SUPABASE_URL !== 'undefined' && SUPABASE_URL.startsWith('http')) {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

const photoInput = el('photo-input');
const preview = el('preview');
const statusEl = el('form-status');
let chosenFile = null;

photoInput.addEventListener('change', () => {
  chosenFile = photoInput.files[0] || null;
  if (chosenFile) {
    preview.src = URL.createObjectURL(chosenFile);
    preview.classList.remove('hidden');
  }
});

async function loadMemories() {
  const gallery = el('gallery');
  if (!db) { gallery.innerHTML = '<p>الذكريات لسه مش متوصلة بقاعدة البيانات.</p>'; return; }
  const { data, error } = await db.from('memories').select('*').order('created_at', { ascending: false });
  if (error) { gallery.innerHTML = '<p>حصلت مشكلة في تحميل الذكريات.</p>'; console.error(error); return; }
  gallery.innerHTML = '';
  data.forEach(m => {
    const card = document.createElement('div');
    card.className = 'card';
    const img = document.createElement('img');
    img.src = m.image_url; img.alt = 'ذكرى'; img.loading = 'lazy';
    img.addEventListener('click', () => openLightbox(m.image_url));
    const p = document.createElement('p');
    p.textContent = m.caption || '';
    const small = document.createElement('small');
    small.textContent = new Date(m.created_at).toLocaleDateString('ar-EG');
    card.append(img, p, small);
    gallery.appendChild(card);
    requestAnimationFrame(() => card.classList.add('show'));
  });
}

function openLightbox(url) {
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.innerHTML = '<img src="' + url + '" alt="">';
  box.addEventListener('click', () => box.remove());
  document.body.appendChild(box);
}

el('memory-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!db) { statusEl.textContent = 'قاعدة البيانات مش متوصلة. راجعي ملف config.js'; return; }
  const caption = el('caption-input').value.trim();
  if (!chosenFile) { statusEl.textContent = 'اختاري صورة الأول 📷'; return; }
  if (chosenFile.size > 8 * 1024 * 1024) { statusEl.textContent = 'الصورة كبيرة قوي، اختاري أقل من 8 ميجا'; return; }
  const btn = el('save-btn');
  btn.disabled = true; statusEl.textContent = 'جاري الحفظ...';
  const ext = (chosenFile.name.split('.').pop() || 'jpg').toLowerCase();
  const path = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
  const up = await db.storage.from('photos').upload(path, chosenFile, { contentType: chosenFile.type });
  if (up.error) { statusEl.textContent = 'فشل رفع الصورة: ' + up.error.message; btn.disabled = false; return; }
  const url = db.storage.from('photos').getPublicUrl(path).data.publicUrl;
  const ins = await db.from('memories').insert({ image_url: url, caption: caption });
  if (ins.error) { statusEl.textContent = 'فشل حفظ الرسالة: ' + ins.error.message; btn.disabled = false; return; }
  statusEl.textContent = 'اتحفظت ✅';
  el('caption-input').value = ''; photoInput.value = ''; chosenFile = null; preview.classList.add('hidden');
  btn.disabled = false;
  burst(80);
  loadMemories();
});

// ===== الكويز =====
let qi = 0, score = 0;
function renderQuiz() {
  const box = el('quiz-box');
  if (qi >= QUIZ.length) {
    const msg = score === QUIZ.length ? 'برافو! عارفة نفسك كويس 🎉' : score > 0 ? 'كويس قوي 💛' : 'جربي تاني 😄';
    box.innerHTML = '<p class="quiz-result">نتيجتك ' + score + ' من ' + QUIZ.length + '<br>' + msg + '</p><button id="retry">جربي تاني</button>';
    el('retry').onclick = () => { qi = 0; score = 0; renderQuiz(); };
    if (score === QUIZ.length) burst(120);
    return;
  }
  const q = QUIZ[qi];
  box.innerHTML = '<p class="quiz-q">' + q.q + '</p><div class="quiz-options"></div>';
  const opts = box.querySelector('.quiz-options');
  q.options.forEach((text, i) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = () => {
      opts.querySelectorAll('button').forEach(x => x.disabled = true);
      if (i === q.answer) { b.classList.add('right'); score++; } else { b.classList.add('wrong'); opts.children[q.answer].classList.add('right'); }
      setTimeout(() => { qi++; renderQuiz(); }, 1100);
    };
    opts.appendChild(b);
  });
}

// ===== مشغل الأغاني =====
const audio = el('audio');
let si = 0;
function loadSong(i) {
  si = (i + SONGS.length) % SONGS.length;
  audio.src = SONGS[si].src;
  el('song-title').textContent = SONGS[si].title;
}
function startMusicIfAny() { /* الصوت بيبدأ بس لما تدوسي تشغيل */ }
el('play-btn').onclick = () => {
  if (!audio.src) loadSong(0);
  if (audio.paused) { audio.play(); el('play-btn').textContent = '⏸'; } else { audio.pause(); el('play-btn').textContent = '▶'; }
};
el('next-btn').onclick = () => { loadSong(si + 1); audio.play(); el('play-btn').textContent = '⏸'; };
el('prev-btn').onclick = () => { loadSong(si - 1); audio.play(); el('play-btn').textContent = '⏸'; };
audio.addEventListener('ended', () => { loadSong(si + 1); audio.play(); });
audio.addEventListener('timeupdate', () => {
  if (audio.duration) el('progress-bar').style.width = (audio.currentTime / audio.duration * 100) + '%';
});

// ===== تشغيل كل حاجة =====
tick();
setInterval(tick, 1000);
loadMemories();
renderQuiz();
