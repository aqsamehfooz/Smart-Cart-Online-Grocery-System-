const AssistantScreen = {
  template() {
    return `
      <section class="page" id="page-assistant">
        <div class="welcome">
          <div>
            <div class="eyebrow"></div>
            <h1>Smart Cart shopping assistant</h1>
          </div>
        </div>
        <div class="chat-shell">
          <div class="chat-head">
            <div class="bot-avatar">${ICON_DATA.sparkleMd}</div>
            <div><strong>Smart Cart Assistant</strong></div>
            <button class="text-btn new-chat-btn" onclick="startNewAssistantChat()">＋ New Chat</button>
          </div>
          <div class="chat-body" id="chatBody"></div>
          <div class="chat-compose">
            <input
              id="chatInput"
              placeholder="Ask about products, your cart or orders..."
              onkeydown="if(event.key==='Enter')sendMessage()"
            >
            <button class="send" onclick="sendMessage()" aria-label="Send message">${ICON_DATA.send}</button>
          </div>
        </div>
      </section>
    `;
  },

  renderMessages() {
    const targets = [
      document.getElementById('chatBody'),
      document.getElementById('quickChatBody')
    ].filter(Boolean);

    targets.forEach(body => {
      body.innerHTML = '';
      appState.assistantMessages.forEach(item => {
        const node = document.createElement('div');
        node.className = 'message ' + (item.role === 'user' ? 'user' : 'bot');
        node.textContent = item.text;
        body.appendChild(node);
      });
      body.scrollTop = body.scrollHeight;
    });
  }
};

function renderAssistantMessages() {
  AssistantScreen.renderMessages();
}

function sendMessage() {
  handleAssistantSend('chatInput');
}

function quickAsk(query) {
  const input = document.getElementById('chatInput');
  if (input) {
    input.value = query;
    sendMessage();
  }
}
