# data.org Resources Integration Proposal
## LSC Library System - Learning Hub Enhancement

**Date:** January 28, 2026
**Status:** Proposal for Review
**Impact:** Enhanced Learning Catalog with Curated External Resources

---

## Executive Summary

This proposal outlines how to integrate **data.org's curated learning resources** into the LSC Learning Hub to strengthen training offerings around **data ethics, responsible AI, governance, and data-driven decision-making**.

**Key Value:**
- Expands training catalog without content creation burden
- Provides access to 25+ vetted courses, toolkits, and playbooks
- Aligns with data literacy trends in nonprofit/government sectors
- Enhances library's authority as a learning hub

---

## Current LSC Learning Ecosystem

### What We Have
- **Courses Module** - Full course management with modules, lessons, quizzes
- **Learning Paths** - Personalized learning sequences
- **Enrollment System** - User progress tracking and certificates
- **Lesson Types** - Articles, videos, quizzes, sandboxes, labs
- **Access Levels** - Public, Staff, Admin-only content
- **Analytics** - Learning analytics dashboard
- **Difficulty Levels** - Beginner, Intermediate, Advanced
- **Gamification** - XP, badges, certificates

### Existing Database Models
```
Courses → Modules → Lessons → LessonProgress
        ↓
  Enrollments → Certificates
        ↓
   UserProgress
```

---

## data.org Resource Catalog (Current)

### By Type (25+ Resources)
| Type | Count | Examples |
|------|-------|----------|
| **Courses** | 12 | Data Values Course, PARIS21 Academy, Responsible AI |
| **Toolkits** | 4 | AI Governance Toolkit, AI Skills Training, Working with AI |
| **Playbooks** | 3 | Africa CAN, Designing Trust, Measuring What Matters |
| **Articles** | 5 | Data Visualization, Privacy Guides, Ethics Frameworks |
| **Resources** | 2 | Nonprofit Impact Hub, AI for Nonprofits |

### By Topic
| Topic | Count | Target Audience |
|-------|-------|-----------------|
| **AI & Ethics** | 9 | All roles |
| **Data Management** | 3 | Data professionals |
| **Leadership** | 2 | Managers, directors |
| **Data Visualization** | 2 | Analysts, communicators |
| **Governance** | 2 | Policy makers, leaders |
| **Application Areas** | 4 | Domain-specific (health, climate, nonprofits) |

### By Difficulty
- Beginner: 15 resources ✓
- Intermediate: 8 resources ✓
- Advanced: 2 resources

---

## Integration Approaches

### OPTION 1: Direct Links (Minimal - MVP)
**Effort:** 4-8 hours | **Complexity:** Low | **Impact:** Medium

#### Implementation
1. Create new "External Resources" section in learning catalog
2. Add external_resources table to database
3. Display data.org resources with:
   - Title, description, thumbnail
   - Difficulty, topic tags
   - Direct link to data.org
   - Provider attribution

#### Database Model
```python
class ExternalResource(Base):
    __tablename__ = "external_resources"

    id: Integer (PK)
    title: String
    description: Text
    source_url: String  # Direct to data.org
    thumbnail_url: String
    provider: String  # "data.org"
    difficulty: Enum(beginner, intermediate, advanced)
    topics: List[String]  # JSON array
    resource_type: String  # course, toolkit, article, etc.
    access_level: String  # patron, staff, admin
    created_at: DateTime
    updated_at: DateTime
```

#### Frontend Changes
- Add "External Resources" tab to LearnCatalogPage
- Show resource cards with "Open in New Tab" button
- Track that users viewed external resources (optional)

#### Pros ✓
- Quick to implement
- Low maintenance (users see current data.org content)
- No licensing issues (external links)
- Easy to refresh resources

#### Cons ✗
- Users leave LSC to view content
- Can't track completion
- No integrated progress tracking
- Limited engagement data

---

### OPTION 2: Embedded Metadata + Recommendations (Recommended)
**Effort:** 1-2 weeks | **Complexity:** Medium | **Impact:** High

