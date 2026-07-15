import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  CalendarRange, 
  UploadCloud, 
  CheckSquare, 
  Network, 
  MessageSquare,
  Cpu,
  RefreshCw
} from 'lucide-react';

import Dashboard from './components/Dashboard';
import MeetingsList from './components/MeetingsList';
import MeetingProcessor from './components/MeetingProcessor';
import MeetingDetail from './components/MeetingDetail';
import ActionCenter from './components/ActionCenter';
import KnowledgeGraph from './components/KnowledgeGraph';
import CopilotChat from './components/CopilotChat';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [meetings, setMeetings] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState(null);
  const [ollamaStatus, setOllamaStatus] = useState({
    online: false,
    message: 'Connecting to server...',
    models: [],
    defaultModel: ''
  });
  const [loading, setLoading] = useState(true);

  const fetchMeetings = async () => {
    try {
      const res = await fetch('http://localhost:5001/api/meetings');
      if (res.ok) {
        const data = await res.json();
        setMeetings(data);
      }
    } catch (err) {
      console.error('Failed to fetch meetings:', err);
    }
  };

  const fetchTasks = async () => {
    try {
      const res = await fetch('http://localhost:5001/api/tasks');
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    }
  };

  const fetchOllamaStatus = async () => {
    try {
      const res = await fetch('http://localhost:5001/api/status');
      if (res.ok) {
        const data = await res.json();
        setOllamaStatus(data);
      } else {
        setOllamaStatus({
          online: false,
          message: 'Server responded with an error.',
          models: [],
          defaultModel: ''
        });
      }
    } catch (err) {
      setOllamaStatus({
        online: false,
        message: 'Could not connect to backend server. Make sure it is running on port 5001.',
        models: [],
        defaultModel: ''
      });
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    await Promise.all([fetchMeetings(), fetchTasks(), fetchOllamaStatus()]);
    setLoading(false);
  };

  useEffect(() => {
    handleRefresh();
    // Poll Ollama status every 20 seconds
    const interval = setInterval(fetchOllamaStatus, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleProcessSuccess = (meetingId) => {
    setSelectedMeetingId(meetingId);
    handleRefresh();
    setActiveTab('meeting-detail');
  };

  const handleDeleteMeetingSuccess = () => {
    handleRefresh();
    setActiveTab('meetings');
  };

  const getHeaderTitle = () => {
    switch (activeTab) {
      case 'dashboard': return 'Workspace Overview';
      case 'meetings': return 'Meeting Hub';
      case 'upload': return 'Process Transcript';
      case 'tasks': return 'Action Center';
      case 'graph': return 'Knowledge Graph';
      case 'copilot': return 'Copilot Chat';
      case 'meeting-detail': return 'Meeting Details';
      default: return 'Synapse Workspace';
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div style={{ display: 'flex', alignItems: 'center', justifyCenter: 'center', width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, hsl(var(--accent-base)) 0%, hsl(var(--violet-base)) 100%)', color: 'white', fontWeight: '800', fontSize: '18px', paddingLeft: '7px' }}>S</div>
          <h1>SYNAPSE</h1>
        </div>

        <nav className="sidebar-nav">
          <div 
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </div>

          <div 
            className={`nav-item ${activeTab === 'meetings' ? 'active' : ''}`}
            onClick={() => setActiveTab('meetings')}
          >
            <CalendarRange size={18} />
            <span>Meeting Hub</span>
          </div>

          <div 
            className={`nav-item ${activeTab === 'upload' ? 'active' : ''}`}
            onClick={() => setActiveTab('upload')}
          >
            <UploadCloud size={18} />
            <span>Process Transcript</span>
          </div>

          <div 
            className={`nav-item ${activeTab === 'tasks' ? 'active' : ''}`}
            onClick={() => setActiveTab('tasks')}
          >
            <CheckSquare size={18} />
            <span>Action Center</span>
          </div>

          <div 
            className={`nav-item ${activeTab === 'graph' ? 'active' : ''}`}
            onClick={() => setActiveTab('graph')}
          >
            <Network size={18} />
            <span>Knowledge Graph</span>
          </div>

          <div 
            className={`nav-item ${activeTab === 'copilot' ? 'active' : ''}`}
            onClick={() => setActiveTab('copilot')}
          >
            <MessageSquare size={18} />
            <span>Copilot Chat</span>
          </div>
        </nav>

        <div className="sidebar-footer">
          {/* Status Pill */}
          <div className="status-pill" title={ollamaStatus.message}>
            <div className={`status-dot ${ollamaStatus.online ? 'online' : 'offline'}`} />
            <span style={{ fontSize: '11px', fontWeight: '600', color: 'hsl(var(--text-secondary))', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '180px' }}>
              {ollamaStatus.online ? `Ollama: ${ollamaStatus.defaultModel || 'Online'}` : 'Ollama Offline'}
            </span>
          </div>

          <button 
            className="btn btn-secondary" 
            style={{ width: '100%', padding: '6px', fontSize: '11px', display: 'flex', gap: '6px' }}
            onClick={handleRefresh}
            disabled={loading}
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} style={{ animation: loading ? 'spin 1.5s linear infinite' : 'none' }} />
            <span>Sync Workspace</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <main className="workspace">
        <header className="workspace-header">
          <div className="workspace-title">
            <h2>{getHeaderTitle()}</h2>
          </div>
        </header>

        <div className="workspace-content">
          {activeTab === 'dashboard' && (
            <Dashboard 
              meetings={meetings}
              tasks={tasks}
              ollamaStatus={ollamaStatus}
              setActiveTab={setActiveTab}
              setSelectedMeetingId={setSelectedMeetingId}
            />
          )}

          {activeTab === 'meetings' && (
            <MeetingsList 
              meetings={meetings}
              setSelectedMeetingId={setSelectedMeetingId}
              setActiveTab={setActiveTab}
              onDeleteMeeting={handleDeleteMeetingSuccess}
            />
          )}

          {activeTab === 'upload' && (
            <MeetingProcessor 
              ollamaStatus={ollamaStatus}
              onProcessSuccess={handleProcessSuccess}
            />
          )}

          {activeTab === 'tasks' && (
            <ActionCenter 
              tasks={tasks}
              onUpdateTask={fetchTasks}
              setSelectedMeetingId={setSelectedMeetingId}
              setActiveTab={setActiveTab}
              ollamaStatus={ollamaStatus}
            />
          )}

          {activeTab === 'graph' && (
            <KnowledgeGraph 
              setSelectedMeetingId={setSelectedMeetingId}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === 'copilot' && (
            <CopilotChat 
              ollamaStatus={ollamaStatus}
            />
          )}

          {activeTab === 'meeting-detail' && (
            <MeetingDetail 
              meetingId={selectedMeetingId}
              onBack={() => setActiveTab('dashboard')}
              onUpdateTask={fetchTasks}
            />
          )}
        </div>
      </main>
      
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
