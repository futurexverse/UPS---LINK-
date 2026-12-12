import {
  $,
  api,
  clearAllErrors,
  clearFieldError,
  flash,
  setFieldError,
  showFormError
} from './common.js';

const form = $('[data-login-form]');
const emailInput = $('#login-email');
const passwordInput = $('#login-password');
const submitButton = form?.querySelector('[data-submit]');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function nextPath() {
  const next = new URLSearchParams(window.location.search).get('next');
  if (next && next.startsWith('/') && !next.startsWith('//')) return next;
  return '/';
}

function validate() {
  let valid = true;

  const email = emailInput.value.trim();
  if (!email) {
    setFieldError(emailInput, 'Enter your email address.');
    valid = false;
  } else if (!EMAIL_RE.test(email)) {
    setFieldError(emailInput, 'Enter a valid email address.');
    valid = false;
  }

  if (!passwordInput.value) {
    setFieldError(passwordInput, 'Enter your password.');
    valid = false;
  }

  return valid;
}

if (form) {
  [emailInput, passwordInput].forEach((input) => {
    input.addEventListener('input', () => clearFieldError(input));
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAllErrors(form);

    if (!validate()) {
      form.querySelector('.is-invalid input')?.focus();
      return;
    }

    submitButton.disabled = true;
    submitButton.classList.add('is-loading');

    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: {
          email: emailInput.value.trim(),
          password: passwordInput.value,
          remember: Boolean(form.querySelector('input[name="remember"]')?.checked)
        }
      });
      flash(`Welcome back, ${data.user.firstName}. Your shipments are ready.`);
      window.location.href = nextPath();
    } catch (error) {
      showFormError(form, error.message);
      submitButton.disabled = false;
      submitButton.classList.remove('is-loading');
      if (error.status === 401) {
        passwordInput.focus();
        passwordInput.select();
      }
    }
  });
}