#### Implementation
1. Create ExternalResource model (same as Option 1)
2. Add "recommended_external_resources" to Enrollment
3. Build recommendation engine:
   - Suggest complementary data.org courses based on user's learning path
   - Suggest by difficulty, topic match, time commitment
4. Show embedded resource cards in:
   - Course detail page (complementary resources)
   - Learning path details (recommended next steps)
   - Dashboard (personalized recommendations)
5. Track engagement:
   - User clicks on resource
   - Time spent (if iframe with beacon)
   - Completion status (user-reported)

#### Database Extensions
```python
class ExternalResource(Base):
    __tablename__ = "external_resources"
    # ... (from Option 1)

class ExternalResourceEnrollment(Base):
    __tablename__ = "external_resource_enrollments"

    id: Integer (PK)
    user_id: Integer (FK → users)
    external_resource_id: Integer (FK → external_resources)
    clicked_at: DateTime
    completed: Boolean
    completion_date: DateTime
    notes: Text
    rating: Integer (1-5, optional)
    created_at: DateTime
```

#### Frontend Examples
```
[After completing "Data for Decisions Bootcamp" course]

📚 RECOMMENDED NEXT STEPS
┌─────────────────────────────────────────┐
│ Related External Resources              │
├─────────────────────────────────────────┤
│ 📚 Data Values Course                   │
│    by GPSDD | Beginner | 2-3 hours      │
│    "Build on your data literacy..."     │
│    [Learn More →]                       │
│                                          │
│ 🎓 Responsible AI Course                │
│    by All Tech Is Human | Beginner      │
│    "Understand ethical AI use..."       │
│    [Learn More →]                       │
└─────────────────────────────────────────┘
```

#### Pros ✓
- Keeps users engaged within LSC
- Intelligent recommendations
- Track engagement metrics
- SEO benefit (links to authoritative sources)
- Users see curated, pre-vetted resources

#### Cons ✗
- Requires periodic refresh (quarterly)
- Need to maintain relationships between LSC courses and external resources
- Slight increase in database queries

---

### OPTION 3: Content Syndication (Advanced)
**Effort:** 3-4 weeks | **Complexity:** High | **Impact:** Very High

#### Implementation
1. Partner with data.org for content feed (API or RSS)
2. Auto-import course metadata periodically
3. Embed course descriptions and metadata in LSC
4. Optionally: Embed course preview videos/images from data.org
5. Users view detailed information in LSC, click to data.org for enrollment

#### Technical Requirements
- data.org API integration (or RSS feed parser)
- Periodic sync job (daily/weekly)
- Metadata mapping between systems
- Image proxy (if embedding thumbnails)

#### Pros ✓
- Highly scalable (auto-updated)
- Could include 100+ resources
- Professional integration
- Potential for deeper partnership

#### Cons ✗
- Requires data.org API availability
- Complex to implement
- Ongoing maintenance burden
- Licensing agreements needed

---

## Recommended Implementation Path

### Phase 1 (Week 1): MVP - Option 2 (Embedded Metadata)
Start with curated list of ~25 data.org resources, manually added.

**Deliverables:**
1. `ExternalResource` model & migration
2. Backend API: `/api/v1/learning/external-resources`
3. Frontend: "Recommended Resources" section in learning pages
4. Admin UI to manage external resources
5. Basic engagement tracking

**Effort:** 40-50 hours

**Success Metrics:**
- Load and display all 25 data.org resources
- 80%+ users see recommendations
- 30%+ click-through rate

---

### Phase 2 (Week 2-3): Smart Recommendations
**Features:**
1. Recommendation engine based on:
   - User's current learning path
   - Difficulty level progression
   - Topic interests
   - Peer behavior (others studying similar topics)
2. Personalization on dashboard
3. Notification system ("We found a course perfect for you!")

**Effort:** 30-40 hours

---

### Phase 3 (Future): API Integration
**When data.org exposes API:**
1. Build data.org API connector
2. Auto-sync resources quarterly
3. Scale to 100+ resources

**Effort:** 20-30 hours

---

## Data.org Resource Categories & Mapping

