/* ============================================
   PriceGuard — Auth Page Controller
   ============================================ */

const AuthPage = {
  /**
   * Switch between login and signup tabs
   */
  switchTab(tab) {
    const loginTab = document.getElementById('loginTab');
    const signupTab = document.getElementById('signupTab');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const footerLogin = document.getElementById('authFooterLogin');
    const footerSignup = document.getElementById('authFooterSignup');

    // Clear errors
    this.clearErrors();

    if (tab === 'login') {
      loginTab.classList.add('active');
      signupTab.classList.remove('active');
      loginForm.classList.add('active');
      signupForm.classList.remove('active');
      footerLogin.style.display = '';
      footerSignup.style.display = 'none';
    } else {
      loginTab.classList.remove('active');
      signupTab.classList.add('active');
      loginForm.classList.remove('active');
      signupForm.classList.add('active');
      footerLogin.style.display = 'none';
      footerSignup.style.display = '';
    }
  },

  /**
   * Handle login form submission
   */
  async handleLogin(e) {
    e.preventDefault();
    this.clearErrors();

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    // Validate
    let valid = true;
    if (!email || !this.isValidEmail(email)) {
      this.showFieldError('loginEmail', 'loginEmailError');
      valid = false;
    }
    if (!password || password.length < 6) {
      this.showFieldError('loginPassword', 'loginPasswordError');
      valid = false;
    }
    if (!valid) return;

    // Submit
    const btn = document.getElementById('loginSubmit');
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        this.showError(data.error || 'Login failed. Please try again.');
        btn.classList.remove('loading');
        btn.disabled = false;
        return;
      }

      // Save token and redirect
      localStorage.setItem('priceguard_token', data.token);
      localStorage.setItem('priceguard_user', JSON.stringify(data.user));

      this.showSuccess('Login successful! Redirecting...');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 600);

    } catch (error) {
      console.error('Login error:', error);
      this.showError('Could not connect to server. Make sure the server is running.');
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  },

  /**
   * Handle signup form submission
   */
  async handleSignup(e) {
    e.preventDefault();
    this.clearErrors();

    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const confirm = document.getElementById('signupConfirm').value;

    // Validate
    let valid = true;
    if (!name || name.length < 2) {
      this.showFieldError('signupName', 'signupNameError');
      valid = false;
    }
    if (!email || !this.isValidEmail(email)) {
      this.showFieldError('signupEmail', 'signupEmailError');
      valid = false;
    }
    if (!password || password.length < 6) {
      this.showFieldError('signupPassword', 'signupPasswordError');
      valid = false;
    }
    if (password !== confirm) {
      this.showFieldError('signupConfirm', 'signupConfirmError');
      valid = false;
    }
    if (!valid) return;

    // Submit
    const btn = document.getElementById('signupSubmit');
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        this.showError(data.error || 'Signup failed. Please try again.');
        btn.classList.remove('loading');
        btn.disabled = false;
        return;
      }

      // Save token and redirect
      localStorage.setItem('priceguard_token', data.token);
      localStorage.setItem('priceguard_user', JSON.stringify(data.user));

      this.showSuccess('Account created! Redirecting...');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 600);

    } catch (error) {
      console.error('Signup error:', error);
      this.showError('Could not connect to server. Make sure the server is running.');
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  },

  /**
   * Toggle password visibility
   */
  togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
      input.type = 'text';
      btn.textContent = '🙈';
    } else {
      input.type = 'password';
      btn.textContent = '👁️';
    }
  },

  /**
   * Show error banner
   */
  showError(message) {
    const banner = document.getElementById('authErrorBanner');
    const text = document.getElementById('authErrorText');
    text.textContent = message;
    banner.classList.add('visible');
    document.getElementById('authSuccessBanner').classList.remove('visible');
  },

  /**
   * Show success banner
   */
  showSuccess(message) {
    const banner = document.getElementById('authSuccessBanner');
    const text = document.getElementById('authSuccessText');
    text.textContent = message;
    banner.classList.add('visible');
    document.getElementById('authErrorBanner').classList.remove('visible');
  },

  /**
   * Show field-level error
   */
  showFieldError(inputId, errorId) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (input) input.classList.add('error');
    if (error) error.classList.add('visible');
  },

  /**
   * Clear all errors
   */
  clearErrors() {
    document.querySelectorAll('.form-input.error').forEach(el => el.classList.remove('error'));
    document.querySelectorAll('.form-error.visible').forEach(el => el.classList.remove('visible'));
    document.getElementById('authErrorBanner')?.classList.remove('visible');
    document.getElementById('authSuccessBanner')?.classList.remove('visible');
  },

  /**
   * Basic email validation
   */
  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },
};

// If already logged in, redirect to home
document.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('priceguard_token');
  if (token) {
    // Verify token is still valid
    fetch('/api/auth/me', {
      headers: { 'Authorization': `Bearer ${token}` },
    }).then(res => {
      if (res.ok) {
        window.location.href = 'index.html';
      } else {
        localStorage.removeItem('priceguard_token');
        localStorage.removeItem('priceguard_user');
      }
    }).catch(() => {});
  }

  // Check URL params for tab
  const params = new URLSearchParams(window.location.search);
  if (params.get('tab') === 'signup') {
    AuthPage.switchTab('signup');
  }
});
