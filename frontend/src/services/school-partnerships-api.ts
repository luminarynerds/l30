/**
 * School Reading Partnerships API
 *
 * Manages reading programs tied to schools, shared reading lists,
 * and teacher dashboards.
 */

import { fetchApi } from './api';

// Shared Reading Lists
export async function createSharedReadingList(schoolId: number, data: any) {
  return fetchApi(`/school-partnerships/schools/${schoolId}/reading-lists`, { method: 'POST', body: data });
}

export async function listSchoolReadingLists(schoolId: number, activeOnly: boolean = false) {
  return fetchApi(`/school-partnerships/schools/${schoolId}/reading-lists?active_only=${activeOnly}`);
}

export async function getReadingList(listId: number) {
  return fetchApi(`/school-partnerships/reading-lists/${listId}`);
}

export async function addItemToReadingList(listId: number, data: any) {
  return fetchApi(`/school-partnerships/reading-lists/${listId}/items`, { method: 'POST', body: data });
}

export async function removeItemFromReadingList(listId: number, itemId: number) {
  return fetchApi(`/school-partnerships/reading-lists/${listId}/items/${itemId}`, { method: 'DELETE' });
}

// School Badges
export async function createSchoolBadge(schoolId: number, data: any) {
  return fetchApi(`/school-partnerships/schools/${schoolId}/badges`, { method: 'POST', body: data });
}

export async function listSchoolBadges(schoolId: number, activeOnly: boolean = false) {
  return fetchApi(`/school-partnerships/schools/${schoolId}/badges?active_only=${activeOnly}`);
}

// Teacher Dashboard
export async function getTeacherDashboard(schoolId: number) {
  return fetchApi(`/school-partnerships/teacher-dashboard/${schoolId}`);
}

// School Programs
export async function createSchoolReadingProgram(schoolId: number, data: any) {
  return fetchApi(`/school-partnerships/schools/${schoolId}/programs`, { method: 'POST', body: data });
}

export async function listSchoolPrograms(schoolId: number, activeOnly: boolean = false) {
  return fetchApi(`/school-partnerships/schools/${schoolId}/programs?active_only=${activeOnly}`);
}

// Reports
export async function getSchoolProgramImpactReport(schoolId: number, params?: any) {
  const queryParams = new URLSearchParams(params);
  return fetchApi(`/school-partnerships/reports/school-program-impact/${schoolId}?${queryParams}`);
}

export async function getSchoolComparisonReport() {
  return fetchApi('/school-partnerships/reports/school-comparison');
}

// Bulk Checkout Requests
export async function createBulkCheckoutRequest(schoolId: number, data: any) {
  return fetchApi(`/school-partnerships/schools/${schoolId}/bulk-checkout-request`, { method: 'POST', body: data });
}

export async function listSchoolBulkCheckouts(schoolId: number, statusFilter: string = 'all') {
  return fetchApi(`/school-partnerships/schools/${schoolId}/bulk-checkouts?status_filter=${statusFilter}`);
}

export async function getProgramBookRecommendations(checkoutId: number) {
  return fetchApi(`/school-partnerships/bulk-checkout/${checkoutId}/program-recommendations`);
}

// Partnership Tiers
export async function getAllPartnershipTiers() {
  return fetchApi('/school-partnerships/partnership-tiers');
}

export async function getSchoolPartnershipTier(schoolId: number) {
  return fetchApi(`/school-partnerships/schools/${schoolId}/partnership-tier`);
}

export async function upgradePartnershipTier(schoolId: number, newTier: string) {
  return fetchApi(`/school-partnerships/schools/${schoolId}/upgrade-tier/${newTier}`, { method: 'POST' });
}

export async function getSchoolTierBenefits(schoolId: number) {
  return fetchApi(`/school-partnerships/schools/${schoolId}/tier-benefits`);
}

// Family Engagement
export async function createFamilyReadingChallenge(data: any) {
  return fetchApi('/school-partnerships/family-challenges', { method: 'POST', body: data });
}

export async function getFamilyChallenge(challengeId: number) {
  return fetchApi(`/school-partnerships/family-challenges/${challengeId}`);
}

export async function registerFamilyInChallenge(challengeId: number, data: any) {
  return fetchApi(`/school-partnerships/family-challenges/${challengeId}/register`, { method: 'POST', body: data });
}

export async function createTakeHomeBundle(data: any) {
  return fetchApi('/school-partnerships/take-home-bundles', { method: 'POST', body: data });
}

export async function distributeTakeHomeBundle(bundleId: number, userId: number) {
  return fetchApi(`/school-partnerships/take-home-bundles/${bundleId}/distribute?user_id=${userId}`, { method: 'POST' });
}

// Professional Development
export async function createTrainingModule(data: any) {
  return fetchApi('/school-partnerships/training-modules', { method: 'POST', body: data });
}

export async function listTrainingModules(schoolId: number, category?: string) {
  const params = category ? `?category=${category}` : '';
  return fetchApi(`/school-partnerships/training-modules/${schoolId}${params}`);
}

export async function startTrainingModule(moduleId: number) {
  return fetchApi(`/school-partnerships/training-modules/${moduleId}/start`, { method: 'POST' });
}

export async function createAmbassadorCertification(data: any) {
  return fetchApi('/school-partnerships/ambassador-certifications', { method: 'POST', body: data });
}

// Librarian Consultations
export async function listConsultationSlots(schoolId: number) {
  return fetchApi(`/school-partnerships/consultation-slots/${schoolId}`);
}

export async function createConsultationSlot(data: any) {
  return fetchApi('/school-partnerships/consultation-slots', { method: 'POST', body: data });
}

export async function registerForConsultation(slotId: number) {
  return fetchApi(`/school-partnerships/consultation-slots/${slotId}/register`, { method: 'POST' });
}
