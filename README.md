# Techohr AI Assistance

An AI-powered omnichannel customer communication platform that centralizes conversations from multiple messaging channels into a single dashboard. The application enables businesses to manage customer interactions, onboard new customers, automate responses, and provide a seamless support experience.

> Built with **React**, **TypeScript**, **Vite**, **Express**, and **Google GenAI**.

---

## Features

- 💬 Unified customer conversation interface
- 👥 Customer onboarding workflow
- 🛠️ Admin management panel
- 🤖 AI-powered customer assistance with Google GenAI
- ⚡ Fast React + Vite frontend
- 🔒 Environment-based configuration
- 📱 Responsive user interface
- 🎨 Modern Tailwind CSS styling
- 🚀 Express backend server

---

## Tech Stack

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS
- Lucide React
- Motion

### Backend
- Express.js
- Node.js
- Google GenAI SDK
- Dotenv

### AI Workflow Using Make
<img width="1365" height="608" alt="image" src="https://github.com/user-attachments/assets/75d72caa-2910-4ef7-8b67-4324c38d0aa8" />


---

## Project Structure

```
customer-chat-hub/
│
├── src/
│   ├── components/
│   │   ├── CustomerChat.tsx
│   │   ├── CustomerOnboarding.tsx
│   │   └── AdminPanel.tsx
│   │
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   └── types.ts
│
├── assets/
├── server.ts
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
├── .env.example
└── README.md
```

---

## Installation

Clone the repository

```bash
git clone https://github.com/yourusername/customer-chat-hub.git

cd customer-chat-hub
```

Install dependencies

```bash
npm install
```

---

## Environment Variables

Create a `.env` file.

```env
GOOGLE_API_KEY=your_google_genai_key
PORT=3000
NODE_ENV=development
```

---

## Running the Application

Development

```bash
npm run dev
```

Build

```bash
npm run build
```

Start Production

```bash
npm start
```

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build frontend and backend |
| `npm start` | Run production build |
| `npm run lint` | TypeScript type checking |
| `npm run clean` | Remove build directory |

---

## Core Components

### Customer Chat
Provides a real-time interface for managing customer conversations and AI-assisted responses.

### Customer Onboarding
Handles customer registration and onboarding into the platform.

### Admin Panel
Allows administrators to manage users, monitor conversations, and configure the application.

---

## AI Integration

The application integrates **Google GenAI** to provide:

- Intelligent customer responses
- Context-aware conversations
- Automated support
- AI-assisted communication

---

## Deployment

Build the project

```bash
npm run build
```

Start the production server

```bash
npm start
```

The backend serves the compiled frontend and API through the Express server.

---

## Future Enhancements

- WhatsApp integration
- Facebook Messenger integration
- Telegram support
- Live chat
- Customer analytics
- Ticketing system
- CRM integration
- Multi-agent support
- Role-based access control
- Conversation history
- Knowledge base integration

---

## License

MIT License

---

## Author

**Percy Owoeye**

Software Engineer • AI Solutions Developer • Founder of TechOhr

Building AI-powered software that helps businesses automate customer engagement and streamline operations.
