// ==================== Community Services Domain APIs ====================
// APIs for community services including homebound delivery, outreach programs, emergency operations, and law enforcement coordination

export * from './homeboundApi'
export * from './law-enforcement-api'
export * from './emergency-operations-api'

// Export all from outreach-api except the conflicting types (resolved below by staff-outreach-api)
export type {
  SchoolLevel,
  OutreachPartnerContactCreate,
  OutreachPartnerCreate,
  OutreachPartnerUpdate,
  OutreachPartnerListResponse,
  OutreachDepositCreate,
  OutreachDepositRefund,
  DepositApplicationCreate,
  DepositApplication,
  InstitutionalCardCreate,
  InstitutionalCardUpdate,
  InstitutionalCardListResponse,
  BulkCheckoutCreate,
  BulkCheckoutItemReturn,
  BulkCheckoutListResponse,
  OutreachVisitCreate,
  OutreachVisitUpdate,
  OutreachVisitListResponse,
  OutreachReportRequest,
  OutreachReport,
} from './outreach-api'

export {
  createPartner,
  updatePartner,
  deletePartner,
  addPartnerContact,
  createDeposit,
  refundDeposit,
  applyDeposit,
  createVisit,
  updateVisit,
  completeVisit,
  cancelVisit,
  createInstitutionalCard,
  updateInstitutionalCard,
  institutionalCheckout,
  createBulkCheckout,
  addBulkCheckoutItems,
  returnBulkCheckoutItem,
  returnAllBulkCheckoutItems,
  generateOutreachReport,
} from './outreach-api'

// Export all from staff-outreach-api (takes precedence for shared types)
export * from './staff-outreach-api'
