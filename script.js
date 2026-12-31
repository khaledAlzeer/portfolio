/**
 * ════════════════════════════════════════════════════════════
 * KHALED ALZEER PORTFOLIO — Main JavaScript
 * ────────────────────────────────────────────────────────────
 * Sections:
 *   1.  Custom Cursor          — dot + ring with lerp smoothing
 *   2.  Typewriter Effect      — hero role text animation
 *   3.  Scroll Reveal          — IntersectionObserver fade-up
 *   4.  Skills Tab Switching   — six skill categories
 *   5.  Active Nav Link        — highlight on scroll
 *   6.  Navbar Scroll Shadow   — opacity change on scroll
 *   7.  Smooth Scroll          — offset scroll for fixed navbar
 *   8.  Sidebar Drawer         — mobile navigation panel
 *   9.  Project Card Glow      — dynamic color on hover
 *   10. Image Fallback         — show initials if image fails
 *   11. Technology Marquee     — seamless scrolling
 * ════════════════════════════════════════════════════════════
 */


/* ════════════════════════════════════════════
   1. CUSTOM CURSOR
   ────────────────────────────────────────────
   Two-element cursor:
   • Dot  — follows mouse instantly (CSS transition)
   • Ring — follows mouse with smooth lag (lerp 12%)

   On hover over interactive elements:
   • Dot  scales up × 2
   • Ring expands and turns cyan

   Hides both elements when mouse leaves the window.
   ════════════════════════════════════════════ */

// Grab the two cursor elements from the DOM
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const cursorDot  = document.getElementById('cursorDot');
const cursorRing = document.getElementById('cursorRing');

// Real mouse position (updated instantly on every mousemove)
let mouseX = 0, mouseY = 0;

// Ring's current interpolated position (updated via lerp in rAF loop)
let ringX  = 0, ringY  = 0;
let cursorFrame = null;

/**
 * Track mouse position and move the dot instantly.
 * The ring lags behind — handled separately in animateCursor().
 */
document.addEventListener('mousemove', (e) => {
  if (!finePointer.matches || reducedMotion.matches) return;
  mouseX = e.clientX;
  mouseY = e.clientY;

  // Dot follows the mouse with no delay
  cursorDot.style.left = mouseX + 'px';
  cursorDot.style.top  = mouseY + 'px';
  if (cursorFrame === null) cursorFrame = requestAnimationFrame(animateCursor);
});

/**
 * Lerp (linear interpolation) animation loop for the ring.
 * Moves 12% of the remaining distance each frame → smooth lag effect.
 * Stops once the ring catches up to the pointer.
 */
function animateCursor() {
  // Lerp: currentPos += (targetPos - currentPos) * factor
  ringX += (mouseX - ringX) * 0.12;
  ringY += (mouseY - ringY) * 0.12;

  cursorRing.style.left = ringX + 'px';
  cursorRing.style.top  = ringY + 'px';

  const settled = Math.hypot(mouseX - ringX, mouseY - ringY) < 0.5;
  cursorFrame = settled ? null : requestAnimationFrame(animateCursor);
}

/**
 * Add hover effect when cursor enters interactive elements.
 * CSS classes .hovered scale the dot and expand the ring.
 */
const hoverTargets = document.querySelectorAll(
  'a, button, .proj-card, .cert-card, .contact-card, .skill-chip, .tab-btn, .icon-btn'
);

hoverTargets.forEach(el => {
  el.addEventListener('mouseenter', () => {
    cursorDot.classList.add('hovered');
    cursorRing.classList.add('hovered');
  });
  el.addEventListener('mouseleave', () => {
    cursorDot.classList.remove('hovered');
    cursorRing.classList.remove('hovered');
  });
});

// Hide cursor when mouse leaves the browser window
document.addEventListener('mouseleave', () => {
  cursorDot.style.opacity  = '0';
  cursorRing.style.opacity = '0';
});

