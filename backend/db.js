import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

// Default database structure
const DEFAULT_DATA = {
  meetings: [],
  tasks: [],
  people: [],
  topics: []
};

// In-memory data cache
let dbData = { ...DEFAULT_DATA };

// Helper to ensure database directory and file exist
export function initDb() {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }

    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DATA, null, 2), 'utf-8');
      dbData = { ...DEFAULT_DATA };
      console.log('Database initialized successfully.');
    } else {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      dbData = JSON.parse(raw);
      // Ensure all fields exist
      dbData.meetings = dbData.meetings || [];
      dbData.tasks = dbData.tasks || [];
      dbData.people = dbData.people || [];
      dbData.topics = dbData.topics || [];
      console.log(`Database loaded. Loaded ${dbData.meetings.length} meetings, ${dbData.tasks.length} tasks.`);
    }
  } catch (error) {
    console.error('Failed to initialize database, using memory store fallback:', error);
  }
}

// Save memory state to disk
function saveDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(dbData, null, 2), 'utf-8');
  } catch (error) {
    console.error('Failed to write database to disk:', error);
  }
}

// --- MEETINGS ---

export function getMeetings() {
  // Return meetings sorted by date descending
  return [...dbData.meetings].sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function getMeetingById(id) {
  const meeting = dbData.meetings.find(m => m.id === id);
  if (!meeting) return null;

  // Hydrate tasks, people, and topics
  const tasks = dbData.tasks.filter(t => t.meetingId === id);
  return {
    ...meeting,
    tasks
  };
}

export function addMeeting({ title, date, duration, transcriptText, summary, decisions, talkingPoints, tasks = [], people = [], topics = [] }) {
  const id = 'meeting_' + Math.random().toString(36).substring(2, 11);
  const newMeeting = {
    id,
    title: title || `Meeting on ${date}`,
    date: date || new Date().toISOString().split('T')[0],
    duration: duration || 'Unknown',
    transcriptText: transcriptText || '',
    summary: summary || '',
    decisions: decisions || [],
    talkingPoints: talkingPoints || [],
    people: people || [],
    topics: topics || []
  };

  dbData.meetings.push(newMeeting);

  // Add tasks
  tasks.forEach(task => {
    const taskId = 'task_' + Math.random().toString(36).substring(2, 11);
    dbData.tasks.push({
      id: taskId,
      meetingId: id,
      meetingTitle: newMeeting.title,
      meetingDate: newMeeting.date,
      description: task.description || task,
      assignee: task.assignee || 'Unassigned',
      deadline: task.deadline || 'None',
      status: task.status || 'Todo'
    });
  });

  // Add unique people
  people.forEach(personName => {
    if (!personName) return;
    const trimmed = personName.trim();
    if (!dbData.people.some(p => p.toLowerCase() === trimmed.toLowerCase())) {
      dbData.people.push(trimmed);
    }
  });

  // Add unique topics
  topics.forEach(topicName => {
    if (!topicName) return;
    const trimmed = topicName.trim();
    if (!dbData.topics.some(t => t.toLowerCase() === trimmed.toLowerCase())) {
      dbData.topics.push(trimmed);
    }
  });

  saveDb();
  return getMeetingById(id);
}

export function deleteMeeting(id) {
  dbData.meetings = dbData.meetings.filter(m => m.id !== id);
  dbData.tasks = dbData.tasks.filter(t => t.meetingId !== id);
  saveDb();
  return true;
}

// --- TASKS ---

export function getTasks() {
  return dbData.tasks;
}

export function updateTaskStatus(id, status) {
  const task = dbData.tasks.find(t => t.id === id);
  if (!task) return null;

  task.status = status; // 'Todo', 'In Progress', 'Done'
  saveDb();
  return task;
}

export function deleteTask(id) {
  dbData.tasks = dbData.tasks.filter(t => t.id !== id);
  saveDb();
  return true;
}

// --- KNOWLEDGE GRAPH DATA ---

export function getKnowledgeGraph() {
  const nodes = [];
  const links = [];
  const nodeSet = new Set();

  // 1. Add meetings as nodes
  dbData.meetings.forEach(m => {
    const id = m.id;
    if (!nodeSet.has(id)) {
      nodes.push({ id, label: m.title, type: 'meeting', date: m.date });
      nodeSet.has(id);
    }

    // 2. Add people as nodes and connect to meetings
    if (m.people) {
      m.people.forEach(p => {
        const personId = `person_${p.replace(/\s+/g, '_').toLowerCase()}`;
        if (!nodeSet.has(personId)) {
          nodes.push({ id: personId, label: p, type: 'person' });
          nodeSet.add(personId);
        }
        links.push({ source: id, target: personId, relation: 'participated' });
      });
    }

    // 3. Add topics as nodes and connect to meetings
    if (m.topics) {
      m.topics.forEach(t => {
        const topicId = `topic_${t.replace(/\s+/g, '_').toLowerCase()}`;
        if (!nodeSet.has(topicId)) {
          nodes.push({ id: topicId, label: t, type: 'topic' });
          nodeSet.add(topicId);
        }
        links.push({ source: id, target: topicId, relation: 'discussed' });
      });
    }
  });

  return { nodes, links };
}
