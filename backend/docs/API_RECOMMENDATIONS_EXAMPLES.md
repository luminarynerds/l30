# Indie Ebook Recommendations API - Examples

This document provides complete examples of API requests and responses for the recommendation system.

## Table of Contents

1. [Get Ebook Recommendations](#get-ebook-recommendations)
2. [Get Personalized Recommendations](#get-personalized-recommendations)
3. [Error Responses](#error-responses)
4. [Integration Examples](#integration-examples)

---

## Get Ebook Recommendations

### Endpoint
```
GET /api/v1/indie/ebooks/{ebook_id}/recommendations
```

### Example 1: Collaborative Recommendations (Popular Book)

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/indie/ebooks/42/recommendations?limit=5" \
  -H "Accept: application/json"
```

**Response:** (Status: 200 OK)
```json
{
  "ebook_id": 42,
  "ebook_title": "The Digital Frontier: A Hacker's Tale",
  "recommendations": [
    {
      "ebook_id": 87,
      "title": "Code Red: Cyber Thriller",
      "author_id": 23,
      "author_pen_name": "Alex Chen",
      "score": 24.5,
      "borrow_count": 11,
      "avg_rating": 4.5,
      "genre": "Thriller",
      "cover_url": "https://storage.example.com/covers/87.jpg",
      "available_copies": 2,
      "total_copies": 5,
      "content_rating": "teen"
    },
    {
      "ebook_id": 103,
      "title": "Silicon Valley Secrets",
      "author_id": 45,
      "author_pen_name": "Sarah Martinez",
      "score": 22.8,
      "borrow_count": 10,
      "avg_rating": 4.8,
      "genre": "Mystery",
      "cover_url": "https://storage.example.com/covers/103.jpg",
      "available_copies": 1,
      "total_copies": 3,
      "content_rating": "general"
    },
    {
      "ebook_id": 156,
      "title": "The Algorithm Conspiracy",
      "author_id": 67,
      "author_pen_name": "Marcus Wright",
      "score": 20.2,
      "borrow_count": 9,
      "avg_rating": 4.2,
      "genre": "Thriller",
      "cover_url": "https://storage.example.com/covers/156.jpg",
      "available_copies": 0,
      "total_copies": 5,
      "content_rating": "teen"
    },
    {
      "ebook_id": 201,
      "title": "Zero Day Attack",
      "author_id": 89,
      "author_pen_name": "Jennifer Liu",
      "score": 18.6,
      "borrow_count": 8,
      "avg_rating": 4.6,
      "genre": "Thriller",
      "cover_url": "https://storage.example.com/covers/201.jpg",
      "available_copies": 3,
      "total_copies": 5,
      "content_rating": "mature"
    },
    {
      "ebook_id": 234,
      "title": "The Programmer's Dilemma",
      "author_id": 12,
      "author_pen_name": "David Park",
      "score": 17.4,
      "borrow_count": 8,
      "avg_rating": 3.4,
      "genre": "Fiction",
      "cover_url": "https://storage.example.com/covers/234.jpg",
      "available_copies": 4,
      "total_copies": 5,
      "content_rating": "general"
    }
  ],
  "recommendation_type": "collaborative",
  "count": 5
}
```

**Explanation:**
- Book #42 has been borrowed by many users
- System found 5 similar books based on co-borrowing patterns
- Score = (shared_borrows × 2) + (avg_rating × 1)
- Book #87 has highest score: (11 × 2) + 4.5 = 24.5
- Book #156 has no available copies (shows waitlist in UI)

---

### Example 2: Genre-Based Fallback (New Book)

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/indie/ebooks/999/recommendations?limit=5" \
  -H "Accept: application/json"
```

**Response:** (Status: 200 OK)
```json
{
  "ebook_id": 999,
  "ebook_title": "Quantum Dreams: A Sci-Fi Adventure",
  "recommendations": [
    {
      "ebook_id": 345,
      "title": "Starship Chronicles",
      "author_id": 78,
      "author_pen_name": "Robert Asimov Jr.",
      "score": 89.5,
      "borrow_count": 42,
      "avg_rating": 4.5,
      "genre": "Science Fiction",
      "cover_url": "https://storage.example.com/covers/345.jpg",
      "available_copies": 1,
      "total_copies": 10,
      "content_rating": "general"
    },
    {
      "ebook_id": 456,
      "title": "The Mars Expedition",
      "author_id": 91,
      "author_pen_name": "Elena Rodriguez",
      "score": 82.3,
      "borrow_count": 38,
      "avg_rating": 4.3,
      "genre": "Science Fiction",
      "cover_url": "https://storage.example.com/covers/456.jpg",
      "available_copies": 2,
      "total_copies": 5,
      "content_rating": "teen"
    },
    {
      "ebook_id": 567,
      "title": "AI Uprising",
      "author_id": 34,
      "author_pen_name": "Thomas Anderson",
      "score": 78.9,
      "borrow_count": 36,
      "avg_rating": 4.9,
      "genre": "Science Fiction",
      "cover_url": "https://storage.example.com/covers/567.jpg",
      "available_copies": 0,
      "total_copies": 3,
      "content_rating": "mature"
    },
    {
      "ebook_id": 678,
      "title": "Time Loop Paradox",
      "author_id": 56,
      "author_pen_name": "Samantha Wells",
      "score": 71.2,
      "borrow_count": 34,
      "avg_rating": 3.2,
      "genre": "Science Fiction",
      "cover_url": "https://storage.example.com/covers/678.jpg",
      "available_copies": 5,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 789,
      "title": "Galactic Federation",
      "author_id": 23,
      "author_pen_name": "Michael Chen",
      "score": 68.8,
      "borrow_count": 33,
      "avg_rating": 2.8,
      "genre": "Science Fiction",
      "cover_url": null,
      "available_copies": 3,
      "total_copies": 5,
      "content_rating": "general"
    }
  ],
  "recommendation_type": "genre_fallback",
  "count": 5
}
```

**Explanation:**
- Book #999 is brand new with zero borrows
- System falls back to genre-based recommendations
- Shows most popular Science Fiction books
- Score based on total lifetime borrows and ratings
- Book #789 has no cover (shows default in UI)

---

### Example 3: Hybrid Recommendations

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/indie/ebooks/555/recommendations?limit=5" \
  -H "Accept: application/json"
```

**Response:** (Status: 200 OK)
```json
{
  "ebook_id": 555,
  "ebook_title": "The Detective's Last Case",
  "recommendations": [
    {
      "ebook_id": 112,
      "title": "Murder at Midnight",
      "author_id": 89,
      "author_pen_name": "Agatha Mills",
      "score": 12.7,
      "borrow_count": 6,
      "avg_rating": 3.7,
      "genre": "Mystery",
      "cover_url": "https://storage.example.com/covers/112.jpg",
      "available_copies": 2,
      "total_copies": 3,
      "content_rating": "teen"
    },
    {
      "ebook_id": 223,
      "title": "Cold Case Files",
      "author_id": 45,
      "author_pen_name": "John Watson",
      "score": 11.9,
      "borrow_count": 5,
      "avg_rating": 4.9,
      "genre": "Mystery",
      "cover_url": "https://storage.example.com/covers/223.jpg",
      "available_copies": 1,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 334,
      "title": "Sherlock's Secrets",
      "author_id": 12,
      "author_pen_name": "Arthur Doyle III",
      "score": 67.2,
      "borrow_count": 32,
      "avg_rating": 3.2,
      "genre": "Mystery",
      "cover_url": "https://storage.example.com/covers/334.jpg",
      "available_copies": 4,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 445,
      "title": "The Whodunit Chronicles",
      "author_id": 78,
      "author_pen_name": "Patricia Cornwall",
      "score": 62.8,
      "borrow_count": 29,
      "avg_rating": 4.8,
      "genre": "Mystery",
      "cover_url": "https://storage.example.com/covers/445.jpg",
      "available_copies": 2,
      "total_copies": 5,
      "content_rating": "teen"
    },
    {
      "ebook_id": 556,
      "title": "Clues and Conspiracies",
      "author_id": 91,
      "author_pen_name": "David Finch",
      "score": 58.4,
      "borrow_count": 27,
      "avg_rating": 4.4,
      "genre": "Mystery",
      "cover_url": "https://storage.example.com/covers/556.jpg",
      "available_copies": 3,
      "total_copies": 5,
      "content_rating": "general"
    }
  ],
  "recommendation_type": "hybrid",
  "count": 5
}
```

**Explanation:**
- Book #555 has some borrows but not many
- Collaborative filtering found 2 books (#112, #223)
- Filled remaining 3 slots with genre-based recommendations
- Note the score difference: collaborative scores are lower (fewer shared borrows)
- Genre-based scores are higher (based on total borrows)

---

### Example 4: Limited Results

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/indie/ebooks/777/recommendations?limit=10" \
  -H "Accept: application/json"
```

**Response:** (Status: 200 OK)
```json
{
  "ebook_id": 777,
  "ebook_title": "Niche Poetry Collection",
  "recommendations": [
    {
      "ebook_id": 888,
      "title": "Modern Verses",
      "author_id": 44,
      "author_pen_name": "Emily Poet",
      "score": 15.2,
      "borrow_count": 7,
      "avg_rating": 4.2,
      "genre": "Poetry",
      "cover_url": "https://storage.example.com/covers/888.jpg",
      "available_copies": 5,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 999,
      "title": "Haiku Dreams",
      "author_id": 55,
      "author_pen_name": "Matsuo Basho Jr.",
      "score": 8.6,
      "borrow_count": 3,
      "avg_rating": 4.6,
      "genre": "Poetry",
      "cover_url": "https://storage.example.com/covers/999.jpg",
      "available_copies": 5,
      "total_copies": 5,
      "content_rating": "general"
    }
  ],
  "recommendation_type": "hybrid",
  "count": 2
}
```

**Explanation:**
- Requested 10 recommendations but only 2 available
- Small niche genre (Poetry) has limited books
- System returns what it can find
- UI should handle variable counts gracefully

---

## Get Personalized Recommendations

### Endpoint
```
GET /api/v1/indie/recommendations/for-me
```

### Example 1: User with Borrow History

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/indie/recommendations/for-me?limit=10" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Accept: application/json"
```

**Response:** (Status: 200 OK)
```json
{
  "user_id": 12345,
  "recommendations": [
    {
      "ebook_id": 234,
      "title": "Advanced React Patterns",
      "author_id": 67,
      "author_pen_name": "Kent Dodds Jr.",
      "score": 31.5,
      "borrow_count": 15,
      "avg_rating": 4.5,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/234.jpg",
      "available_copies": 2,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 345,
      "title": "Python for Data Science",
      "author_id": 89,
      "author_pen_name": "Wes McKinney",
      "score": 28.9,
      "borrow_count": 13,
      "avg_rating": 4.9,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/345.jpg",
      "available_copies": 1,
      "total_copies": 3,
      "content_rating": "general"
    },
    {
      "ebook_id": 456,
      "title": "Machine Learning Basics",
      "author_id": 23,
      "author_pen_name": "Andrew Ng Jr.",
      "score": 26.7,
      "borrow_count": 12,
      "avg_rating": 4.7,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/456.jpg",
      "available_copies": 3,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 567,
      "title": "System Design Interview",
      "author_id": 45,
      "author_pen_name": "Alex Xu",
      "score": 24.3,
      "borrow_count": 11,
      "avg_rating": 4.3,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/567.jpg",
      "available_copies": 0,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 678,
      "title": "Cloud Native Patterns",
      "author_id": 78,
      "author_pen_name": "Sam Newman",
      "score": 22.8,
      "borrow_count": 10,
      "avg_rating": 4.8,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/678.jpg",
      "available_copies": 4,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 789,
      "title": "Microservices Architecture",
      "author_id": 91,
      "author_pen_name": "Chris Richardson",
      "score": 21.2,
      "borrow_count": 10,
      "avg_rating": 3.2,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/789.jpg",
      "available_copies": 2,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 890,
      "title": "Docker Deep Dive",
      "author_id": 34,
      "author_pen_name": "Nigel Poulton",
      "score": 19.6,
      "borrow_count": 9,
      "avg_rating": 3.6,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/890.jpg",
      "available_copies": 5,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 901,
      "title": "Kubernetes in Action",
      "author_id": 56,
      "author_pen_name": "Marko Luksa",
      "score": 18.1,
      "borrow_count": 8,
      "avg_rating": 4.1,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/901.jpg",
      "available_copies": 3,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 912,
      "title": "GraphQL API Design",
      "author_id": 12,
      "author_pen_name": "Eve Porcello",
      "score": 16.9,
      "borrow_count": 7,
      "avg_rating": 4.9,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/912.jpg",
      "available_copies": 2,
      "total_copies": 3,
      "content_rating": "general"
    },
    {
      "ebook_id": 923,
      "title": "SQL Performance Tuning",
      "author_id": 67,
      "author_pen_name": "Joe Celko",
      "score": 15.4,
      "borrow_count": 7,
      "avg_rating": 3.4,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/923.jpg",
      "available_copies": 4,
      "total_copies": 5,
      "content_rating": "general"
    }
  ],
  "count": 10,
  "based_on": "user_history"
}
```

**Explanation:**
- User has borrowed several technology books in the past
- System found users with similar interests
- Recommended books those similar users borrowed
- All recommendations are technology-related (matching user's taste)
- Excludes books user has already borrowed

---

### Example 2: New User (No History)

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/indie/recommendations/for-me?limit=5" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Accept: application/json"
```

**Response:** (Status: 200 OK)
```json
{
  "user_id": 98765,
  "recommendations": [
    {
      "ebook_id": 100,
      "title": "Bestseller Mystery",
      "author_id": 11,
      "author_pen_name": "Popular Author",
      "score": 95.3,
      "borrow_count": 45,
      "avg_rating": 4.3,
      "genre": "Mystery",
      "cover_url": "https://storage.example.com/covers/100.jpg",
      "available_copies": 1,
      "total_copies": 10,
      "content_rating": "general"
    },
    {
      "ebook_id": 200,
      "title": "Trending Romance",
      "author_id": 22,
      "author_pen_name": "Love Writer",
      "score": 89.7,
      "borrow_count": 42,
      "avg_rating": 4.7,
      "genre": "Romance",
      "cover_url": "https://storage.example.com/covers/200.jpg",
      "available_copies": 2,
      "total_copies": 5,
      "content_rating": "teen"
    },
    {
      "ebook_id": 300,
      "title": "Hot Thriller",
      "author_id": 33,
      "author_pen_name": "Action Master",
      "score": 84.2,
      "borrow_count": 39,
      "avg_rating": 4.2,
      "genre": "Thriller",
      "cover_url": "https://storage.example.com/covers/300.jpg",
      "available_copies": 0,
      "total_copies": 5,
      "content_rating": "mature"
    },
    {
      "ebook_id": 400,
      "title": "Classic Fantasy",
      "author_id": 44,
      "author_pen_name": "Epic Writer",
      "score": 79.8,
      "borrow_count": 37,
      "avg_rating": 3.8,
      "genre": "Fantasy",
      "cover_url": "https://storage.example.com/covers/400.jpg",
      "available_copies": 3,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 500,
      "title": "Popular Sci-Fi",
      "author_id": 55,
      "author_pen_name": "Space Author",
      "score": 75.1,
      "borrow_count": 35,
      "avg_rating": 4.1,
      "genre": "Science Fiction",
      "cover_url": "https://storage.example.com/covers/500.jpg",
      "available_copies": 4,
      "total_copies": 5,
      "content_rating": "teen"
    }
  ],
  "count": 5,
  "based_on": "popular"
}
```

**Explanation:**
- User is new with no borrow history
- System recommends most popular books overall
- Diverse genres to help user discover preferences
- High borrow counts indicate community favorites

---

### Example 3: Include Already Borrowed Books

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/indie/recommendations/for-me?limit=5&exclude_borrowed=false" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Accept: application/json"
```

**Response:** (Status: 200 OK)
```json
{
  "user_id": 12345,
  "recommendations": [
    {
      "ebook_id": 123,
      "title": "JavaScript Mastery",
      "author_id": 33,
      "author_pen_name": "Kyle Simpson",
      "score": 35.8,
      "borrow_count": 17,
      "avg_rating": 3.8,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/123.jpg",
      "available_copies": 1,
      "total_copies": 5,
      "content_rating": "general"
    },
    {
      "ebook_id": 234,
      "title": "Advanced React Patterns",
      "author_id": 67,
      "author_pen_name": "Kent Dodds Jr.",
      "score": 31.5,
      "borrow_count": 15,
      "avg_rating": 4.5,
      "genre": "Technology",
      "cover_url": "https://storage.example.com/covers/234.jpg",
      "available_copies": 2,
      "total_copies": 5,
      "content_rating": "general"
    }
  ],
  "count": 2,
  "based_on": "user_history"
}
```

**Explanation:**
- `exclude_borrowed=false` includes books user already borrowed
- Useful for "read again" or "recommend to friend" features
- Book #123 was previously borrowed by user

---

## Error Responses

### Error 1: Ebook Not Found

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/indie/ebooks/99999/recommendations" \
  -H "Accept: application/json"
```

**Response:** (Status: 404 Not Found)
```json
{
  "detail": "Ebook not found"
}
```

---

### Error 2: Invalid Limit Parameter

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/indie/ebooks/42/recommendations?limit=100" \
  -H "Accept: application/json"
```

**Response:** (Status: 422 Unprocessable Entity)
```json
{
  "detail": [
    {
      "type": "less_than_equal",
      "loc": ["query", "limit"],
      "msg": "Input should be less than or equal to 20",
      "input": "100",
      "ctx": {
        "le": 20
      }
    }
  ]
}
```

---

### Error 3: Authentication Required

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/indie/recommendations/for-me" \
  -H "Accept: application/json"
```

**Response:** (Status: 401 Unauthorized)
```json
{
  "detail": "Not authenticated"
}
```

---

### Error 4: Invalid Token

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/indie/recommendations/for-me" \
  -H "Authorization: Bearer invalid_token_here" \
  -H "Accept: application/json"
```

**Response:** (Status: 401 Unauthorized)
```json
{
  "detail": "Could not validate credentials"
}
```

---

## Integration Examples

### Frontend React Component

```jsx
import React, { useState, useEffect } from 'react';

function EbookRecommendations({ ebookId }) {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchRecommendations() {
      try {
        const response = await fetch(
          `http://localhost:8000/api/v1/indie/ebooks/${ebookId}/recommendations?limit=5`
        );

        if (!response.ok) {
          throw new Error('Failed to fetch recommendations');
        }

        const data = await response.json();
        setRecommendations(data.recommendations);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchRecommendations();
  }, [ebookId]);

  if (loading) return <div>Loading recommendations...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="recommendations">
      <h2>Readers Also Borrowed</h2>
      <div className="recommendation-grid">
        {recommendations.map((book) => (
          <div key={book.ebook_id} className="recommendation-card">
            <img src={book.cover_url || '/default-cover.png'} alt={book.title} />
            <h3>{book.title}</h3>
            <p>by {book.author_pen_name}</p>
            <div className="rating">
              {book.avg_rating ? `⭐ ${book.avg_rating.toFixed(1)}` : 'No ratings yet'}
            </div>
            <div className="availability">
              {book.available_copies > 0 ? (
                <span className="available">
                  {book.available_copies} available
                </span>
              ) : (
                <span className="waitlist">Join Waitlist</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default EbookRecommendations;
```

### Python Client

```python
import requests

class IndieEbookClient:
    def __init__(self, base_url, token=None):
        self.base_url = base_url
        self.token = token

    def get_recommendations(self, ebook_id, limit=5):
        """Get recommendations for an ebook."""
        url = f"{self.base_url}/api/v1/indie/ebooks/{ebook_id}/recommendations"
        params = {"limit": limit}

        response = requests.get(url, params=params)
        response.raise_for_status()

        return response.json()

    def get_personalized_recommendations(self, limit=10, exclude_borrowed=True):
        """Get personalized recommendations for the authenticated user."""
        url = f"{self.base_url}/api/v1/indie/recommendations/for-me"
        params = {
            "limit": limit,
            "exclude_borrowed": exclude_borrowed
        }
        headers = {"Authorization": f"Bearer {self.token}"}

        response = requests.get(url, params=params, headers=headers)
        response.raise_for_status()

        return response.json()

# Usage
client = IndieEbookClient("http://localhost:8000")

# Get recommendations for a book
recs = client.get_recommendations(ebook_id=42, limit=5)
print(f"Found {recs['count']} recommendations ({recs['recommendation_type']})")

for rec in recs['recommendations']:
    print(f"- {rec['title']} by {rec['author_pen_name']} (Score: {rec['score']})")

# Get personalized recommendations
client.token = "your_jwt_token_here"
personal_recs = client.get_personalized_recommendations(limit=10)
print(f"\nPersonalized recommendations based on: {personal_recs['based_on']}")

for rec in personal_recs['recommendations']:
    print(f"- {rec['title']} by {rec['author_pen_name']}")
```

### curl Script

```bash
#!/bin/bash

# Configuration
API_BASE="http://localhost:8000/api/v1"
EBOOK_ID=42
LIMIT=5

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Indie Ebook Recommendations Test ===${NC}\n"

# Test 1: Get ebook recommendations
echo -e "${GREEN}1. Getting recommendations for ebook ${EBOOK_ID}...${NC}"
curl -s "${API_BASE}/indie/ebooks/${EBOOK_ID}/recommendations?limit=${LIMIT}" | jq '.'

echo -e "\n${GREEN}2. Getting personalized recommendations...${NC}"
echo "Please set TOKEN environment variable for this test"
if [ -n "$TOKEN" ]; then
    curl -s "${API_BASE}/indie/recommendations/for-me?limit=10" \
        -H "Authorization: Bearer $TOKEN" | jq '.'
else
    echo "Skipping (TOKEN not set)"
fi

echo -e "\n${BLUE}=== Tests Complete ===${NC}"
```

---

## Performance Benchmarks

### Response Times (Typical)

| Scenario | Without Cache | With Cache | Improvement |
|----------|---------------|------------|-------------|
| Popular book (100+ borrows) | 45-80ms | 2-5ms | 15-20x |
| New book (0 borrows) | 25-40ms | 2-5ms | 10-15x |
| Personalized (user with 10+ borrows) | 60-100ms | 3-6ms | 18-25x |
| Personalized (new user) | 30-50ms | 3-6ms | 10-15x |

### Response Sizes

- Typical recommendation response: ~2-4 KB (5 books)
- Large recommendation response: ~8-12 KB (20 books)
- Personalized response: ~4-8 KB (10 books)

---

## Best Practices

### For Frontend Developers

1. **Handle Loading States:**
   ```jsx
   {loading ? <Skeleton /> : <Recommendations data={recs} />}
   ```

2. **Handle Empty Results:**
   ```jsx
   {recs.length === 0 && <p>No recommendations available yet.</p>}
   ```

3. **Display Recommendation Type:**
   ```jsx
   {recType === 'collaborative' && <Badge>Smart Recommendations</Badge>}
   {recType === 'genre_fallback' && <Badge>Popular in Genre</Badge>}
   ```

4. **Show Availability:**
   ```jsx
   {book.available_copies > 0 ? (
     <Button>Borrow Now</Button>
   ) : (
     <Button variant="secondary">Join Waitlist</Button>
   )}
   ```

### For Backend Developers

1. **Monitor Cache Hit Rate:**
   - Track cache hits vs misses
   - Warm cache for popular books

2. **Log Performance:**
   - Log slow queries (> 100ms)
   - Monitor recommendation quality metrics

3. **Handle Edge Cases:**
   - Zero books in catalog
   - All books fully borrowed
   - Database connection issues

---

## Version History

- **v1.0.0** (2026-01-26): Initial release
  - Collaborative filtering
  - Genre-based fallback
  - Personalized recommendations
  - In-memory caching
