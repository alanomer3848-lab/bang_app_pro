let appData = { settings: {}, azkar: [], qa: [], hadiths: [] };
let prayerTimes = {};
let adminPassword = "";
let tasbihCount = parseInt(localStorage.getItem('tasbihCount') || '0');
let tasbihTotal = parseInt(localStorage.getItem('tasbihTotal') || '0');

// پۆتانەکانی شارەکانی کوردستان بۆ کاتەکانی بانگ
const kurdistanCities = {
  Erbil: { lat: 36.1911, lon: 44.0092, qibla: 194 },
  Sulaymaniyah: { lat: 35.5613, lon: 45.4309, qibla: 197 },
  Duhok: { lat: 36.8669, lon: 42.9503, qibla: 191 },
  Halabja: { lat: 35.1787, lon: 45.9864, qibla: 199 },
  Kirkuk: { lat: 35.4681, lon: 44.3922, qibla: 195 },
  Ranya: { lat: 36.2572, lon: 44.8828, qibla: 196 },
  Soran: { lat: 36.6524, lon: 44.5441, qibla: 195 },
  Zakho: { lat: 37.1445, lon: 42.6872, qibla: 190 },
  Kalar: { lat: 34.6289, lon: 45.3228, qibla: 197 }
};

const prayerNamesKu = {
  Fajr: "بانگی بەیانی",
  Sunrise: "خۆرهەڵاتن",
  Dhuhr: "بانگی نیوەڕۆ",
  Asr: "بانگی عەسر",
  Maghrib: "بانگی ئێوارە",
  Isha: "بانگی خەوتنان"
};

// دەستپێکردنی بەرنامە
document.addEventListener('DOMContentLoaded', () => {
  initSettings();
  initNavigation();
  fetchLiveData();
  loadPrayerTimes();
  initTasbih();
  initAdminPanel();

  // نوێکردنەوەی کاتژمێر هەموو چرکەیەک
  setInterval(updateClockAndCountdown, 1000);
  // نوێکردنەوەی داتا لە سێرڤەرەوە هەموو ٢٠ چرکە جارێک تا خەڵک یەکسەر شتە نوێیەکان ببینن
  setInterval(fetchLiveData, 20000);
});

// ١. ڕێکخستنەکان و Dark Mode
function initSettings() {
  const darkToggle = document.getElementById('dark-mode-toggle');
  const quickThemeBtn = document.getElementById('quick-theme-btn');
  const savedTheme = localStorage.getItem('theme') || 'light';

  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    darkToggle.checked = true;
    quickThemeBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
  }

  function toggleDarkMode(isDark) {
    if (isDark) {
      document.body.classList.add('dark-mode');
      localStorage.setItem('theme', 'dark');
      darkToggle.checked = true;
      quickThemeBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    } else {
      document.body.classList.remove('dark-mode');
      localStorage.setItem('theme', 'light');
      darkToggle.checked = false;
      quickThemeBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
    }
  }

  darkToggle.addEventListener('change', (e) => toggleDarkMode(e.target.checked));
  quickThemeBtn.addEventListener('click', () => toggleDarkMode(!document.body.classList.contains('dark-mode')));

  // قەبارەی فۆنت
  const fontSelect = document.getElementById('font-size-select');
  const savedFont = localStorage.getItem('fontSize') || '16px';
  document.documentElement.style.setProperty('--font-size', savedFont);
  fontSelect.value = savedFont;

  fontSelect.addEventListener('change', (e) => {
    document.documentElement.style.setProperty('--font-size', e.target.value);
    localStorage.setItem('fontSize', e.target.value);
  });

  // تاقیکردنەوەی دەنگی بانگ
  const audio = document.getElementById('adhan-audio');
  document.getElementById('test-adhan-btn').addEventListener('click', () => {
    if (audio.paused) {
      audio.play();
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  });
}

