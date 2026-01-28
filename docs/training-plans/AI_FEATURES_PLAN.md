# AI-Enhanced Features - Implementation Plan

## Executive Summary

This document provides comprehensive specifications for expanding the AI Training Sandbox and implementing AI-Assisted Learning features for the LSC Library System. The plan builds on existing patterns from `AGENTS.md` and the Labs system.

**Existing AI Infrastructure:**
- 4 AI Labs at `/learn/labs/` (RealOrFakeLab, AISaidWhatLab, FixThisPromptLab, WhoWroteThisLab)
- AI Tools API (`/api/v1/ai-tools`) with Ollama integration
- Gamification System with achievements, XP, and lab completion tracking
- LearningLab model in gamification system

---

## Part 1: Expand AI Training Sandbox

### New Agent 4: Chatbot Roleplay Lab

#### Intent
Teach library staff and patrons how to use AI assistants appropriately for research tasks. Practice asking good questions, recognizing limitations, and verifying AI responses.

#### User Flow

1. Learner selects a research scenario (e.g., "Help a patron find information about local history")
2. They interact with a simulated AI chatbot with a specific persona
3. The chatbot occasionally gives incorrect or incomplete information (intentionally)
4. Learner must identify when to trust the AI vs. verify in authoritative sources
5. Session ends with feedback on their verification skills

#### Scenarios

| Scenario | Difficulty | Focus Area |
|----------|------------|------------|
| Local History Research | Beginner | Source verification |
| Medical Information | Intermediate | Recognizing limits |
| Legal Questions | Intermediate | Appropriate referrals |
| Academic Citations | Advanced | Accuracy checking |
| Breaking News | Advanced | Timeliness awareness |

#### Component Specification

```typescript
// ChatbotRoleplayLab.tsx
interface ChatbotScenario {
  id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  initialPrompt: string;
  patronContext: string;  // What the "patron" is looking for
  aiPersona: {
    name: string;
    strengths: string[];
    weaknesses: string[];  // Areas where it will give incorrect info
  };
  verificationPoints: VerificationPoint[];  // Moments to check the AI
  successCriteria: {
    minVerifications: number;
    maxAiTrust: number;  // Don't blindly trust AI more than X times
  };
}

interface VerificationPoint {
  triggerKeywords: string[];
  aiClaim: string;
  isAccurate: boolean;
  correctSource: string;
  explanation: string;
}
```

#### Database Schema

```sql
-- Chatbot roleplay scenarios
CREATE TABLE chatbot_scenarios (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    difficulty VARCHAR(20) DEFAULT 'beginner',
    patron_context TEXT NOT NULL,
    ai_persona JSONB NOT NULL,
    verification_points JSONB NOT NULL,
    success_criteria JSONB NOT NULL,
    xp_reward INTEGER DEFAULT 50,
    is_published BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User chatbot attempts
CREATE TABLE chatbot_attempts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    scenario_id INTEGER REFERENCES chatbot_scenarios(id) ON DELETE CASCADE,
    conversation_log JSONB DEFAULT '[]',
    verifications_made INTEGER DEFAULT 0,
    ai_trust_count INTEGER DEFAULT 0,
    score INTEGER,
    feedback TEXT,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);
```

---

### New Agent 5: Misinformation Detection Lab

#### Intent
Train users to spot AI-generated fake content, deepfakes, and misinformation.

#### User Flow

1. User is presented with content (text, image, or claim)
2. They must determine if it's real, AI-generated, or manipulated
3. They identify specific red flags that led to their conclusion
4. System provides feedback and explains detection techniques

#### Content Types

| Type | Examples | Detection Skills |
|------|----------|------------------|
| AI-Generated Text | Fake news articles, fabricated quotes | Inconsistencies, source checking |
| Synthetic Images | Deepfakes, AI art passed as photos | Artifacts, metadata, reverse search |
| Manipulated Statistics | Cherry-picked data, misleading graphs | Source verification, context |
| Fabricated Sources | Fake citations, non-existent authors | Database lookup, institutional verification |

#### Component Specification

```typescript
// MisinformationDetectionLab.tsx
interface DetectionChallenge {
  id: string;
  contentType: 'text' | 'image' | 'statistic' | 'citation';
  content: string | { url: string; alt: string };
  isAuthentic: boolean;
  redFlags: RedFlag[];
  explanation: string;
  detectionTips: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  xpReward: number;
}

interface RedFlag {
  id: string;
  description: string;
  location?: string;  // Where in the content
  weight: number;  // How significant this flag is
}
```