// Show cursor again when mouse re-enters the window
document.addEventListener('mouseenter', () => {
  cursorDot.style.opacity  = '1';
  cursorRing.style.opacity = '1';
});


/* ════════════════════════════════════════════
   2. TYPEWRITER EFFECT — Hero Role Text
   ────────────────────────────────────────────
   Cycles through an array of role titles,
   typing one character at a time, pausing,
   then deleting before moving to the next role.

   Speeds:
   • Typing:   80ms per character
   • Deleting: 45ms per character
   • Pause after full word: 2000ms
   • Pause before next word: 400ms
   ════════════════════════════════════════════ */

// The roles to cycle through in the hero section
const roles = [
  'AI Engineering',
  'LLM Engineering',
  'AI Agents',
  'RAG Systems',
  'Machine Learning',
  'Deep Learning',
  'Computer Vision'
];

// The <span> element that displays the current role text
const roleTextEl = document.getElementById('roleText');

let roleIndex  = 0;     // Which role is currently being typed
let charIndex  = roles[0].length;     // Which character position we're at
let isDeleting = true; // Whether we're currently deleting or typing

/**
 * Core typewriter function.
 * Called recursively via setTimeout with variable delay.
 * Handles both typing forward and deleting backward.
 */
function typeWriter() {
  if (reducedMotion.matches) {
    roleTextEl.textContent = roles[0];
    return;
  }
  const currentRole = roles[roleIndex];

  if (isDeleting) {
    // Remove one character from the right
    roleTextEl.textContent = currentRole.substring(0, charIndex - 1);
    charIndex--;
  } else {
    // Add one character from the left
    roleTextEl.textContent = currentRole.substring(0, charIndex + 1);
    charIndex++;
  }

  // Base speed: typing = 80ms, deleting = 45ms (faster delete)
  let speed = isDeleting ? 45 : 80;

  if (!isDeleting && charIndex === currentRole.length) {
    // Finished typing the full word → pause 2s before deleting
    speed = 2000;
    isDeleting = true;

  } else if (isDeleting && charIndex === 0) {
    // Finished deleting → move to next role and pause briefly
    isDeleting = false;
    roleIndex  = (roleIndex + 1) % roles.length; // Loop back to start
    speed = 400;
  }

  // Schedule the next character update
  setTimeout(typeWriter, speed);
}

// Initial delay before typewriter starts (lets page settle first)
if (!reducedMotion.matches) setTimeout(typeWriter, 2000);


/* ════════════════════════════════════════════
   3. SCROLL REVEAL — IntersectionObserver
   ────────────────────────────────────────────
   All elements with class .reveal start hidden
   (opacity:0, translateY:40px in CSS).

   When they enter the viewport at 10% threshold,
   the .visible class is added → CSS animates them in.

   After revealing, the element is unobserved to
   prevent re-triggering on scroll back up.
   ════════════════════════════════════════════ */

/**
 * Observer that watches .reveal elements and
 * adds .visible when they enter the viewport.
 */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      // Add class → triggers CSS fade-up animation
      entry.target.classList.add('visible');

      // Stop watching — animation only plays once
      revealObserver.unobserve(entry.target);
    }
  });
}, {
  threshold: 0.10 // Trigger when 10% of element is visible
});

// Attach observer to every element with .reveal class
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));


/* ════════════════════════════════════════════
   4. SKILLS TAB SWITCHING
   ════════════════════════════════════════════ */

const tabButtons = [...document.querySelectorAll('.tab-btn')];

function selectTab(selected) {
  tabButtons.forEach(button => {
    const active = button === selected;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    document.getElementById(button.getAttribute('aria-controls')).classList.toggle('active', active);
  });
}

tabButtons.forEach((button, index) => {
  button.addEventListener('click', () => selectTab(button));
  button.addEventListener('keydown', event => {
    const last = tabButtons.length - 1;
    const targets = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    const target = tabButtons[targets[event.key]];
    selectTab(target);
    target.focus();
  });
});


