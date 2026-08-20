# 🇲🇦 HaBa — Multiplayer Discord Activity & Web Game

**HaBa** is a fast-paced, chaotic, Moroccan-inspired multiplayer ball-tag arena game. Designed primarily as a **Discord Embedded App (Activity)** and seamlessly playable in any modern web browser.

---

## 🎮 Core Concept & Rules

1. Players spawn in the ancient alleys of **Derb HaBa**.
2. One player randomly starts with the fiery **HaBa Ball** and a ticking **15-second countdown**.
3. The ball holder must aim and throw the ball to tag another player before the timer reaches `0`.
4. Hitting a player passes ball ownership and resets the timer.
5. If the timer hits `0`, the ball holder is **ELIMINATED** 💥!
6. The ball immediately transfers to the next survivor until only **ONE champion remains** 🏆!

---

## ⚡ Power-Ups
- ⚡ **Speed**: +45% movement speed for 6 seconds.
- 🛡️ **Shield**: Absorbs 1 ball strike harmlessly.
- 🧲 **Magnet**: Thrown ball curves automatically toward nearby opponents.
- 🔄 **Teleport**: Instantly warps player to a random safe sector.
- 💣 **Bomb Ball**: Next successful tag creates a fiery explosive blast.

---

## 🕹️ Controls
- **Movement**: `W` `A` `S` `D` or `Arrow Keys`
- **Aiming**: `Mouse Pointer`
- **Throw Ball**: `Left Mouse Click` or `Spacebar`

---

## 🚀 Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Both Server & Client
```bash
npm run dev
```
- **Web Game Client**: [http://localhost:5173](http://localhost:5173)
- **Authoritative Server**: `http://localhost:3001` (WebSocket at `ws://localhost:3001/ws`)

---

## 🤖 Playing Solo with AI Bots
1. Open [http://localhost:5173](http://localhost:5173).
2. Click **Create New Room**.
3. Click **+ Add Bot** to add 3–7 smart AI players (e.g. *Amine ⚡, Youssef 🎯, Khadija 🛡️*).
4. Click **START HA BA!** to jump straight into action!

---

## 🎧 Procedural Audio & Moroccan Medina Theme
- Dynamic Moroccan Darbuka rhythmic drumbeat background.
- Procedural WebAudio SFX (throw whooshes, ball bounce blips, hit thuds, elimination crash drops).
- Heartbeat tension thumper activates when the timer drops below 5 seconds.

---

## 👾 Discord Embedded App (Activity) Integration
1. Set up a Discord Application in the [Discord Developer Portal](https://discord.com/developers/applications).
2. Enable the **Embedded App Activity** feature and map the URL.
3. Supply `VITE_DISCORD_CLIENT_ID` in `client/.env`.
4. When launched within Discord, the game automatically uses the user's Discord avatar and profile!