### AI & Ethics (Perfect for Staff Training)
- **Responsible AI Course** - Beginner, Ethics - Pairs with internal governance courses
- **Ctrl+Alt+Ethics** - Intermediate, AI Ethics - For leadership
- **AI Governance Toolkit** - Intermediate, Governance - For policy teams

### Data Management (For Data Professionals)
- **Adopting Responsible Data** - Beginner, Data Management
- **Managing Change: RDM** - Beginner, Data Management
- **Data Values Course** - Beginner, Ethics & Data

### Nonprofit-Specific (Highest Relevance to LSC)
- **Unlocking AI for Nonprofits** - Beginner, AI
- **AI for Nonprofits Knowledge Exchange** - Beginner, AI
- **AI Tools for Nonprofits** - Beginner, AI

### Leadership Development
- **PARIS21 Academy** - Intermediate, Leadership & Data
- **5 Critical Skills Leaders Need in the Age of AI** - Intermediate, Leadership

---

## Technical Specifications

### Backend Changes Required

#### 1. New Model (app/models/learning.py)
```python
from sqlalchemy import String, Text, Integer, Boolean, DateTime, JSON
from sqlalchemy.orm import relationship
from datetime import datetime

class ExternalResource(Base):
    __tablename__ = "external_resources"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    source_url = Column(String(500), nullable=False, unique=True)
    thumbnail_url = Column(String(500))
    provider = Column(String(100), default="data.org")  # For future expansion
    resource_type = Column(String(50))  # course, toolkit, article, playbook
    difficulty = Column(String(20), default="beginner")
    topics = Column(JSON, default=[])  # ['AI', 'Ethics', 'Governance']
    access_level = Column(String(20), default="patron")
    estimated_minutes = Column(Integer)
    is_featured = Column(Boolean, default=False)
    source_organization = Column(String(200))  # e.g., "All Tech Is Human"
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    enrollments = relationship(
        "ExternalResourceEnrollment",
        back_populates="resource",
        cascade="all, delete-orphan"
    )

class ExternalResourceEnrollment(Base):
    __tablename__ = "external_resource_enrollments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    external_resource_id = Column(Integer, ForeignKey("external_resources.id"), nullable=False)
    clicked_at = Column(DateTime)
    completed = Column(Boolean, default=False)
    completion_date = Column(DateTime)
    rating = Column(Integer)  # 1-5 stars
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User")
    resource = relationship("ExternalResource", back_populates="enrollments")
```

#### 2. New Schemas (app/schemas/learning.py)
```python
class ExternalResourceResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    source_url: str
    thumbnail_url: Optional[str]
    provider: str
    resource_type: str
    difficulty: str
    topics: List[str]
    access_level: str
    estimated_minutes: Optional[int]
    source_organization: Optional[str]

    class Config:
        from_attributes = True

class ExternalResourceCreate(BaseModel):
    title: str
    description: Optional[str] = None
    source_url: str
    thumbnail_url: Optional[str] = None
    provider: str = "data.org"
    resource_type: str
    difficulty: str = "beginner"
    topics: List[str] = []
    access_level: str = "patron"
    estimated_minutes: Optional[int] = None
    source_organization: Optional[str] = None
```

#### 3. New API Endpoint (app/api/v1/learning.py)
```python
@router.get("/external-resources", response_model=List[ExternalResourceResponse])
async def list_external_resources(
    difficulty: Optional[str] = None,
    topic: Optional[str] = None,
    skip: int = 0,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user_optional)
):
    """List external resources (data.org, etc.) with optional filtering."""
    query = select(ExternalResource)

    if difficulty and difficulty != "all":
        query = query.where(ExternalResource.difficulty == difficulty)

    if topic:
        query = query.where(ExternalResource.topics.contains([topic]))

    resources = await db.execute(query.offset(skip).limit(limit))
    return resources.scalars().all()

@router.post("/external-resources/{resource_id}/click", status_code=201)
async def track_external_resource_click(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Track when user clicks an external resource."""
    # Check if user already has enrollment record
    existing = await db.execute(
        select(ExternalResourceEnrollment).where(
            (ExternalResourceEnrollment.user_id == current_user.id) &
            (ExternalResourceEnrollment.external_resource_id == resource_id)
        )
    )
    enrollment = existing.scalars().first()

    if not enrollment:
        enrollment = ExternalResourceEnrollment(
            user_id=current_user.id,
            external_resource_id=resource_id,
            clicked_at=datetime.utcnow()
        )
    else:
        enrollment.clicked_at = datetime.utcnow()

    db.add(enrollment)
    await db.commit()
    return {"status": "tracked"}
```

