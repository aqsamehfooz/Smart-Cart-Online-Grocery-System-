let profileAuthMode = 'login';

const ProfileScreen = {
  template() {
    return `
      <section class="page" id="page-profile">
        <div class="welcome">
          <div>
            <div class="eyebrow"></div>
            <h1>My profile</h1>
          </div>
        </div>
        <div class="panel" id="profileContent"></div>
      </section>
    `;
  },

  renderServiceBadges() {
    const health = appState.backendHealth;
    const services = [
      { label: 'Backend API', ok: appState.backendOnline },
      { label: 'MySQL', ok: Boolean(health && health.database && health.database.connected && health.database.engine.includes('mysql')) },
      { label: 'OpenAI', ok: Boolean(health && health.services && health.services.openai) },
      { label: 'FCM', ok: Boolean(health && health.services && health.services.fcm) },
      { label: 'Cloudinary', ok: Boolean(health && health.services && health.services.cloudinary) },
      { label: 'Payments', ok: Boolean(health && health.services && health.services.payment_gateway) }
    ];

    return `
      <div class="service-status-row">
        ${services.map(s => `<span class="service-chip ${s.ok ? 'online' : ''}"><span class="dot-sm"></span>${esc(s.label)}</span>`).join('')}
      </div>
    `;
  },

  render() {
    const container = document.getElementById('profileContent');
    if (!container) return;

    const linkCards = PROFILE_LINKS_DATA.map(link => `
      <button class="profile-link" onclick="${link.action}">
        <span class="pl-ico">${ICON_DATA[link.icon] || ''}</span>
        <strong>${esc(link.title)}</strong>
        <small>${esc(link.subtitle)}</small>
      </button>
    `).join('');

    const prefItems = PROFILE_PREFERENCES_DATA.map(pref => {
      const checked = isSignedIn()
        ? (pref.id === 'promoToggle' ? appState.authUser.promo_opt_in : appState.authUser.order_updates_opt_in)
        : pref.checked;
      return `
        <label class="pref-option">
          <input type="checkbox" id="${esc(pref.id)}" ${checked ? 'checked' : ''} onchange="saveProfilePreferences()">
          ${esc(pref.label)}
        </label>
      `;
    }).join('');

    if (isSignedIn()) {
      const user = appState.authUser;
      const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim() || user.username;
      const avatarInner = user.avatar_url
        ? `<img src="${esc(user.avatar_url)}" alt="${esc(displayName)}">`
        : esc(initials(displayName));

      container.innerHTML = `
        <div class="profile-top">
          <div class="profile-avatar">${avatarInner}</div>
          <div>
            <h2 style="font-size:17px;margin:0">${esc(displayName)}</h2>
            <p class="muted">@${esc(user.username)}${user.email ? ' · ' + esc(user.email) : ''}</p>
            <label class="avatar-upload-btn" style="margin-top:8px">
              Upload photo
              <input type="file" accept="image/*" hidden onchange="handleAvatarUpload(this.files[0])">
            </label>
          </div>
          <button class="text-btn" style="margin-left:auto" onclick="handleLogout()">Sign out</button>
        </div>
        ${this.renderServiceBadges()}
        <div class="profile-links">${linkCards}</div>
        <div class="profile-prefs">
          <h3>Preferences</h3>
          ${prefItems}
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="profile-top">
        <div class="profile-avatar">A</div>
        <div>
          <h2 style="font-size:17px;margin:0">Your account</h2>
          <p class="muted">${appState.backendOnline ? 'Sign in or create an account to sync with MySQL.' : 'Running in offline preview mode until the Django backend is started.'}</p>
        </div>
        <span class="pill" style="margin-left:auto">${appState.backendOnline ? 'Guest' : 'Preview'}</span>
      </div>
      ${this.renderServiceBadges()}
      <div style="margin-top:20px">
        <div class="auth-tabs">
          <button class="auth-tab ${profileAuthMode === 'login' ? 'active' : ''}" onclick="setAuthMode('login')">Sign in</button>
          <button class="auth-tab ${profileAuthMode === 'register' ? 'active' : ''}" onclick="setAuthMode('register')">Create account</button>
        </div>
        ${profileAuthMode === 'login' ? `
          <div class="auth-grid">
            <div class="field"><label for="loginUsername">Username</label><input id="loginUsername" autocomplete="username"></div>
            <div class="field"><label for="loginPassword">Password</label><input id="loginPassword" type="password" autocomplete="current-password"></div>
          </div>
          <button class="primary" onclick="handleLogin()">Sign in →</button>
        ` : `
          <div class="auth-grid">
            <div class="field"><label for="regUsername">Username</label><input id="regUsername" autocomplete="username"></div>
            <div class="field"><label for="regEmail">Email</label><input id="regEmail" type="email" autocomplete="email"></div>
            <div class="field"><label for="regName">Full name</label><input id="regName" autocomplete="name"></div>
            <div class="field"><label for="regPassword">Password</label><input id="regPassword" type="password" autocomplete="new-password"></div>
          </div>
          <div class="field"><label for="regPhone">Phone (optional)</label><input id="regPhone" placeholder="+92 3XX XXXXXXX"></div>
          <button class="primary" onclick="handleRegister()">Create account →</button>
        `}
        <div id="authError"></div>
      </div>
      <div class="profile-links">${linkCards}</div>
      <div class="profile-prefs">
        <h3>Preferences</h3>
        ${prefItems}
      </div>
    `;
  }
};

function renderProfile() {
  ProfileScreen.render();
}

function setAuthMode(mode) {
  profileAuthMode = mode;
  renderProfile();
}

function showAuthError(message) {
  const el = document.getElementById('authError');
  if (el) {
    el.className = message ? 'auth-error' : '';
    el.textContent = message || '';
  }
}

async function handleLogin() {
  if (!appState.backendOnline) {
    showAuthError('Start the Django backend server first to sign in.');
    return;
  }
  const username = document.getElementById('loginUsername')?.value.trim() || '';
  const password = document.getElementById('loginPassword')?.value || '';
  if (!username || !password) {
    showAuthError('Please enter both username and password.');
    return;
  }
  try {
    const res = await SmartCartAPI.login({ username, password });
    setAuthSession(res.token, res.user);
    await syncAuthenticatedData();
    toast('Signed in successfully');
  } catch (err) {
    showAuthError(err.message || 'Sign in failed.');
  }
}

async function handleRegister() {
  if (!appState.backendOnline) {
    showAuthError('Start the Django backend server first to create an account.');
    return;
  }
  const username = document.getElementById('regUsername')?.value.trim() || '';
  const email = document.getElementById('regEmail')?.value.trim() || '';
  const fullName = document.getElementById('regName')?.value.trim() || '';
  const password = document.getElementById('regPassword')?.value || '';
  const phone = document.getElementById('regPhone')?.value.trim() || '';
  if (!username || !password) {
    showAuthError('Username and password are required.');
    return;
  }
  const [first_name, ...rest] = fullName.split(' ');
  try {
    const res = await SmartCartAPI.register({
      username,
      email,
      password,
      first_name: first_name || '',
      last_name: rest.join(' '),
      phone
    });
    setAuthSession(res.token, res.user);
    await syncAuthenticatedData();
    toast('Account created!');
  } catch (err) {
    showAuthError(err.message || 'Registration failed.');
  }
}

async function handleLogout() {
  try {
    if (isSignedIn()) await SmartCartAPI.logout();
  } catch (err) {
    console.warn('Logout warning:', err);
  }
  clearAuthSession();
  updateTopAvatar();
  renderProfile();
  toast('Signed out');
}

async function handleAvatarUpload(file) {
  if (!file || !isSignedIn()) return;
  try {
    const updated = await SmartCartAPI.uploadAvatar(file);
    appState.authUser = updated;
    saveState();
    updateTopAvatar();
    renderProfile();
    toast('Avatar uploaded to Cloudinary');
  } catch (err) {
    toast(err.message || 'Avatar upload failed');
  }
}

async function saveProfilePreferences() {
  if (!isSignedIn()) return;
  const promo_opt_in = Boolean(document.getElementById('promoToggle')?.checked);
  const order_updates_opt_in = Boolean(document.getElementById('orderUpdatesToggle')?.checked);
  try {
    const updated = await SmartCartAPI.updateProfile({ promo_opt_in, order_updates_opt_in });
    appState.authUser = updated;
    saveState();
    toast('Preferences saved');
  } catch (err) {
    toast(err.message || 'Could not save preferences');
  }
}

async function editAddress() {
  const address = prompt('Enter your delivery address:', (isSignedIn() && appState.authUser.address) || '');
  if (!address) return;

  const field = document.getElementById('customerAddress');
  if (field) field.value = address;

  if (isSignedIn()) {
    try {
      const updated = await SmartCartAPI.updateProfile({ address });
      appState.authUser = updated;
      saveState();
      toast('Address saved to your account');
      return;
    } catch (err) {
      toast(err.message || 'Could not save address');
      return;
    }
  }
  toast('Address saved for this session');
}
