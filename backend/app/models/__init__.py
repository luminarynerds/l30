# Core library models - all models referenced via SQLAlchemy relationships
# must be imported here so the mapper can resolve string-based references.

from app.core.database import Base
from .user import User, UserRole, RefreshToken
from .catalog import CatalogItem, ItemType, ItemStatus, CatalogingStatus
from .event import Event
from .event_registration import EventRegistration, RegistrationStatus
from .event_review import EventReview, ReviewModerationStatus
from .review_response import EventReviewResponse, StrainReviewResponse, IndieEbookReviewResponse
from .cannabis_strain import StrainReview, ReviewHelpfulVote, StrainReviewEditHistory, CannabisStrain
from .indie_author import (
    IndieAuthor, IndieEbook, EbookSubmissionReview,
    IndieEbookBorrow, IndieEbookWaitlist, IndieEbookVersion,
    PublicDomainHash, RoyaltyTransaction, AuthorBalance,
    AuthorPayoutHistory, AuthorPayoutSettings,
    # Enums
    AuthorVerificationStatus, EbookSubmissionStatus, EbookFormat,
    ContentRating, ReviewDecision, ReviewType, BorrowStatus,
    FieldOrigin, RoyaltyTransactionStatus, PayoutFrequency
)
from .circulation import Checkout, Hold, CheckoutStatus, HoldStatus
from .fine import Fine, FineStatus, FineType
from .favorite import Favorite
from .reading_list import ReadingList, ListItem
from .inventory import ItemCopy, ConditionChange, InventoryAudit
from .acquisition import Vendor, Fund, PurchaseOrder, PurchaseOrderItem
from .purchase_request import PatronPurchaseRequest, DeclineReasonTemplate, PurchaseRequestStatus, RequestMaterialType
from .database_subscription import DatabaseSubscription
from .edi import VendorEDIProfile
from .equipment import (
    Equipment, EquipmentType, EquipmentStatus, EquipmentCondition, EquipmentCheckout,
    EquipmentAgreement, AgreementStatus, EquipmentMaintenance, MaintenanceType,
    MaintenanceStatus, EquipmentReservation, ReservationStatus, EquipmentConditionLog,
    EquipmentAlert
)
from .permission import Permission, RolePermission, RoleSettings
from .emergency_operations import OfflineMode, OfflineModeStatus, PaperBackupForm
from .weeding import WeedingCandidate, WeedingRule
from .lifecycle import ItemLifecycleEvent
from .program import Program, ProgramRegistration, ProgramType, ProgramAudience, ProgramStatus, RegistrationStatus
from .multi_branch import Branch, BranchType, BranchStatus
from .outreach import (
    OutreachPartner, OutreachPartnerContact, OutreachDeposit, DepositApplication,
    OutreachVisit, InstitutionalCard, InstitutionalCheckout,
    BulkCheckout, BulkCheckoutItem, OutreachStatistics,
    OutreachNotificationTemplate, OutreachNotificationLog,
    PartnershipTier,
)
from .bibframe import (
    BibframeWork, BibframeInstance, BibframeItem,
    BibframeContributor, BibframeSubject, AuthorityLink,
)
from .social_sharing import ShareEvent, ShareableResourceType, SharePlatform, ShareStatistics, SocialSharingConfig
from .indie_reading_list import IndieReadingList, IndieReadingListItem
from .genealogy_research import (
    GenealogyResearchProject, GenealogyPerson, FamilyRelationship,
    GenealogyDocument, ResearchNote, TimelineEvent,
    RelationshipType, DocumentType, DocumentStatus
)
from .acquisition import SelectionListItem, SelectionPriority
from .acquisition import (
    OrderTemplate,
    FundStatus,
    PurchaseOrderStatus,
    SelectionSource,
)
from .announcements import Announcement, AnnouncementPriority, AnnouncementBanner
from .audit_log import AuditLog, AuditAction
from .operations_audit_log import (
    OperationsAuditLog, OperationCategory, OperationType,
    PolicyChangeLog,
)
from .privacy_ledger import (
    ConsentRecord, ConsentType, ConsentMethod, ConsentStatus,
    DataSharingLog, DataSharingPurpose,
    DataCorrectionLog, CorrectionStatus,
)
from .collection import Collection
from .community import StaffBio
from .room import Room, RoomAmenity
from .signage import (
    SignageDisplay, SignageContent, SignageTemplate,
    SignageSchedule, SignageEmergencyMessage,
    SignageAnalytics, SignageEventPromotion,
    SignageBranchContent, SignageWayfinderNode,
    SignageDisplayType, SignageDisplayStatus,
    SignageContentType, SignageApprovalStatus,
    SignageScheduleType
)
from .shift_swap import (
    ShiftSwapListing, ShiftSwapListingType, ShiftSwapListingStatus,
    ShiftSwapClaim, ShiftSwapClaimStatus,
    StaffPreferenceProfile,
    SwapperReliabilityScore,
    ShiftSwapMatch, SwapMatchStatus,
    ShiftSwapNotification, NotificationType,
    ShiftSwapAudit,
    ShiftType
)
from .board.member import BoardMember
from .book_club import (
    BookClubKit,
    KitContents,
    KitCheckout,
    GroupHold,
    DiscussionStatus,
)
from .emergency_operations import (
    PaperBackupSubmission,
    DataSyncQueue,
    EmergencyContactCascade,
    OperationContactCascade,
    CascadeExecutionLog,
    CascadeContactNotification,
    BuildingClosure,
    ServiceContinuityPriority,
    CollectionRecoveryProject,
    DamagedItem,
    InsuranceDocumentation,
    PostDisasterAssessment,
    CommunityResourceHub,
    BuildingClosureReason,
    ServicePriority,
    DamageAssessmentStatus,
    DisasterAssessmentPhase,
)
from .end_of_day import (
    EODSession, EODSessionStatus, EODTask, EODTaskStatus,
    EODTemplate, EODSecurityCheck, EODStatistics,
    EODTaskType, SecurityCheckType,
)
from .tech_booking import (
    TechAssistanceStaff, TechAssistanceBooking, TechSessionNote,
    TechFollowUpBooking, TechResourceHandout, TechSkillImpact,
    TechVolunteerTutor,
    TechTopic, SkillLevel, BookingStatus, FollowUpStatus,
)
from .gamification import (
    Achievement,
    UserAchievement,
    UserStats,
    LearningLab,
    LabCompletion,
    AchievementCategory,
    LabType,
    Difficulty,
)
from .genealogy_research import (
    ProjectCollaborator,
    PersonDocumentLink,
    RecordLink,
    DNAProfile,
    DNAMatch,
    ResearchGuidanceSuggestion,
    ExternalRecordReference,
    ProjectRole,
    PersonGender,
    TimelineEventType,
    ResearchNoteType,
    RecordLinkStatus,
    DNATestType,
    DNAMatchStatus,
    ResearchGuidanceType,
    ExternalDatabaseSource,
)
from .home_delivery import (
    HomeDeliveryApplication,
    HomeDeliveryEnrollment,
    ReadingPreferenceProfile,
    DeliveryVolunteer,
    VolunteerSchedule,
    VolunteerHourLog,
    DeliveryRoute,
    Delivery,
    DeliveryItem,
    DeliveryFeedback,
    HomeDeliveryItemRequest,
    HomeDeliveryApplicationStatus,
    HomeDeliveryEnrollmentStatus,
    DeliveryFrequency,
    VolunteerStatus,
    DeliveryStatus,
    DeliveryItemStatus,
    ReadingFormatPreference,
    RouteStatus,
    DeliveryRequest,
    DeliveryRequestStatus,
)
from .notification import (
    Notification,
    NotificationType,
    NotificationQueue,
    NotificationHistory,
    NotificationPreferences,
    PatronNotification,
    PatronNotificationCategory,
    TrainingAnnouncement,
    TrainingAnnouncementDismissal,
    NotificationStatus,
    TrainingAnnouncementType,
)
from .overdrive import (
    OverDriveCheckout,
    OverDriveHold,
    OverDriveAvailabilityCache,
    OverDrivePatronToken,
    OverDriveCirculationStat,
    OverDriveCatalogLink,
    OverDriveCheckoutStatus,
    OverDriveHoldStatus,
    OverDriveFormat,
)
from .patron_communication import (
    PatronNote,
    PatronMessage,
    NoteAudit,
    NoteTemplate,
    PatronPreference,
    NoteCategory,
    NotePriority,
    MessageType,
    MessageChannel,
)
from .reading import (
    ReadingProgram,
    ReadingStats,
    ReadingExport,
    ReadingRegistration,
    ReadingLogEntry,
    ReadingAchievement,
    SharedReadingList,
    SharedReadingListItem,
    SchoolBadge,
    SchoolBadgeEarned,
    FamilyReadingChallenge,
    FamilyChallenggeRegistration,
    TakeHomeReadingBundle,
    BundleDistribution,
    TeacherTrainingModule,
    TrainingCompletion,
    ReadingAmbassadorCertification,
    LibrarianConsultationSlot,
    ConsultationAttendee,
    ReadingProgramType,
    # Prize/Reward System
    ReadingPrize,
    PrizeRedemption,
    PrizeType,
    RedemptionStatus,
    # Completion Certificates
    CertificateTemplate,
    CompletionCertificate,
    # Leaderboards
    Leaderboard,
    LeaderboardEntry,
    LeaderboardHistory,
    LeaderboardType,
    LeaderboardPeriod,
)
from .sip2 import SIP2Transaction, SIP2Terminal, SIP2CommandType
from .storytime import (
    StorytimeSeries, StorytimeSession, StorytimeAttendance,
    StorytimeTheme, StorytimeBook, StorytimeSong, StorytimeRhyme,
    StorytimeCraft, AgeGroup, StorytimeSessionStatus,
    StorytimeSeriesType, AttendeeType, CraftComplexity
)
from .storytime import (
    RepeatAttendee,
    CraftSupplyInventory,
    CaregiverContact,
    CaregiverCommunication,
    StorytimeSubLeader,
    SubLeaderAssignment,
    StorytimeAnnualPlan,
    StorytimeMonthlyPlan,
    WeatherAlert,
    CommunicationType,
    CommunicationTemplate,
    RepeatAttendeeStatus,
    SubLeaderStatus,
    ResourceType,
)
from .user import (
    PasswordHistory,
    DeletedEmail,
    NoticePreference,
    AddressStatus,
    PatronStatus,
)
from .volunteer import (
    Volunteer,
    VolunteerApplication,
    VolunteerReference,
    BackgroundCheck,
    TrainingType,
    TrainingRecord,
    AvailabilityPreference,
    VolunteerShift,
    ShiftSignup,
    VolunteerSkill,
    SkillOpportunity,
    SkillMatch,
    GeneralVolunteerHourLog,
    VolunteerMilestone,
    RecognitionAward,
    VolunteerCommunication,
    ReferenceLetter,
    AppreciationRecord,
    VolunteerApplicationStatus,
    VolunteerRoleCategory,
    VolunteerStatus,
    BackgroundCheckStatus,
    TrainingStatus,
    AvailabilityType,
    ShiftSignupStatus,
    HourLogStatus,
    MilestoneType,
    AppreciationType,
)
from .manga_cataloging import MangaCatalogingTemplate, MangaVolumeRecord
from .ai_config import AIConfiguration
from .learning import (
    Course, Module, Lesson, LessonResource, LessonVariant, QuizQuestion,
    Enrollment, LessonProgress, UserPreferences, Certificate, QuizAttempt,
    Skill, UserSkill, RoleRequiredSkill, SkillAssessmentQuestion,
    ExternalResource, ExternalResourceEnrollment,
    # Enums
    AccessLevel, LessonType, ProgressStatus, FocusMode, Difficulty, ResourceType,
    SkillCategory
)
from .learning_path import (
    LearningPath, PathCourse, PathEnrollment,
    # Enums
    PathStatus, EnrollmentStatus
)
from .legal import (
    LegalTopic, LegalGuide, LegalForm, LegalFormPacket, LegalFormPacketItem,
    LegalServiceProvider, LegalClinic, LegalClinicRegistration,
    LegalGlossaryTerm, EmergencyResource, CourtLocation,
    KnowYourRightsGuide, LegalContentFeedback, LegalStaffGuideline,
    LegalCollection, DeadlineRule, DeadlineCalculation,
    FormCompletionSession, FormFinderWizardSession, FormFinderQuestion,
    FeeWaiverEligibility, ExpungementEligibility, ComplianceRequirement,
    LegalSearchLog, LegalContentAuditLog, LegalResourceStatistics,
    LegalFormLinkCheck, FormFinderRule, LegalCatalogLink,
)
from .legal_compliance import (
    LegalDocument, DocumentVersion, LegalComplianceRequirement,
    ComplianceDocumentLink, ComplianceChecklistItem, DocumentReviewCycle,
    DocumentReview, DocumentAuditLog, ComplianceDashboardMetric,
    ComplianceAlert, RegulatoryChange, PolicyEnforcementTracking,
    # Enums
    DocumentType as LegalDocumentType, DocumentCategory, DocumentStatus as LegalDocumentStatus,
    ComplianceStatus, RequirementType, ReviewFrequency, ReviewStatus,
    AlertSeverity as LegalAlertSeverity, AlertStatus, ChangeType,
    EnforcementAction, AuditEventType
)
from .learning_platform_enhanced import (
    # Phase 1: Progress Tracking
    Milestone, UserMilestone, LearningObjective,
    # Phase 2: Engagement Features
    LearningStreak, StudySession, ProgressCheckpoint, UserCheckpoint,
    # Phase 3: Assessments & Recognition
    Assessment, AssessmentQuestion, AssessmentAttempt, Badge, UserBadge,
    # Phase 4: Personalization & Recommendations
    CourseRecommendation, LearningPathRecommendation, UserInterest,
    # Phase 5: Analytics & Reporting
    PlatformMetric, CourseAnalytics, UserLearningReport, EngagementEvent,
    # Enums
    MilestoneType, ObjectiveStatus, CheckpointType, AssessmentType, QuestionType,
    BadgeType, BadgeRarity, RecommendationType, RecommendationSource, InterestLevel,
    MetricType, AnalyticsPeriod, EventType
)
from .indie_analytics import (
    # Phase 1: Dashboard & Metrics
    AuthorDashboard, AuthorMetrics, BookAnalytics,
    # Phase 2: Performance & Audience
    ContentPerformance, AudienceDemographics, GenreAnalysis,
    # Phase 3: Reporting & Recommendations
    AnalyticsReport, RecommendationEngine, ExportJob,
    # Enums
    MetricPeriod, PerformanceTrend, DemographicType,
    ReportFormat, ReportStatus, RecommendationType, ComparisonScope
)
from .strategic import (
    # Core models
    StrategicPlan, StrategicGoal, StrategicMilestone, StrategicComment,
    StrategicNotification, StrategicAttachment, StrategicMetric,
    StrategicMetricHistory, StrategicGoalTemplate, StrategicAuditLog,
    # Phase 1: Strategic Initiatives
    StrategicInitiative, InitiativeMilestone, BoardDecisionLink,
    # Phase 2: KPIs
    StrategicKPI, KPIValue, KPIDashboard, KPIAlert,
    # Phase 3: Budgets
    StrategicBudget, BudgetItem, BudgetAllocation, BudgetTransaction,
    # Phase 4: Risks
    StrategicRisk, RiskAssessment, RiskMitigationStrategy, RiskReview,
    # Phase 5: Executive Dashboards
    ExecutiveDashboard, DashboardWidget, ExecutiveReport, ReportSchedule,
    # Enums
    PlanStatus, GoalStatus, InitiativeStatus, RiskLevel, RiskStatus,
    KPIFrequency, AlertSeverity, BudgetStatus, TransactionType, ReportFrequency
)
from .print import (
    # Models
    PrintJob, Printer, PrintReleaseStation, PrintPricing, PrintQuota,
    PrintRefund, ScanToEmail, PrinterAlert,
    # Enums
    PrintJobStatus, ColorMode, PaperSize, PrinterStatus,
    ScanToEmailStatus, PrintRefundStatus
)
from .perfectionism_antidotes import (
    # Models
    PerfectionismAntidote, UserAntidote, CoachingSession,
    ProgressMilestone, DailyReminder, ManagerCoachingModel,
    # Enums
    AntidoteType, SessionStatus, AdoptionStatus
)
from .immigrant_services import (
    # Core Models
    CitizenshipResource, ESLClass, ESLEnrollment,
    ConversationCircle, ConversationCircleSession, ConversationCircleParticipant,
    CulturalProgram, CulturalProgramRegistration,
    TranslationService, TranslationRequest,
    CommunityLiaisonContact,
    MultilingualResource,
    WelcomePacket, WelcomePacketAssembly, WelcomePacketDistribution,
    PartnerOrganization,
    ImpactStory,
    # Enums
    ResourceCategory, ESLLevel, ClassScheduleStatus, CircleType,
    ProgramType, TranslationServiceType, TranslationStatus, ContactRole,
    PacketType, ImpactStoryStatus, PartnerStatus
)
from .household import HouseholdLink, HouseholdLinkStatus
from .positivity import PositivityEntry, PositivityEntryType, PositivitySource, ModerationStatus
from .notification_failure import (
    FailedNotificationRecord,
    NotificationMetrics,
    NotificationChannel,
    NotificationFailureStatus,
)
from .job_failure import (
    FailedJobRecord,
    JobExecutionLog,
    JobAlertThreshold,
    FailedJobStatus,
    JobSeverity,
)
from .book_challenge import (
    BookChallenge,
    BookChallengeNote,
    IntellectualFreedomResource,
    ChallengeStatus,
    ChallengeOutcome,
    ChallengeReason,
)
from .panic_alert import (
    PanicAlert,
    PanicAlertHistory,
    PanicAlertNotificationPreferences,
    PanicAlertStatus,
    PanicAlertSource,
)
from .journey_instrumentation import (
    JourneyEvent,
    JourneyMetrics,
    JourneyDropOff,
    JourneyAlert,
    JOURNEY_TYPES,
)
from .attendance import (
    AttendanceSession,
    AttendanceCheckIn,
    AttendanceTrend,
    CheckInMethod,
    AgeRange,
    AttendanceSessionStatus,
    SurveyStatus,
)
from .interlibrary_loan import (
    PartnerLibrary,
    ILLRequest,
    ILLTrackingUpdate,
    ILLCostRecord,
    ILLRequestStatus,
    ILLRequestType,
    PartnerLibraryStatus,
    ShippingMethod,
    ILLCostCategory,
)
from .system_status import (
    SystemStatusLog, SystemHealthMetrics, SystemStatus, IssueComponent,
    StaffNotificationType, PaperBackupType, StaffStatusNotification,
    PaperBackupProcedure, OfflineModeSession, AutoSaveEntry,
)
from .lost_damaged import (
    LostItemRecord, DamagedItemRecord, LostItemStatus, LostItemType,
    DamagedItemStatus, DamageSeverity, ClaimDisputeStatus,
    ClaimsReturnedDispute, MendingQueue, LostDamagedSettings,
)
from .release_tracker import (
    TrackerAuthor, TrackerBook, UserFollow,
    AgeRating, ReleaseStatus, ProfileType,
)
from .support_ticket import SupportTicket, SupportTicketStatus, SupportTicketContactMethod
from .knowledge_base import (
    KnowledgeEntry, KnowledgeContentFlag, FAQChatbotConversation,
    FAQPattern, FAQAnalytics, StaffQA, PatronChatbotContext,
    ArticleBookmark, ArticleVersion,
)
from .makerspace import (
    MakerspaceResource, MakerspaceReservation, MakerspaceWorkshop,
    WorkshopRegistration, MakerspaceCertificationType,
    MakerspaceCertification, MakerspaceJob, MakerspaceEquipmentMaintenance,
    MakerspacePayment, MakerspaceWaitlist,
    ConsumableItem, ConsumableUsage,
    SafetyIncident,
)
from .program_planning import (
    ProgramTemplate,
    TemplateBudgetItem,
    TemplateSupplyItem,
    TemplateMarketingMilestone,
    ProgramPlan,
    ProgramBudgetItem,
    ProgramSupplyItem,
    ProgramRoomBooking,
    ProgramEquipmentBooking,
    ProgramMarketingMilestone,
    ProgramVolunteerAssignment,
    ProgramEvaluation,
    TemplateCategory,
    BudgetItemCategory,
    SupplyItemStatus,
    BookingStatus,
    MarketingMilestoneType,
    VolunteerAssignmentStatus,
    EvaluationRating,
)
# --- Previously unregistered models (registered for schema sync) ---
from .partner_collaboration import (
    SharedEvent, ResourceSharingRequest, CoSponsoredProgram, ProgramSession,
    PartnerContactDirectory, PartnershipMeeting, PartnershipAgreement,
    AgreementAmendment, JointGrantOpportunity, PartnerImpactReport,
    ImpactMetric, PartnerRecognition, ThankYouMessage,
    SharedEventType, SharedEventStatus, ResourceRequestType, ResourceRequestStatus,
    CoSponsoredProgramStatus, MeetingType, MOUStatus, GrantOpportunityStatus,
    ImpactMetricType, RecognitionType as CollabRecognitionType,
)
from .compliance_tracking import (
    ADACompliance, CIPACompliance, COPPACompliance,
    PCICompliance, StateLibraryRequirement, InsurancePolicy, LiabilityIncident,
    SafetyInspection, StaffCertification, PolicyReview,
    AuditReadinessChecklist, ComplianceDeadlineAlert,
    ComplianceStatus as TrackingComplianceStatus, ADAStatus, CIPAStatus, COPPAStatus,
    PCIStatus, StateComplianceStatus, InsuranceType, SafetyInspectionType,
    CertificationType, PolicyReviewStatus, AuditItemStatus,
)
from .teen_volunteer import (
    TeenVolunteer, ParentGuardianConsent, TeenVolunteerHourLog, TeenVolunteerTask,
    SchoolVerificationLetter, MentorshipPairing, CollegeApplicationSupport,
    TeenAdvisoryBoardMember, TeenAchievement, SummerReadingHelperAssignment,
    TeenVolunteerStatus, ConsentStatus as TeenConsentStatus, TaskDifficulty,
    TaskType, MentorshipStatus, AchievementType, SchoolVerificationLetterStatus,
)
from .state_compliance import (
    StateComplianceConfig, StateConfidentialityException, StateReportTemplate,
    LocalComplianceConfig, RegulationMonitor, RegulationAlert,
    VPATReport, VPATCriterion, ComplianceDashboardConfig,
    ConfidentialityStrength, RegulationMonitoringSource, RegulationChangeStatus,
    VPATConformanceLevel, ComplianceDashboardWidget,
)
from .professional_judgment import (
    PolicyOverride, StaffCommittee, StaffCommitteeMember, StaffProject,
    PolicyFeedback, StaffExpertise, ExpertiseRecognition,
    ProfessionalDevelopmentPlan, ProfessionalDevelopmentActivity,
    OverrideCategory, OverrideStatus, ExceptionOutcome, CommitteeStatus,
    CommitteeMemberRole, MembershipStatus, ProjectStatus, PolicyFeedbackType,
    PolicyFeedbackStatus, ExpertiseLevel, DevelopmentCategory,
    DevelopmentActivityType, RecognitionType,
)
from .comic_cataloging import (
    ComicSeries, ComicIssue, VariantCover, ComicIssueCreator,
    StoryArc, ComicPublisherImprint, ComicContentAdvisory,
    ReadingOrderEvent, ReadingOrderEventIssue,
    ComicFormat, ComicContentWarning, VariantCoverType,
)
from .emergency_routing import (
    BuildingStatusLog, EmergencyIncident, EmergencyContact,
    OnCallSchedule, EmergencyNotification, IncidentFollowUp,
    SystemSecurityCheck,
    BuildingStatus, IncidentType, IncidentSeverity, ResponseType, ContactType,
    FollowUpStatus as IncidentFollowUpStatus,
)
from .threat_response import (
    ThreatAlert, StaffCheckIn, EvacuationRoute, RallyPoint,
    EvacuationEvent, ReunificationEvent, MediaResponseProtocol,
    AllClearAnnouncement, ThreatResponsePlan,
    ThreatLevel, ThreatType,
)
from .publisher_data import (
    Publisher, MangaMagazine, MangaSerialization, PublisherSeries, MangaMetadata,
    PublisherType, PublisherRegion, OutOfPrintStatus, ContentRatingSystem,
)
from .security_integration import (
    SecuritySystem, CameraSystem, CameraRecording, DoorLock, DoorLockEvent,
    AlarmSystemIntegration, EmergencyLight, PASystem, HVACControl,
    VisitorManagement, SecuritySystemLog, SecurityIntegrationLog,
    SystemType, IntegrationStatus,
)
from .cipa_compliance import (
    InternetPolicyAcceptance, FilterBypassRequest, ComputerSession, CIPAComplianceReport,
    PolicyType, BypassReason, BypassStatus, ComputerSessionStatus,
)
from .embeddings import (
    TextEmbedding, AuthorEmbedding, HiddenGemScore, EmbeddingMetadata, SemanticSearchCache,
    EntityType, SearchType, EmbeddingStatus,
)
from .print_notice import (
    PrintNotice, PrintNoticeBatch, PrintNoticeCostConfig, PrintNoticeHistory,
    PrintNoticeType, PrintNoticeStatus, PrintNoticeBatchStatus,
)
from .patron_boundaries import (
    PatronBoundary, OutOfScopeRequest, BoundaryTemplate, BoundaryPolicy,
    UnreasonableDemandLog, BoundaryEscalation,
    BoundaryType, BoundaryStatus, AppealStatus, EscalationLevel,
)
from .link_health import (
    LinkHealthCheck, LinkHealthSummary, LinkHealthConfig, LinkHealthAlert,
    LinkStatus, LinkSource,
)
from .monitoring import (
    PrivacyAlert, ModerationAlert, AlertThreshold, SystemHealth,
    AlertSeverity as MonitoringAlertSeverity, PrivacyChangeType,
)
from .signage_advanced import (
    SignageWeatherTrigger, SignageWeatherData, SignageOccupancySensor,
    SignageOccupancyTrigger, SignageContentOptimization,
    WeatherCondition, OccupancyLevel,
)
from .gutenberg import (
    GutenbergBook, GutenbergDownload, GutenbergFavorite, GutenbergSyncStatus,
    GutenbergFormat, GutenbergBookshelf,
)
from .patron_activity import PatronActivity, PatronActivityType
from .patron_onboarding import (
    PatronOnboardingProgress, OnboardingAnalyticsEvent, ReadingGoal,
)
from .generated_content import ContentType, GeneratedContent
from .collection_alert import (
    CollectionAlert, AlertType,
    AlertSeverity as CollectionAlertSeverity,
    AlertStatus as CollectionAlertStatus,
)
from .cohort import (
    Cohort, CohortMember, CohortTraining,
    CohortMemberRole, CohortMemberStatus,
)
from .end_of_shift import (
    ShiftChecklistSession, ChecklistItem, DailyWin, ChecklistTemplate,
    ChecklistCategory, ChecklistItemStatus,
)
from .joy_capture import (
    BrightSpot, PatronThankYou, JoyJarEntry,
    JoyVisibility, MoodType, JoyMomentType,
)
from .organization_features import OrganizationFeatures
from .recent_search import RecentSearch

