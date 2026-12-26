const NotificationsScreen = {
  template() {
    return `
      <section class="page" id="page-notifications">
        <div class="welcome">
          <div>
            <div class="eyebrow"></div>
            <h1>Notifications</h1>
          </div>
          <div class="notif-actions">
            <button class="text-btn" id="fcmTestBtn" onclick="sendTestPush()" style="display:none">Test FCM</button>
            <button class="text-btn" onclick="markRead()">Mark all read</button>
          </div>
        </div>
        <div class="panel" id="notificationsContent"></div>
      </section>
    `;
  },

  render() {
    const testBtn = document.getElementById('fcmTestBtn');
    if (testBtn) {
      testBtn.style.display = isSignedIn() ? 'inline-flex' : 'none';
    }

    const el = document.getElementById('notificationsContent');
    if (!el) return;

    el.innerHTML = appState.notifications.length
      ? appState.notifications.map(notification => `
          <div class="notification" style="opacity:${notification.read ? 0.65 : 1}">
            <div class="n-icon">${ICON_DATA[notification.icon] || ICON_DATA.bag}</div>
            <div>
              <strong>${esc(notification.title)}</strong>
              ${notification.body ? `<p>${esc(notification.body)}</p>` : ''}
            </div>
          </div>
        `).join('')
      : '<div class="empty">You are all caught up.</div>';
  }
};

function renderNotifications() {
  NotificationsScreen.render();
}

async function markRead() {
  if (isSignedIn()) {
    try {
      appState.notifications = await SmartCartAPI.markNotificationsRead();
      saveState();
      renderNotifications();
      toast('Notifications marked as read');
      return;
    } catch (err) {
      toast(err.message || 'Could not update notifications');
      return;
    }
  }

  appState.notifications.forEach(item => {
    item.read = true;
  });
  saveState();
  renderNotifications();
  toast('Notifications marked as read');
}

async function sendTestPush() {
  if (!isSignedIn()) return;
  try {
    const res = await SmartCartAPI.sendTestNotification();
    appState.notifications.unshift(res.notification);
    saveState();
    renderNotifications();
    toast(res.push && !res.push.skipped ? 'FCM push notification sent' : 'Notification saved (configure FCM token & keys for push)');
  } catch (err) {
    toast(err.message || 'Could not send notification');
  }
}

async function registerFcmToken(token, platform = 'web') {
  if (!isSignedIn() || !token) return null;
  return SmartCartAPI.registerDeviceToken(token, platform);
}
