/**
 * Storytime Program Management API
 *
 * Provides endpoints for:
 * - Storytime series management
 * - Session scheduling
 * - Attendance tracking
 * - Theme and book management
 * - Craft supply planning
 * - Caregiver communication
 * - Sub leader scheduling
 * - Annual planning
 */

import { fetchApi } from './api';

// ============================================================================
// Type Definitions
// ============================================================================

export interface StorytimeSeries {
  id: number;
  name: string;
  description?: string;
  age_group?: string;
  day_of_week?: string;
  start_time?: string;
  duration_minutes?: number;
  capacity?: number;
  location?: string;
  is_active: boolean;
  created_at: string;
}

export interface StorytimeSession {
  id: number;
  series_id: number;
  session_date: string;
  theme?: string;
  actual_attendance?: number;
  weather_alert?: boolean;
  cancellation_reason?: string;
  created_at: string;
}

export interface StorytimeAttendance {
  id: number;
  session_id: number;
  child_first_name: string;
  child_last_name?: string;
  child_age?: number;
  caregiver_name?: string;
  caregiver_email?: string;
  created_at: string;
}

export interface StorytimeTheme {
  id: number;
  series_id?: number;
  name: string;
  description?: string;
  season?: string;
  created_at: string;
}

export interface StorytimeBook {
  id: number;
  title: string;
  author: string;
  isbn?: string;
  age_group?: string;
  is_in_collection: boolean;
  created_at: string;
}

// ============================================================================
// Series Endpoints
// ============================================================================

/**
 * Create a new storytime series
 */
export async function createStorytimeSeries(data: {
  name: string;
  description?: string;
  age_group?: string;
  day_of_week?: string;
  start_time?: string;
  duration_minutes?: number;
  capacity?: number;
  location?: string;
  is_active?: boolean;
}) {
  return fetchApi('/storytime/series', {
    method: 'POST',
    body: data,
  });
}

/**
 * List storytime series with optional filtering
 */
export async function listStorytimeSeries(params?: {
  skip?: number;
  limit?: number;
  is_active?: boolean;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/series?${queryParams}`);
}

/**
 * Get a specific storytime series
 */
export async function getStorytimeSeries(seriesId: number) {
  return fetchApi(`/storytime/series/${seriesId}`);
}

/**
 * Update a storytime series
 */
export async function updateStorytimeSeries(seriesId: number, data: Partial<{
  name: string;
  description: string;
  age_group: string;
  day_of_week: string;
  start_time: string;
  duration_minutes: number;
  capacity: number;
  location: string;
  is_active: boolean;
}>) {
  return fetchApi(`/storytime/series/${seriesId}`, {
    method: 'PATCH',
    body: data,
  });
}

/**
 * Delete a storytime series
 */
export async function deleteStorytimeSeries(seriesId: number) {
  return fetchApi(`/storytime/series/${seriesId}`, {
    method: 'DELETE',
  });
}

// ============================================================================
// Session Endpoints
// ============================================================================

/**
 * Create a new storytime session
 */
export async function createStorytimeSession(data: {
  series_id: number;
  session_date: string;
  theme?: string;
  actual_attendance?: number;
  weather_alert?: boolean;
  cancellation_reason?: string;
}) {
  return fetchApi('/storytime/sessions', {
    method: 'POST',
    body: data,
  });
}

/**
 * List storytime sessions with optional filtering
 */
export async function listStorytimeSessions(params?: {
  series_id?: number;
  session_date?: string;
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/sessions?${queryParams}`);
}

/**
 * Get a specific storytime session
 */
export async function getStorytimeSession(sessionId: number) {
  return fetchApi(`/storytime/sessions/${sessionId}`);
}

/**
 * Update a storytime session
 */
export async function updateStorytimeSession(sessionId: number, data: Partial<{
  theme: string;
  actual_attendance: number;
  weather_alert: boolean;
  cancellation_reason: string;
}>) {
  return fetchApi(`/storytime/sessions/${sessionId}`, {
    method: 'PATCH',
    body: data,
  });
}

