# Synapse: Personal Meeting Synthesizer & Knowledge Graph

Synapse is a local, privacy-first personal assistant web application designed to help you organize and synthesize meeting transcripts, notes, and session summaries. It automatically extracts key talking points, decisions made, and action items, and connects them in a visual **Knowledge Graph** mapping topics, projects, people, and discussions across all your sessions.

Everything runs **100% locally** using a local SQLite/JSON database and **Ollama** for LLM capabilities. Your transcripts never leave your computer, keeping all corporate data safe and secure.

---

## Key Features

- **Dashboard**: Unified workspace analytics showing meeting frequencies, active topics, key players, and upcoming task deadlines.
- **AI Transcript Processor**: Paste transcripts or text notes, choose an installed local Ollama model, and automatically generate parsed structured data.
- **Action Center**: Interactive Kanban board (Todo, In Progress, Done) to manage extracted tasks.
- **AI Status Drafts**: Click a task to automatically draft copyable Slack or email progress updates using Ollama and the meeting context.
- **Synaptic Knowledge Graph**: Interactive visual column-based network mapping Topics, Meetings, and People together, with hover trace highlights.
- **Cross-Meeting Copilot**: A semantic chat assistant to query historical meeting contexts, summaries, and action items.

---

## Project Structure

```
synapse-assistant/
├── backend/
│   ├── data/
│   │   └── db.json       # Pure JS local JSON database storage
│   ├── db.js             # Local database query controller
│   ├── server.js         # Express server routing & Ollama client API
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Dashboard.jsx
    │   │   ├── MeetingsList.jsx
    │   │   ├── MeetingProcessor.jsx
    │   │   ├── MeetingDetail.jsx
    │   │   ├── ActionCenter.jsx
    │   │   ├── KnowledgeGraph.jsx
    │   │   └── CopilotChat.jsx
    │   ├── App.jsx       # Root router & layout
    │   ├── index.css     # Dark-mode HSL design system
    │   └── main.jsx
    ├── index.html
    └── package.json
```

---

## Getting Started

### Prerequisites

1. **Node.js** (v18 or higher recommended)
2. **Ollama** installed on your Mac/Computer. 
   - Download it from [ollama.com](https://ollama.com).
   - Ensure Ollama is running (app opened or running in menu bar).
   - Pull at least one LLM model (e.g. `llama3` or `mistral` or `gemma2`):
     ```bash
     ollama pull llama3
     ```

### Installation

Clone this repository and install package dependencies in both the backend and frontend folders.

```bash
# Clone the repository
git clone <your-github-repo-url>
cd synapse-assistant

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### Running the Application

For the best experience, start both the backend and frontend concurrently:

1. **Start the Backend Server**:
   ```bash
   cd backend
   npm start
   ```
   The API server will launch at `http://localhost:5001`. It will verify that Ollama is online and display loaded meetings.

2. **Start the Frontend Development Server**:
   ```bash
   cd ../frontend
   npm run dev
   ```
   Open `http://localhost:5173` in your browser to access the Synapse dashboard.

---

## Customizing LLM Models

By default, Synapse looks for `llama3` on your Ollama server. You can change this behavior in two ways:
- **Default model**: Set the `OLLAMA_MODEL` environment variable in a `.env` file in the `backend/` folder:
  ```env
  OLLAMA_MODEL=mistral
  ```
- **In-App Selection**: When uploading a transcript, the processor dropdown automatically lists all models currently pulled on your local Ollama server, allowing you to select and test different LLMs on-the-fly.

---

## License

MIT License. See [LICENSE](LICENSE) for details.