### Frontend Changes Required

#### 1. New Component (frontend/src/components/training/ExternalResourceCard.tsx)
```typescript
interface ExternalResourceProps {
  resource: {
    id: number;
    title: string;
    description: string;
    source_url: string;
    thumbnail_url?: string;
    provider: string;
    resource_type: string;
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    topics: string[];
    estimated_minutes?: number;
    source_organization?: string;
  };
  onOpen?: (resourceId: number) => void;
}

export default function ExternalResourceCard({
  resource,
  onOpen
}: ExternalResourceProps) {
  const handleClick = () => {
    onOpen?.(resource.id);
    window.open(resource.source_url, '_blank');
  };

  return (
    <div className="border rounded-lg p-4 hover:shadow-lg transition-shadow">
      {/* Card content */}
      <h3 className="font-semibold mb-2">{resource.title}</h3>
      <p className="text-sm text-gray-600 mb-3">{resource.description}</p>

      <div className="flex gap-2 mb-3 flex-wrap">
        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
          {resource.difficulty}
        </span>
        {resource.topics.map(topic => (
          <span key={topic} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
            {topic}
          </span>
        ))}
      </div>

      <button
        onClick={handleClick}
        className="text-blue-600 hover:underline text-sm font-medium"
      >
        Learn from {resource.provider} →
      </button>
    </div>
  );
}
```

#### 2. Update LearnCatalogPage.tsx
Add external resources section alongside internal courses.

---

## Migration Strategy

### Database Migration (Alembic)
```python
"""add external resources support

Revision ID: 0042_external_resources
Revises: 0041_previous_migration
"""

def upgrade():
    op.create_table(
        'external_resources',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('source_url', sa.String(500), nullable=False),
        sa.Column('thumbnail_url', sa.String(500), nullable=True),
        sa.Column('provider', sa.String(100), server_default='data.org'),
        sa.Column('resource_type', sa.String(50), nullable=True),
        sa.Column('difficulty', sa.String(20), server_default='beginner'),
        sa.Column('topics', sa.JSON(), server_default='[]'),
        sa.Column('access_level', sa.String(20), server_default='patron'),
        sa.Column('estimated_minutes', sa.Integer(), nullable=True),
        sa.Column('is_featured', sa.Boolean(), server_default=False),
        sa.Column('source_organization', sa.String(200), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=func.now()),
        sa.Column('updated_at', sa.DateTime(), server_default=func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('source_url')
    )

    op.create_table(
        'external_resource_enrollments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('external_resource_id', sa.Integer(), nullable=False),
        sa.Column('clicked_at', sa.DateTime(), nullable=True),
        sa.Column('completed', sa.Boolean(), server_default=False),
        sa.Column('completion_date', sa.DateTime(), nullable=True),
        sa.Column('rating', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=func.now()),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.ForeignKeyConstraint(['external_resource_id'], ['external_resources.id']),
        sa.PrimaryKeyConstraint('id')
    )

def downgrade():
    op.drop_table('external_resource_enrollments')
    op.drop_table('external_resources')
```

---

## Initial Data Seeding

### Create Seed Script (backend/alembic/versions/seed_external_resources.py)
```python
# Import all 25 data.org resources
EXTERNAL_RESOURCES_SEED = [
    {
        "title": "Data Values Course",
        "description": "Interactive, foundational training on responsible and ethical data use...",
        "source_url": "https://data.org/resources/data-values-course/",
        "thumbnail_url": "https://data.org/wp-content/uploads/2025/12/data-values-course-1200x579.jpg",
        "provider": "data.org",
        "resource_type": "course",
        "difficulty": "beginner",
        "topics": ["Ethics", "Data Management"],
        "access_level": "patron",
        "estimated_minutes": 120,
        "source_organization": "Global Partnership for Sustainable Development Data (GPSDD)",
        "is_featured": True,
    },
    # ... 24 more resources
]
```

