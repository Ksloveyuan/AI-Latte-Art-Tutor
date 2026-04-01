# AI Latte Art Tutor

> **The world's first voice AI latte art instructor that teaches you how to fix your mistakes—not just restart.**
>
> Combines real-time coaching, computer vision analysis, and coffee carving rescue to make learning latte art fun, efficient, and waste-free. With gamification elements that adapt to your skill level.

**Built with:** LiveKit Agents SDK (Voice AI) · Vue 3 (Frontend) · Express (Token Server)

**Architecture:** Stateless + Horizontally Scalable → 1 to 10,000+ concurrent users with zero code changes.

## Quick Start

> **Current Version:** Voice coaching MVP - talk to your AI latte art instructor in real-time!
> Camera vision & gamification coming in Phase 2-3 (see roadmap above).

### Prerequisites

- Docker & Docker Compose
- LiveKit Cloud account ([sign up free](https://cloud.livekit.io))

### 1. Setup Environment

```bash
make setup
```

This creates `backend/.env.local` from the example template. Edit it and add your LiveKit credentials:

```env
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your-api-key
LIVEKIT_API_SECRET=your-api-secret
```

Get your credentials from [LiveKit Cloud Dashboard](https://cloud.livekit.io).

### 2. Build

```bash
make build
```

Builds Docker images for all services (agent, token-server, frontend). First build takes 2-3 minutes.

### 3. Start Development

```bash
make dev
```

Starts all services:
- **Agent** (downloads AI models on first start, ~3 min)
- **Token Server** (http://localhost:3000)
- **Frontend** (http://localhost:5173)

Once all services are healthy, open http://localhost:5173 in your browser.

### First Start

The first startup takes 3-5 minutes:
- Agent downloads turn-detector models (~200MB)
- Token server verifies LiveKit connectivity
- Subsequent starts are ~30-60 seconds (models cached)

## Scaling (*Not tested yet*)

Test horizontal scaling locally:

```bash
# Scale to 50 concurrent users (5 agents × 10 sessions each)
make scale-agent n=5

# Test production setup (3 agents, 2 token servers, nginx LB)
make prod-test
```

**Capacity:**
- 1 agent = 10 concurrent sessions (configurable via `MAX_CONCURRENT_JOBS`)
- Path to 10,000 users: See [SCALING.md](./SCALING.md)

## Other Commands

```bash
make stop      # Stop all services
make restart   # Restart all services
make logs      # View logs
make health    # Check service health
make clean     # Clean up (removes volumes)
```

See `make help` for all available commands.

## Vision: The Ultimate Latte Art Learning Experience

This project aims to create the world's best latte art tutoring experience by combining **voice AI coaching** with **computer vision analysis** and **interactive correction**.

### 🎯 Core Philosophy: "No Such Thing as Failure"

> **Failed pour + great carving = SUCCESS** ✅
>
> Traditional teaching treats mistakes as failures. We treat them as **opportunities to learn coffee carving**—a valuable skill in its own right. Your final score combines both techniques, and the AI celebrates carving mastery just as much as perfect pours.
>
> **Result:** Less frustration, zero waste, two skills instead of one, and constant encouragement to keep improving.

### How It Works (Future Vision)

**1. Real-time Voice Coaching**
- Talk to your AI instructor while you practice
- Get step-by-step guidance as you pour
- Ask questions naturally ("How do I make the wings sharper?")

**2. Camera-Based Assessment** 🎥
- Point your phone camera at your finished latte art
- AI analyzes the pattern and scores it (0-100)
- Identifies specific issues: "Your heart is asymmetric" or "Rosetta leaves lack definition"

**3. Actionable Improvement Suggestions**
- "Pour from 2cm higher for better contrast"
- "Speed up your wiggle motion for tighter leaves"
- "Start your base pour in the center, not off to the side"

**4. Coffee Carving Rescue** ☕️✨ **[The Key Innovation]**
- **Failed your pour? Don't restart!**
- AI shows you how to **fix it with coffee carving**
- Turn a broken heart into a tulip
- Add definition to muddy rosettas with a toothpick
- **Failed pour + great carving = SUCCESS** ✅
- Transform mistakes into learning opportunities
- **Two paths to success:** Perfect pour OR skillful carving recovery

**5. Gamified Progression System** 🎮
- Start with fundamentals (simple heart)
- Unlock harder patterns as you improve
- AI challenges you: "Ready for a 7-layer rosetta?"
- Score-based advancement (80%+ to unlock next level)
- Achievement system for mastering techniques

**Example Flow:**
```
User: "I tried making a heart but it came out lopsided"
   ↓
[Camera analyzes the cup]
   ↓
AI: "I see it's leaning to the right. Here's what happened: you started
     pouring off-center. But don't worry—let me show you how to fix it
     with carving. Take a toothpick and..."
   ↓
[AI guides coffee carving corrections]
   ↓
[Camera re-analyzes]
   ↓
Result: Beautiful heart (learning preserved, no waste!)
   ↓
AI: "Excellent! Your carving saved that pour beautifully. Final score:
     82/100 (Pour: 45, Carving: 95, Combined: 82) ✅ THIS COUNTS AS SUCCESS!

     You're learning BOTH skills—that's even better than perfect pours.
     You've now mastered 'carving rescue' techniques. Ready to try
     tulips? They're more challenging but I'll guide you through it."
```

### Progression & Gamification System

**The Learning Journey:**

```
                    ☕ THE BARISTA'S PATH ☕

    Novice              Intermediate         Advanced            Master
      🌱                    🌿                  🌳                 🏆
      │                     │                   │                  │
      ├─ Dot               ├─ 3-Layer Tulip    ├─ Swan           ├─ Phoenix
      ├─ Simple Heart      ├─ 5-Leaf Rosetta   ├─ 5-Layer Tulip  ├─ Dragon
      │  (80% x3)          │  (85% x5)          │  (90% x5)       │  (95% x3)
      │                     │                   │                  │
      │  Pour: 85          │  Pour: 88          │  Pour: 91       │  Pour: 96
      │  Carving: 78       │  Carving: 90       │  Carving: 95    │  Carving: 98
      │                     │                   │                  │
      └─► Level Up ────────└─► Level Up ───────└─► Level Up ─────└─► Certified
           ✅                    ✅                  ✅                 ✅

         Both skills tracked | Pour OR Carving counts for progression
              Each failure = Coffee carving lesson = SUCCESS
              Every success = Unlock new challenges
            Adaptive AI = Always at your skill level
```

**Level-Based Learning Path:**

**Dual Skill Progression** - You advance by mastering EITHER perfect pours OR carving rescues (or both!)

```
Level 1: Foundations (Est. 2-3 weeks)
├─ Pour Track:
│  ├─ Basic dot (control practice)
│  ├─ Simple heart
│  └─ Heart variations (off-center, mini)
├─ Carving Track (learned from "failures"):
│  ├─ Basic line work
│  ├─ Heart shaping
│  └─ Contrast enhancement
└─ Unlock: 80% combined score on 3 consecutive attempts
    (Pour 85 = ✅ OR Pour 40 + Carving 90 = ✅)

Level 2: Intermediate Patterns (Est. 1-2 months)
├─ 3-layer tulip
├─ Basic rosetta (5 leaves)
├─ Monk's head
└─ Unlock: 85% on 5 consecutive rosettas

Level 3: Advanced Techniques (Est. 3-6 months)
├─ Swan
├─ Multi-layer tulip (5+ layers)
├─ Complex rosetta (9+ leaves)
├─ Wing tulip
└─ Unlock: 90% on advanced patterns

Level 4: Master Challenges (Est. 6-12 months)
├─ Phoenix
├─ Dragon
├─ Custom designs
├─ Speed challenges
└─ Unlock: Instructor certification + leaderboard
```

**Gamification Elements:**

🏆 **Achievements**
- "First Heart" - Complete your first heart
- "Perfectionist" - Score 95+ on any pattern (pour OR carving)
- **"Comeback Artist" - Fix 10 failed pours with carving** ⭐ (Same value as perfect pours!)
- "Carving Master" - Score 90+ on carving corrections 5 times
- "Two Paths Champion" - Master both pouring and carving techniques
- "Speed Master" - Complete a rosetta in under 6 seconds
- "Pattern Collector" - Master 10 different designs
- "The Rescuer" - Save 20 failed patterns with carving

📊 **Scoring System (Encouragement-First)**

**Two Paths to Success:**
```
Path 1: Perfect Pour
  Pour Score: 95/100
  Final Score: 95/100 ✅ SUCCESS

Path 2: Failed Pour + Great Carving
  Pour Score: 40/100
  Carving Score: 98/100
  Combined: 82/100 ✅ ALSO SUCCESS!

Both count toward leveling up!
```

**Scoring Formula:**
- Perfect pour (80+): Use pour score only
- Failed pour (< 80): `Final = (Pour × 0.3) + (Carving × 0.7)`
- Carving bonus: Exceptional carving (90+) earns achievement points
- **Philosophy:** We celebrate recovery skills as much as perfect technique

**Progress Tracking**
- Personal best scores per pattern (pour + carving separate)
- Success rate over time (both paths counted equally)
- Common mistakes identified
- Carving skill progression
- Time to completion metrics
- Improvement suggestions based on data

💪 **Adaptive Difficulty**
- AI adjusts challenge based on performance
- "You've nailed hearts. Let's add complexity—try an asymmetric heart"
- "I noticed you struggle with contrast. Let's work on that before moving to rosettas"
- Optional "hard mode" for each pattern (stricter scoring)
- Smart regression: If you fail 3 times, AI suggests an easier variation

🎯 **Daily Challenges & Quests**
- "Today's challenge: Create a 7-layer tulip"
- "Speed run: Make 3 hearts in 5 minutes"
- "Rescue mission: Fix this intentionally broken pour with carving"
- "Consistency quest: Score 85+ on 5 different patterns today"

**Example Adaptive AI Conversation:**

```
Session 1:
User: "I want to learn latte art"
AI: "Great! Let's start with hearts—the foundation of all patterns..."
[User scores: Pour 72, 68, 81, 85, 87]

Session 5:
AI: "You've mastered hearts with an average of 84! I think you're ready
     for tulips. They require precise layering. Want to try?"
[User attempts: Pour 45, 52—struggling]

Session 6:
User: "I keep messing up the tulip layers!"
AI: "That's totally normal—tulips are tricky! But look at what you DID
     create—let me show you how to carve this into a beautiful pattern..."
[User follows carving instructions]
AI: "Fantastic! Pour: 48, Carving: 92, Final: 78 ✅ That's a SUCCESS!
     You just unlocked the 'Comeback Artist' skill. Many master baristas
     rely on carving for consistency. Keep practicing BOTH techniques!"

Session 10:
User: [Attempts tulip, gets Pour: 86]
AI: "Excellent! Your pouring has improved dramatically. You now have TWO
     ways to succeed: strong pours AND carving skills. That makes you
     more versatile than someone who only knows one technique. Ready for
     Wing Tulips?"
```

The AI **never** forces you forward—it *invites* you to level up when you're ready. It also **celebrates carving skills equally**, removing the stigma of "failure."

### Why This Matters: Redefining "Success"

**Traditional latte art learning:**
- ❌ Failed pour = dump the milk, start over
- ❌ Only perfection counts → discouraging
- ❌ Wasted ingredients
- ❌ Frustration from repetitive failures
- ❌ Hard to understand what went wrong
- ❌ No clear progression path
- ❌ Plateaus without structured guidance
- ❌ You're either "good" or "bad" (binary)

**AI Tutor approach:**
- ✅ Failed pour = opportunity to learn carving
- ✅ **Two paths to success:** Perfect pour OR skillful rescue
- ✅ Zero waste (fix, don't dump)
- ✅ Faster learning (understand + correct)
- ✅ Two skills in one (pouring + carving)
- ✅ **Carving masters earn equal respect** (no hierarchy)
- ✅ **Every attempt teaches something** (no true "failure")
- ✅ Clear progression ladder (always know what's next)
- ✅ Motivating challenges (game-like rewards)
- ✅ Adaptive difficulty (matches your skill level)

**The Psychological Shift:**
> *"I messed up the pour"* → *"Great! Now I get to practice my carving skills!"*
>
> Instead of feeling defeated, you feel excited. Instead of throwing away coffee,
> you're learning a second valuable skill. **The AI celebrates your carving success
> just as much as your perfect pours.** This keeps motivation high and makes the
> learning journey enjoyable, not stressful.

### Current Status (MVP)

✅ **Implemented (Phase 1):**
- Real-time voice coaching (STT-LLM-TTS pipeline)
- Professional latte art instruction (15+ years expertise)
- Natural conversation flow with turn detection
- Horizontal scaling architecture (1 → 10,000+ users)
- Docker-based development environment

🔮 **Coming Next (Phase 2-3):**

**Phase 2: Computer Vision & Scoring**
- Multimodal vision (camera input for real-time analysis)
- Pattern recognition AI (heart, tulip, rosetta, swan, etc.)
- **Dual scoring algorithm:** Pour score + Carving score (0-100 each)
- Issue detection ("asymmetric", "low contrast", "muddy edges")
- Coffee carving correction guidance with step-by-step instructions
- **Encouragement system:** Failed pour + great carving = SUCCESS ✅

**Phase 3: Gamification & Progression**
- Level-based progression system (Beginner → Master)
- Achievement system with unlockables
- Personal best tracking and analytics
- Daily challenges and speed runs
- Adaptive difficulty based on performance
- Leaderboards (optional, privacy-respecting)
- Video replay analysis (review your technique)

**Future Enhancements:**
- Social features (share your best pours)
- Barista certification program
- AR overlay guidance (pour path visualization)
- Competition mode (timed challenges)
- Custom pattern designer

## Architecture

**Stateless + Horizontally Scalable**

- **Frontend**: Vue 3 + LiveKit Components (port 5173)
- **Token Server**: Express.js API for LiveKit tokens (port 3000)
- **Agent**: LiveKit Agents SDK voice AI worker

All services are completely stateless, enabling easy horizontal scaling from 1 to 10,000+ concurrent users. See [SCALING.md](./SCALING.md) for production deployment patterns.

## Troubleshooting

### Token server won't start
Check LiveKit credentials are set correctly:
```bash
docker compose logs token-server
```

### Agent fails to start
Model download may have failed. Clear cache and retry:
```bash
make clean
make dev
```

### Port conflicts
If ports 3000 or 5173 are in use, stop other services or edit `docker-compose.yml`.

For detailed Docker documentation, see [DOCKER.md](./DOCKER.md).