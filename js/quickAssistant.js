function openQuickAssistant() {
  let overlay = document.getElementById('quickAssistant');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'quickAssistant';
    overlay.className = 'quick-assistant';
    overlay.innerHTML = `
      <div class="quick-assistant-head">
        <div>
          <strong>Smart Cart Assistant</strong>
          <div class="quick-assistant-subtitle">Shopping help · frontend preview</div>
        </div>
        <div class="quick-assistant-actions">
          <button class="quick-new-btn" onclick="startNewAssistantChat()">＋ New Chat</button>
          <button class="quick-close-btn" onclick="closeQuickAssistant()" aria-label="Close assistant">×</button>
        </div>
      </div>
      <div id="quickChatBody" class="quick-assistant-body"></div>
      <div class="quick-assistant-compose">
        <input
          id="quickChatInput"
          placeholder="Ask me about groceries or anything..."
          onkeydown="if(event.key==='Enter')quickOverlaySend()"
        >
        <button onclick="quickOverlaySend()" class="send" aria-label="Send">
          ${ICON_DATA.sendSm}
        </button>
        <button
          class="quick-expand-btn"
          onclick="showPage('assistant');closeQuickAssistant()"
          title="Open full assistant"
          aria-label="Open full assistant"
        >↗</button>
      </div>
    `;
    document.body.appendChild(overlay);
  } else {
    overlay.style.display = 'flex';
  }
  renderAssistantMessages();
}

function closeQuickAssistant() {
  const overlay = document.getElementById('quickAssistant');
  if (overlay) overlay.remove();
}

function quickOverlayAsk(query) {
  const input = document.getElementById('quickChatInput');
  if (input) {
    input.value = query;
    quickOverlaySend();
  }
}

function quickOverlaySend() {
  handleAssistantSend('quickChatInput');
}