/* ════════════════════════════════════════════
   5. ACTIVE NAV LINK — Highlight on scroll
   ════════════════════════════════════════════ */

const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a, .drawer-link');

function updateActiveLink() {
  // A tall section can occupy the entire screen without being 40% visible.
  const current = [...sections].reverse().find(section =>
    section.getBoundingClientRect().top <= window.innerHeight * 0.35
  );
  navLinks.forEach(link => {
    const active = link.hash === '#' + current?.id;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

updateActiveLink();


/* ════════════════════════════════════════════
   6. NAVBAR SCROLL SHADOW
   ────────────────────────────────────────────
   When user scrolls more than 60px:
   • Navbar background becomes more opaque (0.92)
   • Box shadow becomes stronger

   When back at top:
   • Background returns to semi-transparent (0.70)
   • Lighter shadow
   ════════════════════════════════════════════ */

// The fixed navbar element
const navbar = document.getElementById('navbar');

window.addEventListener('scroll', () => {
  updateActiveLink();
  if (window.scrollY > 60) {
    // Scrolled down — more opaque + stronger shadow
    navbar.style.background = 'rgba(6, 8, 16, 0.92)';
    navbar.style.boxShadow  = '0 4px 40px rgba(0, 0, 0, 0.60)';
  } else {
    // At the top — original semi-transparent style
    navbar.style.background = 'rgba(6, 8, 16, 0.70)';
    navbar.style.boxShadow  = '0 4px 32px rgba(0, 0, 0, 0.40)';
  }
});


/* ════════════════════════════════════════════
   7. SMOOTH SCROLL — Nav & internal links
   ────────────────────────────────────────────
   Intercepts clicks on all internal anchor links
   (href starts with "#") and scrolls smoothly
   to the target section.

   Applies an offset equal to navbar height + 24px
   so the section title isn't hidden behind the
   fixed navbar.
   ════════════════════════════════════════════ */

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const href = anchor.getAttribute('href');

    // Skip placeholder links like href="#"
    if (href === '#') return;

    // Find the target section element
    const target = document.querySelector(href);
    if (!target) return;

    // Prevent default instant jump behavior
    e.preventDefault();

    // Calculate scroll position with navbar offset
    const navHeight = navbar.offsetHeight + 24; // 24px extra breathing room
    const targetTop = target.getBoundingClientRect().top + window.scrollY - navHeight;

    // Smooth scroll to calculated position
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    window.scrollTo({ top: targetTop, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });
});


/* ════════════════════════════════════════════
   8. SIDEBAR DRAWER — Mobile Navigation
   ────────────────────────────────────────────
   Controls the mobile sidebar drawer panel.

   Open triggers:
   • Hamburger button click

   Close triggers:
   • ✕ close button
   • Dark overlay click
   • Any drawer nav link click
   • Escape key press

   When open:
   • .open added to drawer, overlay, hamburger
   • Body scroll is locked (overflow: hidden)
   • Hamburger animates to ✕ (CSS)

   When closed:
   • All .open classes removed
   • Body scroll restored
   ════════════════════════════════════════════ */

// Drawer-related DOM elements
const hamburger     = document.getElementById('hamburger');
const drawer        = document.getElementById('drawer');
const drawerOverlay = document.getElementById('drawerOverlay');
const drawerClose   = document.getElementById('drawerClose');
const drawerLinks   = drawer.querySelectorAll('a[href^="#"]');
const background = document.querySelectorAll('main, footer, #navbar');

/**
 * Opens the sidebar drawer.
 * Adds .open to all relevant elements and locks page scroll.
 */
function openDrawer() {
  drawer.inert = false;
  hamburger.setAttribute('aria-expanded', 'true');
  background.forEach(element => { element.inert = true; });
  drawer.classList.add('open');
  drawerOverlay.classList.add('open');
  hamburger.classList.add('open');            // Triggers ✕ animation in CSS
  drawerClose.focus({ preventScroll: true });
  document.body.style.overflow = 'hidden';   // Prevent background scrolling
}

/**
 * Closes the sidebar drawer.
 * Removes .open from all elements and restores page scroll.
 */
function closeDrawer() {
  if (!drawer.classList.contains('open')) return;
  background.forEach(element => { element.inert = false; });
  drawer.inert = true;
  hamburger.setAttribute('aria-expanded', 'false');
  hamburger.focus({ preventScroll: true });
  drawer.classList.remove('open');
  drawerOverlay.classList.remove('open');
  hamburger.classList.remove('open');  // Reverts ✕ back to ☰
  document.body.style.overflow = '';   // Restore normal scrolling
}

// Toggle drawer on hamburger click
hamburger.addEventListener('click', () => {
  // If already open → close, otherwise → open
  drawer.classList.contains('open') ? closeDrawer() : openDrawer();
});

// Close when ✕ button is clicked
drawerClose.addEventListener('click', closeDrawer);

// Close when dark overlay behind drawer is clicked
drawerOverlay.addEventListener('click', closeDrawer);

// Close when any nav link inside drawer is clicked
// (smooth scroll takes over after this)
drawerLinks.forEach(link => {
  link.addEventListener('click', closeDrawer, { capture: true });
});

// Restore the page when switching to the desktop layout.
window.matchMedia('(max-width: 960px)').addEventListener('change', closeDrawer);

// Keep keyboard focus inside the open menu.
document.addEventListener('keydown', (e) => {
  if (!drawer.classList.contains('open')) return;
  if (e.key === 'Escape') closeDrawer();
  if (e.key !== 'Tab') return;
  const last = drawer.querySelector('.drawer-socials a:last-child');
  if (e.shiftKey && document.activeElement === drawerClose) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    drawerClose.focus();
  }
});


