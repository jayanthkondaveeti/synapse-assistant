import React, { useState } from 'react';
import { CheckSquare, ArrowLeftRight, Clipboard, Sparkles, AlertCircle, X, Check, Loader2 } from 'lucide-react';

export default function ActionCenter({ tasks, onUpdateTask, setSelectedMeetingId, setActiveTab, ollamaStatus }) {
  const [draftingTaskId, setDraftingTaskId] = useState(null);
  const [draftText, setDraftText] = useState('');
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await fetch(`http://localhost:5001/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok && onUpdateTask) {
        onUpdateTask();
      }
    } catch (err) {
      console.error('Failed to change task status:', err);
    }
  };

  const handleDraftUpdate = async (task) => {
    setDraftingTaskId(task.id);
    setDraftText('');
    setLoadingDraft(true);

    try {
      // Find parent meeting summary to give context
      const res = await fetch(`http://localhost:5001/api/meetings/${task.meetingId}`);
      let meetingSummary = '';
      if (res.ok) {
        const meeting = await res.json();
        meetingSummary = meeting.summary;
      }

      // Query local Ollama via backend API server
      const chatRes = await fetch('http://localhost:5001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `Draft a short, professional, and clear status update message for Slack/email about this action item: "${task.description}".
It was assigned to "${task.assignee}" during the meeting "${task.meetingTitle}" (Date: ${task.meetingDate}).
Here is the context of that meeting: "${meetingSummary}".
Ensure the draft reports the current status of the task (which is currently: ${task.status}) and asks/proposes next steps.
Keep it generic, and do not reference any specific internal companies. Output ONLY the draft message. Do not include introductory notes.`,
          model: ollamaStatus.defaultModel
        })
      });

      const data = await chatRes.json();
      if (!chatRes.ok) throw new Error(data.error || 'Failed to generate draft.');
      setDraftText(data.response);
    } catch (err) {
      console.error(err);
      setDraftText(`Error: Could not generate draft. ${err.message}. Make sure Ollama is running and has models installed.`);
    } finally {
      setLoadingDraft(false);
    }
  };

  const handleCopyDraft = () => {
    navigator.clipboard.writeText(draftText);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const renderCard = (task) => {
    return (
      <div 
        key={task.id} 
        className="glass-panel" 
        style={{ 
          padding: '16px', 
          background: 'hsl(var(--bg-panel) / 0.5)', 
          border: '1px solid hsl(var(--color-border) / 0.4)', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '12px' 
        }}
      >
        <div>
          <span 
            onClick={() => {
              setSelectedMeetingId(task.meetingId);
              setActiveTab('meeting-detail');
            }}
            style={{ 
              fontSize: '11px', 
              color: 'hsl(var(--cyan-base))', 
              fontWeight: '600', 
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            {task.meetingTitle} ({task.meetingDate})
          </span>
          <p style={{ fontSize: '13px', fontWeight: '500', color: 'white', marginTop: '6px', lineHeight: '1.4' }}>
            {task.description}
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'hsl(var(--text-muted))', borderTop: '1px solid hsl(var(--color-border) / 0.2)', paddingTop: '10px' }}>
          <span>👤 {task.assignee}</span>
          <span>📅 {task.deadline || 'No date'}</span>
        </div>

        <div style={{ display: 'flex', gap: '8px', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
          {/* Status selector buttons */}
          <div style={{ display: 'flex', gap: '4px' }}>
            {task.status !== 'Todo' && (
              <button 
                title="Move to Todo"
                className="btn btn-secondary" 
                style={{ padding: '4px 8px', fontSize: '10px' }} 
                onClick={() => handleStatusChange(task.id, 'Todo')}
              >
                To-Do
              </button>
            )}
            {task.status !== 'In Progress' && (
              <button 
                title="Move to In Progress"
                className="btn btn-secondary" 
                style={{ padding: '4px 8px', fontSize: '10px' }} 
                onClick={() => handleStatusChange(task.id, 'In Progress')}
              >
                In Prog
              </button>
            )}
            {task.status !== 'Done' && (
              <button 
                title="Mark as Completed"
                className="btn btn-secondary" 
                style={{ padding: '4px 8px', fontSize: '10px', color: 'hsl(var(--success))', borderColor: 'rgba(22, 163, 74, 0.2)' }} 
                onClick={() => handleStatusChange(task.id, 'Done')}
              >
                ✔ Done
              </button>
            )}
          </div>

          {/* AI Assist button */}
          <button 
            className="btn btn-primary" 
            style={{ 
              padding: '4px 8px', 
              fontSize: '10px', 
              background: 'linear-gradient(135deg, hsl(var(--accent-base)) 0%, hsl(var(--violet-base)) 100%)',
              borderColor: 'transparent'
            }}
            onClick={() => handleDraftUpdate(task)}
            disabled={!ollamaStatus.online}
          >
            <Sparkles size={10} /> AI Draft
          </button>
        </div>
      </div>
    );
  };

  const todoTasks = tasks.filter(t => t.status === 'Todo');
  const inProgressTasks = tasks.filter(t => t.status === 'In Progress');
  const doneTasks = tasks.filter(t => t.status === 'Done');

  return (
    <div className="animated-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h3 style={{ fontSize: '20px', fontWeight: '700' }}>Master Action Center</h3>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '13px' }}>Manage extracted tasks from meetings and compile progress updates.</p>
        </div>
      </div>

      {/* Kanban Board Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', flexGrow: 1, minHeight: 0, overflow: 'hidden' }}>
        
        {/* Column: To-Do */}
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', padding: '0 8px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'hsl(var(--text-secondary))' }}>To-Do</h4>
            <span style={{ fontSize: '12px', padding: '2px 8px', background: 'hsl(var(--bg-element))', borderRadius: '10px', fontWeight: '600' }}>{todoTasks.length}</span>
          </div>
          <div className="glass-panel" style={{ flexGrow: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', background: 'hsl(var(--bg-panel) / 0.3)' }}>
            {todoTasks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'hsl(var(--text-muted))', fontSize: '13px' }}>No items in this stage.</div>
            ) : (
              todoTasks.map(renderCard)
            )}
          </div>
        </div>

        {/* Column: In Progress */}
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', padding: '0 8px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'hsl(var(--warning))' }}>In Progress</h4>
            <span style={{ fontSize: '12px', padding: '2px 8px', background: 'hsl(var(--bg-element))', borderRadius: '10px', fontWeight: '600' }}>{inProgressTasks.length}</span>
          </div>
          <div className="glass-panel" style={{ flexGrow: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', background: 'hsl(var(--bg-panel) / 0.3)' }}>
            {inProgressTasks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'hsl(var(--text-muted))', fontSize: '13px' }}>No items in this stage.</div>
            ) : (
              inProgressTasks.map(renderCard)
            )}
          </div>
        </div>

        {/* Column: Completed */}
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', padding: '0 8px' }}>
            <h4 style={{ fontSize: '14px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'hsl(var(--success))' }}>Completed</h4>
            <span style={{ fontSize: '12px', padding: '2px 8px', background: 'hsl(var(--bg-element))', borderRadius: '10px', fontWeight: '600' }}>{doneTasks.length}</span>
          </div>
          <div className="glass-panel" style={{ flexGrow: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', background: 'hsl(var(--bg-panel) / 0.3)' }}>
            {doneTasks.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'hsl(var(--text-muted))', fontSize: '13px' }}>No items in this stage.</div>
            ) : (
              doneTasks.map(renderCard)
            )}
          </div>
        </div>

      </div>

      {/* AI Draft Output Modal */}
      {draftingTaskId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' }}>
          <div className="glass-panel animated-fade-in" style={{ width: '100%', maxWidth: '600px', padding: '24px', background: 'hsl(var(--bg-panel))' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid hsl(var(--color-border) / 0.5)', paddingBottom: '12px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'hsl(var(--accent-base))' }}>
                <Sparkles size={18} />
                <h4 style={{ fontSize: '16px', fontWeight: '700' }}>AI Assistant Draft Update</h4>
              </div>
              <button 
                onClick={() => setDraftingTaskId(null)} 
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'hsl(var(--text-muted))' }}
              >
                <X size={20} />
              </button>
            </div>

            {loadingDraft ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 0', gap: '16px' }}>
                <Loader2 size={36} className="animate-spin" style={{ color: 'hsl(var(--accent-base))', animation: 'spin 1.5s linear infinite' }} />
                <span style={{ fontSize: '13px', color: 'hsl(var(--text-secondary))' }}>Synthesizing update draft from meeting context...</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ fontSize: '12px', color: 'hsl(var(--text-secondary))', lineHeight: '1.4' }}>
                  Based on the details from the meeting context, here is a drafted update message you can copy and paste into Slack or email:
                </div>
                
                <textarea 
                  className="form-input form-textarea" 
                  value={draftText} 
                  readOnly 
                  style={{ minHeight: '180px', fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: '1.6', background: 'hsl(var(--bg-space))' }}
                />

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => setDraftingTaskId(null)}
                  >
                    Close
                  </button>
                  <button 
                    className="btn btn-primary" 
                    onClick={handleCopyDraft}
                    style={{ 
                      background: copySuccess ? 'hsl(var(--success))' : 'hsl(var(--accent-base))',
                      boxShadow: copySuccess ? '0 4px 15px -3px hsl(var(--success) / 0.4)' : '0 4px 15px -3px hsl(var(--accent-base) / 0.4)'
                    }}
                  >
                    {copySuccess ? (
                      <>
                        <Check size={16} /> Copied!
                      </>
                    ) : (
                      <>
                        <Clipboard size={16} /> Copy to Clipboard
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Embedded Spinner Keyframes */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