---

### New Agent 6: Privacy-First AI Coach

#### Intent
Teach library staff and patrons how to use AI tools without exposing personal, patron, or sensitive data.

#### User Flow

1. User sees a realistic work scenario involving patron data
2. They must decide what information is safe to share with AI tools
3. They practice rewriting prompts to remove PII
4. System scores their privacy awareness

#### Scenarios

| Scenario | Sensitive Data | Learning Goal |
|----------|----------------|---------------|
| Drafting Patron Email | Names, account numbers | Anonymization |
| Research Help | Medical/legal questions | Appropriate boundaries |
| Collection Analysis | Patron borrowing patterns | Aggregation techniques |
| Report Writing | Staff performance data | De-identification |

#### Red Flag Categories

```typescript
const PII_CATEGORIES = {
  direct_identifiers: [
    'full_name', 'email', 'phone', 'address',
    'ssn', 'library_card', 'account_number'
  ],
  quasi_identifiers: [
    'age', 'gender', 'occupation', 'zip_code',
    'birth_date', 'employer'
  ],
  sensitive_data: [
    'medical_info', 'legal_matters', 'financial_status',
    'reading_history', 'search_queries', 'patron_notes'
  ],
  institutional_data: [
    'staff_names', 'internal_procedures', 'security_info',
    'budget_details', 'vendor_contracts'
  ]
};
```

#### Scoring

```python
def score_privacy_awareness(user_submission, scenario):
    """
    Score how well the user protected privacy.

    Returns: 0-100 score
    - Deduct points for each PII category exposed
    - Award points for proper anonymization techniques
    - Bonus for explaining why certain data shouldn't be shared
    """
    score = 100
    feedback = []

    # Check for exposed PII
    for category, items in PII_CATEGORIES.items():
        for item in items:
            if item_exposed(user_submission, item):
                penalty = get_penalty(category, item)
                score -= penalty
                feedback.append(f"Exposed {item}: -{penalty} points")

    # Award anonymization techniques used
    techniques = detect_anonymization(user_submission)
    for technique in techniques:
        bonus = get_technique_bonus(technique)
        score += bonus
        feedback.append(f"Good use of {technique}: +{bonus} points")

    return max(0, min(100, score)), feedback
```

---

## Part 2: AI-Assisted Learning

### 2.1 Personalized Recommendations

**Purpose:** Suggest relevant courses, lessons, and resources based on user behavior and goals.

#### Recommendation Algorithm

```python
def generate_recommendations(user_id, limit=5):
    """
    Generate personalized learning recommendations.

    Factors considered:
    1. Learning history (completed courses, lesson progress)
    2. Skill assessments and gaps
    3. Stated interests and goals
    4. Similar user patterns (collaborative filtering)
    5. Time of day / typical session length
    """
    user_profile = get_user_learning_profile(user_id)

    recommendations = []

    # 1. Continue where you left off
    in_progress = get_in_progress_courses(user_id)
    if in_progress:
        recommendations.append({
            'type': 'continue',
            'item': in_progress[0],
            'reason': 'Continue your learning journey'
        })

    # 2. Skill gap recommendations
    skill_gaps = get_skill_gaps(user_id)
    for gap in skill_gaps[:2]:
        course = find_course_for_skill(gap.skill_id)
        if course:
            recommendations.append({
                'type': 'skill_gap',
                'item': course,
                'reason': f'Build your {gap.skill_name} skills'
            })

    # 3. Based on interests
    interests = user_profile.interests
    related_courses = find_courses_by_tags(interests)
    for course in related_courses[:2]:
        recommendations.append({
            'type': 'interest',
            'item': course,
            'reason': f'Based on your interest in {course.primary_tag}'
        })

    # 4. Popular with similar users
    similar_users = find_similar_users(user_id)
    popular = get_popular_courses(similar_users)
    for course in popular[:1]:
        recommendations.append({
            'type': 'collaborative',
            'item': course,
            'reason': 'Popular with learners like you'
        })

    return recommendations[:limit]
```

#### Database Schema

