# LSC Library - Design Decisions

This document explains the key technology choices and architectural decisions made in building the LSC Library system.

---

## Why FastAPI?

**Chosen over:** Flask, Django REST Framework, Express.js

**Reasons:**
- ✅ **Async/Await Native** - Non-blocking I/O for concurrent requests
- ✅ **Automatic OpenAPI** - Self-documenting API (Swagger UI at /docs)
- ✅ **Pydantic Integration** - Type safety + validation built-in
- ✅ **Performance** - One of fastest Python frameworks (comparable to Node.js)
- ✅ **Easy Testing** - TestClient built-in for integration tests
- ✅ **Modern Python** - Python 3.11+ with full async support

**Trade-offs:**
- Smaller ecosystem than Flask/Django (but growing rapidly)
- Requires understanding of async patterns

---

## Why React?

**Chosen over:** Vue.js, Angular, Svelte

**Reasons:**
- ✅ **Component Reusability** - DRY, modular UI
- ✅ **Community** - Largest ecosystem of libraries and tools
- ✅ **Performance** - Virtual DOM, efficient updates
- ✅ **Developer Experience** - Hot reload, dev tools, debugging
- ✅ **Job Market** - Many developers know React (easier hiring)
- ✅ **Maturity** - Battle-tested in production at scale

**Trade-offs:**
- Steeper learning curve than Vue
- Larger bundle size than Svelte (mitigated with code splitting)

---

## Why PostgreSQL?

**Chosen over:** MySQL, MongoDB, SQLite

**Reasons:**
- ✅ **Reliability** - ACID transactions, data integrity
- ✅ **Features** - JSONB, arrays, custom types, full-text search
- ✅ **Scalability** - Handles millions of records efficiently
- ✅ **pgvector** - Vector similarity for future AI features
- ✅ **Open Source** - No licensing costs, community support
- ✅ **Standards Compliance** - Full SQL standard support

**Trade-offs:**
- More complex than SQLite for simple use cases
- Requires more resources than MySQL (but worth it)

---

## Why SQLAlchemy 2.0?

**Chosen over:** Django ORM, Raw SQL, Prisma

**Reasons:**
- ✅ **Async Support** - async/await compatible with FastAPI
- ✅ **Type Safety** - Mypy compatible with proper type hints
- ✅ **ORM + Core** - Flexible query building (can use raw SQL when needed)
- ✅ **Migrations** - Alembic for schema versioning
- ✅ **Maintainability** - Active development, well-documented
- ✅ **Python Native** - No external dependencies or code generation

**Trade-offs:**
- Learning curve for advanced features
- More verbose than Django ORM

---

## Why Docker?

**Chosen over:** Traditional deployment, Kubernetes, VM-based

**Reasons:**
- ✅ **Reproducibility** - Same environment everywhere (dev, staging, prod)
- ✅ **Isolation** - Services don't interfere with each other
- ✅ **Scaling** - Easy horizontal scaling with docker-compose scale
- ✅ **DevOps Standard** - Industry-standard tool
- ✅ **Simplicity** - Easier than Kubernetes for small-to-medium deployments

**Trade-offs:**
- Overhead compared to native execution (minimal in practice)
- Requires Docker knowledge across team

---

## Why Vite?

**Chosen over:** Create React App, Webpack, Parcel

**Reasons:**
- ✅ **Speed** - Instant server start, fast HMR
- ✅ **Modern** - ESM-first, optimized for modern browsers
- ✅ **Simple Config** - Less configuration than Webpack
- ✅ **Build Performance** - Fast production builds
- ✅ **Future-Proof** - Active development, growing adoption

**Trade-offs:**
- Newer than Webpack (less ecosystem maturity)
- Requires modern browser support

---

## Why JWT Tokens?

**Chosen over:** Session cookies, OAuth only

**Reasons:**
- ✅ **Stateless** - No server-side session storage needed
- ✅ **Scalable** - Works across multiple backend instances
- ✅ **Mobile-Friendly** - Works in native apps, not just browsers
- ✅ **Decoupled** - Frontend/backend can be on different domains
- ✅ **Standard** - Well-understood security model

**Trade-offs:**
- Cannot revoke tokens before expiry (mitigated with short expiry)
- Larger than session IDs (but negligible with compression)

---

## Why Nginx?

**Chosen over:** Apache, Caddy, Traefik

