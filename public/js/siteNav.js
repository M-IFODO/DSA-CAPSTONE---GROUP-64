import { me } from './api.js';
import { clear, el } from './ui.js';
import { getToken, logout } from './session.js';

const nav = document.querySelector('#site-nav');
const account = document.querySelector('#account-nav');
const menuToggle = document.querySelector('#menu-toggle');

if (nav && menuToggle) {
  menuToggle.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('is-open', !open);
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a, button')) {
      nav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      nav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  });
}

function showSignedOut() {
  clear(account);
  account.append(el('a', { href: '/login.html', class: 'signin-link', text: 'Sign in' }));
}

function showSignedIn(user) {
  clear(account);
  account.append(el('span', { class: 'nav-user', text: user.name || user.email }));
  const links = {
    attendee: ['/tickets.html', 'My tickets'],
    organizer: ['/organizer.html', 'Organizer'],
    staff: ['/checkin.html', 'Check-in'],
  };
  const roleLink = links[user.role];
  if (roleLink) account.append(el('a', { href: roleLink[0], class: 'role-link', text: roleLink[1] }));
  const logoutButton = el('button', { type: 'button', class: 'logout-button', text: 'Log out' });
  logoutButton.addEventListener('click', () => logout('/'));
  account.append(logoutButton);
}

if (account) {
  if (!getToken()) {
    showSignedOut();
  } else {
    account.textContent = 'Checking account…';
    me().then(showSignedIn).catch((error) => {
      showSignedOut();
      if (error.code !== 'UNAUTHENTICATED') account.setAttribute('aria-label', `Account status: ${error.message}`);
    });
  }
}
