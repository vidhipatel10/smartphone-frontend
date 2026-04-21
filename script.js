/* =============================================
   PhoneQ – Smartphone Chatbot Website
   Main JavaScript
   Dialogflow backend: https://phonebot-backend.onrender.com
   ============================================= */

'use strict';

/* =============================================
   CONFIG
   ============================================= */
const API_URL = 'https://phonebot-backend.onrender.com/api/dialogflow';

/* =============================================
   NAVBAR – scroll effect & active link
   ============================================= */
const navbar   = document.getElementById('navbar');
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('section[id]');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);

  let current = '';
  sections.forEach(sec => {
    if (window.scrollY >= sec.offsetTop - 120) current = sec.id;
  });
  navLinks.forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
  });
});

/* =============================================
   HAMBURGER MENU
   ============================================= */
const hamburger  = document.getElementById('hamburger');
const navLinksEl = document.getElementById('nav-links');

hamburger.addEventListener('click', () => {
  navLinksEl.classList.toggle('open');
  const spans  = hamburger.querySelectorAll('span');
  const isOpen = navLinksEl.classList.contains('open');
  spans[0].style.transform = isOpen ? 'rotate(45deg) translate(5px, 5px)' : '';
  spans[1].style.opacity   = isOpen ? '0' : '';
  spans[2].style.transform = isOpen ? 'rotate(-45deg) translate(5px, -5px)' : '';
});

navLinksEl.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    navLinksEl.classList.remove('open');
    hamburger.querySelectorAll('span').forEach(s => {
      s.style.transform = '';
      s.style.opacity   = '';
    });
  });
});

/* =============================================
   FLOATING PARTICLES
   ============================================= */
