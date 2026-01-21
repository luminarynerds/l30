# Board Management Integration Guide

## Quick Start

### 1. Update Router Configuration
Add this route to your router configuration (typically in `src/App.tsx`):

```typescript
import BoardManagementPage from './pages/BoardManagementPage'

// Add to your routes
{
  path: '/admin/board',
  element: <ProtectedRoute roles={['ADMIN', 'SUPER_ADMIN', 'BOARD_MEMBER']}><BoardManagementPage /></ProtectedRoute>,
  name: 'Board Management'
}
```

### 2. Update Navigation Menu
Add a link to Board Management in your navigation component:

```typescript
{
  icon: <Shield />,
  label: 'Board Management',
  path: '/admin/board',
  roles: ['ADMIN', 'SUPER_ADMIN', 'BOARD_MEMBER']
}
```

### 3. Backend API Implementation

Ensure your backend implements all required endpoints. Here's a reference implementation structure:

#### Board Members Endpoints
```python
# Django/Flask example structure
@app.route('/api/v1/board/members', methods=['GET'])
def get_board_members():
    """Fetch all board members"""
    return jsonify({
        'members': [
            {
                'id': 1,
                'first_name': 'John',
                'last_name': 'Doe',
                'email': 'john@example.com',
                'phone': '+1 (555) 123-4567',
                'role': 'CHAIR',
                'position': 'Director',
                'department': 'Finance',
                'joined_date': '2025-01-01',
                'is_active': True
            }
        ]
    })

@app.route('/api/v1/board/members', methods=['POST'])
def create_board_member():
    """Add a new board member"""
    data = request.json
    # Validate and store
    return jsonify(member_data), 201

@app.route('/api/v1/board/members/<int:member_id>', methods=['PUT'])
def update_board_member(member_id):
    """Update board member"""
    data = request.json
    # Validate and update
    return jsonify(updated_member_data)

@app.route('/api/v1/board/members/<int:member_id>', methods=['DELETE'])
def delete_board_member(member_id):
    """Delete board member"""
    # Delete member
    return '', 204
```

#### Meetings Endpoints
```python
@app.route('/api/v1/board/meetings', methods=['GET'])
def get_meetings():
    """Fetch all meetings"""
    return jsonify({
        'meetings': [
            {
                'id': 1,
                'title': 'January Board Meeting',
                'description': 'Monthly board meeting',
                'scheduled_date': '2026-01-15',
                'start_time': '09:00',
                'end_time': '10:30',
                'location': 'Board Room A',
                'agenda': '1. Opening remarks\n2. Reports\n3. Discussion',
                'attendees': 8,
                'status': 'SCHEDULED',
                'meeting_minutes_id': None
            }
        ]
    })

@app.route('/api/v1/board/meetings', methods=['POST'])
def create_meeting():
    """Schedule a meeting"""
    data = request.json
    # Validate and store
    return jsonify(meeting_data), 201

@app.route('/api/v1/board/meetings/<int:meeting_id>', methods=['PUT'])
def update_meeting(meeting_id):
    """Update meeting details"""
    data = request.json
    # Update meeting
    return jsonify(updated_meeting_data)

@app.route('/api/v1/board/meetings/<int:meeting_id>', methods=['DELETE'])
def delete_meeting(meeting_id):
    """Delete meeting"""
    # Delete meeting
    return '', 204
```

#### Voting Endpoints
```python
@app.route('/api/v1/board/votes', methods=['GET'])
def get_votes():
    """Fetch all vote items"""
    return jsonify({
        'votes': [
            {
                'id': 1,
                'title': 'Approve 2026 Budget',
                'description': 'Vote on the proposed 2026 budget',
                'status': 'OPEN',
                'created_date': '2026-01-10',
                'due_date': '2026-01-20',
                'votes_for': 5,
                'votes_against': 1,
                'votes_abstain': 2,
                'user_vote': None
            }
        ]
    })

@app.route('/api/v1/board/votes', methods=['POST'])
def create_vote():
    """Create a vote item"""
    data = request.json
    # Validate and store
    return jsonify(vote_data), 201

@app.route('/api/v1/board/votes/<int:vote_id>/record', methods=['POST'])
def record_vote(vote_id):
    """Record a vote"""
    data = request.json  # {'vote_type': 'FOR'|'AGAINST'|'ABSTAIN'}
    # Store user's vote
    return jsonify({'success': True})

@app.route('/api/v1/board/votes/<int:vote_id>', methods=['DELETE'])
def delete_vote(vote_id):
    """Delete a vote item"""
    # Delete vote
    return '', 204
```

