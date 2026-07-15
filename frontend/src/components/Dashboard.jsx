import React from 'react';
import { Calendar, CheckSquare, Clock, Users, Tags, ArrowRight, MessageSquare, AlertTriangle, Play } from 'lucide-react';

export default function Dashboard({ meetings, tasks, ollamaStatus, setActiveTab, setSelectedMeetingId }) {
  const totalMeetings = meetings.length;
  const pendingTasks = tasks.filter(t => t.status !== 'Done').length;
  const completedTasks = tasks.filter(t => t.status === 'Done').length;
  
  // Get unique topics and people
  const uniqueTopics = new Set();
  const uniquePeople = new Set();
  meetings.forEach(m => {
    (m.topics || []).forEach(t => uniqueTopics.add(t));
    (m.people || []).forEach(p => uniquePeople.add(p));
  });

  const handleViewMeeting = (id) => {
    setSelectedMeetingId(id);
    setActiveTab('meeting-detail');
  };

  return (
    <div className="animated-fade-in">
      {/* Ollama Status Warning */}
      {!ollamaStatus.online && (
        <div className="glass-panel" style={{ padding: '20px', borderLeft: '4px solid hsl(var(--warning))', marginBottom: '24px', display: 'flex', gap: '16px', alignItems: 'center' }}>
          <AlertTriangle size={32} style={{ color: 'hsl(var(--warning))', flexShrink: 0 }} />
          <div>
            <h4 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '4px' }}>Ollama Local LLM is Offline</h4>
            <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '13px' }}>
              Your local AI synthesizer is offline. To process transcripts or use the Copilot chat, make sure Ollama is open and running on your Mac (e.g. <code>ollama serve</code> or opening the Ollama app).
            </p>
          </div>
        </div>
      )}

      {/* Metrics Row */}
      <div className="dashboard-grid" style={{ marginBottom: '32px' }}>
        <div className="glass-panel col-3" style={{ padding: '24px', display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'hsl(var(--accent-base) / 0.1)', color: 'hsl(var(--accent-base))' }}>
            <Calendar size={24} />
          </div>
          <div>
            <div style={{ color: 'hsl(var(--text-muted))', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Meetings</div>
            <div style={{ fontSize: '28px', fontWeight: '800', fontFamily: 'var(--font-display)', marginTop: '2px' }}>{totalMeetings}</div>
          </div>
        </div>

        <div className="glass-panel col-3" style={{ padding: '24px', display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'hsl(var(--warning) / 0.1)', color: 'hsl(var(--warning))' }}>
            <CheckSquare size={24} />
          </div>
          <div>
            <div style={{ color: 'hsl(var(--text-muted))', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pending Tasks</div>
            <div style={{ fontSize: '28px', fontWeight: '800', fontFamily: 'var(--font-display)', marginTop: '2px' }}>{pendingTasks}</div>
          </div>
        </div>

        <div className="glass-panel col-3" style={{ padding: '24px', display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'hsl(var(--success) / 0.1)', color: 'hsl(var(--success))' }}>
            <Users size={24} />
          </div>
          <div>
            <div style={{ color: 'hsl(var(--text-muted))', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Key Players</div>
            <div style={{ fontSize: '28px', fontWeight: '800', fontFamily: 'var(--font-display)', marginTop: '2px' }}>{uniquePeople.size}</div>
          </div>
        </div>

        <div className="glass-panel col-3" style={{ padding: '24px', display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'hsl(var(--cyan-base) / 0.1)', color: 'hsl(var(--cyan-base))' }}>
            <Tags size={24} />
          </div>
          <div>
            <div style={{ color: 'hsl(var(--text-muted))', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Topics</div>
            <div style={{ fontSize: '28px', fontWeight: '800', fontFamily: 'var(--font-display)', marginTop: '2px' }}>{uniqueTopics.size}</div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Recent Meetings Feed */}
        <div className="col-8">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Recent Meetings</h3>
            <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setActiveTab('meetings')}>
              View All <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {meetings.length === 0 ? (
              <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'hsl(var(--text-secondary))' }}>
                <Clock size={40} style={{ margin: '0 auto 16px', color: 'hsl(var(--text-muted))' }} />
                <h4 style={{ marginBottom: '4px', fontWeight: '600' }}>No Meetings Processed Yet</h4>
                <p style={{ fontSize: '13px', marginBottom: '16px' }}>Upload your first meeting transcript to begin generating summaries and linking connections.</p>
                <button className="btn btn-primary" onClick={() => setActiveTab('upload')}>
                  Process Transcript
                </button>
              </div>
            ) : (
              meetings.slice(0, 4).map(meeting => (
                <div key={meeting.id} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px', cursor: 'pointer' }} onClick={() => handleViewMeeting(meeting.id)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h4 style={{ fontSize: '16px', fontWeight: '700', color: 'hsl(var(--text-primary))', marginBottom: '2px' }}>{meeting.title}</h4>
                      <span style={{ fontSize: '12px', color: 'hsl(var(--text-muted))' }}>{meeting.date} &bull; {meeting.duration || 'Unknown duration'}</span>
                    </div>
                    <span style={{ fontSize: '12px', padding: '4px 8px', background: 'hsl(var(--bg-element))', borderRadius: '6px', color: 'hsl(var(--text-secondary))' }}>
                      {meeting.tasks ? meeting.tasks.length : 0} tasks
                    </span>
                  </div>

                  <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '13px', lineBreak: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {meeting.summary}
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', paddingTop: '8px', borderTop: '1px solid hsl(var(--color-border) / 0.3)' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {(meeting.topics || []).slice(0, 3).map(topic => (
                        <span key={topic} className="tag tag-cyan">{topic}</span>
                      ))}
                      {(meeting.people || []).slice(0, 3).map(person => (
                        <span key={person} className="tag tag-violet">{person}</span>
                      ))}
                    </div>
                    <span style={{ fontSize: '12px', color: 'hsl(var(--accent-base))', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
                      Inspect details <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sidebar Panel: Pending Action Items */}
        <div className="col-4">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700' }}>Active Tasks</h3>
            <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => setActiveTab('tasks')}>
              Task Board
            </button>
          </div>

          <div className="glass-panel" style={{ padding: '20px', minHeight: '300px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {tasks.filter(t => t.status !== 'Done').length === 0 ? (
              <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', color: 'hsl(var(--text-muted))' }}>
                <CheckSquare size={36} style={{ marginBottom: '12px' }} />
                <h5 style={{ color: 'hsl(var(--text-secondary))', fontWeight: '600' }}>All Caught Up!</h5>
                <p style={{ fontSize: '12px', maxWidth: '200px', margin: '4px auto 0' }}>No pending action items found across your transcripts.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '350px', overflowY: 'auto', paddingRight: '4px' }}>
                {tasks.filter(t => t.status !== 'Done').slice(0, 6).map(task => (
                  <div key={task.id} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '10px', background: 'hsl(var(--bg-space) / 0.5)', borderRadius: '8px', border: '1px solid hsl(var(--color-border) / 0.4)' }}>
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: task.status === 'In Progress' ? 'hsl(var(--warning))' : 'hsl(var(--text-muted))', marginTop: '6px', flexShrink: 0 }} />
                    <div style={{ flexGrow: 1 }}>
                      <p style={{ fontSize: '13px', fontWeight: '500', color: 'hsl(var(--text-primary))', lineHeight: '1.4' }}>{task.description}</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'hsl(var(--text-muted))', marginTop: '4px' }}>
                        <span>👤 {task.assignee}</span>
                        <span>📅 {task.deadline || 'No date'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ borderTop: '1px solid hsl(var(--color-border) / 0.5)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '12px', color: 'hsl(var(--text-secondary))', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MessageSquare size={14} style={{ color: 'hsl(var(--accent-base))' }} />
                <span>Ask Copilot anything about these tasks!</span>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', fontSize: '12px', padding: '8px 12px' }} onClick={() => setActiveTab('copilot')}>
                Ask Copilot Chat
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
