# Core library models — all models referenced via SQLAlchemy relationships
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
from .weeding import WeedingCandidate
from .lifecycle import ItemLifecycleEvent
from .program import Program, ProgramRegistration, ProgramType, ProgramAudience, ProgramStatus, RegistrationStatus
from .multi_branch import Branch, BranchType, BranchStatus
from .outreach import OutreachPartner, BulkCheckout, PartnershipTier
from .social_sharing import ShareEvent, ShareableResourceType, SharePlatform, ShareStatistics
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
from .homebound import (
    HomeboundApplication,
    HomeboundEnrollment,
    ReadingPreferenceProfile,
    DeliveryVolunteer,
    VolunteerSchedule,
    VolunteerHourLog,
    DeliveryRoute,
    Delivery,
    DeliveryItem,
    DeliveryFeedback,
    HomeboundItemRequest,
    HomeboundApplicationStatus,
    HomeboundEnrollmentStatus,
    DeliveryFrequency,
    VolunteerStatus,
    DeliveryStatus,
    DeliveryItemStatus,
    ReadingFormatPreference,
    RouteStatus,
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
    'ShareEvent', 'ShareableResourceType', 'SharePlatform', 'ShareStatistics',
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
    # Homebound
    'HomeboundApplication',
    'HomeboundEnrollment',
    'ReadingPreferenceProfile',
    'DeliveryVolunteer',
    'VolunteerSchedule',
    'VolunteerHourLog',
    'DeliveryRoute',
    'Delivery',
    'DeliveryItem',
    'DeliveryFeedback',
    'HomeboundItemRequest',
    'HomeboundApplicationStatus',
    'HomeboundEnrollmentStatus',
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
]
