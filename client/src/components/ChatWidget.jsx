import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { MessageSquare, X, Send, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { marked } from 'marked';

const ChatWidget = ({ productContext }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hi! I am your PriceGuard AI. Ask me anything about products or prices!' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatBodyRef = useRef(null);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const response = await axios.post('/api/chat', {
        message: input,
        context: productContext // Pass current product details for AI awareness
      });

      setMessages(prev => [...prev, { role: 'assistant', text: response.data.reply }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', text: "Sorry, I'm having trouble connecting to my brain right now. Please try again later." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      <button 
        className={`chat-widget-btn ${isOpen ? 'active' : ''}`} 
        onClick={() => setIsOpen(!isOpen)}
        style={{ zIndex: 1000 }}
      >
        {isOpen ? <X size={24} /> : <Sparkles size={24} />}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            className="chat-window"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            style={{ display: 'flex', flexDirection: 'column', zIndex: 999 }}
          >
            <div className="chat-header">
              <div className="chat-header-icon">✨</div>
              <div>
                <h3 className="chat-header-title">PriceGuard Assistant</h3>
                <p className="chat-header-subtitle">Powered by Gemini AI</p>
              </div>
            </div>

            <div className="chat-body" ref={chatBodyRef} style={{ flex: 1, overflowY: 'auto', padding: '15px' }}>
              {messages.map((msg, i) => (
                <div key={i} className={`chat-message ${msg.role}`} style={{ marginBottom: '12px' }}>
                  <div 
                    className="message-bubble"
                    dangerouslySetInnerHTML={{ __html: marked.parse(msg.text) }}
                    style={{
                        padding: '10px 14px',
                        borderRadius: '12px',
                        fontSize: '0.9rem',
                        lineHeight: '1.4',
                        background: msg.role === 'user' ? 'var(--accent-primary)' : '#f1f5f9',
                        color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                        maxWidth: '85%',
                        alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                        boxShadow: '0 2px 5px rgba(0,0,0,0.05)'
                    }}
                  ></div>
                </div>
              ))}
              {isTyping && (
                <div className="chat-typing active" style={{ display: 'flex' }}>
                  <span className="typing-dot"></span>
                  <span className="typing-dot"></span>
                  <span className="typing-dot"></span>
                </div>
              )}
            </div>

            <form className="chat-footer" onSubmit={handleSend} style={{ borderTop: '1px solid #e2e8f0', padding: '10px' }}>
              <div className="chat-input-wrapper" style={{ display: 'flex', gap: '8px' }}>
                  <input 
                  type="text" 
                  value={input} 
                  onChange={(e) => setInput(e.target.value)}
                  className="chat-input" 
                  placeholder="Ask about prices..."
                  style={{ flex: 1, border: 'none', background: '#f8fafc', padding: '10px', borderRadius: '8px', outline: 'none' }}
                />
                <button type="submit" className="chat-send-btn" style={{ background: 'var(--accent-primary)', color: 'white', border: 'none', borderRadius: '8px', padding: '0 12px' }}>
                  <Send size={18} />
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ChatWidget;
