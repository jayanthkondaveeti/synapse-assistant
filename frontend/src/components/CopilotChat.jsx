import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare, Sparkles, Loader2, Play } from 'lucide-react';

export default function CopilotChat({ ollamaStatus }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I am Synapse Copilot. Ask me anything about your past meetings, action items, or decisions discussed. For example, try: *'What are my outstanding tasks?'* or *'Summarize recent discussions about deployment status.'*"
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (textToSend) => {
    const queryText = textToSend || input;
    if (!queryText.trim()) return;

    if (!textToSend) setInput('');

    // Add user message
    setMessages(prev => [...prev, { role: 'user', content: queryText }]);
    setLoading(true);

    try {
      const res = await fetch('http://localhost:5001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: queryText,
          model: ollamaStatus.defaultModel
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to query Copilot.');

      // Add assistant response
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [
        ...prev, 
        { 
          role: 'assistant', 
          content: `⚠️ Error: Could not get a response. ${err.message}. Please verify that the backend server is running and Ollama is online with models pulled.` 
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Simple formatter to parse basic Markdown (bold, lists, tables) into React elements
  const formatMessageContent = (text) => {
    if (!text) return '';

    // Split text into lines to process tables and lists
    const lines = text.split('\n');
    let inList = false;
    let listItems = [];
    const elements = [];

    // Simple markdown parsing loop
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Handle bullet lists
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        if (!inList) {
          inList = true;
          listItems = [];
        }
        const bulletText = line.replace(/^[\s*-]+/, '');
        listItems.push(bulletText);
        continue;
      } else {
        if (inList) {
          inList = false;
          elements.push(
            <ul key={`list-${i}`} style={{ paddingLeft: '20px', margin: '8px 0', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {listItems.map((item, idx) => (
                <li key={idx} style={{ color: 'inherit' }}>{parseBold(item)}</li>
              ))}
            </ul>
          );
        }
      }

      // Handle simple tables
      if (line.trim().startsWith('|') && lines[i+1]?.trim().startsWith('|')) {
        // We found a table! Let's parse it
        const tableRows = [];
        let j = i;
        while (j < lines.length && lines[j].trim().startsWith('|')) {
          const cells = lines[j].split('|').map(c => c.trim()).filter(c => c !== '');
          tableRows.push(cells);
          j++;
        }
        i = j - 1; // skip forward

        // Check if there is a divider row (e.g. |---|---|) and remove it
        const hasDivider = tableRows[1] && tableRows[1].every(cell => cell.startsWith('-') || cell.includes('---'));
        const headers = tableRows[0];
        const dataRows = hasDivider ? tableRows.slice(2) : tableRows.slice(1);

        elements.push(
          <div key={`table-${i}`} style={{ overflowX: 'auto', margin: '12px 0', border: '1px solid hsl(var(--color-border) / 0.5)', borderRadius: '8px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', background: 'hsl(var(--bg-space) / 0.3)' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid hsl(var(--color-border))', background: 'hsl(var(--bg-element))' }}>
                  {headers.map((h, hIdx) => (
                    <th key={hIdx} style={{ padding: '8px 12px', textAlign: 'left', fontWeight: '600' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dataRows.map((row, rIdx) => (
                  <tr key={rIdx} style={{ borderBottom: rIdx < dataRows.length - 1 ? '1px solid hsl(var(--color-border) / 0.3)' : 'none' }}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} style={{ padding: '8px 12px', color: 'hsl(var(--text-secondary))' }}>{parseBold(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      // Handle headings
      if (line.trim().startsWith('###')) {
        elements.push(<h4 key={i} style={{ fontSize: '14px', fontWeight: '700', marginTop: '14px', marginBottom: '6px' }}>{parseBold(line.replace('###', ''))}</h4>);
      } else if (line.trim().startsWith('##')) {
        elements.push(<h3 key={i} style={{ fontSize: '16px', fontWeight: '700', marginTop: '16px', marginBottom: '8px' }}>{parseBold(line.replace('##', ''))}</h3>);
      } else {
        // Plain paragraphs
        if (line.trim() !== '') {
          elements.push(<p key={i} style={{ margin: '6px 0' }}>{parseBold(line)}</p>);
        }
      }
    }

    // Capture list at end of text if still active
    if (inList) {
      elements.push(
        <ul key="list-end" style={{ paddingLeft: '20px', margin: '8px 0', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {listItems.map((item, idx) => (
            <li key={idx}>{parseBold(item)}</li>
          ))}
        </ul>
      );
    }

    return elements;
  };

  // Helper to parse double asterisks **bold** inside text
  const parseBold = (text) => {
    const parts = text.split(/\*\*|\*/); // Match ** or *
    return parts.map((part, index) => {
      // Alternating parts are bold
      if (index % 2 === 1) {
        return <strong key={index} style={{ color: 'white', fontWeight: '600' }}>{part}</strong>;
      }
      return part;
    });
  };

  const quickPrompts = [
    "What are my outstanding action items?",
    "Summarize all key decisions made across meetings.",
    "Draft a summary of discussions around Project timelines.",
    "Which people attended the most sync meetings?"
  ];

  return (
    <div className="animated-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h3 style={{ fontSize: '20px', fontWeight: '700' }}>AI Copilot Workspace</h3>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '13px' }}>Ask cross-meeting questions and generate status drafts locally.</p>
        </div>
      </div>

      {/* Chat Display Pane */}
      <div 
        className="glass-panel" 
        style={{ 
          flexGrow: 1, 
          display: 'flex', 
          flexDirection: 'column', 
          height: 0, // critical to enable flex overflow-y scroll
          background: 'hsl(var(--bg-panel) / 0.3)',
          marginBottom: '20px'
        }}
      >
        <div style={{ flexGrow: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {messages.map((msg, index) => {
            const isUser = msg.role === 'user';
            return (
              <div 
                key={index} 
                style={{ 
                  alignSelf: isUser ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isUser ? 'flex-end' : 'flex-start'
                }}
              >
                <div 
                  style={{ 
                    fontSize: '11px', 
                    color: 'hsl(var(--text-muted))', 
                    marginBottom: '4px',
                    fontWeight: '600',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em' 
                  }}
                >
                  {isUser ? 'You' : 'Copilot AI'}
                </div>
                <div 
                  style={{ 
                    padding: '14px 18px', 
                    borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    background: isUser ? 'linear-gradient(135deg, hsl(var(--accent-base)) 0%, #d42028 100%)' : 'hsl(var(--bg-panel))',
                    border: isUser ? 'none' : '1px solid hsl(var(--color-border) / 0.5)',
                    color: isUser ? 'white' : 'hsl(var(--text-secondary))',
                    fontSize: '13.5px',
                    lineHeight: '1.6',
                    boxShadow: isUser ? '0 4px 15px -3px hsl(var(--accent-base) / 0.3)' : 'none'
                  }}
                >
                  {isUser ? msg.content : formatMessageContent(msg.content)}
                </div>
              </div>
            );
          })}
          {loading && (
            <div style={{ alignSelf: 'flex-start', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '11px', color: 'hsl(var(--text-muted))', fontWeight: '600' }}>Copilot is thinking...</span>
              <div style={{ padding: '14px 18px', borderRadius: '16px 16px 16px 4px', background: 'hsl(var(--bg-panel))', border: '1px solid hsl(var(--color-border) / 0.5)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Loader2 size={16} className="animate-spin" style={{ color: 'hsl(var(--accent-base))', animation: 'spin 1.5s linear infinite' }} />
                <span style={{ fontSize: '13px', color: 'hsl(var(--text-muted))' }}>Synthesizing knowledge graph context...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Chips */}
        {messages.length === 1 && (
          <div style={{ padding: '0 24px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '11px', color: 'hsl(var(--text-muted))', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Suggested Prompts</div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {quickPrompts.map((prompt, idx) => (
                <button 
                  key={idx}
                  className="btn btn-secondary"
                  onClick={() => handleSend(prompt)}
                  disabled={loading || !ollamaStatus.online}
                  style={{ padding: '6px 12px', fontSize: '11.5px', borderRadius: '20px' }}
                >
                  <Sparkles size={11} style={{ marginRight: '4px', color: 'hsl(var(--accent-base))' }} /> {prompt}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Input controls */}
      <form 
        onSubmit={(e) => { e.preventDefault(); handleSend(); }}
        style={{ display: 'flex', gap: '12px', alignItems: 'center' }}
      >
        <input 
          type="text" 
          className="form-input" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={ollamaStatus.online ? "Ask a question about your meetings (e.g. 'What was the timeline for deployment?')" : "Ollama is offline. Start Ollama to chat."}
          disabled={loading || !ollamaStatus.online}
          style={{ flexGrow: 1, margin: 0 }}
        />
        <button 
          type="submit" 
          className="btn btn-primary" 
          disabled={loading || !input.trim() || !ollamaStatus.online}
          style={{ height: '48px', padding: '0 20px', flexShrink: 0 }}
        >
          <Send size={16} /> Send
        </button>
      </form>
    </div>
  );
}