// ٢. گۆڕینی بەشەکان (Tabs)
function initNavigation() {
  const navBtns = document.querySelectorAll('.nav-btn');
  const tabs = document.querySelectorAll('.tab-content');

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      navBtns.forEach(b => b.classList.remove('active'));
      tabs.forEach(t => t.classList.remove('active'));

      btn.classList.add('active');
      document.getElementById(btn.dataset.target).classList.add('active');
    });
  });
}

// ٣. هێنانی کاتەکانی بانگ لە Aladhan API
async function loadPrayerTimes() {
  const citySelect = document.getElementById('city-select');
  const savedCity = localStorage.getItem('selectedCity') || 'Erbil';
  citySelect.value = savedCity;

  citySelect.addEventListener('change', () => {
    localStorage.setItem('selectedCity', citySelect.value);
    fetchCityTimes(citySelect.value);
  });

  fetchCityTimes(savedCity);
}

async function fetchCityTimes(cityKey) {
  const coords = kurdistanCities[cityKey] || kurdistanCities.Erbil;
  // نوێکردنەوەی قیبلەنما
  document.getElementById('qibla-needle').style.transform = `rotate(${coords.qibla}deg)`;
  document.getElementById('qibla-degree').textContent = `گۆشەی قیبلە: ${coords.qibla}° (باشووری ڕۆژئاوا)`;

  try {
    const res = await fetch(`https://api.aladhan.com/v1/timings?latitude=${coords.lat}&longitude=${coords.lon}&method=3`);
    const json = await res.json();
    prayerTimes = json.data.timings;

    // پیشاندانی بەرواری کۆچی
    const hijri = json.data.date.hijri;
    document.getElementById('hijri-date').textContent = `${hijri.day} ${hijri.month.ar} ${hijri.year} کۆچی`;

    // پڕکردنەوەی کاتەکان
    ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].forEach(p => {
      document.getElementById(`time-${p}`).textContent = prayerTimes[p];
    });
  } catch (err) {
    console.error("هەڵە لە هێنانی کاتەکانی بانگ:", err);
  }
}

function updateClockAndCountdown() {
  const now = new Date();
  document.getElementById('live-clock').textContent = now.toLocaleTimeString('en-GB');

  if (!prayerTimes.Fajr) return;

  const order = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  let nextPrayer = null;
  let nextTimeDate = null;

  for (let p of order) {
    const [h, m] = prayerTimes[p].split(':').map(Number);
    const pDate = new Date();
    pDate.setHours(h, m, 0, 0);

    if (pDate > now) {
      nextPrayer = p;
      nextTimeDate = pDate;
      break;
    }
  }

  // ئەگەر هەموو نوێژەکانی ئەمڕۆ تەواو بوون، هی بەیانی سبەینێ هەژمار بکە
  if (!nextPrayer) {
    nextPrayer = 'Fajr';
    const [h, m] = prayerTimes.Fajr.split(':').map(Number);
    nextTimeDate = new Date();
    nextTimeDate.setDate(nextTimeDate.getDate() + 1);
    nextTimeDate.setHours(h, m, 0, 0);
  }

  document.getElementById('next-prayer-name').textContent = prayerNamesKu[nextPrayer];

  // دیاریکردنی بانگی داهاتوو لە لیستەکەدا
  document.querySelectorAll('.prayer-item').forEach(el => {
    el.classList.toggle('active-prayer', el.dataset.prayer === nextPrayer);
  });

  const diff = nextTimeDate - now;
  const hrs = String(Math.floor(diff / 3600000)).padStart(2, '0');
  const mins = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
  const secs = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
  document.getElementById('countdown-timer').textContent = `${hrs}:${mins}:${secs}`;

  // لێدانی بانگ لە کاتی خۆیدا
  if (hrs === '00' && mins === '00' && secs === '00') {
    if (document.getElementById('adhan-sound-toggle').checked) {
      document.getElementById('adhan-audio').play();
    }
  }
}

