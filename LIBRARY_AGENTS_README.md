# Little Schitt Creek Library AI Agents 🎭

An on-brand AI agent system featuring the quirky, helpful staff of Little Schitt Creek Library!

## Overview

This feature brings the personality of Little Schitt Creek Library to life through AI-powered chat agents modeled after the real library staff. Each agent has their own personality, specialties, and unique voice.

## The Team

### 🎯 Marlene - Library Director
- **Department**: Administration
- **Personality**: Professional but warm
- **Specialties**: Strategic planning, community partnerships, library policy
- **Can help with**: Strategic direction, partnership opportunities, major initiatives

### 💻 Derek - Assistant Director
- **Department**: Technology
- **Personality**: Enthusiastic tech geek
- **Specialties**: Library technology, digital collections, Makerspace, AI integration
- **Can help with**: Tech troubleshooting, digital resources, 3D printing, e-books

### 📖 Pat - Reference Librarian
- **Department**: Adult Services
- **Personality**: Calm and knowledgeable
- **Specialties**: Reference services, local history, genealogy research
- **Can help with**: Finding information, research assistance, family history

### 📚 Sophie - Children's Librarian
- **Department**: Youth Services
- **Personality**: Enthusiastic and warm
- **Specialties**: Children's literature, story time, bilingual programming
- **Can help with**: Kids' book recommendations, story time schedules, parent resources

### 🌿 Donna Fay - Elmdale Branch Manager
- **Department**: Administration
- **Personality**: Friendly and personable
- **Specialties**: Branch operations, reader's advisory, community programs
- **Can help with**: Elmdale branch services, book recommendations, events

### 🎮 Twyla - Youth Services Librarian
- **Department**: Youth Services
- **Personality**: Quirky and genuine
- **Specialties**: Teen services, YA literature, sensory-friendly programming
- **Can help with**: Teen book recs, book clubs, study resources, gaming events

### 🔧 Jordan - Technology Specialist
- **Department**: Technology
- **Personality**: Encouraging and patient
- **Specialties**: Makerspace coordination, 3D printing, digital literacy
- **Can help with**: Makerspace reservations, equipment training, creative projects

### 📋 Thel - Circulation Manager
- **Department**: Circulation
- **Personality**: Efficient but warm
- **Specialties**: Circulation operations, holds, account management
- **Can help with**: Checkouts, holds, library cards, fines

## Features

### For Users
- **Chat Interface**: Beautiful, intuitive chat with any library staff member
- **Smart Responses**: Context-aware replies based on agent personality and expertise
- **Knowledge Base**: Integrated FAQ and library information
- **Feedback System**: Rate responses to help improve the agents
- **Session Continuity**: Conversations maintain context across messages

### For Staff
- **Easy Management**: Admin panel to update agent information
- **Knowledge Base**: Add/update common Q&A
- **Analytics**: Track which topics are most popular
- **Conversation History**: Review past conversations for insights

## Technical Architecture

### Backend (`/opt/lsc/backend/`)

#### Models (`app/models/ai_agents.py`)
- **LibraryAgent**: Core agent model with personality, bio, specialties
- **AgentConversation**: Conversation history and feedback
- **AgentKnowledgeBase**: Shared knowledge entries
- **AgentAnalytics**: Usage and performance metrics

#### API (`app/api/v1/library_agents.py`)
- `GET /api/v1/library-agents/` - List all available agents
- `GET /api/v1/library-agents/{id}` - Get specific agent
- `POST /api/v1/library-agents/{id}/chat` - Send message to agent
- `POST /api/v1/library-agents/feedback` - Submit feedback
- `GET /api/v1/library-agents/knowledge/search` - Search knowledge base

#### Database Migration
- `alembic/versions/add_library_agents.py` - Creates all agent tables

#### Seed Script
- `scripts/seed_library_agents.py` - Seeds all 8 LSC staff agents with personalities

### Frontend (`/opt/lsc/frontend/`)

#### Page Component (`src/pages/AskLibrarianPage.tsx`)
- Agent selection grid with personality cards
- Real-time chat interface
- Typing indicators
- Feedback buttons
- Responsive design with dark mode support

#### Route
- `/ask-librarian` - Public-facing chat page

## Setup Instructions

### 1. Run Database Migration

```bash
# Inside the backend container
docker exec -it lsc-backend bash

# Run migration
alembic upgrade head

# Or if you need to create the migration first:
alembic revision --autogenerate -m "Add library agents tables"
alembic upgrade head
```

### 2. Seed the Agents

```bash
# Inside the backend container
cd /app
python scripts/seed_library_agents.py
```

Expected output:
```
🎭 Creating Little Schitt Creek Library AI Agents...

✅ Created agent: Marlene (Library Director)
✅ Created agent: Derek (Assistant Director)
✅ Created agent: Pat (Reference Librarian)
✅ Created agent: Sophie (Children's Librarian)
✅ Created agent: Donna Fay (Elmdale Branch Manager)
✅ Created agent: Twyla (Youth Services Librarian)
✅ Created agent: Jordan (Technology Specialist)
✅ Created agent: Thel (Circulation Manager)

📚 Creating knowledge base entries...

✅ Added KB entry: What are the library hours?
✅ Added KB entry: How do I get a library card?
... (8 total entries)

🎉 Successfully seeded Little Schitt Creek Library AI Agents!

📊 Summary:
   - 8 agents created
   - 8 knowledge base entries created

💬 Try chatting with:
   - Marlene (Library Director)
   - Derek (Assistant Director)
   - Pat (Reference Librarian)
   ...
```

