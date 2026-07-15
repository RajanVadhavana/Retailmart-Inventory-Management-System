import { useState, useRef, useEffect } from 'react';
import { api } from '../App';

function CentralChatbot() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'RetailMart operations console initialized. I have visibility into current inventory levels, expiring batches, and stock parameters. How can I assist with store operations today?',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const formatMarkdown = (text) => {
    const lines = text.split('\n');
    const elements = [];
    let inList = false;

    lines.forEach((line, idx) => {
      const trimmed = line.trim();

      if (trimmed.startsWith('### ')) {
        elements.push(
          <h3 key={idx} className="text-sm font-bold text-navy-900 mt-3 mb-1">
            {trimmed.replace(/^### /, '')}
          </h3>
        );
      } else if (trimmed.startsWith('## ')) {
        elements.push(
          <h2 key={idx} className="text-base font-bold text-navy-900 mt-3 mb-1">
            {trimmed.replace(/^## /, '')}
          </h2>
        );
      } else if (trimmed.startsWith('# ')) {
        elements.push(
          <h1 key={idx} className="text-lg font-bold text-navy-900 mt-3 mb-1">
            {trimmed.replace(/^# /, '')}
          </h1>
        );
      } else if (trimmed.match(/^[-*•]\s/)) {
        elements.push(
          <li key={idx} className="text-sm text-navy-700 ml-4 mb-0.5 list-disc">
            {renderInlineMarkdown(trimmed.replace(/^[-*•]\s/, ''))}
          </li>
        );
      } else if (trimmed.match(/^\d+\.\s/)) {
        elements.push(
          <li key={idx} className="text-sm text-navy-700 ml-4 mb-0.5 list-decimal">
            {renderInlineMarkdown(trimmed.replace(/^\d+\.\s/, ''))}
          </li>
        );
      } else if (trimmed === '') {
        elements.push(<div key={idx} className="h-2" />);
      } else {
        elements.push(
          <p key={idx} className="text-sm text-navy-700 mb-1 leading-relaxed">
            {renderInlineMarkdown(trimmed)}
          </p>
        );
      }
    });

    return elements;
  };

  const renderInlineMarkdown = (text) => {
    const parts = [];
    let remaining = text;
    let keyIndex = 0;

    while (remaining.length > 0) {
      const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
      const codeMatch = remaining.match(/`(.+?)`/);

      let firstMatch = null;
      let firstIndex = remaining.length;

      if (boldMatch && boldMatch.index < firstIndex) {
        firstMatch = 'bold';
        firstIndex = boldMatch.index;
      }
      if (codeMatch && codeMatch.index < firstIndex) {
        firstMatch = 'code';
        firstIndex = codeMatch.index;
      }

      if (!firstMatch) {
        parts.push(remaining);
        break;
      }

      if (firstIndex > 0) {
        parts.push(remaining.substring(0, firstIndex));
      }

      if (firstMatch === 'bold') {
        parts.push(
          <strong key={`b-${keyIndex++}`} className="font-semibold text-navy-900">
            {boldMatch[1]}
          </strong>
        );
        remaining = remaining.substring(firstIndex + boldMatch[0].length);
      } else if (firstMatch === 'code') {
        parts.push(
          <code key={`c-${keyIndex++}`} className="px-1.5 py-0.5 text-xs font-mono bg-warm-100 text-navy-700 rounded border border-warm-200">
            {codeMatch[1]}
          </code>
        );
        remaining = remaining.substring(firstIndex + codeMatch[0].length);
      }
    }

    return parts;
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage = { role: 'user', content: input.trim() };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setLoading(true);

    try {
      const history = updatedMessages.slice(0, -1).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await api.post('/chat/message', {
        message: userMessage.content,
        history,
      });

      if (res.data.success) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: res.data.data.response },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `[System Error] ${err.response?.data?.message || err.message}. Please retry your query.`,
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="animate-fade-in h-[calc(100vh-7rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 tracking-tight">AI Operations Console</h1>
          <p className="text-sm text-navy-400 mt-0.5">Context-aware assistant with live inventory data visibility</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-medium text-navy-400">System Online</span>
        </div>
      </div>

      {/* Chat Container */}
      <div className="card flex-1 flex flex-col overflow-hidden">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
            >
              {msg.role === 'assistant' && (
                <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-navy-900 flex items-center justify-center mr-3 mt-0.5">
                  <span className="text-warm-300 text-[10px] font-bold">AI</span>
                </div>
              )}

              <div
                className={`max-w-[75%] ${
                  msg.role === 'user'
                    ? 'bg-slate-50 border border-slate-200 rounded-2xl rounded-br-md px-5 py-3'
                    : 'bg-white border border-warm-100 rounded-2xl rounded-bl-md px-5 py-3 shadow-warm-sm'
                }`}
              >
                {msg.role === 'user' ? (
                  <p className="text-sm text-navy-800">{msg.content}</p>
                ) : (
                  <div>{formatMarkdown(msg.content)}</div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-slate-200 flex items-center justify-center ml-3 mt-0.5">
                  <span className="text-navy-600 text-[10px] font-bold">You</span>
                </div>
              )}
            </div>
          ))}

          {/* Typing Indicator */}
          {loading && (
            <div className="flex items-start animate-fade-in">
              <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-navy-900 flex items-center justify-center mr-3 mt-0.5">
                <span className="text-warm-300 text-[10px] font-bold">AI</span>
              </div>
              <div className="bg-white border border-warm-100 rounded-2xl rounded-bl-md px-5 py-3 shadow-warm-sm">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-navy-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-navy-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-navy-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span className="text-xs text-navy-400 font-medium ml-1">System processing analysis...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="flex-shrink-0 px-6 py-4 border-t border-warm-100 bg-warm-50/30">
          <div className="flex items-end gap-3">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="input-field resize-none pr-12 min-h-[44px] max-h-32"
                placeholder="Ask about inventory, stock levels, operational decisions..."
                rows={1}
                disabled={loading}
                style={{
                  height: 'auto',
                  minHeight: '44px',
                }}
                onInput={(e) => {
                  e.target.style.height = 'auto';
                  e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
                }}
              />
            </div>
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="btn-primary px-4 py-2.5 disabled:opacity-30 flex-shrink-0"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
              </svg>
            </button>
          </div>
          <p className="text-[10px] text-navy-300 mt-2 text-center">
            Powered by OpenAI · RetailMart Operations · Press Enter to send
          </p>
        </div>
      </div>
    </div>
  );
}

export default CentralChatbot;