// ٤. هێنانی زیکر و پرسیار و فەرموودە لە سێرڤەرەوە (Live Sync)
async function fetchLiveData() {
  try {
    const res = await fetch('/api/data');
    appData = await res.json();

    if (appData.settings && appData.settings.announcement) {
      document.getElementById('announcement-text').textContent = appData.settings.announcement;
    }

    if (appData.hadiths && appData.hadiths.length > 0) {
      document.getElementById('hadith-text').textContent = appData.hadiths[0].text;
      document.getElementById('hadith-source').textContent = appData.hadiths[0].source;
    }

    renderAzkar('all');
    renderQA();
    renderAdminManageList();
  } catch (err) {
    console.error("Error fetching live data:", err);
  }
}

function renderAzkar(category) {
  const container = document.getElementById('azkar-container');
  container.innerHTML = '';

  const filtered = category === 'all'
    ? appData.azkar
    : appData.azkar.filter(z => z.category === category);

  filtered.forEach(z => {
    const card = document.createElement('div');
    card.className = 'zikr-card';
    card.innerHTML = `
      <div class="zikr-top">
        <strong>${z.title}</strong>
        <span class="badge">${z.category}</span>
      </div>
      <p class="arabic-text">${z.arabic}</p>
      <p>${z.kurdish}</p>
      ${z.reward ? `<div class="zikr-reward"><i class="fa-solid fa-star"></i> ${z.reward}</div>` : ''}
      <button class="zikr-counter-btn" data-rem="${z.count}">ماوە: ${z.count} جار</button>
    `;

    const btn = card.querySelector('.zikr-counter-btn');
    btn.addEventListener('click', () => {
      let rem = parseInt(btn.dataset.rem);
      if (rem > 1) {
        rem--;
        btn.dataset.rem = rem;
        btn.textContent = `ماوە: ${rem} جار`;
      } else {
        btn.dataset.rem = 0;
        btn.textContent = 'تەواو بوو ✓';
        btn.classList.add('done');
      }
    });

    container.appendChild(card);
  });

  // فلتەرەکان
  document.querySelectorAll('#azkar-filters .pill').forEach(pill => {
    pill.onclick = () => {
      document.querySelectorAll('#azkar-filters .pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      renderAzkar(pill.dataset.cat);
    };
  });
}

function renderQA(searchQuery = '') {
  const container = document.getElementById('qa-container');
  container.innerHTML = '';

  const filtered = appData.qa.filter(item =>
    item.question.includes(searchQuery) || item.answer.includes(searchQuery)
  );

  filtered.forEach(item => {
    const div = document.createElement('div');
    div.className = 'qa-item';
    div.innerHTML = `
      <div class="qa-question">
        <span><span class="badge" style="margin-left:8px;">${item.category}</span> ${item.question}</span>
        <i class="fa-solid fa-chevron-down"></i>
      </div>
      <div class="qa-answer">${item.answer}</div>
    `;
    div.querySelector('.qa-question').addEventListener('click', () => {
      div.classList.toggle('open');
    });
    container.appendChild(div);
  });
}

document.getElementById('qa-search').addEventListener('input', (e) => {
  renderQA(e.target.value.trim());
});

// ٥. تەسبیحات
function initTasbih() {
  const countEl = document.getElementById('tasbih-count');
  const totalEl = document.getElementById('tasbih-total');
  countEl.textContent = tasbihCount;
  totalEl.textContent = tasbihTotal;

  document.getElementById('tasbih-btn').addEventListener('click', () => {
    tasbihCount++;
    tasbihTotal++;
    countEl.textContent = tasbihCount;
    totalEl.textContent = tasbihTotal;
    localStorage.setItem('tasbihCount', tasbihCount);
    localStorage.setItem('tasbihTotal', tasbihTotal);
    if (navigator.vibrate) navigator.vibrate(30);
  });

  document.getElementById('tasbih-reset').addEventListener('click', () => {
    tasbihCount = 0;
    countEl.textContent = 0;
    localStorage.setItem('tasbihCount', 0);
  });
}

// ٦. پانێڵی بەڕێوەبەر (Admin Panel)
function initAdminPanel() {
  const modal = document.getElementById('admin-modal');
  const openBtns = [document.getElementById('admin-open-btn'), document.getElementById('settings-admin-btn')];
  const closeBtn = document.getElementById('close-admin-btn');

  openBtns.forEach(b => b.addEventListener('click', () => modal.style.display = 'block'));
  closeBtn.addEventListener('click', () => modal.style.display = 'none');

  // چوونەژوورەوە
  document.getElementById('admin-login-submit').addEventListener('click', async () => {
    const pass = document.getElementById('admin-pass-input').value;
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pass })
    });
    if (res.ok) {
      adminPassword = pass;
      document.getElementById('admin-login-box').style.display = 'none';
      document.getElementById('admin-dashboard').style.display = 'block';
    } else {
      document.getElementById('admin-error').textContent = "وشەی نهێنی هەڵەیە!";
    }
  });

  // گۆڕینی تابەکانی ئەدمین
  document.querySelectorAll('.a-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.a-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.admin-form').forEach(f => f.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`form-${tab.dataset.atab}`).classList.add('active');
    });
  });

  // زیادکردنی زیکر
  document.getElementById('form-add-zikr').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      password: adminPassword,
      category: document.getElementById('z-cat').value,
      title: document.getElementById('z-title').value,
      arabic: document.getElementById('z-arabic').value,
      kurdish: document.getElementById('z-kurdish').value,
      count: document.getElementById('z-count').value,
      reward: document.getElementById('z-reward').value
    };
    const res = await fetch('/api/admin/azkar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (res.ok) {
      alert("زیکرەکە بە سەرکەوتوویی زیادکرا و لای هەموو خەڵک دەرکەوت!");
      e.target.reset();
      fetchLiveData();
    }
  });

  // زیادکردنی پرسیار و وەڵام
  document.getElementById('form-add-qa').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      password: adminPassword,
      category: document.getElementById('qa-cat').value,
      question: document.getElementById('qa-q').value,
      answer: document.getElementById('qa-a').value
    };
    const res = await fetch('/api/admin/qa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (res.ok) {
      alert("پرسیار و وەڵامەکە بە سەرکەوتوویی بڵاوکرایەوە!");
      e.target.reset();
      fetchLiveData();
    }
  });

  // زیادکردنی فەرموودە و ئاگاداری
  document.getElementById('save-banner-btn').addEventListener('click', async () => {
    const announcement = document.getElementById('news-banner').value;
    const res = await fetch('/api/admin/announcement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: adminPassword, announcement })
    });
    if (res.ok) {
      alert("ئاگادارییەکە نوێکرایەوە!");
      fetchLiveData();
    }
  });

  document.getElementById('form-add-news').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      password: adminPassword,
      text: document.getElementById('h-text').value,
      source: document.getElementById('h-source').value
    };
    const res = await fetch('/api/admin/hadith', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (res.ok) {
      alert("فەرموودەکە بڵاوکرایەوە!");
      e.target.reset();
      fetchLiveData();
    }
  });
}

function renderAdminManageList() {
  const zList = document.getElementById('admin-azkar-list');
  const qList = document.getElementById('admin-qa-list');
  if (!zList || !qList) return;

  zList.innerHTML = appData.azkar.map(z => `
    <div class="manage-row">
      <span>${z.title}</span>
      <button class="del-btn" onclick="deleteItem('azkar', ${z.id})">سڕینەوە</button>
    </div>
  `).join('');

  qList.innerHTML = appData.qa.map(q => `
    <div class="manage-row">
      <span>${q.question.substring(0, 40)}...</span>
      <button class="del-btn" onclick="deleteItem('qa', ${q.id})">سڕینەوە</button>
    </div>
  `).join('');
}

async function deleteItem(type, id) {
  if (!confirm("دڵنیایت لە سڕینەوەی ئەم بڕگەیە؟")) return;
  const res = await fetch(`/api/admin/${type}/${id}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: adminPassword })
  });
  if (res.ok) {
    fetchLiveData();
  }
}
