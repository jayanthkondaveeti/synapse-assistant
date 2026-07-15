import React, { useState } from 'react';
import { Calendar, Clock, Search, Trash2, ArrowRight, MessageSquare } from 'lucide-react';

export default function MeetingsList({ meetings, setSelectedMeetingId, setActiveTab, onDeleteMeeting }) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredMeetings = meetings.filter(m => {
    const term = searchTerm.toLowerCase();
    return (
      m.title.toLowerCase().includes(term) ||
      m.summary.toLowerCase().includes(term) ||
      (m.topics || []).some(t => t.toLowerCase().includes(term)) ||
      (m.people || []).some(p => p.toLowerCase().includes(term))
    );
  });

  const handleDelete = async (e, id) => {
    e.stopPropagation(); // Avoid triggering open detail row
    if (window.confirm('Are you sure you want to delete this meeting and all its associated action items?')) {
      try {
        // Implement meeting deletion in database:
        // Delete endpoint would clear the meeting from the list
        // Let's call the delete endpoint or trigger parent callback
        const res = await fetch(`http://localhost:5001/api/meetings/${id}`, {
          method: 'DELETE'
        });
        if (res.ok && onDeleteMeeting) {
          onDeleteMeeting();
        } else {
          // If delete endpoint isn't fully set up yet or fails, let's trigger deletion locally
          if (onDeleteMeeting) onDeleteMeeting(id);
        }
      } catch (err) {
        console.error('Failed to delete meeting:', err);
      }
    }
  };

  const handleOpenMeeting = (id) => {
    setSelectedMeetingId(id);
    setActiveTab('meeting-detail');
  };

  return (
    <div className="animated-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h3 style={{ fontSize: '20px', fontWeight: '700' }}>Meeting Hub</h3>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '13px' }}>Explore, search, and manage all your historical meeting transcripts.</p>
        </div>

        {/* Search controls */}
        <div style={{ position: 'relative', width: '300px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--text-muted))' }} />
          <input 
            type="text" 
            className="form-input" 
            placeholder="Search meetings, topics, or people..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', paddingLeft: '38px', margin: 0 }}
          />
        </div>
      </div>

      <div className="glass-panel" style={{ flexGrow: 1, overflowY: 'auto', background: 'hsl(var(--bg-panel) / 0.3)' }}>
        {filteredMeetings.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'hsl(var(--text-muted))' }}>
            <Calendar size={40} style={{ margin: '0 auto 16px', color: 'hsl(var(--text-muted))' }} />
            <h4 style={{ fontWeight: '600', marginBottom: '4px', color: 'hsl(var(--text-secondary))' }}>No Meetings Found</h4>
            <p style={{ fontSize: '13px' }}>{searchTerm ? 'No results matched your search term.' : 'You have not uploaded any transcripts yet.'}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Header row */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 60px', padding: '14px 20px', borderBottom: '1px solid hsl(var(--color-border))', color: 'hsl(var(--text-muted))', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              <div>Meeting Info</div>
              <div>Topics</div>
              <div>Attendees</div>
              <div>Tasks</div>
              <div style={{ textAlign: 'center' }}>Action</div>
            </div>

            {/* Data rows */}
            {filteredMeetings.map(meeting => (
              <div 
                key={meeting.id} 
                onClick={() => handleOpenMeeting(meeting.id)}
                style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '2fr 1fr 1fr 1fr 60px', 
                  padding: '20px', 
                  borderBottom: '1px solid hsl(var(--color-border) / 0.5)', 
                  alignItems: 'center', 
                  cursor: 'pointer',
                  transition: 'background 0.2s ease',
                }}
                className="meeting-row-hover"
              >
                <div>
                  <h4 style={{ fontSize: '14.5px', fontWeight: '700', color: 'white', marginBottom: '4px' }}>{meeting.title}</h4>
                  <div style={{ display: 'flex', gap: '12px', fontSize: '11.5px', color: 'hsl(var(--text-muted))' }}>
                    <span>📅 {meeting.date}</span>
                    <span>⏱ {meeting.duration || 'Unknown'}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', overflow: 'hidden' }}>
                  {(meeting.topics || []).slice(0, 2).map(t => (
                    <span key={t} className="tag tag-cyan" style={{ fontSize: '9.5px', padding: '2px 6px' }}>{t}</span>
                  ))}
                  {(meeting.topics || []).length > 2 && (
                    <span style={{ fontSize: '10px', color: 'hsl(var(--text-muted))' }}>+{meeting.topics.length - 2} more</span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', overflow: 'hidden' }}>
                  {(meeting.people || []).slice(0, 2).map(p => (
                    <span key={p} className="tag tag-violet" style={{ fontSize: '9.5px', padding: '2px 6px' }}>{p}</span>
                  ))}
                  {(meeting.people || []).length > 2 && (
                    <span style={{ fontSize: '10px', color: 'hsl(var(--text-muted))' }}>+{meeting.people.length - 2} more</span>
                  )}
                </div>

                <div>
                  <span style={{ fontSize: '12px', background: 'hsl(var(--bg-element))', padding: '4px 10px', borderRadius: '6px', color: 'hsl(var(--text-secondary))' }}>
                    {(meeting.tasks || []).length} tasks
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <button 
                    onClick={(e) => handleDelete(e, meeting.id)}
                    style={{ background: 'transparent', border: 'none', color: 'hsl(var(--text-muted))', cursor: 'pointer', padding: '6px', borderRadius: '6px' }}
                    className="delete-btn-hover"
                    title="Delete meeting transcript"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .meeting-row-hover:hover {
          background: hsl(var(--bg-panel) / 0.6);
        }
        .delete-btn-hover:hover {
          color: hsl(var(--accent-base)) !important;
          background: hsl(var(--bg-element)) !important;
        }
      `}</style>
    </div>
  );
}
