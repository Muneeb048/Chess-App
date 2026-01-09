# Chess Arena - Real-time Multiplayer Chess Game

A modern, real-time multiplayer chess game built with Next.js, MongoDB, Redis, and SSE (Server-Sent Events).

![Chess Board](./chess-preview.png)

## Features

- 🎮 **Real-time multiplayer** - Play chess with anyone online
- 🔐 **User authentication** - JWT-based signup/signin
- 📡 **Live updates** - SSE for real-time game state synchronization
- ♟️ **Full chess rules** - All piece movements, check, and checkmate detection
- 🎨 **Beautiful UI** - Modern dark theme with glassmorphism effects

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: MongoDB with Mongoose
- **Real-time**: Server-Sent Events (SSE)
- **Caching**: Redis
- **Auth**: JWT (jsonwebtoken) + bcryptjs

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or MongoDB Atlas)
- Redis (local or Redis Cloud)

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd chess-app
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file in the root directory:
```env
# MongoDB connection string
MONGODB_URI=mongodb://localhost:27017/chess-app

# Redis connection string  
REDIS_URL=redis://localhost:6379

# JWT Secret - use a strong random string in production
JWT_SECRET=your-super-secret-jwt-key-change-in-production
```

4. Start MongoDB and Redis locally (or use cloud services).

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deployment on Vercel

### Option 1: Next.js on Vercel (Recommended)

1. Push your code to GitHub.

2. Import the project in Vercel.

3. Add environment variables in Vercel dashboard:
   - `MONGODB_URI`: Your MongoDB Atlas connection string
   - `REDIS_URL`: Your Redis Cloud connection string
   - `JWT_SECRET`: A strong random string

4. Deploy!

> **Note**: SSE polling works best with short intervals. For true real-time, consider a WebSocket solution for production.

### Using MongoDB Atlas (Free Tier)

1. Create account at [mongodb.com/atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Get your connection string and add to environment variables

### Using Redis Cloud (Free Tier)

1. Create account at [redis.com/try-free](https://redis.com/try-free/)
2. Create a free database
3. Get your connection string and add to environment variables

## How to Play

1. **Create an account** or sign in
2. **Go to Lobby** to see available games
3. **Request to Play** to broadcast that you want to play
4. Wait for someone to accept, or **accept another player's request**
5. Game starts automatically - White moves first
6. Click a piece to select, then click a destination to move
7. Game ends on checkmate or stalemate

## Project Structure

```
chess-app/
├── src/
│   ├── app/
│   │   ├── api/           # API routes
│   │   │   ├── auth/      # Authentication endpoints
│   │   │   └── game/      # Game management endpoints
│   │   ├── auth/          # Auth pages
│   │   ├── game/          # Game page
│   │   ├── lobby/         # Lobby page
│   │   └── page.tsx       # Home page
│   ├── components/        # React components
│   ├── contexts/          # React contexts
│   ├── lib/               # Utility libraries
│   └── models/            # MongoDB models
└── ...
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new account
- `POST /api/auth/login` - Sign in

### Game
- `GET /api/game/requests` - Get pending game requests
- `POST /api/game/requests` - Create a game request
- `DELETE /api/game/requests` - Cancel your request
- `POST /api/game/requests/:id/accept` - Accept a request and start game
- `GET /api/game/:id` - Get game state
- `POST /api/game/:id/move` - Make a move
- `GET /api/game/:id/stream` - SSE stream for game updates

## License

MIT
