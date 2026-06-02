# FlowMind AI Visual Workflow Automation Platform

FlowMind is a visual, AI-powered workflow automation platform designed to enable small businesses to automate complex logic paths (such as lead scoring, email triggers, sentiment analysis, database storage, and Slack alerts) using an interactive drag-and-drop React Flow canvas on the front end, coupled with a step-by-step DAG compilation execution engine powered by FastAPI on the back end.

---

## Technical Stack Overview

### Frontend
- **Framework**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS
- **Visual Builder**: React Flow (custom nodes, custom double conditional sockets handles, animated edge playbacks)
- **API Client**: Axios with global auto-attaching JWT Interceptors

### Backend
- **Framework**: Python FastAPI
- **Security**: JWT tokens, bcrypt cryptography password hashing, dependency guards
- **Execution Engine**: Asynchronous recursive template-interpolator DAG execution queue engine
- **AI Integration**: OpenAI client + Smart Simulator Fallback (evaluates sentiment, summaries, lead tiers locally if API keys are missing)
- **Database**: Unified SQLAlchemy ORM default mapped to local SQLite (`flowmind.db`) with dynamic auto-fallback switch to PostgreSQL

---

## Node Block Dictionary

| Group | Node Type | Purpose / Description | Config Properties |
| --- | --- | --- | --- |
| **Triggers** | Manual Trigger | Bootstraps execution on Play click | None |
| | Email Trigger | Simulates Gmail inbox folder polling | Folder, poll rate |
| | Schedule Clock | Triggers flows using Cron expressions | Cron String (`*/5 * * * *`) |
| | Webhook POST | Exposes endpoint to receive HTTP payloads | Exposes target endpoint URL |
| **AI Agents** | AI Lead Scorer | Segregates context into High/Med/Low priority | Evaluates template keys |
| | AI Summarizer | Extracts text highlights | Target text string |
| | AI Sentiment | Evaluates text into Positive/Neutral/Negative | Target text |
| | AI Content Gen | Drafts custom replies or email replies | Context instruction prompt |
| **Actions** | Send Email | Mocks outbound SMTP dispatcher | recipient email, body template |
| | Database Output | Appends row layout to local databases log | Table name, row JSON |
| | Notification | Dispatches Slack/Telegram payloads | Channel name, webhook url |
| | Create Task | Creates workspace reminder task | Task card title |
| **Logic** | If / Else | Conditional branch router (True vs False) | left value, operator, right value |
| | Filter Array | Sub-filters JSON array objects lists | Target key, match value |
| | Delay Timer | Sleep execution asynchronously | Delay duration seconds |

---

## Local Developer Onboarding Setup

### 1. Running Backend Server
Ensure Python 3.10+ is active.

```bash
cd backend
# Create virtual environment
python -m venv venv
# Activate virtual environment (Windows Powershell)
.\venv\Scripts\Activate.ps1

# Install requirements
pip install -r requirements.txt

# Run server
python run.py
```
FastAPI interactive Swagger UI is live at: `http://localhost:8000/docs`

#### Environment Configuration (.env)
Provide variables in an `.env` file inside `backend/` or export directly:
```bash
SECRET_KEY=super-secret-key-change-in-production-123456
DATABASE_URL=sqlite:///./flowmind.db
OPENAI_API_KEY=your-openai-api-key-optional
```
*Note: If `OPENAI_API_KEY` is not provided, FlowMind automatically triggers its **Smart Context Simulator** so AI nodes score leads and categorize sentiment out-of-the-box!*

---

### 2. Running Frontend Client
Ensure Node.js 18+ is active.

```bash
cd frontend
# Install dependencies
npm install

# Run Vite dev client
npm run dev
```
React web builder is live at: `http://localhost:5173/`

#### Initial Demo Sign In
We have supplied quick-demo admin credentials on the Login screen:
- **Email**: `admin@flowmind.co`
- **Password**: `admin1234`
*(Or sign up immediately as a new developer. First workflow templates are loaded automatically!)*

---

### 3. Deploying using Docker Container
Run both backend databases and frontend lightweight Nginx configurations:

```bash
# Build and deploy compose cluster
docker-compose up --build
```
- Frontend client host on: `http://localhost:3000`
- Backend API host on: `http://localhost:8000`
