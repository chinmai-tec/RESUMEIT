/* RESUMEIT — Shared jQuery + JavaScript Engine */
const KEYS = {
  SESSION: 'resumeit_session',
  ACCOUNTS: 'resumeit_saved_accounts', // Device-only saved login credentials
  USERS_DB: 'resumeit_users_data',     // Per-email Resume + Bio-Data storage
  HISTORY: 'resumeit_history'          // Persistent website history across sessions
};

// Default No-Pic Facebook-Style SVG Avatar (works 100% offline)
const DEFAULT_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <rect width="200" height="200" fill="#dce5e1"/>
    <circle cx="100" cy="76" r="36" fill="#94a8a0"/>
    <path d="M36 184c0-38 28-62 64-62s64 24 64 62z" fill="#94a8a0"/>
  </svg>`);

function getJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function setJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; }
  catch { return false; } // storage full or blocked
}

// Shrink a photo so it fits in browser storage
function resizeImage(file, done) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, 400 / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    done(canvas.toDataURL('image/jpeg', 0.8));
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    showCheckmarkToast('Could not read that image. Use JPG or PNG.');
  };
  img.src = url;
}

function getSession() { return getJSON(KEYS.SESSION, null); }

function getEmptyProfile(name = '', email = '') {
  return {
    name,
    email,
    title: 'Software Developer',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    photo: '',
    linkedin: 'linkedin.com/in/yourname',
    github: 'github.com/yourname',
    summary: 'Detail-oriented professional passionate about building practical, user-friendly software solutions and collaborating in agile teams.',
    skills: 'HTML5, CSS3, JavaScript, jQuery, Python, SQL, Git',
    education: 'B.Tech in Computer Science & Engineering | 2023 - 2027 | CGPA: 8.8',
    experience: 'Software Development Intern — TechNova Labs (2026): Built responsive web interfaces and REST APIs.',
    projects: 'RESUMEIT Web App — Built a multi-page Resume & Bio-Data generator with live editing and local persistence.',
    certifications: 'Full-Stack Web Development, SQL & Database Design',
    // Bio-Data specific fields
    dob: '2006-05-14',
    gender: 'Male',
    fatherName: '',
    motherName: '',
    maritalStatus: 'Single',
    nationality: 'Indian',
    languages: 'English, Kannada, Hindi',
    address: 'Bengaluru, Karnataka, India',
    hobbies: 'Coding, Motorcycling, Fitness, Reading',
    strengths: 'Leadership, Teamwork, Problem Solving',
    declaration: 'I hereby declare that all the information furnished above is true to the best of my knowledge and belief.',
    resumeTemplate: 'ats',
    bioLayout: 'formal',
    profileCompleted: false
  };
}

function getCurrentUserData() {
  const session = getSession();
  if (!session) return null;
  const db = getJSON(KEYS.USERS_DB, {});
  if (!db[session.email]) {
    db[session.email] = getEmptyProfile(session.name, session.email);
    setJSON(KEYS.USERS_DB, db);
  }
  return db[session.email];
}

function saveCurrentUserData(updated) {
  const session = getSession();
  if (!session) return;
  const db = getJSON(KEYS.USERS_DB, {});
  db[session.email] = { ...getEmptyProfile(session.name, session.email), ...updated };
  return setJSON(KEYS.USERS_DB, db);
}

// Persistent Website History (survives logout & browser restart)
function addHistory(action) {
  const history = getJSON(KEYS.HISTORY, []);
  const session = getSession();
  history.unshift({
    action,
    user: session ? session.name : 'Guest',
    time: new Date().toLocaleString()
  });
  setJSON(KEYS.HISTORY, history.slice(0, 30));
}

// Animated Green Checkmark Draw Toast
function showCheckmarkToast(message = 'Completed!') {
  let $toast = $('#checkToast');
  if (!$toast.length) {
    $('body').append(`
      <div id="checkToast" class="check-toast">
        <svg class="check-svg" viewBox="0 0 52 52">
          <circle class="check-circle" cx="26" cy="26" r="24"/>
          <path class="check-mark" d="M14 27l7 7 16-16"/>
        </svg>
        <span id="checkToastMsg"></span>
      </div>
    `);
    $toast = $('#checkToast');
  }
  $('#checkToastMsg').text(message);
  $toast.removeClass('animate').css('display', 'flex');
  void $toast[0].offsetWidth; // Force reflow to replay SVG stroke animation
  $toast.addClass('animate');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => $toast.fadeOut(300), 2400);
}

// Tap-Pill-Glide Controller
function initPillGlide(navSelector, onChange) {
  const $nav = $(navSelector);
  if (!$nav.length) return;
  const $glider = $nav.find('.pill-glider');

  function moveGlider($btn) {
    if (!$btn || !$btn.length) return;
    $nav.find('.pill-btn').removeClass('active');
    $btn.addClass('active');
    $glider.css({
      width: $btn.outerWidth() + 'px',
      transform: `translateX(${$btn.position().left}px)`
    });
  }

  // Initial placement
  const $initial = $nav.find('.pill-btn.active').first();
  setTimeout(() => moveGlider($initial.length ? $initial : $nav.find('.pill-btn').first()), 40);

  $nav.on('click', '.pill-btn', function () {
    moveGlider($(this));
    if (typeof onChange === 'function') onChange($(this).data('value'));
  });

  $(window).on('resize', () => moveGlider($nav.find('.pill-btn.active')));
}

// Skeleton Handoff Transition
function runSkeletonHandoff(targetSelector, skeletonSelector, delayMs, renderFn) {
  $(targetSelector).hide();
  $(skeletonSelector).fadeIn(150);
  setTimeout(() => {
    renderFn();
    $(skeletonSelector).fadeOut(150, () => {
      $(targetSelector).fadeIn(220);
    });
  }, delayMs);
}

// Fit profile pictures: photos fill the frame, wide images (logos) show in full
document.addEventListener('load', function (e) {
  const img = e.target;
  if (!img.classList || !img.classList.contains('user-photo')) return;
  const wide = img.naturalWidth / img.naturalHeight > 1.1;
  img.style.objectFit = wide ? 'contain' : 'cover';
  img.style.objectPosition = wide ? 'center' : 'center top';
  img.style.backgroundColor = '#fff';
  img.style.padding = wide ? Math.round(parseFloat(getComputedStyle(img).width) * 0.14) + 'px' : '0';
}, true);

// Navbar Auth State & Mobile Menu
$(function () {
  const session = getSession();
  if (session) {
    $('#navAuthBtn').text('Logout').removeClass('btn-dark').addClass('btn-soft').attr('href', '#').on('click', function (e) {
      e.preventDefault();
      addHistory('Logged out of RESUMEIT');
      localStorage.removeItem(KEYS.SESSION);
      window.location.href = 'login.html';
    });
  }
  $('.nav-toggle').on('click', () => $('.nav-links').toggleClass('open'));
});
// Forget a saved login (data stays on this device)
function forgetLogin(email) {
  setJSON(KEYS.ACCOUNTS, getJSON(KEYS.ACCOUNTS, []).filter(a => a.email !== email));
}

// Permanently delete an account: login, details, history and session
function deleteAccount(email) {
  const db = getJSON(KEYS.USERS_DB, {});
  const accounts = getJSON(KEYS.ACCOUNTS, []);
  const names = [db[email]?.name, accounts.find(a => a.email === email)?.name,
    getSession()?.email === email ? getSession().name : null].filter(Boolean);
  delete db[email];
  setJSON(KEYS.USERS_DB, db);
  forgetLogin(email);
  const shared = accounts.filter(a => a.email !== email).map(a => a.name);
  setJSON(KEYS.HISTORY, getJSON(KEYS.HISTORY, []).filter(h => !names.includes(h.user) || shared.includes(h.user)));
  if (getSession()?.email === email) localStorage.removeItem(KEYS.SESSION);
}