/* ════════════════════════════════════════════
   9. PROJECT CARD — Dynamic Glow on Hover
   ────────────────────────────────────────────
   Each project card has a data-color attribute:
   "blue" | "cyan" | "violet"

   On mouseenter, the matching glow color is set
   as a CSS custom property --card-glow on the card.
   This enables the colored box-shadow in CSS.
   ════════════════════════════════════════════ */

// Map of data-color values to their RGBA glow colors
const glowMap = {
  blue:   'rgba(37, 99, 235, 0.35)',
  cyan:   'rgba(6, 182, 212, 0.30)',
  violet: 'rgba(139, 92, 246, 0.30)'
};

document.querySelectorAll('.proj-card').forEach(card => {
  card.addEventListener('mouseenter', () => {
    const color = card.dataset.color; // Read "blue", "cyan", or "violet"

    // Set the CSS variable on this specific card
    if (glowMap[color]) {
      card.style.setProperty('--card-glow', glowMap[color]);
    }
  });
});


/* ════════════════════════════════════════════
   10. IMAGE FALLBACK — Avatar & Certificates
   ────────────────────────────────────────────
   If the profile photo fails to load (404 or
   missing file), the image is hidden and the
   fallback element (showing "KA" initials) is
   displayed instead.

   Applies to:
   • Nav avatar image
   • About section avatar image
   ════════════════════════════════════════════ */

document.querySelectorAll('.nav-avatar img, .about-avatar').forEach(img => {
  img.addEventListener('error', function () {
    // Hide the broken image
    this.style.display = 'none';

    // Show the next sibling — the fallback initials element
    const fallback = this.nextElementSibling;
    if (fallback) fallback.style.display = 'flex';
  });
});


/* ════════════════════════════════════════════
   11. TECHNOLOGY MARQUEE
   ════════════════════════════════════════════ */

// Keep a single list of technologies in the HTML. Both copies move together.
const marquee = document.querySelector('.marquee-inner');
marquee.parentElement.append(marquee.cloneNode(true));
