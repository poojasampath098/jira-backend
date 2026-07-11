# Slack AI Agent Backend

A production-ready Slack AI Agent backend built with Node.js, TypeScript, and Slack Bolt.

## Features

- **AI-powered responses** via OpenAI (pluggable to Anthropic, Gemini, Azure, Ollama)
- **Socket Mode** for local development (no public URL required)
- **OAuth 2.0** installation flow for Slack App distribution
- **Slash Commands**: `/help`, `/status`, `/ask`, `/summarize`, `/ticket`
- **Event Subscriptions**: `app_mention`, `message`, `app_home_opened`, `member_joined_channel`
- **Interactive Components**: Buttons, Modals, Home tab, Message shortcuts
- **Thread support**: Replies in threads, DM conversations
- **Conversation memory** with context window management
- **Ticket management** system
- **Security**: Helmet, rate limiting, input validation (Zod), JWT auth
- **Logging**: Structured logging with Pino
- **Database**: PostgreSQL via Prisma ORM

## Prerequisites

- Node.js >= 18
- npm >= 9
- PostgreSQL (optional for development without database)

## Slack App Configuration

1. Go to [api.slack.com/apps](https://api.slack.com/apps) and create a new app
2. Choose **From an app manifest** or **From scratch**
3. Configure the following:

### Socket Mode

1. Enable **Socket Mode** in your app settings
2. Go to **Basic Information** > **App-Level Tokens**
3. Generate a token with `connections:write` scope
4. Copy the token as `SLACK_APP_TOKEN` (xapp-...)

### Bot Token Scopes

Add the following scopes under **OAuth & Permissions**:

- `app_mentions:read`
- `channels:history`
- `channels:join`
- `channels:read`
- `chat:write`
- `chat:write.public`
- `commands`
- `groups:history`
- `groups:read`
- `im:history`
- `im:read`
- `im:write`
- `mpim:history`
- `mpim:read`
- `mpim:write`
- `reactions:read`
- `reactions:write`
- `users:read`
- `users:read.email`
- `team:read`

### Event Subscriptions

Subscribe to the following bot events:

- `app_home_opened`
- `app_mention`
- `app_uninstalled`
- `member_joined_channel`
- `message.channels`
- `message.groups`
- `message.im`
- `message.mpim`
- `tokens_revoked`

### Slash Commands

Create the following commands:

| Command | Description | Request URL |
|---------|-------------|-------------|
| `/help` | Show help message | `<your-domain>/slack/commands` |
| `/status` | Check system status | `<your-domain>/slack/commands` |
| `/ask` | Ask AI a question | `<your-domain>/slack/commands` |
| `/summarize` | Summarize conversation | `<your-domain>/slack/commands` |
| `/ticket` | Create a support ticket | `<your-domain>/slack/commands` |

### Interactivity & Shortcuts

Enable interactivity and add:

- **Message shortcuts**: `summarize_message`, `ask_ai`
- **Global shortcuts**: `ask_ai`

Request URL: `<your-domain>/slack/events`

## OAuth Setup (for production)

1. Enable **OAuth & Permissions** in Slack App settings
2. Add your Redirect URL: `https://your-domain.com/slack/oauth_redirect`
3. Set `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET`, `SLACK_STATE_SECRET`

## Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

### Required Variables

| Variable | Description |
|----------|-------------|
| `SLACK_SIGNING_SECRET` | Slack app signing secret |
| `SLACK_BOT_TOKEN` | Bot token starting with `xoxb-` |
| `SLACK_APP_TOKEN` | App-level token starting with `xapp-` |

### Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment | `development` |
| `DATABASE_URL` | PostgreSQL connection string | - |
| `JWT_SECRET` | JWT signing secret | - |
| `OPENAI_API_KEY` | OpenAI API key | - |
| `ANTHROPIC_API_KEY` | Anthropic API key | - |
| `GEMINI_API_KEY` | Google Gemini API key | - |
| `LOG_LEVEL` | Log level | `info` |

## Installation

```bash
cd backend
npm install
```

## Database Setup

```bash
# Generate Prisma client
npm run prisma:generate

# Push schema to database
npm run prisma:push

# (Optional) Run migrations
npm run prisma:migrate
```

## Running Locally

```bash
# Development mode with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm run start
```

## Project Structure

```
backend/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── app.ts                 # Express app setup
│   ├── server.ts              # Entry point
│   ├── config/
│   │   └── index.ts           # Environment & app config
│   ├── routes/
│   │   └── index.ts           # API routes
│   ├── controllers/
│   │   ├── health.controller.ts  # Health check endpoints
│   │   ├── slack.controller.ts   # Slack event forwarding
│   │   └── ticket.controller.ts  # Ticket CRUD
│   ├── middleware/
│   │   ├── auth.ts            # JWT authentication
│   │   ├── errorHandler.ts    # Global error handler
│   │   ├── rateLimiter.ts     # Rate limiting
│   │   └── requestLogger.ts   # HTTP request logging
│   ├── services/
│   │   └── index.ts           # Service exports
│   ├── slack/
│   │   ├── slackApp.ts        # Slack Bolt initialization
│   │   ├── events.ts          # Event handlers
│   │   ├── commands.ts        # Slash command handlers
│   │   ├── shortcuts.ts       # Shortcut handlers
│   │   ├── actions.ts         # Interactive action handlers
│   │   ├── views.ts           # Modal view handlers
│   │   ├── oauth.ts           # OAuth handlers
│   │   └── listeners.ts       # Global listeners
│   ├── ai/
│   │   ├── ai.service.ts      # LLM provider abstraction
│   │   ├── prompt.service.ts  # Prompt management
│   │   └── memory.service.ts  # Conversation memory
│   ├── database/
│   │   └── client.ts          # Prisma client
│   ├── models/
│   │   └── index.ts           # Model re-exports
│   ├── types/
│   │   └── index.ts           # TypeScript types
│   ├── utils/
│   │   ├── index.ts           # Utility functions
│   │   └── logger.ts          # Pino logger
│   └── validators/
│       └── index.ts           # Zod validation schemas
├── .env.example
├── .eslintrc.json
├── .gitignore
├── .prettierrc
├── package.json
├── tsconfig.json
└── README.md
```

## API Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/health` | Health check | No |
| GET | `/health/live` | Liveness probe | No |
| GET | `/api/health` | Detailed health | No |
| POST | `/api/slack/events` | Slack events | No |
| POST | `/api/slack/commands` | Slack commands | No |
| POST | `/api/slack/actions` | Interactive actions | No |
| GET | `/api/tickets` | List tickets | JWT |
| GET | `/api/tickets/:id` | Get ticket | JWT |
| PATCH | `/api/tickets/:id` | Update ticket | JWT |

## Deployment

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Railway / Heroku / Fly.io

1. Set build command: `npm run build`
2. Set start command: `npm start`
3. Add all required environment variables

### Environment Variables for Production

Ensure these are set:

- `NODE_ENV=production`
- `SLACK_SOCKET_MODE=false` (use HTTP mode; ensure SSL termination)
- All Slack credentials
- `DATABASE_URL` pointing to production database

## Switching AI Providers

Edit `src/ai/ai.service.ts` to change the default provider:

```typescript
// For Anthropic:
const aiService = new AiService('anthropic');

// For Ollama (local):
const aiService = new AiService('ollama');
```

Or set environment variables for the provider you want to use.

## License

MIT