#### Minutes Endpoints
```python
@app.route('/api/v1/board/minutes', methods=['GET'])
def get_minutes():
    """Fetch all meeting minutes"""
    return jsonify({
        'minutes': [
            {
                'id': 1,
                'meeting_id': 1,
                'meeting_title': 'January Board Meeting',
                'title': 'January 2026 Board Minutes',
                'content': 'Discussion on Q1 planning...',
                'action_items': '1. John - Prepare budget draft - 2026-02-01\n2. Jane - Update policies - 2026-02-15',
                'status': 'PUBLISHED',
                'created_date': '2026-01-16',
                'meeting_date': '2026-01-15',
                'attendees': '8 members present'
            }
        ]
    })

@app.route('/api/v1/board/minutes', methods=['POST'])
def create_minutes():
    """Create meeting minutes"""
    data = request.json
    # Validate and store
    return jsonify(minutes_data), 201

@app.route('/api/v1/board/minutes/<int:minutes_id>', methods=['PUT'])
def update_minutes(minutes_id):
    """Update minutes (only if not published)"""
    data = request.json
    # Update minutes
    return jsonify(updated_minutes_data)

@app.route('/api/v1/board/minutes/<int:minutes_id>/publish', methods=['POST'])
def publish_minutes(minutes_id):
    """Publish minutes"""
    # Change status to PUBLISHED
    return jsonify({'success': True})

@app.route('/api/v1/board/minutes/<int:minutes_id>', methods=['DELETE'])
def delete_minutes(minutes_id):
    """Delete minutes"""
    # Delete minutes
    return '', 204
```

#### Documents Endpoints
```python
@app.route('/api/v1/board/documents', methods=['GET'])
def get_documents():
    """Fetch all documents"""
    return jsonify({
        'documents': [
            {
                'id': 1,
                'filename': 'Board_Policies_2026.pdf',
                'file_type': 'application/pdf',
                'file_size': 1024000,
                'category': 'Board Policies',
                'uploaded_by': 'admin@example.com',
                'uploaded_date': '2026-01-01',
                'description': 'Updated board policies for 2026',
                'is_archived': False,
                'download_url': '/api/v1/board/documents/1/download'
            }
        ]
    })

@app.route('/api/v1/board/documents/upload', methods=['POST'])
def upload_documents():
    """Upload one or more documents"""
    files = request.files.getlist('files')
    # Process files
    return jsonify({'success': True, 'count': len(files)}), 201

@app.route('/api/v1/board/documents/<int:doc_id>/download', methods=['GET'])
def download_document(doc_id):
    """Download a document"""
    # Retrieve and return file
    return send_file(file_path)

@app.route('/api/v1/board/documents/<int:doc_id>', methods=['DELETE'])
def delete_document(doc_id):
    """Delete a document"""
    # Delete document file and record
    return '', 204
```

### 4. Authentication & Authorization

Ensure your backend properly validates:
- User authentication via JWT token in Authorization header
- Role-based access control (ADMIN, SUPER_ADMIN can modify; BOARD_MEMBER can view/vote)
- Ownership verification for sensitive operations

Example header validation:
```python
def require_auth(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'error': 'Missing token'}), 401
        try:
            # Verify JWT token
            user = verify_token(token)
        except:
            return jsonify({'error': 'Invalid token'}), 401
        return f(*args, **kwargs)
    return decorated_function

def require_admin(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # Check user.role in ['ADMIN', 'SUPER_ADMIN']
        if not is_admin(current_user):
            return jsonify({'error': 'Insufficient permissions'}), 403
        return f(*args, **kwargs)
    return decorated_function
```

### 5. Environment Variables

