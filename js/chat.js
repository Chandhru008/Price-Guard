/* ============================================
   PriceGuard — Chat UI Controller
   ============================================ */

const Chat = {
  history: [],
  isOpen: false,

  init() {
    this.btn = document.getElementById('chatBtn');
    this.window = document.getElementById('chatWindow');
    this.body = document.getElementById('chatBody');
    this.input = document.getElementById('chatInput');
    this.sendBtn = document.getElementById('chatSendBtn');
    this.typing = document.getElementById('chatTyping');

    if (!this.btn || !this.window) return;

    // Define Markdown parser fallback if marked isn't loaded
    this.parseMarkdown = typeof marked !== 'undefined' ? marked.parse : (text) => {
      // Basic fallback: bolding and line breaks
      return text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>');
    };

    this.bindEvents();

    // Initial greeting if history is empty
    if (this.history.length === 0) {
      setTimeout(() => {
        this.addMessage("Hi! I'm your PriceGuard assistant. Ask me to find the best deals or compare products!", 'bot');
      }, 500);
    }
  },

  bindEvents() {
    this.btn.addEventListener('click', () => this.toggle());

    this.sendBtn.addEventListener('click', () => this.sendMessage());

    this.input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.sendMessage();
    });
  },

  toggle() {
    this.isOpen = !this.isOpen;
    this.btn.classList.toggle('active', this.isOpen);
    this.window.classList.toggle('active', this.isOpen);
    if (this.isOpen) {
      this.input.focus();
      this.scrollToBottom();
    }
  },

  async sendMessage() {
    const text = this.input.value.trim();
    if (!text) return;

    // User message
    this.addMessage(text, 'user');
    this.input.value = '';
    this.history.push({ role: 'user', content: text });

    // Show typing
    this.typing.classList.add('active');
    this.scrollToBottom();

    // Send to server
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: text,
          // Send current product context if available
          context: typeof App !== 'undefined' ? App.currentProduct : null,
          // We only send the last 6 messages to save payload size
          history: this.history.slice(-6, -1) 
        })
      });

      const data = await res.json();
      
      this.typing.classList.remove('active');

      if (!res.ok) {
        throw new Error(data.error || 'Server error');
      }

      this.addMessage(data.reply, 'bot');
      this.history.push({ role: 'model', content: data.reply });

    } catch (err) {
      this.typing.classList.remove('active');
      this.addMessage("Sorry, I'm having trouble connecting to my brain right now.", 'bot');
      console.error('Chat error:', err);
    }
  },

  addMessage(text, sender) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-msg ${sender}`;
    
    if (sender === 'bot') {
      msgDiv.innerHTML = this.parseMarkdown(text);
    } else {
      msgDiv.textContent = text; // Prevent XSS for user input
    }
    
    this.body.insertBefore(msgDiv, this.typing);
    this.scrollToBottom();
  },

  scrollToBottom() {
    setTimeout(() => {
      this.body.scrollTop = this.body.scrollHeight;
    }, 10);
  }
};

document.addEventListener('DOMContentLoaded', () => Chat.init());
