import { login, signup } from '../api.js';

const signupForm = document.querySelector('#signup-form');
const loginForm = document.querySelector('#login-form');
const signupPanel = document.querySelector('#signup-panel');
const loginPanel = document.querySelector('#login-panel');
const showSignup = document.querySelector('#show-signup');
const showLogin = document.querySelector('#show-login');

function showPanel(panel) {
  const signupActive = panel === 'signup';
  signupPanel.hidden = !signupActive;
  loginPanel.hidden = signupActive;
  showSignup.setAttribute('aria-pressed', String(signupActive));
  showLogin.setAttribute('aria-pressed', String(!signupActive));
  (signupActive ? document.querySelector('#signup-name') : document.querySelector('#login-email')).focus();
}

showSignup.addEventListener('click', () => showPanel('signup'));
showLogin.addEventListener('click', () => showPanel('login'));

function roleHome(role) {
  if (role === 'organizer') return '/organizer.html';
  if (role === 'staff') return '/checkin.html';
  return '/tickets.html';
}

async function submitAuth(form, status, action, loadingText) {
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = loadingText;
  status.textContent = 'Please wait…';
  const values = Object.fromEntries(new FormData(form));
  try {
    const result = await action(values);
    status.textContent = 'Signed in. Opening your page…';
    form.reset();
    window.location.assign(roleHome(result.user.role));
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = loadingText === 'Creating account…' ? 'Sign up' : 'Log in';
  }
}

signupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitAuth(signupForm, document.querySelector('#signup-status'), signup, 'Creating account…');
});

loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitAuth(loginForm, document.querySelector('#login-status'), login, 'Logging in…');
});