// ============================================================================
// Attendance Endpoints
// ============================================================================

/**
 * Record attendance for a storytime session (walk-in)
 */
export async function recordAttendance(data: {
  session_id: number;
  child_first_name: string;
  child_last_name?: string;
  child_age?: number;
  caregiver_name?: string;
  caregiver_email?: string;
}) {
  return fetchApi('/storytime/attendance', {
    method: 'POST',
    body: data,
  });
}

/**
 * Get attendance records for a session
 */
export async function getSessionAttendance(sessionId: number, params?: {
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/attendance/${sessionId}?${queryParams}`);
}

// ============================================================================
// Theme Management Endpoints
// ============================================================================

/**
 * Create a new storytime theme
 */
export async function createTheme(data: {
  series_id?: number;
  name: string;
  description?: string;
  season?: string;
}) {
  return fetchApi('/storytime/themes', {
    method: 'POST',
    body: data,
  });
}

/**
 * List storytime themes
 */
export async function listThemes(params?: {
  series_id?: number;
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/themes?${queryParams}`);
}

/**
 * Get a specific storytime theme
 */
export async function getTheme(themeId: number) {
  return fetchApi(`/storytime/themes/${themeId}`);
}

/**
 * Update a storytime theme
 */
export async function updateTheme(themeId: number, data: Partial<{
  name: string;
  description: string;
  season: string;
}>) {
  return fetchApi(`/storytime/themes/${themeId}`, {
    method: 'PATCH',
    body: data,
  });
}

// ============================================================================
// Book Management Endpoints
// ============================================================================

/**
 * Create a new storytime book
 */
export async function createBook(data: {
  title: string;
  author: string;
  isbn?: string;
  age_group?: string;
  is_in_collection?: boolean;
}) {
  return fetchApi('/storytime/books', {
    method: 'POST',
    body: data,
  });
}

/**
 * List storytime books
 */
export async function listBooks(params?: {
  age_group?: string;
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/books?${queryParams}`);
}

/**
 * Get a specific storytime book
 */
export async function getBook(bookId: number) {
  return fetchApi(`/storytime/books/${bookId}`);
}

// ============================================================================
// Song and Rhyme Library Endpoints
// ============================================================================

/**
 * Create a new storytime song
 */
export async function createSong(data: {
  title: string;
  lyrics?: string;
  duration_minutes?: number;
}) {
  return fetchApi('/storytime/songs', {
    method: 'POST',
    body: data,
  });
}

/**
 * List storytime songs
 */
export async function listSongs(params?: {
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/songs?${queryParams}`);
}

/**
 * Create a new storytime rhyme
 */
export async function createRhyme(data: {
  title: string;
  text?: string;
}) {
  return fetchApi('/storytime/rhymes', {
    method: 'POST',
    body: data,
  });
}

/**
 * List storytime rhymes
 */
export async function listRhymes(params?: {
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/rhymes?${queryParams}`);
}

// ============================================================================
// Craft Management Endpoints
// ============================================================================

/**
 * Create a new storytime craft
 */
export async function createCraft(data: {
  name: string;
  description?: string;
  materials_needed?: string[];
  age_group?: string;
}) {
  return fetchApi('/storytime/crafts', {
    method: 'POST',
    body: data,
  });
}

/**
 * List storytime crafts
 */
export async function listCrafts(params?: {
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/crafts?${queryParams}`);
}

/**
 * Create a new craft supply inventory item
 */
export async function createCraftSupply(data: {
  item_name: string;
  quantity_on_hand?: number;
  reorder_level?: number;
  cost_per_unit?: string;
}) {
  return fetchApi('/storytime/craft-supplies', {
    method: 'POST',
    body: data,
  });
}

/**
 * List craft supply inventory
 */
