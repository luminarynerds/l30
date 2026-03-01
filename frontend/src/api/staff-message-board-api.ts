/**
 * Staff Message Board API Client
 * Internal forum / virtual break room for library staff
 */

export interface Author {
  id: number
  full_name?: string
}

export interface BoardReply {
  id: number
  content: string
  author?: Author
  created_at: string
  updated_at: string
}

export interface BoardPost {
  id: number
  title: string
  content: string
  category: string
  pinned: boolean
  archived: boolean
  author?: Author
  reply_count: number
  created_at: string
  updated_at: string
}

export interface BoardPostDetail extends BoardPost {
  replies: BoardReply[]
}

export interface PostListResponse {
  posts: BoardPost[]
  total: number
  page: number
  per_page: number
  pages: number
}

export interface CategoryOption {
  value: string
  label: string
}

const API_BASE = '/api/v1/staff/message-board'

export async function getCategories(): Promise<CategoryOption[]> {
  const response = await fetch(`${API_BASE}/categories`)
  if (!response.ok) throw new Error(`Failed to fetch categories: ${response.statusText}`)
  return response.json()
}

export async function listPosts(
  page: number = 1,
  perPage: number = 20,
  category?: string,
  pinnedOnly?: boolean,
  includeArchived?: boolean,
  search?: string,
): Promise<PostListResponse> {
  const params = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
  })
  if (category) params.append('category', category)
  if (pinnedOnly) params.append('pinned_only', 'true')
  if (includeArchived) params.append('include_archived', 'true')
  if (search) params.append('search', search)

  const response = await fetch(`${API_BASE}?${params}`)
  if (!response.ok) throw new Error(`Failed to fetch posts: ${response.statusText}`)
  return response.json()
}

export async function getPost(postId: number): Promise<BoardPostDetail> {
  const response = await fetch(`${API_BASE}/${postId}`)
  if (!response.ok) throw new Error(`Failed to fetch post: ${response.statusText}`)
  return response.json()
}

export async function createPost(data: {
  title: string
  content: string
  category: string
  pinned?: boolean
}): Promise<BoardPostDetail> {
  const response = await fetch(API_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) throw new Error(`Failed to create post: ${response.statusText}`)
  return response.json()
}

export async function updatePost(
  postId: number,
  data: {
    title?: string
    content?: string
    category?: string
    pinned?: boolean
    archived?: boolean
  },
): Promise<BoardPostDetail> {
  const response = await fetch(`${API_BASE}/${postId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) throw new Error(`Failed to update post: ${response.statusText}`)
  return response.json()
}

export async function deletePost(postId: number): Promise<void> {
  const response = await fetch(`${API_BASE}/${postId}`, { method: 'DELETE' })
  if (!response.ok) throw new Error(`Failed to delete post: ${response.statusText}`)
}

export async function createReply(
  postId: number,
  content: string,
): Promise<BoardReply> {
  const response = await fetch(`${API_BASE}/${postId}/replies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
  if (!response.ok) throw new Error(`Failed to create reply: ${response.statusText}`)
  return response.json()
}

export async function updateReply(
  postId: number,
  replyId: number,
  content: string,
): Promise<BoardReply> {
  const response = await fetch(`${API_BASE}/${postId}/replies/${replyId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
  if (!response.ok) throw new Error(`Failed to update reply: ${response.statusText}`)
  return response.json()
}

export async function deleteReply(postId: number, replyId: number): Promise<void> {
  const response = await fetch(`${API_BASE}/${postId}/replies/${replyId}`, { method: 'DELETE' })
  if (!response.ok) throw new Error(`Failed to delete reply: ${response.statusText}`)
}
