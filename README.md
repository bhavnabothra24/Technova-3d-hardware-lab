# TECHNOVA – AI-Powered 3D Computer Hardware Learning Lab

> *Explore Hardware. Understand Technology. Build Intelligence.*

TECHNOVA is a full-stack educational web application built for Computer Engineering students to inspect internal desktop computer hardware in interactive 3D, learn computer architecture, trace inter-component data flow, practice 8-step virtual PC assembly, take quizzes, and interact with a Gemini-powered AI Hardware Tutor.

---

## Core Modules

1. **Home Dashboard** — Real-time SQLite progress metrics, recently explored components, recommended topics, and direct lab launchers.
2. **Interactive 3D Hardware Lab** — Three.js procedural PBR desktop computer model featuring all 10 clickable components (Motherboard, CPU, RAM, GPU, SSD, HDD, Power Supply Unit, Cooling Fans, CPU Cooler, Computer Case), studio lighting, smooth camera presets, continuous Exploded View mode, and projected component labels.
3. **Component Explorer & Data-Flow Lab** — Detailed educational guides for all 10 components, side-by-side comparison matrices (SSD vs HDD, RAM vs ROM, CPU vs GPU), and an interactive conceptual Data-Flow Visualizer (`Input → RAM → CPU → Output`).
4. **Virtual Computer Assembly Lab** — Guided 8-step desktop PC build simulator with drag-and-drop or click-to-place installation, socket/memory compatibility validation, and persistent SQLite progress tracking.
5. **TECHNOVA AI TUTOR** — Server-side Google Gemini conversational hardware assistant with suggested questions, exam revision note generation, chat history persistence, and transparent Demo Mode fallback.
6. **AI Hardware Quizzes** — Topic/difficulty/count quiz generator (Multiple Choice, True/False, Component Identification), one-question-at-a-time runner with explanations, and saved score history.
7. **My Learning Progress** — Recharts analytics dashboard (Quiz Performance, Topic Completion, Daily Activity) backed by SQLite with an explicit Demo Sample Data toggle.

---

## Architecture & Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts
- **3D Engine**: Three.js (`WebGLRenderer`, `OrbitControls`, `RoomEnvironment`, procedural `CanvasTexture` PBR materials)
- **Backend**: Node.js + Express (`server.ts`, adapted cleanly for the Google AI Studio Node runtime)
- **AI Engine**: Google Gemini SDK (`@google/genai`) called exclusively server-side
- **Database**: Persistent SQLite via Node.js `node:sqlite` (`data/technova.db`) with parameterized prepared statements across `users`, `components`, `topics`, `quiz_results`, `learning_progress`, `chat_history`, `assembly_progress`, and `recent_components`.

---

## Local Installation & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
   *(In Google AI Studio, configure `GEMINI_API_KEY` inside **Settings > Secrets**—never expose it in frontend code.)*
3. Run the full-stack development server (port 3000):
   ```bash
   npm run dev
   ```
4. Run unit tests for assembly & quiz logic:
   ```bash
   npx --yes tsx --test src/utils/assemblyLogic.test.ts src/utils/quizLogic.test.ts
   ```
5. Build and start for production:
   ```bash
   npm run build
   npm run start
   ```

---

## REST API Endpoints

- `GET /api/components` & `GET /api/components/:id`
- `GET /api/topics`
- `GET /api/dashboard`
- `GET /api/progress` & `POST /api/progress`
- `GET /api/assembly/progress` & `POST /api/assembly/progress`
- `POST /api/ai/chat`, `GET /api/ai/chat/history`, `DELETE /api/ai/chat/history`
- `POST /api/ai/explain`
- `POST /api/ai/generate-quiz`
- `POST /api/quiz/submit` & `GET /api/quiz/history`
