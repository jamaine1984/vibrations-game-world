# Vibrations Game World

AI-powered 3D world generator with automatic saving and instant downloads.

## Features

- 🎨 **AI World Generation** - Create 3D game worlds with natural language
- 💾 **Auto-Save** - Automatic saves every 10 seconds to Firebase
- 📥 **Instant Download** - Download worlds as GLB, JSON, or ZIP
- 🎮 **3D Editor** - Real-time world editing with Three.js
- 🤖 **AI Agent** - Multi-step tool calling for complex world generation
- 🔥 **Firebase ML Kit** - Enhanced generation with machine learning

## Tech Stack

- **Frontend:** Next.js 14, React, TailwindCSS, Three.js
- **Backend:** Firebase (Firestore, Storage, Functions, ML Kit)
- **AI:** Groq (Llama-3 70B / Mixtral 8x7B - FREE)

## Getting Started

### Prerequisites

- Node.js 20+
- Firebase CLI
- Groq API key (free)

### Installation

1. Clone the repository
2. Install frontend dependencies:
   ```bash
   cd frontend
   npm install
   ```

3. Install functions dependencies:
   ```bash
   cd functions
   npm install
   ```

4. Create `.env.local` in frontend:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
   GROQ_API_KEY=your_groq_api_key
   ```

5. Run development server:
   ```bash
   cd frontend
   npm run dev
   ```

6. Deploy Firebase:
   ```bash
   firebase deploy
   ```

## Project Structure

```
vibrations-game-world/
├── frontend/          # Next.js app
├── backend/           # Firebase utilities
├── functions/         # Cloud Functions
├── tools/             # AI agent system
├── prompts/           # AI prompts
└── firebase files
```

## Usage

1. Sign in with Google or Email
2. Describe your world in natural language
3. Watch as AI generates your 3D world
4. Edit in real-time 3D editor
5. Download as GLB, JSON, or ZIP

## License

MIT