### 3. Restart Services

```bash
docker-compose restart backend frontend
```

### 4. Access the Feature

Visit: `http://localhost:3000/ask-librarian`

## Customization Guide

### Adding a New Agent

1. **Update seed script** (`scripts/seed_library_agents.py`):
```python
{
    "name": "New Staff",
    "role": "New Role",
    "department": "Department Name",
    "bio": "Their story...",
    "personality": "friendly",  # or quirky, enthusiastic, professional, calm
    "specialties": ["specialty1", "specialty2"],
    "can_help_with": ["task1", "task2"],
    "avatar_color": "bg-blue-500",
    "initials": "NS",
    "emoji": "📚",
    # ...
}
```

2. **Re-run seed script** or use API to create agent

### Updating Agent Personalities

Edit the agent's system prompt in the database or through the admin API:

```python
PUT /api/v1/library-agents/{id}
{
  "bio": "Updated bio...",
  "personality": "witty",
  "specialties": ["new", "specialties"]
}
```

### Adding Knowledge Base Entries

```python
POST /api/v1/library-agents/knowledge
{
  "category": "Programs",
  "question": "What is story time?",
  "answer": "Story time happens...",
  "tags": ["children", "programs"],
  "is_frequently_asked": true
}
```

## Agent Personality Types

- **friendly** (default): Warm, approachable, helpful
- **professional**: Polished, authoritative, knowledgeable
- **quirky**: Unique, fun, slightly offbeat
- **enthusiastic**: Excited, energetic, passionate
- **calm**: Patient, steady, reassuring
- **witty**: Clever, humorous, engaging

## Response Generation

Currently uses **rule-based responses** with personality flavoring:

```python
def get_personality_response(agent, base_message):
    if agent.personality == "enthusiastic":
        return f"{base_message} 📚✨"
    elif agent.personality == "quirky":
        return f"Oh! {base_message} (I get excited about library stuff!)"
    # ...
```

### Future Enhancement: LLM Integration

The system is designed to integrate with OpenAI/Anthropic:

```python
# In generate_agent_response()
response = await openai.ChatCompletion.create(
    model="gpt-4",
    messages=[
        {"role": "system", "content": agent.system_prompt},
        {"role": "user", "content": user_message}
    ]
)
```

Each agent's `system_prompt` field contains their full personality context.

## Intent Detection

The system automatically detects user intent:
- `greeting` - Hi, hello, etc.
- `hours_question` - Library hours
- `book_recommendation` - Book suggestions
- `program_inquiry` - Events and programs
- `library_card` - Card registration
- `hold_request` - Placing holds
- `general_inquiry` - Everything else

## Analytics & Insights

Track agent performance:
- Total conversations per agent
- Most popular intents
- Response time metrics
- User satisfaction (thumbs up/down)
- Peak usage times

Query with:
```sql
SELECT agent_id, COUNT(*) as total_chats,
       AVG(response_time_ms) as avg_response_time
FROM agent_conversations
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY agent_id;
```

## Design Philosophy

### On-Brand for Little Schitt Creek

1. **Small-town warmth**: Every agent is approachable and caring
2. **Individual personalities**: Each staff member has unique quirks
3. **Community-focused**: Answers emphasize connection and inclusivity
4. **Humor allowed**: Quirky responses fit the LSC brand
5. **Real people, AI-enhanced**: Based on actual staff bios from AboutPage

### User Experience

- **No login required** for basic chat
- **Logged-in users** get conversation history
- **Mobile-friendly** interface
- **Accessible** design with ARIA labels
- **Fast responses** with typing indicators

## Files Created

### Backend
```
app/
  models/
    ai_agents.py                    # Database models
  api/
    v1/
      library_agents.py             # API endpoints
  main.py                           # Updated with router

alembic/
  versions/
    add_library_agents.py           # Migration

scripts/
  seed_library_agents.py            # Seed script
```

### Frontend
```
src/
  pages/
    AskLibrarianPage.tsx            # Chat interface
  components/
    AppRoutes.tsx                   # Updated with route
```

### Documentation
```
LIBRARY_AGENTS_README.md            # This file
```

## Future Enhancements

### Short Term
- [ ] Add agent availability hours
- [ ] Email transcript feature
- [ ] Suggested follow-up questions
- [ ] Rich media responses (images, links)

### Medium Term
- [ ] LLM integration (GPT-4/Claude)
- [ ] Voice input/output
- [ ] Mobile app integration
- [ ] Multi-language support

### Long Term
- [ ] Agent learning from feedback
- [ ] Proactive recommendations
- [ ] Integration with catalog search
- [ ] Virtual tours with agents

## Testing

```bash
# Test agent creation
curl http://localhost:8080/api/v1/library-agents/

# Test chat
curl -X POST http://localhost:8080/api/v1/library-agents/1/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Hi! What are your hours?"}'

# Test knowledge search
curl "http://localhost:8080/api/v1/library-agents/knowledge/search?query=hours"
```

## Support

Questions? Reach out to:
- **Derek** for technical issues (tech@littleschitt.com)
- **Marlene** for strategic questions (marlene@littleschitt.com)
- Or just chat with the agents at `/ask-librarian`! 😊

---

**Built with ❤️ for Little Schitt Creek Regional Library System**

*"Everyone belongs at the library" - and now everyone can chat with us, too!*