export async function listCraftSupplies(params?: {
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/craft-supplies?${queryParams}`);
}

/**
 * Get craft supplies that are low in stock
 */
export async function getLowStockSupplies() {
  return fetchApi('/storytime/craft-supplies/low-stock');
}

// ============================================================================
// Caregiver Communication Endpoints
// ============================================================================

/**
 * Create a new caregiver contact
 */
export async function createCaregiverContact(data: {
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  preferred_contact_method?: string;
}) {
  return fetchApi('/storytime/caregiver-contacts', {
    method: 'POST',
    body: data,
  });
}

/**
 * List caregiver contacts
 */
export async function listCaregiverContacts(params?: {
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/caregiver-contacts?${queryParams}`);
}

/**
 * Update a caregiver contact
 */
export async function updateCaregiverContact(contactId: number, data: Partial<{
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  preferred_contact_method: string;
}>) {
  return fetchApi(`/storytime/caregiver-contacts/${contactId}`, {
    method: 'PATCH',
    body: data,
  });
}

/**
 * Create a new caregiver communication
 */
export async function createCommunication(data: {
  caregiver_contact_id: number;
  communication_type: string;
  message_content: string;
  sent_date?: string;
}) {
  return fetchApi('/storytime/caregiver-communications', {
    method: 'POST',
    body: data,
  });
}

/**
 * List caregiver communications
 */
export async function listCommunications(params?: {
  caregiver_contact_id?: number;
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/caregiver-communications?${queryParams}`);
}

// ============================================================================
// Sub Leader Endpoints
// ============================================================================

/**
 * Create a new sub storytime leader
 */
export async function createSubLeader(data: {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  availability?: string[];
  status?: string;
}) {
  return fetchApi('/storytime/sub-leaders', {
    method: 'POST',
    body: data,
  });
}

/**
 * List sub storytime leaders
 */
export async function listSubLeaders(params?: {
  status?: string;
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/sub-leaders?${queryParams}`);
}

/**
 * Update a sub storytime leader
 */
export async function updateSubLeader(leaderId: number, data: Partial<{
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  availability: string[];
  status: string;
}>) {
  return fetchApi(`/storytime/sub-leaders/${leaderId}`, {
    method: 'PATCH',
    body: data,
  });
}

/**
 * Create a sub leader assignment
 */
export async function createAssignment(data: {
  session_id: number;
  sub_leader_id: number;
  role?: string;
}) {
  return fetchApi('/storytime/sub-leader-assignments', {
    method: 'POST',
    body: data,
  });
}

/**
 * Get sub leader assignments for a session
 */
export async function getSessionAssignments(sessionId: number) {
  return fetchApi(`/storytime/sub-leader-assignments/${sessionId}`);
}

// ============================================================================
// Planning Endpoints
// ============================================================================

/**
 * Create an annual storytime plan
 */
export async function createAnnualPlan(data: {
  year: number;
  goals?: string;
  themes?: string[];
}) {
  return fetchApi('/storytime/annual-plans', {
    method: 'POST',
    body: data,
  });
}

/**
 * Get annual plan for a specific year
 */
export async function getAnnualPlan(year: number) {
  return fetchApi(`/storytime/annual-plans/${year}`);
}

/**
 * Create a monthly storytime plan
 */
export async function createMonthlyPlan(data: {
  year: number;
  month: number;
  themes?: string[];
  special_events?: string[];
}) {
  return fetchApi('/storytime/monthly-plans', {
    method: 'POST',
    body: data,
  });
}

/**
 * List monthly plans
 */
export async function listMonthlyPlans(params?: {
  year?: number;
  month?: number;
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/monthly-plans?${queryParams}`);
}

// ============================================================================
// Weather Alert Endpoints
// ============================================================================

/**
 * Create a weather alert
 */
export async function createWeatherAlert(data: {
  alert_type: string;
  message: string;
  effective_from: string;
  effective_until?: string;
}) {
  return fetchApi('/storytime/weather-alerts', {
    method: 'POST',
    body: data,
  });
}

/**
 * List weather alerts
 */
export async function listWeatherAlerts(params?: {
  active_only?: boolean;
  skip?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/storytime/weather-alerts?${queryParams}`);
}

// ============================================================================
// Dashboard Endpoints
// ============================================================================

/**
 * Get storytime program dashboard summary
 */
export async function getStorytimeDashboard() {
  return fetchApi('/storytime/dashboard/summary');
}
