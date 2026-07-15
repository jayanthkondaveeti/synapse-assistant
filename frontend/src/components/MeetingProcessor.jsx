import React, { useState } from 'react';
import { UploadCloud, CheckCircle, AlertCircle, Cpu, Loader2 } from 'lucide-react';

export default function MeetingProcessor({ ollamaStatus, onProcessSuccess }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [duration, setDuration] = useState('');
  const [transcriptText, setTranscriptText] = useState('');
  const [selectedModel, setSelectedModel] = useState(ollamaStatus.defaultModel || '');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  // Sync selected model when status loads
  React.useEffect(() => {
    if (ollamaStatus.defaultModel && !selectedModel) {
      setSelectedModel(ollamaStatus.defaultModel);
    } else if (ollamaStatus.models && ollamaStatus.models.length > 0 && !selectedModel) {
      setSelectedModel(ollamaStatus.models[0]);
    }
  }, [ollamaStatus, selectedModel]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!transcriptText.trim()) {
      setError('Transcript text cannot be empty.');
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:5001/api/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          date,
          duration,
          transcriptText,
          model: selectedModel,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to process transcript.');
      }

      // Success! Clear input and trigger callback
      setTitle('');
      setDuration('');
      setTranscriptText('');
      onProcessSuccess(data.meeting.id);
    } catch (err) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="animated-fade-in" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="glass-panel" style={{ padding: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', background: 'hsl(var(--accent-base) / 0.1)', color: 'hsl(var(--accent-base))' }}>
            <Cpu size={24} />
          </div>
          <div>
            <h3 style={{ fontSize: '20px', fontWeight: '700' }}>Local AI Transcript Processor</h3>
            <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '13px' }}>Paste transcript text and run local LLM synthesis.</p>
          </div>
        </div>

        {error && (
          <div style={{ padding: '14px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: '10px', color: '#f87171', display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '20px', fontSize: '13px' }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ position: 'relative' }}>
          {processing && (
            <div style={{ position: 'absolute', inset: '-10px', background: 'hsl(var(--bg-panel) / 0.8)', backdropFilter: 'blur(4px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', zIndex: 10, gap: '16px' }}>
              <Loader2 size={48} className="animate-spin" style={{ color: 'hsl(var(--accent-base))', animation: 'spin 1.5s linear infinite' }} />
              <div style={{ textAlign: 'center' }}>
                <h4 style={{ fontWeight: '700', fontSize: '16px' }}>Synthesizing Transcript...</h4>
                <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '12px', marginTop: '4px' }}>Ollama is parsing talking points, decisions, and tasks. This may take 15-60 seconds depending on your hardware.</p>
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
            <div className="form-group">
              <label>Meeting Title (Optional)</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="e.g. Sprint Planning Sync" 
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={processing}
              />
            </div>
            <div className="form-group">
              <label>Ollama Model</label>
              <select 
                className="form-input"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                disabled={processing || !ollamaStatus.online}
                style={{ appearance: 'none', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 16px center' }}
              >
                {!ollamaStatus.online ? (
                  <option value="">Ollama Offline</option>
                ) : ollamaStatus.models.length === 0 ? (
                  <option value="">No models installed</option>
                ) : (
                  ollamaStatus.models.map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
            <div className="form-group">
              <label>Date</label>
              <input 
                type="date" 
                className="form-input" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={processing}
              />
            </div>
            <div className="form-group">
              <label>Duration (Optional)</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="e.g. 45 mins" 
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                disabled={processing}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Meeting Transcript / Session Notes</label>
            <textarea 
              className="form-input form-textarea" 
              placeholder="Paste speaker transcript or meeting notes here..." 
              value={transcriptText}
              onChange={(e) => setTranscriptText(e.target.value)}
              disabled={processing}
              style={{ minHeight: '260px' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button 
              type="button" 
              className="btn btn-secondary" 
              disabled={processing}
              onClick={() => {
                setTitle('');
                setTranscriptText('');
                setDuration('');
              }}
            >
              Clear Fields
            </button>
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={processing || !ollamaStatus.online}
            >
              <UploadCloud size={16} /> Process & Synthesize
            </button>
          </div>
        </form>
      </div>

      {/* Embedded Spinner Keyframes */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
