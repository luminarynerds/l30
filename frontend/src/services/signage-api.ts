/**
 * Signage Control System API
 *
 * RESTful API for managing digital signage displays, content,
 * scheduling, and analytics without printing.
 */

import { fetchApi } from './api';

// TypeScript Interfaces

interface SignageDisplayData {
  display_name: string
  location: string
  display_type: string
  is_active?: boolean
  screen_width?: number
  screen_height?: number
  orientation?: string
  notes?: string
}

interface DisplayQueryParams {
  location?: string
  display_type?: string
  is_active?: string
}

interface SignageContentData {
  title: string
  content_type: string
  content_url?: string
  content_html?: string
  duration_seconds?: number
  effective_date?: string
  expiration_date?: string
  tags?: string[]
  is_approved?: boolean
  created_by_id?: number
}

interface ContentQueryParams {
  content_type?: string
  tags?: string
  is_approved?: string
  created_by_id?: string
}

interface TemplateData {
  template_name: string
  description?: string
  template_html: string
  is_public?: boolean
  category?: string
}

interface TemplateQueryParams {
  category?: string
  is_public?: string
}

interface ScheduleData {
  display_id: number
  content_id: number
  start_datetime: string
  end_datetime?: string
  priority?: number
  is_active?: boolean
}

interface EmergencyMessageData {
  message_text: string
  severity: string
  display_ids?: number[]
  auto_deactivate_at?: string
}

interface WayfinderNodeData {
  node_name: string
  node_type: string
  floor_level: number
  coordinates_x?: number
  coordinates_y?: number
  description?: string
  connected_nodes?: number[]
}

interface WayfinderQueryParams {
  floor_level?: string
  node_type?: string
}

// Display Management
export async function createSignageDisplay(data: SignageDisplayData) {
  return fetchApi('/signage/displays', { method: 'POST', body: data });
}

export async function getDisplay(displayId: number) {
  return fetchApi(`/signage/displays/${displayId}`);
}

export async function listDisplays(params?: DisplayQueryParams) {
  const queryParams = new URLSearchParams(params as Record<string, string>);
  return fetchApi(`/signage/displays?${queryParams}`);
}

export async function updateDisplay(displayId: number, data: Partial<SignageDisplayData>) {
  return fetchApi(`/signage/displays/${displayId}`, { method: 'PUT', body: data });
}

export async function deleteDisplay(displayId: number) {
  return fetchApi(`/signage/displays/${displayId}`, { method: 'DELETE' });
}

export async function recordHeartbeat(displayId: number) {
  return fetchApi(`/signage/displays/${displayId}/heartbeat`, { method: 'POST' });
}

// Content Management
export async function createContent(data: SignageContentData) {
  return fetchApi('/signage/content', { method: 'POST', body: data });
}

export async function getContent(contentId: number) {
  return fetchApi(`/signage/content/${contentId}`);
}

export async function listContent(params?: ContentQueryParams) {
  const queryParams = new URLSearchParams(params as Record<string, string>);
  return fetchApi(`/signage/content?${queryParams}`);
}

export async function updateContent(contentId: number, data: Partial<SignageContentData>) {
  return fetchApi(`/signage/content/${contentId}`, { method: 'PUT', body: data });
}

export async function submitForApproval(contentId: number) {
  return fetchApi(`/signage/content/${contentId}/submit-for-approval`, { method: 'POST' });
}

export async function approveContent(contentId: number) {
  return fetchApi(`/signage/content/${contentId}/approve`, { method: 'POST' });
}

export async function rejectContent(contentId: number, reason: string) {
  return fetchApi(`/signage/content/${contentId}/reject?reason=${encodeURIComponent(reason)}`, { method: 'POST' });
}

export async function deleteContent(contentId: number) {
  return fetchApi(`/signage/content/${contentId}`, { method: 'DELETE' });
}

// Template Library
export async function createTemplate(data: TemplateData) {
  return fetchApi('/signage/templates', { method: 'POST', body: data });
}

export async function getTemplate(templateId: number) {
  return fetchApi(`/signage/templates/${templateId}`);
}

export async function listTemplates(params?: TemplateQueryParams) {
  const queryParams = new URLSearchParams(params as Record<string, string>);
  return fetchApi(`/signage/templates?${queryParams}`);
}

export async function deleteTemplate(templateId: number) {
  return fetchApi(`/signage/templates/${templateId}`, { method: 'DELETE' });
}

// Scheduling
export async function scheduleContent(data: ScheduleData) {
  return fetchApi('/signage/schedules', { method: 'POST', body: data });
}

export async function getDisplaySchedule(displayId: number, isActive?: boolean) {
  const params = isActive !== undefined ? `?is_active=${isActive}` : '';
  return fetchApi(`/signage/schedules/${displayId}${params}`);
}

export async function getCurrentContent(displayId: number) {
  return fetchApi(`/signage/displays/${displayId}/current-content`);
}

export async function updateSchedule(scheduleId: number, data: Partial<ScheduleData>) {
  return fetchApi(`/signage/schedules/${scheduleId}`, { method: 'PUT', body: data });
}

export async function deleteSchedule(scheduleId: number) {
  return fetchApi(`/signage/schedules/${scheduleId}`, { method: 'DELETE' });
}

// Emergency Messages
export async function createEmergencyMessage(data: EmergencyMessageData) {
  return fetchApi('/signage/emergency-messages', { method: 'POST', body: data });
}

export async function getActiveEmergencyMessages(displayId?: number) {
  const params = displayId ? `?display_id=${displayId}` : '';
  return fetchApi(`/signage/emergency-messages${params}`);
}

export async function deactivateEmergencyMessage(messageId: number) {
  return fetchApi(`/signage/emergency-messages/${messageId}/deactivate`, { method: 'POST' });
}

// Analytics
export async function recordAnalyticsEvent(params: { display_id: number; content_id: number; event_type: string }) {
  const queryParams = new URLSearchParams(params as unknown as Record<string, string>);
  return fetchApi(`/signage/analytics/event?${queryParams}`, { method: 'POST' });
}

export async function getDisplayAnalytics(displayId: number, days: number = 30) {
  return fetchApi(`/signage/analytics/display/${displayId}?days=${days}`);
}

export async function getContentAnalytics(contentId: number, days: number = 30) {
  return fetchApi(`/signage/analytics/content/${contentId}?days=${days}`);
}

// Wayfinding
export async function createWayfinderNode(data: WayfinderNodeData) {
  return fetchApi('/signage/wayfinding/nodes', { method: 'POST', body: data });
}

export async function listWayfinderNodes(params?: WayfinderQueryParams) {
  const queryParams = new URLSearchParams(params as Record<string, string>);
  return fetchApi(`/signage/wayfinding/nodes?${queryParams}`);
}

export async function getWayfinderNode(nodeId: number) {
  return fetchApi(`/signage/wayfinding/nodes/${nodeId}`);
}

// System Status
export async function getSignageSystemStatus() {
  return fetchApi('/signage/status');
}