**Reasons:**
- ✅ **Performance** - Efficient static file serving
- ✅ **Reverse Proxy** - Handles SSL termination, load balancing
- ✅ **Industry Standard** - Well-documented, battle-tested
- ✅ **Configuration** - Flexible routing rules
- ✅ **Resource Efficient** - Low memory footprint

**Trade-offs:**
- Configuration syntax less intuitive than Caddy
- Requires manual SSL setup (vs Caddy auto-HTTPS)

---

## Why Redis?

**Chosen over:** Memcached, in-memory dicts

**Reasons:**
- ✅ **Data Structures** - Not just cache (lists, sets, sorted sets)
- ✅ **Persistence** - Optional persistence to disk
- ✅ **Pub/Sub** - Built-in for future real-time features
- ✅ **Performance** - Extremely fast (microsecond latency)
- ✅ **Atomic Operations** - Safe concurrent access

**Trade-offs:**
- More features than needed for simple caching
- Requires separate service (but lightweight)

---

## Why Pydantic v2?

**Chosen over:** Marshmallow, dataclasses, attrs

**Reasons:**
- ✅ **Validation** - Automatic input validation with clear errors
- ✅ **Type Safety** - Full integration with Python type hints
- ✅ **Performance** - v2 rewritten in Rust (10x faster)
- ✅ **Serialization** - Easy JSON conversion
- ✅ **FastAPI Integration** - Native support, automatic docs

**Trade-offs:**
- v2 has breaking changes from v1 (but worth the upgrade)

---

## Why Tailwind CSS?

**Chosen over:** Bootstrap, Material-UI, CSS Modules

**Reasons:**
- ✅ **Utility-First** - Rapid UI development
- ✅ **Customization** - Easy to customize without fighting defaults
- ✅ **Performance** - PurgeCSS removes unused styles
- ✅ **Consistency** - Design system enforced through utilities
- ✅ **No JS Runtime** - Pure CSS, no JavaScript overhead

**Trade-offs:**
- HTML can get verbose (mitigated with components)
- Learning curve for utility-first approach

---

## Why Bcrypt?

**Chosen over:** Argon2, scrypt, PBKDF2

**Reasons:**
- ✅ **Battle-Tested** - Industry standard since 1999
- ✅ **Secure** - Resistant to rainbow tables, GPU attacks
- ✅ **Adaptive** - Work factor can be increased over time
- ✅ **Library Support** - Available in all languages
- ✅ **Proven Track Record** - Used by major companies

**Trade-offs:**
- Argon2 is newer and slightly more secure (but bcrypt is sufficient)

---

## Monorepo vs Multi-Repo

**Decision:** Monorepo (backend + frontend in one repo)

**Reasons:**
- ✅ **Simplicity** - Single clone, single CI/CD pipeline
- ✅ **Atomic Changes** - Frontend/backend changes in one commit
- ✅ **Easier Versioning** - Single version number for releases
- ✅ **Shared Docs** - Documentation co-located with code

**Trade-offs:**
- Larger repository size
- Both teams work in same repo (requires coordination)

---

## API Versioning Strategy

**Decision:** URL-based versioning (/api/v1/, /api/v2/)

**Reasons:**
- ✅ **Clear** - Version explicit in URL
- ✅ **Caching** - Easy to cache different versions separately
- ✅ **Simple** - No custom headers required
- ✅ **Documentation** - Easy to document different versions

**Trade-offs:**
- URL changes on version bump (but necessary for breaking changes)

---

## Testing Strategy

**Decision:** Pytest (backend) + Vitest (frontend)

**Backend (Pytest):**
- ✅ Fixture system for test setup
- ✅ Async test support
- ✅ Great plugin ecosystem
- ✅ Coverage reporting

**Frontend (Vitest):**
- ✅ Vite-native (fast)
- ✅ Jest-compatible API
- ✅ ESM support
- ✅ React Testing Library integration

---

## Deployment Strategy

**Decision:** Docker Compose for initial deployment

**Why not Kubernetes?**
- Library system doesn't need Kubernetes complexity (yet)
- Docker Compose sufficient for 1-10k users
- Can migrate to Kubernetes later if needed
- Lower operational overhead

**When to consider Kubernetes:**
- 10k+ concurrent users
- Need multi-region deployment
- Complex microservices architecture
- Dedicated DevOps team

---

**Last Updated:** January 28, 2026
**Next Review:** July 28, 2026

**See Also:**
- [Architecture Overview](./overview.md)
- [Backend Architecture](./backend.md)
- [Frontend Architecture](./frontend.md)
