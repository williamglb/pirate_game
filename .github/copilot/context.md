# 🏴‍☠️ CONTEXT FOR COPILOT — Pirate Game (Webapp + Backend)

## 🎯 Project Goal
Build a fully functional “Pirate Exploration Game” for summer camps (colonies de vacances).
Children are grouped into teams. Each team uses ONE phone and votes on dilemmas that drive a shared story.
A big screen shows the common map and the ship’s position.
A game master (admin) controls the progression.

Final goal: deliver a complete game engine + webapp frontend + backend with WebSocket live voting.

---

## 🌍 Universe & Game Loop
- Pirate universe with islands, choices, dilemmas, events, challenges.
- All teams are on the same ship.
- At each step:
  1) Admin triggers a dilemma (two island choices).
  2) Teams negotiate IRL.
  3) Voting phase opens (WebSocket).
  4) Majority choice moves the ship.
  5) Consequences happen (treasures, challenges, missions…).
  6) Next dilemma.

---

## ⚙️ Technical Architecture

### ✅ Backend — NestJS + Prisma + SQLite + WebSockets
Modules:
- `teams` → CRUD + resources (treasures, cards, inventory)
- `dilemmas` → load next dilemma, options A/B, effects
- `votes` → WebSocket gateway for real-time voting
- `gamestate` → current dilemma, voteOpen flag, progression path
- Database schema defined in `prisma/schema.prisma`

Endpoints expected:
- GET /teams
- POST /teams
- PATCH /teams/:id
- GET /dilemmas/:id
- GET /gamestate
- POST /gamestate/start-vote
- POST /gamestate/close-vote
- POST /gamestate/next

WebSocket events:
- `vote` → received from teams
- `vote-update` → broadcast to all clients

---

### ✅ Frontend — React + Vite

### Team screens (one phone per team):
1. `/team/index` → Team Home
   - team name
   - treasures
   - cards
   - game state
   - buttons: Missions, Inventory, Vote

2. `/team/missions`
3. `/team/inventory`
4. `/team/vote`

### Main screen (projector):
`/screen/map`
- Big boat graphic
- Left: ship
- Right: two island choices
- Bottom: timeline of visited islands
- Updates in real time via WebSockets

### Admin screens:
- `/admin` dashboard
  - start vote
  - close vote
  - next dilemma
  - trigger challenge
  - give/take treasures
  - view all teams
  - manage story events

---

## ✅ Required Next Steps for Copilot

### 1. Implement real logic for each NestJS module:
- TeamsService CRUD
- DilemmasService loading from JSON file
- VotesGateway WebSocket logic
- GameStateService with voteOpen + currentDilemma + path array

### 2. Implement React screens:
- TeamHome: fetch team data + game state
- Missions: list from backend
- Inventory: list treasures/cards
- VoteScreen: send WS event “vote”

### 3. Implement the WebSocket client on frontend
- connect to backend Socket.IO server
- listen for `vote-update`
- update live UI
- only allow vote when admin set voteOpen=true

### 4. Implement story data:
- `dilemmas.json` with 10–20 pirate dilemmas
- `challenges.json`
- `islands.json`

### 5. Implement admin panel logic
- Buttons calling gamestate endpoints
- Displaying current dilemma
- Controlling timing

---

## ✅ Coding Style Guidelines for Copilot
- Use TypeScript on backend
- Use functional React components
- Keep components small
- Use fetch() or Axios for HTTP services
- Use Socket.IO for WebSocket client
- Store game state in React Context
- Create reusable UI components (buttons, cards, panels)

---

## ✅ Assets / Later Enhancements
- Cartoon pirate UI
- Boat animation
- Island icons
- Team banners
- Offline mode fallback

---

# ✅ “Copilot, follow this context when generating code.”