__all__ = [
    # Base
    'Base',
    # User and Auth
    'User', 'UserRole', 'RefreshToken',
    'PasswordHistory',
    'DeletedEmail',
    'NoticePreference',
    'AddressStatus',
    'PatronStatus',
    # Catalog
    'CatalogItem', 'ItemType', 'ItemStatus', 'CatalogingStatus',
    # Events
    'Event', 'EventRegistration', 'RegistrationStatus', 'EventReview', 'ReviewModerationStatus', 'EventReviewResponse',
    # Cannabis Strain Reviews
    'StrainReview', 'StrainReviewResponse',
    # Indie Ebook Reviews
    'IndieEbookBorrow', 'IndieEbookReviewResponse',
    # Circulation
    'Checkout', 'Hold', 'CheckoutStatus', 'HoldStatus',
    # Fines
    'Fine', 'FineStatus', 'FineType',
    # Favorites and Reading Lists
    'Favorite', 'ReadingList', 'ListItem',
    # Inventory
    'ItemCopy', 'ConditionChange', 'InventoryAudit',
    # Acquisitions
    'Vendor', 'Fund', 'PurchaseOrder', 'PurchaseOrderItem', 'VendorEDIProfile',
    'DatabaseSubscription',
    'OrderTemplate',
    'FundStatus',
    'PurchaseOrderStatus',
    'SelectionSource',
    # Equipment
    'Equipment', 'EquipmentType', 'EquipmentStatus', 'EquipmentCondition',
    'EquipmentCheckout', 'EquipmentAgreement', 'AgreementStatus',
    'EquipmentMaintenance', 'MaintenanceType', 'MaintenanceStatus',
    'EquipmentReservation', 'ReservationStatus', 'EquipmentConditionLog',
    'EquipmentAlert',
    # Permissions
    'Permission', 'RolePermission', 'RoleSettings',
    # Emergency Operations
    'OfflineMode', 'OfflineModeStatus', 'PaperBackupForm',
    'PaperBackupSubmission',
    'DataSyncQueue',
    'EmergencyContactCascade',
    'OperationContactCascade',
    'CascadeExecutionLog',
    'CascadeContactNotification',
    'BuildingClosure',
    'ServiceContinuityPriority',
    'CollectionRecoveryProject',
    'DamagedItem',
    'InsuranceDocumentation',
    'PostDisasterAssessment',
    'CommunityResourceHub',
    'BuildingClosureReason',
    'ServicePriority',
    'DamageAssessmentStatus',
    'DisasterAssessmentPhase',
    # Weeding
    'WeedingCandidate',
    # Lifecycle
    'ItemLifecycleEvent',
    # Programs
    'Program', 'ProgramRegistration', 'ProgramType', 'ProgramAudience', 'ProgramStatus', 'RegistrationStatus',
    # Multi-Branch
    'Branch', 'BranchType', 'BranchStatus',
    # Outreach
    'OutreachPartner', 'BulkCheckout', 'PartnershipTier',
    # Indie Authors
    'IndieAuthor', 'IndieEbook', 'EbookSubmissionReview',
    'IndieEbookBorrow', 'IndieEbookWaitlist', 'IndieEbookVersion',
    'PublicDomainHash', 'RoyaltyTransaction', 'AuthorBalance',
    'AuthorPayoutHistory', 'AuthorPayoutSettings',
    'AuthorVerificationStatus', 'EbookSubmissionStatus', 'EbookFormat',
    'ContentRating', 'ReviewDecision', 'ReviewType', 'BorrowStatus',
    'FieldOrigin', 'RoyaltyTransactionStatus', 'PayoutFrequency',
    # Social Sharing
    'ShareEvent', 'ShareableResourceType', 'SharePlatform', 'ShareStatistics', 'SocialSharingConfig',
    # Indie Reading Lists
    'IndieReadingList', 'IndieReadingListItem',
    # Genealogy Research
    'GenealogyResearchProject', 'GenealogyPerson', 'FamilyRelationship',
    'GenealogyDocument', 'ResearchNote', 'TimelineEvent',
    'RelationshipType', 'DocumentType', 'DocumentStatus',
    'ProjectCollaborator',
    'PersonDocumentLink',
    'RecordLink',
    'DNAProfile',
    'DNAMatch',
    'ResearchGuidanceSuggestion',
    'ExternalRecordReference',
    'ProjectRole',
    'PersonGender',
    'TimelineEventType',
    'ResearchNoteType',
    'RecordLinkStatus',
    'DNATestType',
    'DNAMatchStatus',
    'ResearchGuidanceType',
    'ExternalDatabaseSource',
    # Acquisition Selection
    'SelectionListItem', 'SelectionPriority',
    # Storytime
    'StorytimeSeries', 'StorytimeSession', 'StorytimeAttendance',
    'StorytimeTheme', 'StorytimeBook', 'StorytimeSong', 'StorytimeRhyme',
    'StorytimeCraft', 'AgeGroup', 'StorytimeSessionStatus',
    'StorytimeSeriesType', 'AttendeeType', 'CraftComplexity',
    'RepeatAttendee',
    'CraftSupplyInventory',
    'CaregiverContact',
    'CaregiverCommunication',
    'StorytimeSubLeader',
    'SubLeaderAssignment',
    'StorytimeAnnualPlan',
    'StorytimeMonthlyPlan',
    'WeatherAlert',
    'CommunicationType',
    'CommunicationTemplate',
    'RepeatAttendeeStatus',
    'SubLeaderStatus',
    'ResourceType',
    # Manga Cataloging
    'MangaCatalogingTemplate', 'MangaVolumeRecord',
    # AI Configuration
    'AIConfiguration',
    # Announcements
    'Announcement',
    'AnnouncementBanner',
    'AnnouncementPriority',
    # Audit Log
    'AuditLog',
    'AuditAction',
    # Operations Audit
    'OperationsAuditLog', 'OperationCategory', 'OperationType',
    'PolicyChangeLog',
    # Collections
    'Collection',
    # Community
    'StaffBio',
    # Rooms
    'Room',
    'RoomAmenity',
    # Signage
    'SignageDisplay',
    'SignageContent',
    'SignageTemplate',
    'SignageSchedule',
    'SignageEmergencyMessage',
    'SignageAnalytics',
    'SignageEventPromotion',
    'SignageBranchContent',
    'SignageWayfinderNode',
    'SignageDisplayType',
    'SignageDisplayStatus',
    'SignageContentType',
    'SignageApprovalStatus',
    'SignageScheduleType',
    # Shift Swap
    'ShiftSwapListing',
    'ShiftSwapListingType',
    'ShiftSwapListingStatus',
    'ShiftSwapClaim',
    'ShiftSwapClaimStatus',
    'StaffPreferenceProfile',
    'SwapperReliabilityScore',
    'ShiftSwapMatch',
    'SwapMatchStatus',
    'ShiftSwapNotification',
    'NotificationType',
    'ShiftSwapAudit',
    'ShiftType',
    # Board
    'BoardMember',
    # Book Club
    'BookClubKit',
    'KitContents',
    'KitCheckout',
    'GroupHold',
    'DiscussionStatus',
    # Gamification
    'Achievement',
    'UserAchievement',
    'UserStats',
    'LearningLab',
    'LabCompletion',
    'AchievementCategory',
    'LabType',
    'Difficulty',
    # HomeDelivery
    'HomeDeliveryApplication',
    'HomeDeliveryEnrollment',
    'ReadingPreferenceProfile',
    'DeliveryVolunteer',
    'VolunteerSchedule',
    'VolunteerHourLog',
    'DeliveryRoute',
    'Delivery',
    'DeliveryItem',
    'DeliveryFeedback',
    'HomeDeliveryItemRequest',
    'HomeDeliveryApplicationStatus',
    'HomeDeliveryEnrollmentStatus',
    'DeliveryFrequency',
    'VolunteerStatus',
    'DeliveryStatus',
    'DeliveryItemStatus',
    'ReadingFormatPreference',
    'RouteStatus',
    # Notification
    'Notification',
    'NotificationType',
    'NotificationQueue',
    'NotificationHistory',
    'NotificationPreferences',
    'PatronNotification',
    'PatronNotificationCategory',
    'TrainingAnnouncement',
    'TrainingAnnouncementDismissal',
    'NotificationStatus',
    'TrainingAnnouncementType',
    # Overdrive
    'OverDriveCheckout',
    'OverDriveHold',
    'OverDriveAvailabilityCache',
    'OverDrivePatronToken',
    'OverDriveCirculationStat',
    'OverDriveCatalogLink',
    'OverDriveCheckoutStatus',
    'OverDriveHoldStatus',
    'OverDriveFormat',
    # Patron Communication
    'PatronNote',
    'PatronMessage',
    'NoteAudit',
    'NoteTemplate',
    'PatronPreference',
    'NoteCategory',
    'NotePriority',
    'MessageType',
    'MessageChannel',
    # Reading
    'ReadingProgram',
    'ReadingStats',
    'ReadingExport',
    'ReadingRegistration',
    'ReadingLogEntry',
    'ReadingAchievement',
    'SharedReadingList',
    'SharedReadingListItem',
    'SchoolBadge',
    'SchoolBadgeEarned',
    'FamilyReadingChallenge',
    'FamilyChallenggeRegistration',
    'TakeHomeReadingBundle',
    'BundleDistribution',
    'TeacherTrainingModule',
    'TrainingCompletion',
    'ReadingAmbassadorCertification',
    'LibrarianConsultationSlot',
    'ConsultationAttendee',
    'ReadingProgramType',
    # Prize/Reward System
    'ReadingPrize',
    'PrizeRedemption',
    'PrizeType',
    'RedemptionStatus',
    # Completion Certificates
    'CertificateTemplate',
    'CompletionCertificate',
    # Leaderboards
    'Leaderboard',
    'LeaderboardEntry',
    'LeaderboardHistory',
    'LeaderboardType',
    'LeaderboardPeriod',
    # Sip2
    'SIP2Transaction',
    'SIP2Terminal',
    'SIP2CommandType',
    # Volunteer
    'Volunteer',
    'VolunteerApplication',
    'VolunteerReference',
    'BackgroundCheck',
    'TrainingType',
    'TrainingRecord',
    'AvailabilityPreference',
    'VolunteerShift',
    'ShiftSignup',
    'VolunteerSkill',
    'SkillOpportunity',
    'SkillMatch',
    'GeneralVolunteerHourLog',
    'VolunteerMilestone',
    'RecognitionAward',
    'VolunteerCommunication',
    'ReferenceLetter',
    'AppreciationRecord',
    'VolunteerApplicationStatus',
    'VolunteerRoleCategory',
    'VolunteerStatus',
    'BackgroundCheckStatus',
    'TrainingStatus',
    'AvailabilityType',
    'ShiftSignupStatus',
    'HourLogStatus',
    'MilestoneType',
    'AppreciationType',
    # Learning Center - Courses
    'Course', 'Module', 'Lesson', 'LessonResource', 'LessonVariant', 'QuizQuestion',
    'Enrollment', 'LessonProgress', 'UserPreferences', 'Certificate', 'QuizAttempt',
    'AccessLevel', 'LessonType', 'ProgressStatus', 'FocusMode', 'Difficulty', 'ResourceType',
    # Learning Center - Skills
    'Skill', 'UserSkill', 'RoleRequiredSkill', 'SkillAssessmentQuestion',
    'SkillCategory',
    # Learning Center - External Resources
    'ExternalResource', 'ExternalResourceEnrollment',
    # Learning Paths
    'LearningPath', 'PathCourse', 'PathEnrollment',
    'PathStatus', 'EnrollmentStatus',
    # Learning Platform Enhanced - Phase 1
    'Milestone', 'UserMilestone', 'LearningObjective',
    # Learning Platform Enhanced - Phase 2
    'LearningStreak', 'StudySession', 'ProgressCheckpoint', 'UserCheckpoint',
    # Learning Platform Enhanced - Phase 3
    'Assessment', 'AssessmentQuestion', 'AssessmentAttempt', 'Badge', 'UserBadge',
    # Learning Platform Enhanced - Phase 4
    'CourseRecommendation', 'LearningPathRecommendation', 'UserInterest',
    # Learning Platform Enhanced - Phase 5
    'PlatformMetric', 'CourseAnalytics', 'UserLearningReport', 'EngagementEvent',
    # Learning Platform Enhanced - Enums
    'MilestoneType', 'ObjectiveStatus', 'CheckpointType', 'AssessmentType', 'QuestionType',
    'BadgeType', 'BadgeRarity', 'RecommendationType', 'RecommendationSource', 'InterestLevel',
    'MetricType', 'AnalyticsPeriod', 'EventType',
    # Indie Analytics - Phase 1
    'AuthorDashboard', 'AuthorMetrics', 'BookAnalytics',
    # Indie Analytics - Phase 2
    'ContentPerformance', 'AudienceDemographics', 'GenreAnalysis',
    # Indie Analytics - Phase 3
    'AnalyticsReport', 'RecommendationEngine', 'ExportJob',
    # Indie Analytics - Enums
    'MetricPeriod', 'PerformanceTrend', 'DemographicType',
    'ReportFormat', 'ReportStatus', 'RecommendationType', 'ComparisonScope',
    # Strategic Leadership - Core
    'StrategicPlan', 'StrategicGoal', 'StrategicMilestone', 'StrategicComment',
    'StrategicNotification', 'StrategicAttachment', 'StrategicMetric',
    'StrategicMetricHistory', 'StrategicGoalTemplate', 'StrategicAuditLog',
    # Strategic Leadership - Phase 1
    'StrategicInitiative', 'InitiativeMilestone', 'BoardDecisionLink',
    # Strategic Leadership - Phase 2
    'StrategicKPI', 'KPIValue', 'KPIDashboard', 'KPIAlert',
    # Strategic Leadership - Phase 3
    'StrategicBudget', 'BudgetItem', 'BudgetAllocation', 'BudgetTransaction',
    # Strategic Leadership - Phase 4
    'StrategicRisk', 'RiskAssessment', 'RiskMitigationStrategy', 'RiskReview',
    # Strategic Leadership - Phase 5
    'ExecutiveDashboard', 'DashboardWidget', 'ExecutiveReport', 'ReportSchedule',
    # Strategic Leadership - Enums
    'PlanStatus', 'GoalStatus', 'InitiativeStatus', 'RiskLevel', 'RiskStatus',
    'KPIFrequency', 'AlertSeverity', 'BudgetStatus', 'TransactionType', 'ReportFrequency',
    # Legal Compliance
    'LegalDocument', 'DocumentVersion', 'LegalComplianceRequirement',
    'ComplianceDocumentLink', 'ComplianceChecklistItem', 'DocumentReviewCycle',
    'DocumentReview', 'DocumentAuditLog', 'ComplianceDashboardMetric',
    'ComplianceAlert', 'RegulatoryChange', 'PolicyEnforcementTracking',
    # Legal Compliance - Enums
    'LegalDocumentType', 'DocumentCategory', 'LegalDocumentStatus',
    'ComplianceStatus', 'RequirementType', 'ReviewFrequency', 'ReviewStatus',
    'LegalAlertSeverity', 'AlertStatus', 'ChangeType',
    'EnforcementAction', 'AuditEventType',
    # Print Management - Models
    'PrintJob', 'Printer', 'PrintReleaseStation', 'PrintPricing', 'PrintQuota',
    'PrintRefund', 'ScanToEmail', 'PrinterAlert',
    # Print Management - Enums
    'PrintJobStatus', 'ColorMode', 'PaperSize', 'PrinterStatus',
    'ScanToEmailStatus', 'PrintRefundStatus',
    # Perfectionism Antidotes - Models
    'PerfectionismAntidote', 'UserAntidote', 'CoachingSession',
    'ProgressMilestone', 'DailyReminder', 'ManagerCoachingModel',
    # Perfectionism Antidotes - Enums
    'AntidoteType', 'SessionStatus', 'AdoptionStatus',
    # Immigrant Services - Core Models
    'CitizenshipResource', 'ESLClass', 'ESLEnrollment',
    'ConversationCircle', 'ConversationCircleSession', 'ConversationCircleParticipant',
    'CulturalProgram', 'CulturalProgramRegistration',
    'TranslationService', 'TranslationRequest',
    'CommunityLiaisonContact',
    'MultilingualResource',
    'WelcomePacket', 'WelcomePacketAssembly', 'WelcomePacketDistribution',
    'PartnerOrganization',
    'ImpactStory',
    # Immigrant Services - Enums
    'ResourceCategory', 'ESLLevel', 'ClassScheduleStatus', 'CircleType',
    'ProgramType', 'TranslationServiceType', 'TranslationStatus', 'ContactRole',
    'PacketType', 'ImpactStoryStatus', 'PartnerStatus',
    # Staff Positivity
    'PositivityEntry', 'PositivityEntryType', 'PositivitySource', 'ModerationStatus',
    # Notification Failure Tracking
    'FailedNotificationRecord', 'NotificationMetrics',
    'NotificationChannel', 'NotificationFailureStatus',
    # Job Failure Tracking
    'FailedJobRecord', 'JobExecutionLog', 'JobAlertThreshold',
    'FailedJobStatus', 'JobSeverity',
    # Book Challenges & Intellectual Freedom
    'BookChallenge', 'BookChallengeNote', 'IntellectualFreedomResource',
    'ChallengeStatus', 'ChallengeOutcome', 'ChallengeReason',
    # Panic Alerts
    'PanicAlert', 'PanicAlertHistory', 'PanicAlertNotificationPreferences',
    'PanicAlertStatus', 'PanicAlertSource',
    # Journey Instrumentation Analytics
    'JourneyEvent', 'JourneyMetrics', 'JourneyDropOff', 'JourneyAlert',
    'JOURNEY_TYPES',
    # Attendance Tracking
    'AttendanceSession', 'AttendanceCheckIn', 'AttendanceTrend',
    'CheckInMethod', 'AgeRange', 'AttendanceSessionStatus', 'SurveyStatus',
    # Interlibrary Loan
    'PartnerLibrary', 'ILLRequest', 'ILLTrackingUpdate', 'ILLCostRecord',
    'ILLRequestStatus', 'ILLRequestType', 'PartnerLibraryStatus',
    'ShippingMethod', 'ILLCostCategory',
    # System Status Monitoring
    'SystemStatusLog', 'SystemHealthMetrics', 'SystemStatus', 'IssueComponent',
    'StaffNotificationType', 'PaperBackupType', 'StaffStatusNotification',
    'PaperBackupProcedure', 'OfflineModeSession', 'AutoSaveEntry',
    # Lost and Damaged Items
    'LostItemRecord', 'DamagedItemRecord', 'LostItemStatus', 'LostItemType',
    'DamagedItemStatus', 'DamageSeverity', 'ClaimDisputeStatus',
    'ClaimsReturnedDispute', 'MendingQueue', 'LostDamagedSettings',
    # Release Tracker
    'TrackerAuthor', 'TrackerBook', 'UserFollow',
    'AgeRating', 'ReleaseStatus', 'ProfileType',
    # Program Planning Tools
    'ProgramTemplate', 'TemplateBudgetItem', 'TemplateSupplyItem',
    'TemplateMarketingMilestone', 'ProgramPlan', 'ProgramBudgetItem',
    'ProgramSupplyItem', 'ProgramRoomBooking', 'ProgramEquipmentBooking',
    'ProgramMarketingMilestone', 'ProgramVolunteerAssignment',
    'ProgramEvaluation', 'TemplateCategory', 'BudgetItemCategory',
    'SupplyItemStatus', 'BookingStatus', 'MarketingMilestoneType',
    'VolunteerAssignmentStatus', 'EvaluationRating',
]