```sql
-- User learning profile
CREATE TABLE user_learning_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    interests JSONB DEFAULT '[]',
    goals JSONB DEFAULT '[]',
    preferred_session_length INTEGER,  -- minutes
    active_times JSONB DEFAULT '[]',  -- preferred learning times
    pace_preference VARCHAR(20) DEFAULT 'moderate',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Recommendation feedback
CREATE TABLE recommendation_feedback (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    recommendation_type VARCHAR(30),
    item_id INTEGER,
    item_type VARCHAR(30),  -- 'course', 'lesson', 'skill_track'
    action VARCHAR(20),  -- 'clicked', 'enrolled', 'dismissed', 'completed'
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 2.2 Smart Q&A for Library Resources

**Purpose:** Answer patron questions about library resources and policies using RAG (Retrieval-Augmented Generation).

#### Architecture

```
User Question
      ↓
[Query Understanding]
      ↓
[Vector Search] → Knowledge Base (policies, FAQs, catalog)
      ↓
[Context Retrieval] → Top 5 relevant documents
      ↓
[LLM Generation] → Answer with citations
      ↓
[Safety Filter] → Remove any PII, validate accuracy
      ↓
Response to User
```

#### Implementation

```python
# smart_qa_service.py
class LibraryQAService:
    def __init__(self):
        self.embedding_model = get_embedding_model()
        self.llm = get_ollama_client()
        self.vector_store = get_pgvector_store()

    async def answer_question(self, question: str, user_context: dict) -> dict:
        # 1. Embed the question
        query_embedding = self.embedding_model.encode(question)

        # 2. Search knowledge base
        relevant_docs = await self.vector_store.similarity_search(
            query_embedding,
            k=5,
            filter={'audience': user_context.get('role', 'patron')}
        )

        # 3. Build context
        context = self._build_context(relevant_docs)

        # 4. Generate answer
        prompt = f"""You are a helpful library assistant. Answer the following
        question based ONLY on the provided context. If you're not sure, say so.

        Context:
        {context}

        Question: {question}

        Provide a clear, concise answer with references to specific policies
        or resources when applicable."""

        response = await self.llm.generate(prompt)

        # 5. Safety check
        safe_response = self._safety_filter(response)

        return {
            'answer': safe_response,
            'sources': [doc.metadata for doc in relevant_docs],
            'confidence': self._calculate_confidence(relevant_docs)
        }

    def _safety_filter(self, response: str) -> str:
        """Remove any accidentally included PII or sensitive info."""
        # Pattern matching for common PII
        # Validation against known safe terms
        return sanitize_response(response)
```

#### Knowledge Base Sources

| Source | Update Frequency | Content Type |
|--------|------------------|--------------|
| Library Policies | On change | Circulation, fines, conduct |
| FAQs | Weekly | Common questions |
| Service Descriptions | Monthly | Programs, hours, locations |
| Catalog Metadata | Real-time | Collection information |
| Staff Directory | On change | Contact information |

### 2.3 Reading Level Analyzer

**Purpose:** Help patrons find books at their appropriate reading level.

#### Features

- Analyze text samples for reading level
- Match patron reading level to catalog items
- Track reading level progress over time
- Suggest "stretch" books (slightly above level)

#### Reading Level Metrics

```python
def analyze_reading_level(text: str) -> dict:
    """
    Calculate multiple reading level metrics.
    """
    sentences = split_sentences(text)
    words = split_words(text)
    syllables = count_syllables(words)

    # Flesch-Kincaid Grade Level
    fk_grade = (0.39 * (len(words) / len(sentences)) +
                11.8 * (syllables / len(words)) - 15.59)

    # Lexile approximation
    lexile = estimate_lexile(text)

    # AR (Accelerated Reader) approximation
    ar_level = fk_grade  # Simplified; would use more factors

    return {
        'flesch_kincaid_grade': round(fk_grade, 1),
        'lexile': lexile,
        'ar_level': round(ar_level, 1),
        'age_range': grade_to_age(fk_grade),
        'difficulty_label': get_difficulty_label(fk_grade)
    }