function createParticles() {
  const container = document.getElementById('particles');
  if (!container) return;

  const colors = ['#6C63FF', '#FF6B9D', '#00D4FF', '#00C9A7', '#FFB020'];
  for (let i = 0; i < 25; i++) {
    const p     = document.createElement('div');
    p.className = 'particle';
    const size  = Math.random() * 4 + 2;
    const color = colors[Math.floor(Math.random() * colors.length)];
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random() * 100}%;
      background:${color};
      animation-duration:${Math.random() * 12 + 8}s;
      animation-delay:${Math.random() * 15}s;
      opacity:${Math.random() * 0.5 + 0.1};
    `;
    container.appendChild(p);
  }
}
createParticles();

/* =============================================
   INTERSECTION OBSERVER – reveal animations
   ============================================= */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const delay = entry.target.dataset.delay || 0;
      setTimeout(() => entry.target.classList.add('visible'), parseInt(delay));
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(
  '.feature-card, .step-card, .testimonial-card, .info-card'
).forEach(el => revealObserver.observe(el));

/* =============================================
   DIALOGFLOW API CALL
   POST { text } → { reply, suggestions, links }
   We show: reply + links (no suggestion chips)
   ============================================= */
async function askDialogflow(text) {
  const res = await fetch(API_URL, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();   // { reply, suggestions, links }
}

/* Build the HTML shown in a bot bubble:
   - reply text (plain, displayed as-is)
   - links rendered as pill buttons (if any) */
function buildBotHTML({ reply, links }) {
  let html = '';

  // Reply text — escape HTML then allow newlines  
  if (reply) {
    const safe = reply
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');
    html += `<span class="bot-reply-text">${safe}</span>`;
  }

  // Links as styled buttons
  if (links && links.length > 0) {
    html += '<div class="bot-links">';
    links.forEach(({ name, url }) => {
      html += `<a class="bot-link-btn" href="${url}" target="_blank" rel="noopener">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="2.5">
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
          <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
        </svg>
        ${name || 'View'}
      </a>`;
    });
    html += '</div>';
  }

  return html || '🤖 No response. Please try again.';
}

/* =============================================
   SECTION CHAT (embedded in #chatbot section)
   ============================================= */
const simMessages = document.getElementById('sim-messages');
const simInput    = document.getElementById('sim-input');

function addSimMessage(htmlContent, type) {
  const row    = document.createElement('div');
  row.className = `sim-msg ${type}`;
  const bubble  = document.createElement('div');
  bubble.className = 'sim-bubble';
  bubble.innerHTML  = htmlContent;
  row.appendChild(bubble);
  simMessages.appendChild(row);
  simMessages.scrollTop = simMessages.scrollHeight;
  return row;
}

function showSimTyping() {
  const row = document.createElement('div');
  row.className = 'sim-msg bot typing';
  row.innerHTML = `<div class="sim-bubble">
    <span class="dot"></span><span class="dot"></span><span class="dot"></span>
  </div>`;
  simMessages.appendChild(row);
  simMessages.scrollTop = simMessages.scrollHeight;
  return row;
}

async function sendMessage() {
  const text = simInput.value.trim();
  if (!text) return;

  addSimMessage(text, 'user');
  simInput.value    = '';
  simInput.disabled = true;

  const typingEl = showSimTyping();

  try {
    const data = await askDialogflow(text);
    typingEl.remove();
    addSimMessage(buildBotHTML(data), 'bot');
  } catch (err) {
    typingEl.remove();
    addSimMessage(
      '⚠️ Could not reach the server. Please check your connection and try again.',
      'bot'
    );
    console.error('Dialogflow API error:', err);
  } finally {
    simInput.disabled = false;
    simInput.focus();
  }
}

function handleKey(e) {
  if (e.key === 'Enter') sendMessage();
}

function injectPrompt(btn) {
  simInput.value = btn.textContent.trim();
  simInput.focus();
  document.getElementById('chatbot').scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(sendMessage, 400);
}

/* =============================================
   FLOATING CHAT WINDOW
   ============================================= */
const floatingWindow = document.getElementById('floating-chat-window');
const fcwMessages    = document.getElementById('fcw-messages');
const fcwInput       = document.getElementById('fcw-input');
const chatBadge      = document.getElementById('chat-badge');
const openIcon       = document.querySelector('.open-icon');
const closeIcon      = document.querySelector('.close-icon');

let chatOpen = false;

function toggleChatWindow() {
  chatOpen = !chatOpen;
  floatingWindow.classList.toggle('open', chatOpen);
  openIcon.style.display  = chatOpen ? 'none' : '';
  closeIcon.style.display = chatOpen ? '' : 'none';
  if (chatOpen) {
    chatBadge.style.display = 'none';
    setTimeout(() => fcwInput.focus(), 300);
  }
}

function openChat() {
  if (!chatOpen) toggleChatWindow();
}

function addFCWMessage(htmlContent, type) {
  const row    = document.createElement('div');
  row.className = `fcw-msg ${type}`;
  const bubble  = document.createElement('div');
  bubble.className = 'fcw-bubble';
  bubble.innerHTML  = htmlContent;
  row.appendChild(bubble);
  fcwMessages.appendChild(row);
  fcwMessages.scrollTop = fcwMessages.scrollHeight;
}

function showFCWTyping() {
  const row = document.createElement('div');
  row.className = 'fcw-msg bot typing';
  row.innerHTML = `<div class="fcw-bubble">
    <span class="fcw-dot"></span><span class="fcw-dot"></span><span class="fcw-dot"></span>
  </div>`;
  fcwMessages.appendChild(row);
  fcwMessages.scrollTop = fcwMessages.scrollHeight;
  return row;
}

async function sendFCWMessage() {
  const text = fcwInput.value.trim();
  if (!text) return;

  addFCWMessage(text, 'user');
  fcwInput.value    = '';
  fcwInput.disabled = true;

  const typingEl = showFCWTyping();

  try {
    const data = await askDialogflow(text);
    typingEl.remove();
    addFCWMessage(buildBotHTML(data), 'bot');
  } catch (err) {
    typingEl.remove();
    addFCWMessage(
      '⚠️ Could not reach the server. Please try again.',
      'bot'
    );
    console.error('Dialogflow API error:', err);
  } finally {
    fcwInput.disabled = false;
    fcwInput.focus();
  }
}

function handleFCWKey(e) {
  if (e.key === 'Enter') sendFCWMessage();
}

// Show notification badge after 3 seconds
setTimeout(() => {
  if (!chatOpen) chatBadge.style.display = 'flex';
}, 3000);

/* =============================================
   CONTACT FORM
   ============================================= */
function handleFormSubmit(e) {
  e.preventDefault();
  const btn     = document.getElementById('form-submit-btn');
  const success = document.getElementById('form-success');

  btn.disabled = true;
  btn.querySelector('span').textContent = 'Sending...';

  setTimeout(() => {
    btn.disabled = false;
    btn.querySelector('span').textContent = 'Send Message';
    success.style.display = 'block';
    e.target.reset();
    setTimeout(() => { success.style.display = 'none'; }, 5000);
  }, 1500);
}

/* =============================================
   SMOOTH SCROLL
   ============================================= */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - 80,
        behavior: 'smooth',
      });
    }
  });
});

/* =============================================
   COUNTER ANIMATION for hero stats
   ============================================= */
function animateCounter(el, target, suffix) {
  let current = 0;
  const step  = target / 50;
  const timer = setInterval(() => {
    current += step;
    if (current >= target) {
      el.textContent = target + suffix;
      clearInterval(timer);
    } else {
      el.textContent = Math.floor(current) + suffix;
    }
  }, 30);
}

const statsObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll('.stat-number').forEach(num => {
        const txt    = num.textContent;
        const digits = parseInt(txt.replace(/\D/g, ''));
        const suffix = txt.replace(/[\d]/g, '');
        animateCounter(num, digits, suffix);
      });
      statsObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

const heroStats = document.querySelector('.hero-stats');
if (heroStats) statsObserver.observe(heroStats);

/* =============================================
   TYPING ANIMATION for hero subtitle
   ============================================= */
const phrases = [
  'budget-friendly picks.',
  'top camera phones.',
  '5G smartphones.',
  'gaming powerhouses.',
  'long-battery phones.',
];

let phraseIdx = 0, charIdx = 0, deleting = false;
const typingTarget = document.querySelector('.hero-subtitle');

if (typingTarget) {
  const base = 'Find your perfect ';
  function typeEffect() {
    const phrase = phrases[phraseIdx];
    if (!deleting) {
      typingTarget.textContent = base + phrase.slice(0, charIdx + 1);
      charIdx++;
      if (charIdx === phrase.length) {
        deleting = true;
        setTimeout(typeEffect, 1800);
        return;
      }
    } else {
      typingTarget.textContent = base + phrase.slice(0, charIdx - 1);
      charIdx--;
      if (charIdx === 0) {
        deleting  = false;
        phraseIdx = (phraseIdx + 1) % phrases.length;
      }
    }
    setTimeout(typeEffect, deleting ? 40 : 75);
  }
  setTimeout(typeEffect, 2000);
}

/* =============================================
   FEATURE CARDS – stagger on scroll
   ============================================= */
document.querySelectorAll('.feature-card').forEach((card, i) => {
  card.style.transitionDelay = `${i * 80}ms`;
});

/* =============================================
   PARALLAX – subtle hero BG
   ============================================= */
window.addEventListener('scroll', () => {
  const heroBg = document.querySelector('.hero-bg');
  if (heroBg) heroBg.style.transform = `translateY(${window.scrollY * 0.2}px)`;
});

/* =============================================
   INIT – fade in on load
   ============================================= */
window.addEventListener('load', () => {
  document.body.style.opacity    = '0';
  document.body.style.transition = 'opacity 0.5s ease';
  requestAnimationFrame(() => { document.body.style.opacity = '1'; });
});
