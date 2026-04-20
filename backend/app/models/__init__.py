# Core library models - all models referenced via SQLAlchemy relationships
from .known_device import KnownDevice
# must be imported here so the mapper can resolve string-based references.

from app.core.database import Base
from .user import User, UserRole, RefreshToken
from .oauth_account import OAuthAccount
from .catalog import CatalogItem, ItemType, ItemStatus, CatalogingStatus
from .event import Event
from .event_registration import EventRegistration, RegistrationStatus
from .event_review import EventReview, ReviewModerationStatus
from .review_response import EventReviewResponse, IndieEbookReviewResponse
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
from .staff_author_list import StaffAuthorList, StaffAuthorListItem  # noqa: F401
from .ebook_access_card import (
    EbookAccessCard, EbookCardStatus, EbookCardTier, EbookCardTierConfig
)
from .digital_access import (
    DigitalAccessOrder, DigitalAccessCard, IndieEbookCopyLimit,
    OrderStatus, CardStatus,
)
from .overflow_purchase import OverflowPurchase, OverflowPurchaseStatus
from .collectible_card import CollectibleCard, CardEdition
from .circulation import Checkout, Hold, CheckoutStatus, HoldStatus
from .community_resource import CommunityResourceLink
from .z3950_source import Z3950Source
from .fine import Fine, FineStatus, FineType
from .favorite import Favorite
from .reading_status import ReadingStatus, ShelfStatus
from .reading_progress import ReadingProgress
from .reading_activity import ReadingActivity
from .reading_milestone import ReadingMilestone
from .patron_shelf_preferences import PatronShelfPreferences
from .review import Review
from .reading_list import ReadingList, ListItem
from .inventory import ItemCopy, ConditionChange, InventoryAudit
from .acquisition import Vendor, Fund, PurchaseOrder, PurchaseOrderItem
from .purchase_request import PatronPurchaseRequest, DeclineReasonTemplate, PurchaseRequestStatus, RequestMaterialType
from .donation import DonationRecord, DonationStatus
from .database_subscription import DatabaseSubscription
from .edi import VendorEDIProfile
from .equipment import (
    Equipment, EquipmentType, EquipmentStatus, EquipmentCondition, EquipmentCheckout,
    EquipmentAgreement, AgreementStatus, EquipmentMaintenance, MaintenanceType,
    MaintenanceStatus, EquipmentReservation, ReservationStatus, EquipmentConditionLog,
    EquipmentAlert
)
from .patron_account import (
    PatronAccount, PatronTransaction,
    TransactionType, TransactionStatus, AccountPaymentMethod
)
from .permission import Permission, RolePermission, RoleSettings
from .emergency_operations import OfflineMode, OfflineModeStatus, PaperBackupForm
from .ebook_checkout_log import EbookCheckoutLog
from .ebook_curation import EbookFeatured, EbookCollection, EbookCollectionItem, CollectionStatus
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
from .serial import (
    SerialTitle, SerialPredictionPattern, SerialSubscription,
    SerialIssue, SerialClaimLog,
    PublicationFrequency, SubscriptionRenewalStatus, SerialIssueStatus,
    ClaimType, ClaimResolution,
)
from .marc_batch import MarcBatchJob, MarcBatchJobType, MarcBatchJobStatus
from .repair import (
    RepairRecord, RepairType, RepairStatus, VALID_REPAIR_TRANSITIONS,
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
from .tech_support import (
    TechHelpResource, TechClass, TechHelpOption, TechQuickLink,
    TechResourceCategory, TechClassLevel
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
    ExternalResource, ExternalResourceEnrollment, CourseFeedback,
    # Enums
    AccessLevel, LessonType, ProgressStatus, FocusMode, Difficulty, ResourceType,
    SkillCategory, FeedbackType, FeedbackStatus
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
from .staff_message_board import BoardPost, BoardReply, MessageBoardCategory
from .notification_failure import (
    FailedNotificationRecord,
    NotificationMetrics,
    NotificationChannel,
    NotificationFailureStatus,
)
from .notification_preference import UserNotificationPreference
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
from .knowledge_version import KnowledgeVersion
from .patron_training_opt_out import PatronTrainingOptOut
from .training_example import TrainingExample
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
from .library_document import LibraryDocument, LibraryDocumentChunk, LibraryDocumentType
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
from .open_library import (
    OpenLibraryBook, OpenLibraryDownload, OpenLibraryFavorite, OpenLibrarySyncStatus,
)
from .standard_ebooks import (
    StandardEbook, StandardEbookDownload, StandardEbookFavorite, StandardEbookSyncStatus,
)
from .librivox import (
    LibriVoxBookType, LibriVoxAudiobook, LibriVoxListen, LibriVoxFavorite, LibriVoxSyncStatus,
)
from .feedbooks import (
    FeedbooksBook, FeedbooksDownload, FeedbooksFavorite, FeedbooksSyncStatus,
)
from .manybooks import (
    ManyBooksBook, ManyBooksDownload, ManyBooksFavorite, ManyBooksSyncStatus,
)
from .patron_activity import PatronActivity, PatronActivityType
from .patron_onboarding import (
    PatronOnboardingProgress, OnboardingAnalyticsEvent,
    ReadingGoal,  # Note: this is the Enum, not the DB model
)
from .parent_onboarding import (
    ParentOnboardingSession, CareCoordinatorAssignment, CareCoordinatorCheckIn,
    ParentResourceGuideSection, ParentResourceGuideItem,
    ChildcareSession, ChildcareRegistration,
    ParentConnectionGroup, ParentConnectionGroupMember,
    ServiceEnrollmentFacilitation, ParentHomeVisit,
    ParentOnboardingStatus, CareAssignmentStatus, CheckInFrequency,
    RiskLevel, CareCheckInType, ChildcareSessionStatus,
    ChildcareRegistrationStatus, ConnectionGroupType, GroupMemberStatus,
    MeetingFrequency, EnrollmentFacilitationStatus, HomeVisitPurpose,
    HomeVisitStatus,
)
from .reading_goal import ReadingGoal as ReadingGoalModel  # DB model for yearly targets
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

# --- Batch registration: 44 previously unregistered model files ---

# Group A — No cross-file dependencies
from .ai_agents import (
    LibraryAgent, AgentConversation, AgentKnowledgeBase, AgentAnalytics,
    AgentDepartment, AgentPersonality,
)
from .ai_tools import AITool
from .ai_guardrails import AIGuardrail, AIModelAllowlist, AIUsageLimit, AIUsageLog
from .annual_report import (
    AnnualReport, AnnualReportValidationRule, AnnualReportHistory,
    ReportStatus as AnnualReportStatus,
)
from .board_audit_log import BoardAuditLog, BoardAuditAction
from .card_application import LibraryCardApplication, CardApplicationStatus
from .computer import (
    Computer, ComputerReservation,
    # ComputerSession skipped — same table as cipa_compliance.ComputerSession
    ComputerWaitlist, GuestPass, SessionExtensionRequest,
    ComputerUsageStats, ComputerSystemLog,
    ComputerType, ComputerStatus,
    ReservationStatus as ComputerReservationStatus,
    WaitlistStatus, ExtensionStatus,
)
from .content_flag import ContentFlag, FlagAnalysisResult, FlagType, FlagStatus
from .emergency_alert import (
    MedicalEmergencyAlert, StaffMedicalTraining, PatronMedicalInfo,
    AEDLocation, FirstAidKitLocation,
    EmergencyAlertType, EmergencyAlertSeverity, EmergencyAlertStatus,
)
from .event_marketing import (
    EventMarketingCampaign, EventDistribution, SocialMediaConfig,
    EventFlyer, EventGraphic, EventRegistrationSource, EventFeedback,
    DistributionChannel, DistributionStatus, CalendarProvider,
    FlyerSize, GraphicFormat, ArchiveStatus,
)
from .fair_scheduling import (
    ScheduleGeneration, ScheduleExplanation, LearnedPreference,
    StaffFatigueRecord, CalloutCoverageRequest, PayrollRecord,
    PayrollExportBatch, StaffSchedulingProfile,
    ScheduleGenerationStatus, ScheduleExplanationType, FatigueLevel,
    CalloutStatus, CalloutUrgency, PayrollExportStatus, EmploymentType,
)
from .focus_time import (
    FocusTimeBlock, FocusTimeApproval, FocusTimeOverride,
    FocusTimeTracking, FocusTimeSettings,
    FocusTimeStatus, FocusWorkType,
    ApprovalStatus as FocusApprovalStatus,
    OverrideReason,
)
from .found_items import (
    FoundItem, FoundItemPhoto, FoundItemStorageLocation,
    FoundItemMatch, FoundItemClaimVerification,
    FoundItemStatus, MatchConfidenceLevel, ClaimVerificationStatus, DisposalMethod,
)
from .genealogy import (
    GenealogyInquiry, GenealogyTrainingCourse,
    CourseEnrollment as GenealogyEnrollment,
    CommunityArchiveSubmission,
    ResearchTopics, CourseLevel,
)
from .import_job import (
    ImportJob, ImportRecord,
    ImportJobType, ImportJobStatus, ImportFileFormat,
    DuplicateAction, ImportRecordStatus,
)
from .migration_job import (
    MigrationJob,
    MigrationJobStatus, MigrationSourceSystem,
)
from .migration_project import (
    MigrationProject, MigrationProjectPhase,
    MigrationPhase, MigrationPhaseStatus,
    MigrationProjectStatus, CutoverStrategy,
)
from .indie_features import (
    IndieAuthorFollow, IndieBorrowHistory,
    IndieAuthorEnhancements, IndieEbookEnhancements,
)
from .indie_engagement import (
    PatronAuthorFollow, PatronFavorite,
    PatronReadingList, ReadingListItem,
    AuthorUpdateType, AuthorUpdate, UpdateReaction,
    EditorialFeatureType, EditorialFeature,
    IndiePlatformSetting,
)
from .law_enforcement_request import (
    LawEnforcementRequest, LawEnforcementAuditLog,
    LawEnforcementChecklist, LawEnforcementResponseTemplate,
    RequestType as LERequestType, LegalReviewStatus,
    WorkflowStatus as LEWorkflowStatus,
    ChecklistItemType as LEChecklistItemType,
    AuditActionType as LEAuditActionType,
)
from .marketing import (
    NewsletterSubscription, InterestCategory, SubscriberInterest,
    NewArrivalAlert, EmailUnsubscribeToken,
    MarketingCampaign, CampaignRecipient,
    NewsletterFrequency, SubscriptionStatus, UnsubscribeReason,
    MarketingConsentSource, MailchimpSyncStatus,
)
from .onboarding import (
    StaffOnboarding, PreArrivalChecklistItem, OrientationSchedule,
    TrainingModule as OnboardingTrainingModule,
    TrainingModuleAssignment, Policy, PolicyAcknowledgment,
    SystemAccess, SystemAccessProvisioning, CheckInMeeting,
    IntroductionAnnouncement, OnboardingFeedback,
    OnboardingStatus,
    ChecklistItemStatus as OnboardingChecklistItemStatus,
    TrainingModuleStatus, SystemAccessStatus, CheckInPeriod,
    ProbationStatus, FeedbackType as OnboardingFeedbackType,
)
from .patron_merge_audit import PatronMergeAudit
from .patron_segmentation import (
    Tag, PatronTag, PatronGroup, PatronGroupMember, TagColor,
)
from .pto import (
    PTORequest, PTOApproval, PTOBalance, PTOReminder,
    PTOVacationCelebration, PTORecurrence, PTOCoverage,
    PTOConflict, PTOStatusHistory,
    PTORequestStatus, PTOType, PartialDayType,
)
from .public_records_request import (
    PublicRecordsRequest, PublicRecordsAuditLog, PublicRecordsRedaction,
    PublicRecordsRequestType, PublicRecordsRequestStatus,
    ExemptionType, JurisdictionType, PublicRecordsAuditAction,
)
from .rfid import (
    RFIDReader, RFIDTag, RFIDSession, RFIDScan,
    SecurityAlert as RFIDSecurityAlert,
    RFIDReaderType, RFIDReaderStatus, RFIDProtocol,
    RFIDSessionType, SecurityAlertType as RFIDSecurityAlertType,
)
from .rubric import Rubric, RubricCriterion, RubricAssessment
from .series_management import (
    SeriesReadingOrder, PatronReadingHistory, SeriesCompletion,
    SeriesWaitlist, SeriesRecommendation, SeriesNotificationRule,
    SeriesPopularity,
    SeriesType, NotificationTrigger,
    WaitlistStatus as SeriesWaitlistStatus,
    RecommendationReason,
)
from .shelf_reading import (
    ShelfReadingSession, ShelfReadingScan, ShelfReadingSchedule,
    ShelfReadingStatus, ScanResult, ScheduleFrequency,
)
from .sms import (
    SMSQueue, SMSDeliveryLog, SMSCostRecord, SMSTemplate,
    SMSOptOut, DoNotDisturbHours, PhoneVerification,
    SMSDeliveryStatus, SMSNotificationType,
)
from .staff_picks import StaffPicksList, StaffPicksItem
from .curated_recommendations import CuratedRecommendation
from .staff_safety import (
    StaffPanicAlert, StaffIncidentReport, AnonymousIncidentPattern,
    RetaliationPreventionPolicy, StaffProtectionMeasure,
    StaffSupportResource, DataRetentionPolicy,
    PanicAlertStatus as StaffPanicAlertStatus,
    IncidentType as SafetyIncidentType,
    IncidentSeverity as SafetyIncidentSeverity,
    IncidentStatus as SafetyIncidentStatus,
    AnonymityLevel,
)
from .staff_schedule_fairness import (
    StaffShift, ShiftPreference, FairnessPolicy,
    PolicyException, ShiftConstraintViolation, ScheduleBalanceMetrics,
    ShiftType as FairnessShiftType,
    ShiftStatus as FairnessShiftStatus,
    PreferenceType, FairnessPolicyType, ViolationType,
)
from .streaming import (
    StreamingServiceConfig, StreamingBudget, PatronStreamingLimit,
    StreamingCatalogItem, StreamingCheckout, StreamingUsageStats,
    DefaultPatronStreamingLimit,
    StreamingService, StreamingContentType,
    StreamingCheckoutStatus,
)
from .task_batching import (
    TaskBatchSuggestion, BatchProcessingSession,
    TaskBatchType, BatchSuggestReason, TaskPriorityLevel,
)
from .unified_compliance_audit import (
    UnifiedComplianceRequirement, ImmutableAuditEntry,
    ComplianceViolation, RetentionPolicyRule, ComplianceIncident,
    StaffAccessLog, ComplianceReport,
    RegulationType, RequirementStatus as ComplianceRequirementStatus,
    VerificationMethod, ViolationSeverity, ViolationStatus,
    RetentionAction,
    IncidentSeverity as ComplianceIncidentSeverity,
    IncidentStatus as ComplianceIncidentStatus,
    IncidentCategory,
    AccessType, DataCategory,
    ReportType as ComplianceReportType,
    ReportStatus as ComplianceReportStatus,
)
from .usage_statistics import (
    CirculationStatistics, CollectionStatistics, PatronStatistics,
    ProgramStatistics, ComputerUsageStatistics,
    ReferenceQuestion, ReferenceStatistics,
    VisitCount, VisitStatistics,
    PeerComparisonLibrary, PeerComparisonData,
    StatisticalReport, UsageStatisticsSettings,
    PeriodType, ContactMethod, CountSource,
    QuestionType as ReferenceQuestionType,
    ReportType as UsageReportType,
    ReportStatus as UsageReportStatus,
)
from .version_history import (
    VersionHistory,
    EntityType as VersionEntityType,
    ChangeType as VersionChangeType,
)
from .work_relationships import (
    WorkRelationship, CrossFormatDiscovery, FormatSuggestion,
    RelationshipType as WorkRelationshipType,
    RelationshipDirection,
)
from .workflows import (
    Workflow, WorkflowStep, WorkflowExecution,
    TriggerType, StepType, ActionType,
    ExecutionStatus, StepResultStatus,
)

# Group B — Literacy module cluster (internal cross-deps)
from .literacy_tutor import (
    TutorProfile, LiteracyTutorQualification,
    LiteracyTutorTrainingRecord, LiteracyTutorAvailability,
    TutorStatus, QualificationType, TrainingTopic,
)
from .literacy_learner import (
    LiteracyLearner, LiteracyAssessmentRecord, LiteracyGoal,
    LiteracyMilestone, LiteracyCelebration, LiteracyProgress,
    LiteracyLearnerStatus,
    AssessmentType as LiteracyAssessmentType,
    LearnerAssessmentLevel,
    GoalType as LiteracyGoalType,
    GoalStatus as LiteracyGoalStatus,
)
from .literacy_matching import (
    LiteracyTutorMatch, LiteracySessionSchedule,
    LiteracySessionLog, LiteracySessionNotes,
    MatchStatus as LiteracyMatchStatus,
    MatchReason,
    SessionStatus as LiteracySessionStatus,
    AttendanceStatus as LiteracyAttendanceStatus,
)
from .literacy_outcomes import (
    LiteracyOutcome, LiteracyImpactMetrics,
    LiteracyCohort, LiteracyLearnerCohort,
    OutcomeType, OutcomeCategory, ReportingPeriod,
)
from .literacy_resources import (
    LiteracyResource, LiteracyResourceRecommendation,
    LiteracyCollection, LiteracyCollectionItem,
    ResourceType as LiteracyResourceType,
    ResourceFormat, AssessmentLevel, ResourceTheme,
)
from .literacy_confidentiality import (
    LiteracyAuditLog, LiteracyConsentRecord,
    LiteracyConfidentialityMask, LiteracyDataAccessPolicy,
    LiteracyAccessRequest,
    AuditAction as LiteracyAuditAction,
    ConsentType as LiteracyConsentType,
    ConsentStatus as LiteracyConsentStatus,
)

from .ban_tracker import BanReport, BanAlertNotification, AdvocacyLetterTemplate, BanType, BanSource
from .cash_drawer import (
    CashDrawer, CashDrawerSession, CashTransaction,
    DrawerMode, SessionStatus as CashSessionStatus,
    TransactionDirection, TransactionCategory,
)

# Demo Sandbox
from .demo_tenant import DemoTenant, LibrarySize

# Group C — Cross-file dependencies (sip2 already registered above)
from .watermark_record import WatermarkRecord
from .pod_order import PodOrder, PodTitleConfig, PodOrderStatus
from .dmca import DmcaNotice, DmcaCounterNotice, DmcaStrike, DmcaAuditLog, DmcaNoticeStatus
from .identity_evidence import AuthorIdentityEvidence, EvidenceType, EvidenceStatus
from .download_event import DownloadEvent, DownloadAnomaly, AnomalyType, AnomalyStatus
from .homepage_content import HomepageQuickLink, LibraryHours, LibraryHoursOverride

from .book_drop import (
    BookDrop, SIP2Device, CheckInSession, CheckInResult,
    CheckInStatistic, CheckInException,
    BookDropStatus, BackdateMode, CheckInSessionStatus,
    CheckInResultStatus, ExceptionType,
    SIP2DeviceStatus, SortDestination,
)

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
    # Indie Ebook Reviews
    'IndieEbookBorrow', 'IndieEbookReviewResponse',
    # Circulation
    'Checkout', 'Hold', 'CheckoutStatus', 'HoldStatus',
    # Fines
    'Fine', 'FineStatus', 'FineType',
    # Reading Progress & Shelf Dashboard
    'ReadingProgress',
    'ReadingActivity',
    'ReadingMilestone',
    'PatronShelfPreferences',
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
    # Patron Account & Billing
    'PatronAccount', 'PatronTransaction',
    'TransactionType', 'TransactionStatus', 'AccountPaymentMethod',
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
    # Digital Access Cards (Indie Vault)
    'DigitalAccessOrder', 'DigitalAccessCard', 'IndieEbookCopyLimit',
    'OrderStatus', 'CardStatus',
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
    # Staff Message Board
    'BoardPost', 'BoardReply', 'MessageBoardCategory',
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
    # Free Ebook Sources
    'OpenLibraryBook', 'OpenLibraryDownload', 'OpenLibraryFavorite', 'OpenLibrarySyncStatus',
    'StandardEbook', 'StandardEbookDownload', 'StandardEbookFavorite', 'StandardEbookSyncStatus',
    'LibriVoxBookType', 'LibriVoxAudiobook', 'LibriVoxListen', 'LibriVoxFavorite', 'LibriVoxSyncStatus',
    'FeedbooksBook', 'FeedbooksDownload', 'FeedbooksFavorite', 'FeedbooksSyncStatus',
    'ManyBooksBook', 'ManyBooksDownload', 'ManyBooksFavorite', 'ManyBooksSyncStatus',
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
    # Ban Tracker & Advocacy Hub
    'BanReport', 'BanAlertNotification', 'AdvocacyLetterTemplate', 'BanType', 'BanSource',
    # Cash Drawer
    'CashDrawer', 'CashDrawerSession', 'CashTransaction',
    'DrawerMode', 'CashSessionStatus', 'TransactionDirection', 'TransactionCategory',
    # Indie Engagement Platform
    'PatronAuthorFollow', 'PatronFavorite',
    'PatronReadingList', 'ReadingListItem',
    'AuthorUpdateType', 'AuthorUpdate', 'UpdateReaction',
    'EditorialFeatureType', 'EditorialFeature',
    'IndiePlatformSetting',
    # Community Resources
    'CommunityResourceLink',
]
