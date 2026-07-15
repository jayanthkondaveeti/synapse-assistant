import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import ollama from 'ollama';
import { 
  initDb, 
  getMeetings, 
  getMeetingById, 
  addMeeting, 
  deleteMeeting,
  getTasks, 
  updateTaskStatus, 
  deleteTask, 
  getKnowledgeGraph 
} from './db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'llama3';

app.use(cors());
app.use(express.json({ limit: '50mb' })); // Allow large transcripts

// Initialize Database
initDb();

// Helper: Check if Ollama is running and get available models
async function getOllamaModels() {
  try {
    const response = await ollama.list();
    return response.models || [];
  } catch (error) {
    console.warn('Ollama is not running or accessible:', error.message);
    return null;
  }
}

// --- API ENDPOINTS ---

// Get active Ollama status and models
app.get('/api/status', async (req, res) => {
  const models = await getOllamaModels();
  if (models === null) {
    return res.json({
      online: false,
      message: 'Ollama is offline. Please make sure the Ollama application is running on your Mac.',
      models: []
    });
  }
  return res.json({
    online: true,
    message: 'Ollama is online and ready.',
    models: models.map(m => m.name),
    defaultModel: DEFAULT_MODEL
  });
});

// List all meetings
app.get('/api/meetings', (req, res) => {
  try {
    res.json(getMeetings());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get a single meeting by ID
app.get('/api/meetings/:id', (req, res) => {
  try {
    const meeting = getMeetingById(req.params.id);
    if (!meeting) return res.status(404).json({ error: 'Meeting not found' });
    res.json(meeting);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Process transcript using Ollama
app.post('/api/process', async (req, res) => {
  const { title, date, duration, transcriptText, model } = req.body;

  if (!transcriptText || transcriptText.trim() === '') {
    return res.status(400).json({ error: 'Transcript text is required.' });
  }

  // 1. Check Ollama availability
  const modelsList = await getOllamaModels();
  if (!modelsList || modelsList.length === 0) {
    return res.status(503).json({ 
      error: 'Ollama server is not running, or no models are installed. Please open Ollama and run a model (e.g. `ollama run llama3`) before processing transcripts.' 
    });
  }

  // Select model: user specified -> environment default -> first available
  let selectedModel = model || DEFAULT_MODEL;
  const modelExists = modelsList.some(m => m.name.startsWith(selectedModel));
  if (!modelExists) {
    selectedModel = modelsList[0].name;
    console.log(`Preferred model not found. Defaulting to available model: ${selectedModel}`);
  }

  try {
    console.log(`Processing transcript using Ollama model: ${selectedModel}...`);

    const prompt = `You are a meeting analysis assistant.
Analyze the following meeting transcript. You must extract and return JSON matching this exact structure:
{
  "summary": "A concise paragraph summary of the meeting context and goals",
  "talkingPoints": ["Point 1 discussed...", "Point 2 discussed..."],
  "decisions": ["Decision 1 made...", "Decision 2 made..."],
  "tasks": [
    { "description": "Specific action item", "assignee": "Name of person responsible (or 'Unassigned')", "deadline": "Date/sprint or 'None'" }
  ],
  "people": ["Name 1", "Name 2"],
  "topics": ["Short project/topic label 1", "Short project/topic label 2"]
}

Rules:
- Be concise.
- Extract concrete tasks and decisions. If none are found, return empty arrays.
- Extract distinct project/topic names and people names.
- Return ONLY the raw JSON. Do not include markdown code block syntax (like \`\`\`json) or any explanations.

Transcript:
"""
${transcriptText}
"""`;

    // Make request to local Ollama with format: 'json'
    const response = await ollama.generate({
      model: selectedModel,
      prompt: prompt,
      format: 'json',
      options: {
        temperature: 0.1 // Keep it deterministic
      }
    });

    const parsedData = JSON.parse(response.response);

    // Save to local JSON Database
    const savedMeeting = addMeeting({
      title: title || `Meeting on ${date || new Date().toISOString().split('T')[0]}`,
      date: date,
      duration: duration,
      transcriptText: transcriptText,
      summary: parsedData.summary,
      decisions: parsedData.decisions,
      talkingPoints: parsedData.talkingPoints,
      tasks: parsedData.tasks,
      people: parsedData.people,
      topics: parsedData.topics
    });

    res.json({ success: true, meeting: savedMeeting });
  } catch (error) {
    console.error('Ollama processing failed:', error);
    res.status(500).json({ error: `Ollama error: ${error.message}` });
  }
});

// List all tasks
app.get('/api/tasks', (req, res) => {
  try {
    res.json(getTasks());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update task status
app.put('/api/tasks/:id', (req, res) => {
  const { status } = req.body;
  try {
    const updated = updateTaskStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: 'Task not found' });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a task
app.delete('/api/tasks/:id', (req, res) => {
  try {
    deleteTask(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a meeting
app.delete('/api/meetings/:id', (req, res) => {
  try {
    deleteMeeting(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get knowledge graph data
app.get('/api/graph', (req, res) => {
  try {
    res.json(getKnowledgeGraph());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Copilot Chat / Search RAG across meetings
app.post('/api/chat', async (req, res) => {
  const { query, model } = req.body;

  if (!query) {
    return res.status(400).json({ error: 'Query is required.' });
  }

  const modelsList = await getOllamaModels();
  if (!modelsList || modelsList.length === 0) {
    return res.status(503).json({ 
      error: 'Ollama server is offline. Start Ollama to chat.' 
    });
  }

  let selectedModel = model || DEFAULT_MODEL;
  const modelExists = modelsList.some(m => m.name.startsWith(selectedModel));
  if (!modelExists) {
    selectedModel = modelsList[0].name;
  }

  try {
    const meetings = getMeetings();
    const tasks = getTasks();

    // Context formatting
    let context = 'Below is a summary of all meetings recorded in the Synapse database:\n\n';
    meetings.forEach((m, idx) => {
      context += `${idx + 1}. [${m.date}] "${m.title}"\n`;
      context += `   - Summary: ${m.summary}\n`;
      context += `   - Decisions: ${m.decisions.join(' | ') || 'None'}\n`;
      const meetingTasks = tasks.filter(t => t.meetingId === m.id);
      if (meetingTasks.length > 0) {
        context += `   - Action Items: ${meetingTasks.map(t => `${t.description} (Assignee: ${t.assignee}, Status: ${t.status})`).join(' | ')}\n`;
      }
      context += '\n';
    });

    const systemPrompt = `You are "Synapse", a highly capable personal AI meeting synthesizer and workspace assistant.
Your goal is to answer the user's question by referencing the history of meetings, summaries, decisions, and tasks provided in the context below.

Rules:
1. Base your answer primarily on the provided meeting context.
2. If the user asks about tasks, timelines, decisions, or who is working on what, pull details from the relevant meetings.
3. Be structured, concise, and professional. Use markdown tables, bullet points, or bold text for readability.
4. If the context does not contain the answer, state that you couldn't find information in past meetings, but offer to explain what is missing.
5. Keep your tone helpful and clear.

Context:
"""
${context}
"""`;

    console.log(`Processing Copilot Query: "${query}" using ${selectedModel}...`);

    const response = await ollama.chat({
      model: selectedModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: query }
      ],
      options: {
        temperature: 0.3
      }
    });

    res.json({ response: response.message.content });
  } catch (error) {
    console.error('Ollama chat failed:', error);
    res.status(500).json({ error: `Ollama chat error: ${error.message}` });
  }
});

app.listen(PORT, () => {
  console.log(`Synapse Backend running on http://localhost:${PORT}`);
});