---

## Analytics & Metrics to Track

```python
class ExternalResourceAnalytics:
    """Metrics to measure success"""

    # Daily metrics
    daily_external_clicks = "Sum of clicks by day"
    daily_unique_users = "Distinct users clicking external resources"

    # Resource metrics
    most_clicked_resources = "Top 10 resources by click count"
    click_through_by_difficulty = "CTR by beginner/intermediate/advanced"
    click_through_by_topic = "CTR by topic (AI, Ethics, etc.)"

    # User metrics
    users_clicking_external = "% of active users"
    average_resources_per_user = "Avg # of external resources clicked"

    # Engagement
    resource_completion_rate = "Users who report completing external resources"
    correlation_internal_external = "Users who take internal + external courses"
```

---

## Considerations & Risks

### ✓ Strengths
- **Proven content** - All resources are vetted by data.org
- **Brand alignment** - Ethics/responsible AI fits library mission
- **No licensing** - External links don't require permission
- **Low maintenance** - Quarterly refresh sufficient
- **Scalable** - Can easily add more resources later

### ⚠️ Potential Issues
1. **Link rot** - External URLs may change
   - *Mitigation:* Quarterly audits, broken link alerts
2. **Topic drift** - Relevance over time may decrease
   - *Mitigation:* Quarterly curated reviews
3. **User confusion** - "Why do I leave LSC?"
   - *Mitigation:* Clear communication, embedded previews
4. **Analytics gaps** - Can't track completions on external sites
   - *Mitigation:* Ask users to report completion, provide certificate

### 🛡️ Mitigation Strategies
- Document that these are "carefully curated external resources"
- Add "Open in New Tab" message so users know to expect to leave
- Collect user feedback on whether external courses were helpful
- Quarterly quality review of all 25 resources

---

## Success Metrics

### Q1 2026 Goals
| Metric | Target | Success |
|--------|--------|---------|
| Resources Added | 25 | ✓ (from data.org) |
| Avg Monthly Clicks | 150 | 30%+ users click |
| Unique Users | 300+ | 60%+ of active users |
| Resource Quality Rating | 4.2/5 | User feedback |
| Zero Broken Links | 100% | Quarterly audit |

---

## Timeline & Effort Estimate

| Phase | Duration | Effort | Deliverables |
|-------|----------|--------|--------------|
| **Phase 1: MVP** | 1 week | 40-50h | Models, API, basic UI |
| **Phase 2: Smart Recs** | 2 weeks | 30-40h | Recommendation engine |
| **Phase 3: API Integration** | Future | 20-30h | Auto-sync from data.org |

**Total Initial Investment:** 70-90 hours (~2 weeks)

---

## Recommendation

### Proceed with **Option 2: Embedded Metadata + Recommendations**

**Why?**
1. ✅ Balances effort vs. impact
2. ✅ Keeps users engaged in LSC
3. ✅ Provides intelligent recommendations
4. ✅ Tracks engagement metrics
5. ✅ Can evolve to Option 3 later if needed
6. ✅ Solves immediate problem: enriching learning catalog

**Quick Wins:**
- Week 1: Launch MVP with 25 data.org resources
- Week 2: Add smart recommendations
- Q1: Monitor metrics and refine

---

## Next Steps

1. **Review this proposal** with stakeholders
2. **Approve Option 2** (recommended approach)
3. **Assign developer(s)** for Phase 1
4. **Set up design review** for recommendation UI
5. **Plan data.org data entry** (can be crowdsourced)

---

## Questions & Discussion Points

1. Should we eventually include resources from other providers (Coursera, Udemy, etc.)?
2. Should we allow user-submitted external resources (moderated)?
3. Should we build a "learning hub API" to connect other platforms?
4. Interest in pursuing partnership/API with data.org?

---

**Prepared by:** Claude Code
**Date:** January 28, 2026
**Status:** Ready for Review & Approval