Add these to your environment configuration:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_ENABLE_BOARD_MANAGEMENT=true
```

### 6. Database Schema (Reference)

```sql
-- Board Members
CREATE TABLE board_members (
    id INT PRIMARY KEY AUTO_INCREMENT,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20),
    role ENUM('CHAIR', 'VICE_CHAIR', 'SECRETARY', 'TREASURER', 'MEMBER'),
    position VARCHAR(100),
    department VARCHAR(100),
    joined_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Meetings
CREATE TABLE board_meetings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    scheduled_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME,
    location VARCHAR(255),
    agenda TEXT,
    attendees INT,
    status ENUM('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'),
    meeting_minutes_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (meeting_minutes_id) REFERENCES board_minutes(id)
);

-- Voting
CREATE TABLE board_votes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status ENUM('PENDING', 'OPEN', 'CLOSED'),
    created_date DATE,
    due_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE vote_records (
    id INT PRIMARY KEY AUTO_INCREMENT,
    vote_id INT NOT NULL,
    member_id INT NOT NULL,
    vote_type ENUM('FOR', 'AGAINST', 'ABSTAIN'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vote_id) REFERENCES board_votes(id),
    FOREIGN KEY (member_id) REFERENCES board_members(id),
    UNIQUE(vote_id, member_id)
);

-- Meeting Minutes
CREATE TABLE board_minutes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    meeting_id INT,
    title VARCHAR(255) NOT NULL,
    content LONGTEXT NOT NULL,
    action_items TEXT,
    status ENUM('DRAFT', 'APPROVED', 'PUBLISHED'),
    created_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (meeting_id) REFERENCES board_meetings(id)
);

-- Documents
CREATE TABLE board_documents (
    id INT PRIMARY KEY AUTO_INCREMENT,
    filename VARCHAR(255) NOT NULL,
    file_type VARCHAR(50),
    file_size INT,
    file_path VARCHAR(500) NOT NULL,
    category VARCHAR(100),
    uploaded_by VARCHAR(100),
    uploaded_date DATE,
    description TEXT,
    is_archived BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 7. Testing the Integration

```bash
# 1. Start your backend server
python manage.py runserver  # or equivalent

# 2. Start the frontend dev server
cd /opt/lsc/frontend
npm run dev

# 3. Navigate to http://localhost:5173/admin/board

# 4. Test with demo data:
# - Add a board member
# - Create a meeting
# - Create and vote on a vote item
# - Create meeting minutes
# - Upload a document
```

### 8. Troubleshooting

**Issue**: 404 errors on API calls
- Solution: Verify backend endpoints are implemented and accessible
- Check VITE_API_BASE_URL environment variable

**Issue**: 403 Forbidden errors
- Solution: Check user role and permissions
- Verify JWT token is being sent correctly

**Issue**: Forms not submitting
- Solution: Check browser console for validation errors
- Verify API responses match expected format

**Issue**: Dark mode not working
- Solution: Ensure Tailwind CSS dark mode is enabled
- Check localStorage for theme preferences

## Performance Considerations

1. **Pagination**: For large datasets, implement pagination in the backend
2. **Caching**: Use React Query caching for frequently accessed data
3. **File Uploads**: Set max file size limits and validate on both client and server
4. **Search**: Implement server-side search to reduce network traffic

## Security Considerations

1. **Input Validation**: Validate all form inputs on both client and server
2. **File Upload**: Validate file types and scan for malware
3. **Rate Limiting**: Implement rate limiting on sensitive endpoints
4. **CORS**: Configure CORS properly for production
5. **Authentication**: Use secure JWT token handling

## Deployment Checklist

- [ ] Backend API endpoints implemented and tested
- [ ] Database schema created and migrated
- [ ] Environment variables configured
- [ ] Authentication and authorization working
- [ ] File upload storage configured
- [ ] Rate limiting implemented
- [ ] Error logging setup
- [ ] CORS properly configured
- [ ] Frontend build tested in production mode
- [ ] Full end-to-end workflow tested

## Support

For issues or questions:
1. Check the browser console for errors
2. Review API responses in Network tab
3. Verify all backend endpoints are implemented
4. Check user roles and permissions
5. Ensure database schema matches requirements