```

#### Catalog Integration

```sql
-- Reading level metadata for catalog items
CREATE TABLE item_reading_levels (
    id SERIAL PRIMARY KEY,
    catalog_item_id INTEGER REFERENCES catalog_items(id) ON DELETE CASCADE,
    lexile_min INTEGER,
    lexile_max INTEGER,
    ar_level DECIMAL(3,1),
    fk_grade DECIMAL(3,1),
    interest_level VARCHAR(20),  -- 'lower_grades', 'middle_grades', 'upper_grades'
    source VARCHAR(50),  -- 'publisher', 'calculated', 'manual'
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User reading level tracking
CREATE TABLE user_reading_levels (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    assessed_lexile INTEGER,
    assessed_ar DECIMAL(3,1),
    assessment_date DATE,
    assessment_type VARCHAR(30),  -- 'self_report', 'quiz', 'reading_log'
    UNIQUE(user_id, assessment_date)
);
```

---

## Privacy and Safety Guardrails

### Data Protection

1. **No PII in AI Prompts** - Strip all personal data before sending to AI
2. **Local Processing First** - Use Ollama for on-premise AI when possible
3. **Audit Logging** - Track all AI interactions for review
4. **Data Retention** - Clear AI conversation logs after 30 days

### Content Safety

1. **Input Validation** - Reject prompts with inappropriate content
2. **Output Filtering** - Scan AI responses for harmful content
3. **Human Review Queue** - Flag uncertain responses for staff review
4. **Confidence Thresholds** - Don't show low-confidence answers

### Implementation

```python
class AIGateway:
    """Centralized gateway for all AI operations with safety controls."""

    def __init__(self):
        self.pii_detector = PIIDetector()
        self.content_filter = ContentFilter()
        self.audit_log = AIAuditLog()

    async def process_request(self, request: AIRequest) -> AIResponse:
        # 1. Strip PII from input
        clean_input = self.pii_detector.sanitize(request.input)

        # 2. Check for inappropriate content
        if self.content_filter.is_inappropriate(clean_input):
            raise ContentPolicyViolation("Input violates content policy")

        # 3. Route to appropriate AI service
        response = await self._route_request(clean_input, request.service)

        # 4. Filter output
        safe_output = self.content_filter.sanitize_output(response)

        # 5. Audit log
        self.audit_log.record(request, safe_output)

        return AIResponse(
            content=safe_output,
            confidence=response.confidence,
            sources=response.sources
        )
```

---

## API Endpoints

### AI Labs

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/ai-labs/chatbot/scenarios` | GET | List chatbot scenarios |
| `/api/v1/ai-labs/chatbot/{id}/start` | POST | Start chatbot session |
| `/api/v1/ai-labs/chatbot/{id}/message` | POST | Send message |
| `/api/v1/ai-labs/misinformation/challenges` | GET | List challenges |
| `/api/v1/ai-labs/misinformation/{id}/submit` | POST | Submit answer |
| `/api/v1/ai-labs/privacy/scenarios` | GET | List privacy scenarios |
| `/api/v1/ai-labs/privacy/{id}/submit` | POST | Submit privacy review |

### AI-Assisted Learning

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/ai/recommendations` | GET | Get personalized recommendations |
| `/api/v1/ai/recommendations/feedback` | POST | Submit recommendation feedback |
| `/api/v1/ai/qa` | POST | Ask a question |
| `/api/v1/ai/reading-level/analyze` | POST | Analyze text reading level |
| `/api/v1/ai/reading-level/match` | GET | Find books at level |

---

## Implementation Phases

### Phase 1: New AI Labs (Weeks 1-3)
- Chatbot Roleplay Lab implementation
- Misinformation Detection Lab
- Privacy-First AI Coach
- Lab completion tracking

### Phase 2: Recommendations (Weeks 4-5)
- User learning profile system
- Recommendation algorithm
- Feedback loop implementation
- UI integration

### Phase 3: Smart Q&A (Weeks 6-7)
- Knowledge base setup
- Vector embeddings for documents
- RAG implementation
- Safety filters

### Phase 4: Reading Level (Week 8)
- Reading level calculator
- Catalog metadata enrichment
- User level tracking
- Book matching

### Phase 5: Testing & Safety Audit (Week 9)
- Privacy audit
- Content safety testing
- Performance optimization
- Documentation

---

## Success Metrics

| Metric | Target |
|--------|--------|
| AI Lab completions | 500+ per month |
| Recommendation click-through | >15% |
| Q&A accuracy (human eval) | >90% |
| Privacy incidents | 0 |
| User satisfaction | >4.2/5.0 |

---

*Document created: 2026-01-28*
*LSC Library System - AI-Enhanced Features Plan*
