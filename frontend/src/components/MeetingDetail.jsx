import React, { useState, useEffect } from 'react';
import { Clock, Calendar, CheckSquare, MessageSquare, ArrowLeft, Users, Tag, Award, PlayCircle } from 'lucide-react';

export default function MeetingDetail({ meetingId, onBack, onUpdateTask }) {
  const [meeting, setMeeting] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');
  const [loading, setLoading] = useState(true);

  const fetchMeetingDetails = async () => {
    try {
      setLoading(true);
      const res = await fetch(`http://localhost:5001/api/meetings/${meetingId}`);
      if (!res.ok) throw new Error('Meeting not found');
      const data = await res.json();
      setMeeting(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (meetingId) {
      fetchMeetingDetails();
    }
  }, [meetingId]);

  const handleToggleTaskStatus = async (taskId, currentStatus) => {
    const nextStatus = currentStatus === 'Todo' ? 'In Progress' : currentStatus === 'In Progress' ? 'Done' : 'Todo';
    try {
      const res = await fetch(`http://localhost:5001/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        // Refresh detail state
        fetchMeetingDetails();
        if (onUpdateTask) onUpdateTask();
      }
    } catch (err) {
      console.error('Failed to update task:', err);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px', color: 'hsl(var(--text-muted))' }}>
        <span>Loading meeting details...</span>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <p style={{ color: 'hsl(var(--warning))' }}>Meeting not found.</p>
        <button className="btn btn-secondary" style={{ marginTop: '16px' }} onClick={onBack}>Back to Dashboard</button>
      </div>
    );
  }

  return (
    <div className="animated-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
        <button className="btn btn-secondary" style={{ padding: '8px 12px' }} onClick={onBack}>
          <ArrowLeft size={16} /> Back
        </button>
        <div>
          <h3 style={{ fontSize: '20px', fontWeight: '700' }}>{meeting.title}</h3>
          <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: 'hsl(var(--text-secondary))', marginTop: '2px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={13} /> {meeting.date}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={13} /> {meeting.duration || 'Unknown'}</span>
          </div>
        </div>
      </div>

      {/* Main Split-Pane Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '24px', flexGrow: 1, minHeight: 0, overflow: 'hidden' }}>
        
        {/* Left Pane: Original Transcript */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', padding: '24px', overflow: 'hidden' }}>
          <h4 style={{ fontSize: '16px', fontWeight: '700', borderBottom: '1px solid hsl(var(--color-border) / 0.5)', paddingBottom: '12px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PlayCircle size={16} style={{ color: 'hsl(var(--accent-base))' }} /> Full Transcript
          </h4>
          <div style={{ flexGrow: 1, overflowY: 'auto', paddingRight: '8px', fontSize: '13px', color: 'hsl(var(--text-secondary))', whiteSpace: 'pre-wrap', lineHeight: '1.7' }}>
            {meeting.transcriptText || "No transcript text available for this meeting."}
          </div>
        </div>

        {/* Right Pane: AI Synthesized Tabs */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', padding: '24px', overflow: 'hidden' }}>
          
          {/* Tab Selector */}
          <div style={{ display: 'flex', gap: '4px', borderBottom: '1px solid hsl(var(--color-border) / 0.5)', paddingBottom: '10px', marginBottom: '20px', overflowX: 'auto' }}>
            {['summary', 'talkingPoints', 'decisions', 'tasks', 'entities'].map(tab => (
              <button 
                key={tab} 
                className={`btn ${activeTab === tab ? 'btn-primary' : 'btn-secondary'}`}
                style={{ 
                  padding: '6px 12px', 
                  fontSize: '12px',
                  background: activeTab === tab ? 'hsl(var(--accent-base))' : 'transparent',
                  borderColor: activeTab === tab ? 'transparent' : 'transparent',
                  color: activeTab === tab ? 'white' : 'hsl(var(--text-secondary))'
                }}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'summary' && 'Summary'}
                {tab === 'talkingPoints' && 'Talking Points'}
                {tab === 'decisions' && 'Decisions'}
                {tab === 'tasks' && `Tasks (${meeting.tasks ? meeting.tasks.length : 0})`}
                {tab === 'entities' && 'Graph Links'}
              </button>
            ))}
          </div>

          {/* Tab Content Window */}
          <div style={{ flexGrow: 1, overflowY: 'auto', paddingRight: '4px' }}>
            
            {/* Tab: Summary */}
            {activeTab === 'summary' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ background: 'hsl(var(--bg-space) / 0.5)', border: '1px solid hsl(var(--color-border) / 0.3)', padding: '20px', borderRadius: '12px', lineHeight: '1.6', fontSize: '14px', color: 'hsl(var(--text-primary))' }}>
                  {meeting.summary || "No summary generated."}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '10px' }}>
                  <div style={{ flex: '1 1 200px', background: 'hsl(var(--bg-space) / 0.3)', padding: '16px', borderRadius: '10px', border: '1px solid hsl(var(--color-border) / 0.2)' }}>
                    <div style={{ fontSize: '11px', color: 'hsl(var(--text-muted))', fontWeight: '700', textTransform: 'uppercase', marginBottom: '8px' }}>Participants</div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {meeting.people && meeting.people.length > 0 ? (
                        meeting.people.map(p => <span key={p} className="tag tag-violet">{p}</span>)
                      ) : (
                        <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>None extracted</span>
                      )}
                    </div>
                  </div>
                  <div style={{ flex: '1 1 200px', background: 'hsl(var(--bg-space) / 0.3)', padding: '16px', borderRadius: '10px', border: '1px solid hsl(var(--color-border) / 0.2)' }}>
                    <div style={{ fontSize: '11px', color: 'hsl(var(--text-muted))', fontWeight: '700', textTransform: 'uppercase', marginBottom: '8px' }}>Project Tags</div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {meeting.topics && meeting.topics.length > 0 ? (
                        meeting.topics.map(t => <span key={t} className="tag tag-cyan">{t}</span>)
                      ) : (
                        <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>None extracted</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Talking Points */}
            {activeTab === 'talkingPoints' && (
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingLeft: '16px', fontSize: '13.5px' }}>
                {meeting.talkingPoints && meeting.talkingPoints.length > 0 ? (
                  meeting.talkingPoints.map((point, i) => (
                    <li key={i} style={{ color: 'hsl(var(--text-secondary))' }}>
                      <strong style={{ color: 'hsl(var(--text-primary))' }}>{point}</strong>
                    </li>
                  ))
                ) : (
                  <p style={{ color: 'hsl(var(--text-muted))' }}>No talking points extracted.</p>
                )}
              </ul>
            )}

            {/* Tab: Decisions */}
            {activeTab === 'decisions' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {meeting.decisions && meeting.decisions.length > 0 ? (
                  meeting.decisions.map((dec, i) => (
                    <div key={i} style={{ display: 'flex', gap: '12px', background: 'hsl(var(--bg-space) / 0.5)', padding: '14px 16px', borderRadius: '10px', borderLeft: '3px solid hsl(var(--accent-base))' }}>
                      <Award size={18} style={{ color: 'hsl(var(--accent-base))', flexShrink: 0, marginTop: '2px' }} />
                      <span style={{ fontSize: '13px', fontWeight: '500', color: 'hsl(var(--text-primary))' }}>{dec}</span>
                    </div>
                  ))
                ) : (
                  <p style={{ color: 'hsl(var(--text-muted))', padding: '10px' }}>No specific decisions extracted.</p>
                )}
              </div>
            )}

            {/* Tab: Tasks */}
            {activeTab === 'tasks' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {!meeting.tasks || meeting.tasks.length === 0 ? (
                  <p style={{ color: 'hsl(var(--text-muted))', padding: '10px' }}>No action items extracted from this meeting.</p>
                ) : (
                  meeting.tasks.map(task => {
                    const taskBg = task.status === 'Done' ? 'rgba(16, 185, 129, 0.05)' : 'hsl(var(--bg-space) / 0.5)';
                    const taskBorder = task.status === 'Done' ? 'rgba(16, 185, 129, 0.15)' : 'hsl(var(--color-border) / 0.3)';
                    const statusText = task.status === 'Done' ? 'Completed' : task.status === 'In Progress' ? 'In Progress' : 'Pending';
                    const statusColor = task.status === 'Done' ? 'hsl(var(--success))' : task.status === 'In Progress' ? 'hsl(var(--warning))' : 'hsl(var(--text-muted))';

                    return (
                      <div 
                        key={task.id} 
                        style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center', 
                          background: taskBg, 
                          border: `1px solid ${taskBorder}`, 
                          padding: '14px 16px', 
                          borderRadius: '10px', 
                          gap: '12px'
                        }}
                      >
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                          <input 
                            type="checkbox" 
                            checked={task.status === 'Done'}
                            onChange={() => handleToggleTaskStatus(task.id, task.status)}
                            style={{ 
                              width: '16px', 
                              height: '16px', 
                              borderRadius: '4px', 
                              accentColor: 'hsl(var(--success))', 
                              cursor: 'pointer',
                              marginTop: '2px'
                            }}
                          />
                          <div>
                            <span 
                              style={{ 
                                fontSize: '13px', 
                                fontWeight: '500', 
                                color: task.status === 'Done' ? 'hsl(var(--text-muted))' : 'hsl(var(--text-primary))',
                                textDecoration: task.status === 'Done' ? 'line-through' : 'none'
                              }}
                            >
                              {task.description}
                            </span>
                            <div style={{ display: 'flex', gap: '12px', fontSize: '11px', color: 'hsl(var(--text-muted))', marginTop: '4px' }}>
                              <span>👤 {task.assignee}</span>
                              <span>📅 Deadline: {task.deadline || 'None'}</span>
                            </div>
                          </div>
                        </div>

                        {/* Interactive Status Tag */}
                        <span 
                          onClick={() => handleToggleTaskStatus(task.id, task.status)}
                          style={{ 
                            fontSize: '11px', 
                            fontWeight: '600', 
                            padding: '4px 8px', 
                            background: 'hsl(var(--bg-element))', 
                            borderRadius: '6px', 
                            color: statusColor, 
                            border: `1px solid ${statusColor}20`,
                            cursor: 'pointer',
                            userSelect: 'none'
                          }}
                        >
                          {statusText}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Tab: Entities Graph Connections */}
            {activeTab === 'entities' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <h5 style={{ fontSize: '12px', color: 'hsl(var(--text-muted))', fontWeight: '700', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Users size={12} /> People Linked to this Meeting
                  </h5>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {meeting.people && meeting.people.map(p => (
                      <span key={p} className="tag tag-violet" style={{ fontSize: '12px', padding: '6px 12px' }}>
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ borderTop: '1px solid hsl(var(--color-border) / 0.3)', paddingTop: '16px' }}>
                  <h5 style={{ fontSize: '12px', color: 'hsl(var(--text-muted))', fontWeight: '700', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Tag size={12} /> Discussed Topics
                  </h5>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {meeting.topics && meeting.topics.map(t => (
                      <span key={t} className="tag tag-cyan" style={{ fontSize: '12px', padding: '6px 12px' }}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ background: 'hsl(var(--bg-space) / 0.4)', padding: '16px', borderRadius: '10px', fontSize: '12px', color: 'hsl(var(--text-secondary))', border: '1px solid hsl(var(--color-border) / 0.3)', marginTop: '10px' }}>
                  💡 These entities are registered in the **Knowledge Graph**. Click on the Knowledge Graph tab in the sidebar to visualize how this meeting connects to other sessions through these shared people and topics.
                </div>
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
