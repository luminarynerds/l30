# CRUD Coverage Report

**Generated:** 2026-02-27 09:54:30 UTC
**Models parsed:** 937
**Models with endpoints:** 598

## Summary

| Metric | Count |
|--------|-------|
| Full CRUD coverage | 18 |
| Partial coverage | 580 |
| No endpoints found | 339 |
| **Total models** | **937** |

## Coverage Matrix

| Model | List | Get | Create | Update | Delete | File |
|-------|------|-----|--------|--------|--------|------|
| BookChallenge | ✓ | ✓ | ✓ | ✓ | ✓ | `models/book_challenge.py` |
| CitizenshipResource | ✓ | ✓ | ✓ | ✓ | ✓ | `models/immigrant_services.py` |
| Cohort | ✓ | ✓ | ✓ | ✓ | ✓ | `models/cohort.py` |
| Committee | ✓ | ✓ | ✓ | ✓ | ✓ | `models/board/committee.py` |
| Course | ✓ | ✓ | ✓ | ✓ | ✓ | `models/learning.py` |
| Event | ✓ | ✓ | ✓ | ✓ | ✓ | `models/event.py` |
| ExternalResource | ✓ | ✓ | ✓ | ✓ | ✓ | `models/learning.py` |
| LearningPath | ✓ | ✓ | ✓ | ✓ | ✓ | `models/learning_path.py` |
| Lesson | ✓ | ✓ | ✓ | ✓ | ✓ | `models/learning.py` |
| Module | ✓ | ✓ | ✓ | ✓ | ✓ | `models/learning.py` |
| PatronGroup | ✓ | ✓ | ✓ | ✓ | ✓ | `models/patron_segmentation.py` |
| Program | ✓ | ✓ | ✓ | ✓ | ✓ | `models/program.py` |
| Room | ✓ | ✓ | ✓ | ✓ | ✓ | `models/room.py` |
| Rubric | ✓ | ✓ | ✓ | ✓ | ✓ | `models/rubric.py` |
| Skill | ✓ | ✓ | ✓ | ✓ | ✓ | `models/learning.py` |
| Tag | ✓ | ✓ | ✓ | ✓ | ✓ | `models/patron_segmentation.py` |
| User | ✓ | ✓ | ✓ | ✓ | ✓ | `models/user.py` |
| Workflow | ✓ | ✓ | ✓ | ✓ | ✓ | `models/workflows.py` |
| BookClub | ✓ | ✓ | ✓ | ✓ | ✗ | `models/book_club.py` |
| Collection | ✓ | ✓ | ✓ | ✓ | ✗ | `models/collection.py` |
| CommunityLiaisonContact | ✓ | ✓ | ✓ | ✓ | ✗ | `models/immigrant_services.py` |
| Consortium | ✓ | ✓ | ✓ | ✓ | ✗ | `models/multi_branch.py` |
| ConversationCircle | ✓ | ✓ | ✓ | ✓ | ✗ | `models/immigrant_services.py` |
| CulturalProgram | ✓ | ✓ | ✓ | ✓ | ✗ | `models/immigrant_services.py` |
| DecisionTree | ✓ | ✓ | ✓ | ✓ | ✗ | `models/knowledge_base.py` |
| Delivery | ✓ | ✓ | ✓ | ✓ | ✗ | `models/home_delivery.py` |
| Equipment | ✓ | ✓ | ✓ | ✓ | ✗ | `models/equipment.py` |
| Favorite | ✓ | ✓ | ✓ | ✗ | ✓ | `models/favorite.py` |
| FoundItem | ✓ | ✓ | ✓ | ✓ | ✗ | `models/found_items.py` |
| Fund | ✓ | ✓ | ✓ | ✓ | ✗ | `models/acquisition.py` |
| Hold | ✓ | ✓ | ✓ | ✗ | ✓ | `models/circulation.py` |
| ImpactStory | ✓ | ✓ | ✓ | ✓ | ✗ | `models/immigrant_services.py` |
| InstitutionalCard | ✓ | ✓ | ✓ | ✓ | ✗ | `models/outreach.py` |
| LibraryAgent | ✓ | ✓ | ✓ | ✓ | ✗ | `models/ai_agents.py` |
| MultilingualResource | ✓ | ✓ | ✓ | ✓ | ✗ | `models/immigrant_services.py` |
| PanicAlert | ✓ | ✓ | ✓ | ✓ | ✗ | `models/panic_alert.py` |
| PartnerOrganization | ✓ | ✓ | ✓ | ✓ | ✗ | `models/literacy_partnerships.py` |
| Publisher | ✓ | ✓ | ✓ | ✓ | ✗ | `models/publisher_data.py` |
| Region | ✓ | ✓ | ✓ | ✓ | ✗ | `models/multi_branch.py` |
| TranslationService | ✓ | ✓ | ✓ | ✓ | ✗ | `models/immigrant_services.py` |
| Vendor | ✓ | ✓ | ✓ | ✓ | ✗ | `models/acquisition.py` |
| VideoTutorial | ✓ | ✓ | ✓ | ✓ | ✗ | `models/knowledge_base.py` |
| WelcomePacket | ✓ | ✓ | ✓ | ✓ | ✗ | `models/immigrant_services.py` |
| WorkRelationship | ✗ | ✓ | ✓ | ✓ | ✓ | `models/work_relationships.py` |
| BudgetItem | ✗ | ✗ | ✓ | ✓ | ✓ | `models/strategic.py` |
| BulkCheckout | ✓ | ✓ | ✓ | ✗ | ✗ | `models/outreach.py` |
| CaregiverContact | ✓ | ✗ | ✓ | ✓ | ✗ | `models/storytime.py` |
| CoachingSession | ✓ | ✗ | ✓ | ✓ | ✗ | `models/perfectionism_antidotes.py` |
| DeliveryRequest | ✓ | ✓ | ✓ | ✗ | ✗ | `models/home_delivery.py` |
| IntroductionAnnouncement | ✓ | ✗ | ✓ | ✓ | ✗ | `models/onboarding.py` |
| Permission | ✓ | ✓ | ✗ | ✗ | ✓ | `models/permission.py` |
| StoryArc | ✓ | ✗ | ✓ | ✓ | ✗ | `models/comic_cataloging.py` |
| TimelineEvent | ✗ | ✗ | ✓ | ✓ | ✓ | `models/genealogy_research.py` |
| TranslationRequest | ✓ | ✗ | ✓ | ✓ | ✗ | `models/immigrant_services.py` |
| Announcement | ✓ | ✓ | ✗ | ✗ | ✗ | `models/announcements.py` |
| AnnualReport | ✓ | ✓ | ✗ | ✗ | ✗ | `models/annual_report.py` |
| Assessment | ✓ | ✗ | ✓ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| AuthorityLink | ✓ | ✗ | ✓ | ✗ | ✗ | `models/bibframe.py` |
| BrightSpot | ✓ | ✗ | ✓ | ✗ | ✗ | `models/joy_capture.py` |
| CaregiverCommunication | ✓ | ✗ | ✓ | ✗ | ✗ | `models/storytime.py` |
| Certificate | ✓ | ✗ | ✓ | ✗ | ✗ | `models/learning.py` |
| CheckInMeeting | ✗ | ✗ | ✓ | ✓ | ✗ | `models/onboarding.py` |
| Checkout | ✓ | ✗ | ✓ | ✗ | ✗ | `models/circulation.py` |
| CollectionAlert | ✓ | ✓ | ✗ | ✗ | ✗ | `models/collection_alert.py` |
| Computer | ✓ | ✓ | ✗ | ✗ | ✗ | `models/computer.py` |
| ConsumptionLog | ✓ | ✗ | ✓ | ✗ | ✗ | `models/cannabis_strain.py` |
| ContentFlag | ✓ | ✓ | ✗ | ✗ | ✗ | `models/content_flag.py` |
| DailyWin | ✓ | ✗ | ✓ | ✗ | ✗ | `models/end_of_shift.py` |
| DamagedItem | ✓ | ✗ | ✓ | ✗ | ✗ | `models/emergency_operations.py` |
| EmergencyContact | ✓ | ✗ | ✓ | ✗ | ✗ | `models/emergency_routing.py` |
| Fine | ✓ | ✗ | ✓ | ✗ | ✗ | `models/fine.py` |
| GuestPass | ✗ | ✓ | ✓ | ✗ | ✗ | `models/computer.py` |
| Leaderboard | ✓ | ✓ | ✗ | ✗ | ✗ | `models/reading.py` |
| LessonResource | ✓ | ✗ | ✓ | ✗ | ✗ | `models/learning.py` |
| MentorshipPairing | ✗ | ✗ | ✓ | ✓ | ✗ | `models/teen_volunteer.py` |
| Milestone | ✓ | ✓ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| OnboardingChecklist | ✗ | ✗ | ✓ | ✓ | ✗ | `models/knowledge_base.py` |
| PatronBoundary | ✓ | ✗ | ✓ | ✗ | ✗ | `models/patron_boundaries.py` |
| PaymentPlan | ✓ | ✗ | ✓ | ✗ | ✗ | `models/fine.py` |
| Policy | ✓ | ✗ | ✓ | ✗ | ✗ | `models/onboarding.py` |
| Printer | ✓ | ✗ | ✓ | ✗ | ✗ | `models/print.py` |
| ReadingOrderEvent | ✓ | ✗ | ✓ | ✗ | ✗ | `models/comic_cataloging.py` |
| RecordLink | ✓ | ✗ | ✗ | ✓ | ✗ | `models/genealogy_research.py` |
| ReferenceLetter | ✓ | ✗ | ✓ | ✗ | ✗ | `models/volunteer.py` |
| RegulatoryChange | ✓ | ✗ | ✓ | ✗ | ✗ | `models/legal_compliance.py` |
| SocialMediaConfig | ✗ | ✓ | ✗ | ✓ | ✗ | `models/event_marketing.py` |
| SubLeaderAssignment | ✗ | ✓ | ✓ | ✗ | ✗ | `models/storytime.py` |
| TeenVolunteer | ✓ | ✓ | ✗ | ✗ | ✗ | `models/teen_volunteer.py` |
| WeatherAlert | ✓ | ✗ | ✓ | ✗ | ✗ | `models/storytime.py` |
| Achievement | ✓ | ✗ | ✗ | ✗ | ✗ | `models/gamification.py` |
| BackgroundCheck | ✓ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| Badge | ✓ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| Branch | ✓ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| ChecklistItem | ✗ | ✗ | ✗ | ✓ | ✗ | `models/end_of_shift.py` |
| ConsentRecord | ✓ | ✗ | ✗ | ✗ | ✗ | `models/privacy_ledger.py` |
| Enrollment | ✓ | ✗ | ✗ | ✗ | ✗ | `models/learning.py` |
| EvacuationRoute | ✓ | ✗ | ✗ | ✗ | ✗ | `models/threat_response.py` |
| FirstAidKitLocation | ✓ | ✗ | ✗ | ✗ | ✗ | `models/emergency_alert.py` |
| ItemCopy | ✗ | ✓ | ✗ | ✗ | ✗ | `models/inventory.py` |
| MendingQueue | ✓ | ✗ | ✗ | ✗ | ✗ | `models/lost_damaged.py` |
| Notification | ✓ | ✗ | ✗ | ✗ | ✗ | `models/notification.py` |
| OrganizationFeatures | ✓ | ✗ | ✗ | ✗ | ✗ | `models/organization_features.py` |
| OutOfScopeRequest | ✗ | ✗ | ✓ | ✗ | ✗ | `models/patron_boundaries.py` |
| PatronNotification | ✗ | ✗ | ✓ | ✗ | ✗ | `models/notification.py` |
| PatronThankYou | ✗ | ✗ | ✓ | ✗ | ✗ | `models/joy_capture.py` |
| PrivacyAlert | ✓ | ✗ | ✗ | ✗ | ✗ | `models/monitoring.py` |
| RallyPoint | ✓ | ✗ | ✗ | ✗ | ✗ | `models/threat_response.py` |
| ReadingProgram | ✓ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| RepeatAttendee | ✓ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| SkillMatch | ✓ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| SystemAccess | ✗ | ✗ | ✗ | ✓ | ✗ | `models/onboarding.py` |
| SystemHealth | ✓ | ✗ | ✗ | ✗ | ✗ | `models/monitoring.py` |
| TrainingModule | ✗ | ✗ | ✓ | ✗ | ✗ | `models/onboarding.py` |
| ADACompliance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| AEDLocation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_alert.py` |
| AIConfiguration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/ai_config.py` |
| AITool | ✗ | ✗ | ✗ | ✗ | ✗ | `models/ai_tools.py` |
| AgendaItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/agenda.py` |
| AgentAnalytics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/ai_agents.py` |
| AgentConversation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/ai_agents.py` |
| AgentKnowledgeBase | ✗ | ✗ | ✗ | ✗ | ✗ | `models/ai_agents.py` |
| AgreementAmendment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| AlarmSystemIntegration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| AlertThreshold | ✗ | ✗ | ✗ | ✗ | ✗ | `models/monitoring.py` |
| AllClearAnnouncement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/threat_response.py` |
| AnalyticsReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_analytics.py` |
| AnnualReportHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/annual_report.py` |
| AnnualReportValidationRule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/annual_report.py` |
| AnonymizedUsageStats | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| AnonymousIncidentPattern | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_safety.py` |
| AppreciationRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| ArticleBookmark | ✗ | ✗ | ✗ | ✗ | ✗ | `models/knowledge_base.py` |
| ArticleVersion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/knowledge_base.py` |
| AssessmentAttempt | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| AssessmentQuestion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| AttendanceCheckIn | ✗ | ✗ | ✗ | ✗ | ✗ | `models/attendance.py` |
| AttendanceSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/attendance.py` |
| AttendanceTrend | ✗ | ✗ | ✗ | ✗ | ✗ | `models/attendance.py` |
| AudienceDemographics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_analytics.py` |
| AuditLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/audit_log.py` |
| AuditReadinessChecklist | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| AuditScan | ✗ | ✗ | ✗ | ✗ | ✗ | `models/inventory.py` |
| AuthorBalance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| AuthorDashboard | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_analytics.py` |
| AuthorEmbedding | ✗ | ✗ | ✗ | ✗ | ✗ | `models/embeddings.py` |
| AuthorMetrics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_analytics.py` |
| AuthorPayoutHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| AuthorPayoutSettings | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| AutoGeneratedQuestion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_club.py` |
| AutoSaveEntry | ✗ | ✗ | ✗ | ✗ | ✗ | `models/system_status.py` |
| AvailabilityPreference | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| BatchProcessingSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/task_batching.py` |
| BibframeContributor | ✗ | ✗ | ✗ | ✗ | ✗ | `models/bibframe.py` |
| BibframeInstance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/bibframe.py` |
| BibframeItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/bibframe.py` |
| BibframeSubject | ✗ | ✗ | ✗ | ✗ | ✗ | `models/bibframe.py` |
| BibframeWork | ✗ | ✗ | ✗ | ✗ | ✗ | `models/bibframe.py` |
| BoardAuditLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board_audit_log.py` |
| BoardDecisionLink | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| BoardDocument | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/document.py` |
| BoardDocumentVersion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/document_version.py` |
| BoardMeeting | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/meeting.py` |
| BoardMeetingBrief | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/brief.py` |
| BoardMember | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/member.py` |
| BoardMinutes | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/minutes.py` |
| BoardMotion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/motion.py` |
| BoardReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/report.py` |
| BoardReportSchedule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/report.py` |
| BoardReportTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/report.py` |
| BoardResolution | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/motion.py` |
| BoardVote | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/vote.py` |
| BoardVoteCast | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/vote.py` |
| BookAnalytics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_analytics.py` |
| BookChallengeNote | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_challenge.py` |
| BookClubKit | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_club.py` |
| BookClubMeeting | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_club.py` |
| BookClubMember | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_club.py` |
| BookDrop | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_drop.py` |
| BoundaryEscalation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_boundaries.py` |
| BoundaryPolicy | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_boundaries.py` |
| BoundaryTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_boundaries.py` |
| BranchClosure | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| BranchHours | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| BranchItemCopy | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| BranchSettings | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| BranchStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| BudgetAllocation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| BudgetTransaction | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| BuildingClosure | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| BuildingStatusLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_routing.py` |
| BulkCheckoutItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/outreach.py` |
| BundleDistribution | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| CIPACompliance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| CIPAComplianceReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cipa_compliance.py` |
| COPPACompliance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| CalloutCoverageRequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/fair_scheduling.py` |
| CameraRecording | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| CameraSystem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| CampaignRecipient | ✗ | ✗ | ✗ | ✗ | ✗ | `models/marketing.py` |
| CannabisEducationResource | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| CannabisEvent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| CannabisEventRegistration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| CannabisLibraryCatalogLink | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| CannabisStrain | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| CascadeContactNotification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| CascadeExecutionLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| CatalogItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/catalog.py` |
| CatalogingQueue | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cataloging.py` |
| CertificateTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| CheckInException | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_drop.py` |
| CheckInResult | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_drop.py` |
| CheckInSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_drop.py` |
| CheckInStatistic | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_drop.py` |
| ChecklistTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/end_of_shift.py` |
| CirculationStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| ClaimsReturnedDispute | ✗ | ✗ | ✗ | ✗ | ✗ | `models/lost_damaged.py` |
| CoSponsoredProgram | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| CohortMember | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cohort.py` |
| CohortTraining | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cohort.py` |
| CollectionRecoveryProject | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| CollectionStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| CollegeApplicationSupport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/teen_volunteer.py` |
| ComicContentAdvisory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/comic_cataloging.py` |
| ComicIssue | ✗ | ✗ | ✗ | ✗ | ✗ | `models/comic_cataloging.py` |
| ComicIssueCreator | ✗ | ✗ | ✗ | ✗ | ✗ | `models/comic_cataloging.py` |
| ComicPublisherImprint | ✗ | ✗ | ✗ | ✗ | ✗ | `models/comic_cataloging.py` |
| ComicSeries | ✗ | ✗ | ✗ | ✗ | ✗ | `models/comic_cataloging.py` |
| CommitteeMember | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/committee.py` |
| CommunityArchiveSubmission | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy.py` |
| CommunityResourceHub | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| CompletionCertificate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| ComplianceAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal_compliance.py` |
| ComplianceChecklistItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal_compliance.py` |
| ComplianceDashboardConfig | ✗ | ✗ | ✗ | ✗ | ✗ | `models/state_compliance.py` |
| ComplianceDashboardMetric | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal_compliance.py` |
| ComplianceDeadlineAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| ComplianceDocumentLink | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal_compliance.py` |
| ComplianceIncident | ✗ | ✗ | ✗ | ✗ | ✗ | `models/unified_compliance_audit.py` |
| ComplianceReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/unified_compliance_audit.py` |
| ComplianceRequirement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/resources.py` |
| ComplianceViolation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/unified_compliance_audit.py` |
| ComputerReservation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/computer.py` |
| ComputerSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/computer.py` |
| ComputerSystemLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/computer.py` |
| ComputerUsageStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| ComputerUsageStats | ✗ | ✗ | ✗ | ✗ | ✗ | `models/computer.py` |
| ComputerWaitlist | ✗ | ✗ | ✗ | ✗ | ✗ | `models/computer.py` |
| ConditionChange | ✗ | ✗ | ✗ | ✗ | ✗ | `models/inventory.py` |
| ConsortiumBilling | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| ConsortiumMember | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| ConsortiumPatronLink | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| ConsortiumSettings | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| ConsortiumTransaction | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| ConsortiumWhiteLabel | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| ConsultationAttendee | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| ConsumableItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| ConsumableUsage | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| ContentModerationQueue | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| ContentPerformance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_analytics.py` |
| ContentReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| ConversationCircleParticipant | ✗ | ✗ | ✗ | ✗ | ✗ | `models/immigrant_services.py` |
| ConversationCircleSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/immigrant_services.py` |
| CookieOfTheWeek | ✗ | ✗ | ✗ | ✗ | ✗ | `models/community.py` |
| CourseAnalytics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| CourseEnrollment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy.py` |
| CourseRecommendation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| CourtLocation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/providers.py` |
| CraftSupplyInventory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| CrossFormatDiscovery | ✗ | ✗ | ✗ | ✗ | ✗ | `models/work_relationships.py` |
| CulturalProgramRegistration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/immigrant_services.py` |
| DNAMatch | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy_research.py` |
| DNAProfile | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy_research.py` |
| DailyReminder | ✗ | ✗ | ✗ | ✗ | ✗ | `models/perfectionism_antidotes.py` |
| DamagedItemRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/lost_damaged.py` |
| DashboardWidget | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| DataCorrectionLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/privacy_ledger.py` |
| DataRetentionPolicy | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_safety.py` |
| DataSharingLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/privacy_ledger.py` |
| DataSyncQueue | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| DatabaseAccessLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/database_subscription.py` |
| DatabaseRenewalNotification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/database_subscription.py` |
| DatabaseSubscription | ✗ | ✗ | ✗ | ✗ | ✗ | `models/database_subscription.py` |
| DatabaseUsageStats | ✗ | ✗ | ✗ | ✗ | ✗ | `models/database_subscription.py` |
| DatabaseVendor | ✗ | ✗ | ✗ | ✗ | ✗ | `models/database_subscription.py` |
| DeadlineCalculation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| DeadlineRule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| DeclineReasonTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/purchase_request.py` |
| DefaultPatronStreamingLimit | ✗ | ✗ | ✗ | ✗ | ✗ | `models/streaming.py` |
| DeletedEmail | ✗ | ✗ | ✗ | ✗ | ✗ | `models/user.py` |
| DeliveryFeedback | ✗ | ✗ | ✗ | ✗ | ✗ | `models/home_delivery.py` |
| DeliveryItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/home_delivery.py` |
| DeliveryRoute | ✗ | ✗ | ✗ | ✗ | ✗ | `models/home_delivery.py` |
| DeliveryVolunteer | ✗ | ✗ | ✗ | ✗ | ✗ | `models/home_delivery.py` |
| DepositApplication | ✗ | ✗ | ✗ | ✗ | ✗ | `models/outreach.py` |
| DiscussionGuide | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_club.py` |
| DiscussionReply | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| DiscussionThread | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| DispensaryStrainLink | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| DoNotDisturbHours | ✗ | ✗ | ✗ | ✗ | ✗ | `models/sms.py` |
| DocumentAuditLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal_compliance.py` |
| DocumentReview | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal_compliance.py` |
| DocumentReviewCycle | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal_compliance.py` |
| DocumentVersion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal_compliance.py` |
| DoorLock | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| DoorLockEvent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| DrugInteractionWarning | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| EDIInvoice | ✗ | ✗ | ✗ | ✗ | ✗ | `models/edi.py` |
| EDIOrderResponse | ✗ | ✗ | ✗ | ✗ | ✗ | `models/edi.py` |
| EDIShipmentNotice | ✗ | ✗ | ✗ | ✗ | ✗ | `models/edi.py` |
| EDITransaction | ✗ | ✗ | ✗ | ✗ | ✗ | `models/edi.py` |
| EODSecurityCheck | ✗ | ✗ | ✗ | ✗ | ✗ | `models/end_of_day.py` |
| EODSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/end_of_day.py` |
| EODStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/end_of_day.py` |
| EODTask | ✗ | ✗ | ✗ | ✗ | ✗ | `models/end_of_day.py` |
| EODTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/end_of_day.py` |
| ESLClass | ✗ | ✗ | ✗ | ✗ | ✗ | `models/immigrant_services.py` |
| ESLEnrollment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/immigrant_services.py` |
| EbookSubmissionReview | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| EmailUnsubscribeToken | ✗ | ✗ | ✗ | ✗ | ✗ | `models/marketing.py` |
| EmbeddingMetadata | ✗ | ✗ | ✗ | ✗ | ✗ | `models/embeddings.py` |
| EmergencyContactCascade | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| EmergencyIncident | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_routing.py` |
| EmergencyLight | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| EmergencyNotification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_routing.py` |
| EmergencyResource | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/resources.py` |
| EngagementEvent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| EquipmentAgreement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/equipment.py` |
| EquipmentAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/equipment.py` |
| EquipmentCheckout | ✗ | ✗ | ✗ | ✗ | ✗ | `models/equipment.py` |
| EquipmentConditionLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/equipment.py` |
| EquipmentMaintenance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/equipment.py` |
| EquipmentReservation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/equipment.py` |
| ErnieSighting | ✗ | ✗ | ✗ | ✗ | ✗ | `models/community.py` |
| EvacuationEvent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/threat_response.py` |
| EventDistribution | ✗ | ✗ | ✗ | ✗ | ✗ | `models/event_marketing.py` |
| EventFeedback | ✗ | ✗ | ✗ | ✗ | ✗ | `models/event_marketing.py` |
| EventFlyer | ✗ | ✗ | ✗ | ✗ | ✗ | `models/event_marketing.py` |
| EventGraphic | ✗ | ✗ | ✗ | ✗ | ✗ | `models/event_marketing.py` |
| EventMarketingCampaign | ✗ | ✗ | ✗ | ✗ | ✗ | `models/event_marketing.py` |
| EventRegistration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/event_registration.py` |
| EventRegistrationSource | ✗ | ✗ | ✗ | ✗ | ✗ | `models/event_marketing.py` |
| EventReview | ✗ | ✗ | ✗ | ✗ | ✗ | `models/event_review.py` |
| EventReviewResponse | ✗ | ✗ | ✗ | ✗ | ✗ | `models/review_response.py` |
| ExecutiveDashboard | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| ExecutiveReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| ExpertiseRecognition | ✗ | ✗ | ✗ | ✗ | ✗ | `models/professional_judgment.py` |
| ExportJob | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_analytics.py` |
| ExpungementEligibility | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/resources.py` |
| ExternalRecordReference | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy_research.py` |
| ExternalResourceEnrollment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning.py` |
| FAQAnalytics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/knowledge_base.py` |
| FAQChatbotConversation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/knowledge_base.py` |
| FAQPattern | ✗ | ✗ | ✗ | ✗ | ✗ | `models/knowledge_base.py` |
| FailedJobRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/job_failure.py` |
| FailedNotificationRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/notification_failure.py` |
| FairnessPolicy | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_schedule_fairness.py` |
| FamilyChallenggeRegistration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| FamilyReadingChallenge | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| FamilyRelationship | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy_research.py` |
| FeeWaiverEligibility | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/forms.py` |
| FilterBypassRequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cipa_compliance.py` |
| FinePaymentHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/fine.py` |
| FinePolicy | ✗ | ✗ | ✗ | ✗ | ✗ | `models/fine.py` |
| FlagAnalysisResult | ✗ | ✗ | ✗ | ✗ | ✗ | `models/content_flag.py` |
| FocusTimeApproval | ✗ | ✗ | ✗ | ✗ | ✗ | `models/focus_time.py` |
| FocusTimeBlock | ✗ | ✗ | ✗ | ✗ | ✗ | `models/focus_time.py` |
| FocusTimeOverride | ✗ | ✗ | ✗ | ✗ | ✗ | `models/focus_time.py` |
| FocusTimeSettings | ✗ | ✗ | ✗ | ✗ | ✗ | `models/focus_time.py` |
| FocusTimeTracking | ✗ | ✗ | ✗ | ✗ | ✗ | `models/focus_time.py` |
| FormCompletionSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/forms.py` |
| FormFinderQuestion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/forms.py` |
| FormFinderRule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/forms.py` |
| FormFinderWizardSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/forms.py` |
| FormatSuggestion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/work_relationships.py` |
| FoundItemClaimVerification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/found_items.py` |
| FoundItemMatch | ✗ | ✗ | ✗ | ✗ | ✗ | `models/found_items.py` |
| FoundItemPhoto | ✗ | ✗ | ✗ | ✗ | ✗ | `models/found_items.py` |
| FoundItemStorageLocation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/found_items.py` |
| GenealogyDocument | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy_research.py` |
| GenealogyInquiry | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy.py` |
| GenealogyPerson | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy_research.py` |
| GenealogyResearchProject | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy_research.py` |
| GenealogyTrainingCourse | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy.py` |
| GeneralVolunteerHourLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| GeneratedContent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/generated_content.py` |
| GenreAnalysis | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_analytics.py` |
| GroupHold | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_club.py` |
| GutenbergBook | ✗ | ✗ | ✗ | ✗ | ✗ | `models/gutenberg.py` |
| GutenbergDownload | ✗ | ✗ | ✗ | ✗ | ✗ | `models/gutenberg.py` |
| GutenbergFavorite | ✗ | ✗ | ✗ | ✗ | ✗ | `models/gutenberg.py` |
| GutenbergSyncStatus | ✗ | ✗ | ✗ | ✗ | ✗ | `models/gutenberg.py` |
| HVACControl | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| HiddenGemScore | ✗ | ✗ | ✗ | ✗ | ✗ | `models/embeddings.py` |
| HomeDeliveryApplication | ✗ | ✗ | ✗ | ✗ | ✗ | `models/home_delivery.py` |
| HomeDeliveryEnrollment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/home_delivery.py` |
| HomeDeliveryItemRequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/home_delivery.py` |
| HouseholdLink | ✗ | ✗ | ✗ | ✗ | ✗ | `models/household.py` |
| ILLCostRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/interlibrary_loan.py` |
| ILLRequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/interlibrary_loan.py` |
| ILLTrackingUpdate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/interlibrary_loan.py` |
| ImmutableAuditEntry | ✗ | ✗ | ✗ | ✗ | ✗ | `models/unified_compliance_audit.py` |
| ImpactMetric | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| ImportJob | ✗ | ✗ | ✗ | ✗ | ✗ | `models/import_job.py` |
| ImportRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/import_job.py` |
| IncidentFollowUp | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_routing.py` |
| IndieAuthor | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| IndieAuthorFollow | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_features.py` |
| IndieBorrowHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_features.py` |
| IndieEbook | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| IndieEbookBorrow | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| IndieEbookReviewResponse | ✗ | ✗ | ✗ | ✗ | ✗ | `models/review_response.py` |
| IndieEbookVersion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| IndieEbookWaitlist | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| IndieReadingList | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_reading_list.py` |
| IndieReadingListItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_reading_list.py` |
| InitiativeMilestone | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| InstitutionalCheckout | ✗ | ✗ | ✗ | ✗ | ✗ | `models/outreach.py` |
| InsuranceDocumentation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| InsurancePolicy | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| IntellectualFreedomResource | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_challenge.py` |
| InterestCategory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/marketing.py` |
| InternetPolicyAcceptance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cipa_compliance.py` |
| InventoryAudit | ✗ | ✗ | ✗ | ✗ | ✗ | `models/inventory.py` |
| ItemLifecycleEvent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/lifecycle.py` |
| JobAlertThreshold | ✗ | ✗ | ✗ | ✗ | ✗ | `models/job_failure.py` |
| JobExecutionLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/job_failure.py` |
| JointGrantOpportunity | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| JourneyAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/journey_instrumentation.py` |
| JourneyDropOff | ✗ | ✗ | ✗ | ✗ | ✗ | `models/journey_instrumentation.py` |
| JourneyEvent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/journey_instrumentation.py` |
| JourneyMetrics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/journey_instrumentation.py` |
| JoyJarEntry | ✗ | ✗ | ✗ | ✗ | ✗ | `models/joy_capture.py` |
| KPIAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| KPIDashboard | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| KPIValue | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| KitCheckout | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_club.py` |
| KitContents | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_club.py` |
| KnowYourRightsGuide | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| KnowledgeContentFlag | ✗ | ✗ | ✗ | ✗ | ✗ | `models/knowledge_base.py` |
| KnowledgeEntry | ✗ | ✗ | ✗ | ✗ | ✗ | `models/knowledge_base.py` |
| LabCompletion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/gamification.py` |
| LawEnforcementAuditLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/law_enforcement_request.py` |
| LawEnforcementChecklist | ✗ | ✗ | ✗ | ✗ | ✗ | `models/law_enforcement_request.py` |
| LawEnforcementRequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/law_enforcement_request.py` |
| LawEnforcementResponseTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/law_enforcement_request.py` |
| LeaderboardEntry | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| LeaderboardHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| LearnedPreference | ✗ | ✗ | ✗ | ✗ | ✗ | `models/fair_scheduling.py` |
| LearningLab | ✗ | ✗ | ✗ | ✗ | ✗ | `models/gamification.py` |
| LearningObjective | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| LearningPathRecommendation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| LearningStreak | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| LegalCatalogLink | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| LegalClinic | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/providers.py` |
| LegalClinicRegistration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/providers.py` |
| LegalCollection | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| LegalComplianceRequirement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal_compliance.py` |
| LegalContentAuditLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| LegalContentFeedback | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| LegalDocument | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal_compliance.py` |
| LegalForm | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/forms.py` |
| LegalFormLinkCheck | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/forms.py` |
| LegalFormPacket | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/forms.py` |
| LegalFormPacketItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/forms.py` |
| LegalGlossaryTerm | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/resources.py` |
| LegalGuide | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| LegalResourceStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| LegalSearchLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| LegalServiceProvider | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/providers.py` |
| LegalStaffGuideline | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| LegalTopic | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal/taxonomy.py` |
| LessonProgress | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning.py` |
| LessonVariant | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning.py` |
| LiabilityIncident | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| LibrarianConsultationSlot | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| LibraryCardApplication | ✗ | ✗ | ✗ | ✗ | ✗ | `models/card_application.py` |
| LibrarySystem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| LinkHealthAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/link_health.py` |
| LinkHealthCheck | ✗ | ✗ | ✗ | ✗ | ✗ | `models/link_health.py` |
| LinkHealthConfig | ✗ | ✗ | ✗ | ✗ | ✗ | `models/link_health.py` |
| LinkHealthSummary | ✗ | ✗ | ✗ | ✗ | ✗ | `models/link_health.py` |
| ListItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading_list.py` |
| LiteracyAccessRequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_confidentiality.py` |
| LiteracyAssessmentRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_learner.py` |
| LiteracyAuditLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_confidentiality.py` |
| LiteracyCelebration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_learner.py` |
| LiteracyCohort | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_outcomes.py` |
| LiteracyCollection | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_resources.py` |
| LiteracyCollectionItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_resources.py` |
| LiteracyConfidentialityMask | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_confidentiality.py` |
| LiteracyConsentRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_confidentiality.py` |
| LiteracyDataAccessPolicy | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_confidentiality.py` |
| LiteracyGoal | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_learner.py` |
| LiteracyImpactMetrics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_outcomes.py` |
| LiteracyLearner | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_learner.py` |
| LiteracyLearnerCohort | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_outcomes.py` |
| LiteracyLearnerReferral | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_partnerships.py` |
| LiteracyMilestone | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_learner.py` |
| LiteracyOutcome | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_outcomes.py` |
| LiteracyPartnershipProgramLink | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_partnerships.py` |
| LiteracyProgress | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_learner.py` |
| LiteracyResource | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_resources.py` |
| LiteracyResourceRecommendation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_resources.py` |
| LiteracySessionLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_matching.py` |
| LiteracySessionNotes | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_matching.py` |
| LiteracySessionSchedule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_matching.py` |
| LiteracyTutorAvailability | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_tutor.py` |
| LiteracyTutorMatch | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_matching.py` |
| LiteracyTutorQualification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_tutor.py` |
| LiteracyTutorTrainingRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_tutor.py` |
| LocalComplianceConfig | ✗ | ✗ | ✗ | ✗ | ✗ | `models/state_compliance.py` |
| LostDamagedSettings | ✗ | ✗ | ✗ | ✗ | ✗ | `models/lost_damaged.py` |
| LostItemRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/lost_damaged.py` |
| MakerspaceCertification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| MakerspaceCertificationType | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| MakerspaceEquipmentMaintenance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| MakerspaceJob | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| MakerspacePayment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| MakerspaceReservation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| MakerspaceResource | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| MakerspaceWaitlist | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| MakerspaceWorkshop | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| ManagerCoachingModel | ✗ | ✗ | ✗ | ✗ | ✗ | `models/perfectionism_antidotes.py` |
| MangaCatalogingTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/manga_cataloging.py` |
| MangaMagazine | ✗ | ✗ | ✗ | ✗ | ✗ | `models/publisher_data.py` |
| MangaMetadata | ✗ | ✗ | ✗ | ✗ | ✗ | `models/publisher_data.py` |
| MangaSerialization | ✗ | ✗ | ✗ | ✗ | ✗ | `models/publisher_data.py` |
| MangaVolumeRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/manga_cataloging.py` |
| MarketingCampaign | ✗ | ✗ | ✗ | ✗ | ✗ | `models/marketing.py` |
| MediaResponseProtocol | ✗ | ✗ | ✗ | ✗ | ✗ | `models/threat_response.py` |
| MedicalConditionResource | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| MedicalEmergencyAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_alert.py` |
| MeetingActionItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/action_item.py` |
| MeetingAttendance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/attendance.py` |
| ModerationAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/monitoring.py` |
| NewArrivalAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/marketing.py` |
| NewsletterSubscription | ✗ | ✗ | ✗ | ✗ | ✗ | `models/marketing.py` |
| NoteAudit | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_communication.py` |
| NoteTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_communication.py` |
| NotificationHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/notification.py` |
| NotificationMetrics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/notification_failure.py` |
| NotificationPreferences | ✗ | ✗ | ✗ | ✗ | ✗ | `models/notification.py` |
| NotificationQueue | ✗ | ✗ | ✗ | ✗ | ✗ | `models/notification.py` |
| OfflineMode | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| OfflineModeSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/system_status.py` |
| OnCallSchedule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_routing.py` |
| OnboardingAnalyticsEvent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_onboarding.py` |
| OnboardingFeedback | ✗ | ✗ | ✗ | ✗ | ✗ | `models/onboarding.py` |
| OperationContactCascade | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| OperationsAuditLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/operations_audit_log.py` |
| OrderTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/acquisition.py` |
| OrientationSchedule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/onboarding.py` |
| OutreachDeposit | ✗ | ✗ | ✗ | ✗ | ✗ | `models/outreach.py` |
| OutreachNotificationLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/outreach.py` |
| OutreachNotificationTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/outreach.py` |
| OutreachPartner | ✗ | ✗ | ✗ | ✗ | ✗ | `models/outreach.py` |
| OutreachPartnerContact | ✗ | ✗ | ✗ | ✗ | ✗ | `models/outreach.py` |
| OutreachStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/outreach.py` |
| OutreachVisit | ✗ | ✗ | ✗ | ✗ | ✗ | `models/outreach.py` |
| OverDriveAvailabilityCache | ✗ | ✗ | ✗ | ✗ | ✗ | `models/overdrive.py` |
| OverDriveCatalogLink | ✗ | ✗ | ✗ | ✗ | ✗ | `models/overdrive.py` |
| OverDriveCheckout | ✗ | ✗ | ✗ | ✗ | ✗ | `models/overdrive.py` |
| OverDriveCirculationStat | ✗ | ✗ | ✗ | ✗ | ✗ | `models/overdrive.py` |
| OverDriveHold | ✗ | ✗ | ✗ | ✗ | ✗ | `models/overdrive.py` |
| OverDrivePatronToken | ✗ | ✗ | ✗ | ✗ | ✗ | `models/overdrive.py` |
| PASystem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| PCICompliance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| PTOApproval | ✗ | ✗ | ✗ | ✗ | ✗ | `models/pto.py` |
| PTOBalance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/pto.py` |
| PTOConflict | ✗ | ✗ | ✗ | ✗ | ✗ | `models/pto.py` |
| PTOCoverage | ✗ | ✗ | ✗ | ✗ | ✗ | `models/pto.py` |
| PTORecurrence | ✗ | ✗ | ✗ | ✗ | ✗ | `models/pto.py` |
| PTOReminder | ✗ | ✗ | ✗ | ✗ | ✗ | `models/pto.py` |
| PTORequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/pto.py` |
| PTOStatusHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/pto.py` |
| PTOVacationCelebration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/pto.py` |
| PanicAlertHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/panic_alert.py` |
| PanicAlertNotificationPreferences | ✗ | ✗ | ✗ | ✗ | ✗ | `models/panic_alert.py` |
| PaperBackupForm | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| PaperBackupProcedure | ✗ | ✗ | ✗ | ✗ | ✗ | `models/system_status.py` |
| PaperBackupSubmission | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| ParentGuardianConsent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/teen_volunteer.py` |
| PartnerContactDirectory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| PartnerImpactReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| PartnerLibrary | ✗ | ✗ | ✗ | ✗ | ✗ | `models/interlibrary_loan.py` |
| PartnerRecognition | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| PartnerResource | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| PartnershipAgreement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| PartnershipMeeting | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| PasswordHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/user.py` |
| PathCourse | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_path.py` |
| PathEnrollment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_path.py` |
| PatronActivity | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_activity.py` |
| PatronAgeVerification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| PatronChatbotContext | ✗ | ✗ | ✗ | ✗ | ✗ | `models/knowledge_base.py` |
| PatronGroupMember | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_segmentation.py` |
| PatronMedicalInfo | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_alert.py` |
| PatronMergeAudit | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_merge_audit.py` |
| PatronMessage | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_communication.py` |
| PatronNote | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_communication.py` |
| PatronOnboardingProgress | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_onboarding.py` |
| PatronPreference | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_communication.py` |
| PatronPurchaseRequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/purchase_request.py` |
| PatronReadingHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/series_management.py` |
| PatronStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| PatronStrainList | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| PatronStrainListItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| PatronStreamingLimit | ✗ | ✗ | ✗ | ✗ | ✗ | `models/streaming.py` |
| PatronTag | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_segmentation.py` |
| PatronTolerancePreferences | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| PayrollExportBatch | ✗ | ✗ | ✗ | ✗ | ✗ | `models/fair_scheduling.py` |
| PayrollRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/fair_scheduling.py` |
| PeerComparisonData | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| PeerComparisonLibrary | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| PerfectionismAntidote | ✗ | ✗ | ✗ | ✗ | ✗ | `models/perfectionism_antidotes.py` |
| PersonDocumentLink | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy_research.py` |
| PhoneVerification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/sms.py` |
| PlatformMetric | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| PolicyAcknowledgment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/onboarding.py` |
| PolicyChangeLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/operations_audit_log.py` |
| PolicyEnforcementTracking | ✗ | ✗ | ✗ | ✗ | ✗ | `models/legal_compliance.py` |
| PolicyException | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_schedule_fairness.py` |
| PolicyFeedback | ✗ | ✗ | ✗ | ✗ | ✗ | `models/professional_judgment.py` |
| PolicyOverride | ✗ | ✗ | ✗ | ✗ | ✗ | `models/professional_judgment.py` |
| PolicyReview | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| PopularBookClubPick | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_club.py` |
| PopularStrainReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| PositivityEntry | ✗ | ✗ | ✗ | ✗ | ✗ | `models/positivity.py` |
| PostDisasterAssessment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| PreArrivalChecklistItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/onboarding.py` |
| PrintJob | ✗ | ✗ | ✗ | ✗ | ✗ | `models/print.py` |
| PrintNotice | ✗ | ✗ | ✗ | ✗ | ✗ | `models/print_notice.py` |
| PrintNoticeBatch | ✗ | ✗ | ✗ | ✗ | ✗ | `models/print_notice.py` |
| PrintNoticeCostConfig | ✗ | ✗ | ✗ | ✗ | ✗ | `models/print_notice.py` |
| PrintNoticeHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/print_notice.py` |
| PrintPricing | ✗ | ✗ | ✗ | ✗ | ✗ | `models/print.py` |
| PrintQuota | ✗ | ✗ | ✗ | ✗ | ✗ | `models/print.py` |
| PrintRefund | ✗ | ✗ | ✗ | ✗ | ✗ | `models/print.py` |
| PrintReleaseStation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/print.py` |
| PrinterAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/print.py` |
| PrizeRedemption | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| ProfessionalDevelopmentActivity | ✗ | ✗ | ✗ | ✗ | ✗ | `models/professional_judgment.py` |
| ProfessionalDevelopmentPlan | ✗ | ✗ | ✗ | ✗ | ✗ | `models/professional_judgment.py` |
| ProgramBudgetItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| ProgramEquipmentBooking | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| ProgramEvaluation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| ProgramMarketingMilestone | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| ProgramPlan | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| ProgramRegistration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program.py` |
| ProgramRoomBooking | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| ProgramSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| ProgramStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| ProgramSupplyItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| ProgramTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| ProgramVolunteerAssignment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| ProgressCheckpoint | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| ProgressMilestone | ✗ | ✗ | ✗ | ✗ | ✗ | `models/perfectionism_antidotes.py` |
| ProjectCollaborator | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy_research.py` |
| ProxyConfiguration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/database_subscription.py` |
| PublicComment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/public_comment.py` |
| PublicCommentPeriod | ✗ | ✗ | ✗ | ✗ | ✗ | `models/board/public_comment.py` |
| PublicDomainHash | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| PublicRecordsAuditLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/public_records_request.py` |
| PublicRecordsRedaction | ✗ | ✗ | ✗ | ✗ | ✗ | `models/public_records_request.py` |
| PublicRecordsRequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/public_records_request.py` |
| PublisherSeries | ✗ | ✗ | ✗ | ✗ | ✗ | `models/publisher_data.py` |
| PurchaseOrder | ✗ | ✗ | ✗ | ✗ | ✗ | `models/acquisition.py` |
| PurchaseOrderItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/acquisition.py` |
| QuizAttempt | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning.py` |
| QuizQuestion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning.py` |
| RFIDReader | ✗ | ✗ | ✗ | ✗ | ✗ | `models/rfid.py` |
| RFIDScan | ✗ | ✗ | ✗ | ✗ | ✗ | `models/rfid.py` |
| RFIDSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/rfid.py` |
| RFIDTag | ✗ | ✗ | ✗ | ✗ | ✗ | `models/rfid.py` |
| ReadingAchievement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| ReadingAmbassadorCertification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| ReadingExport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| ReadingList | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading_list.py` |
| ReadingLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| ReadingLogEntry | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| ReadingOrderEventIssue | ✗ | ✗ | ✗ | ✗ | ✗ | `models/comic_cataloging.py` |
| ReadingPreferenceProfile | ✗ | ✗ | ✗ | ✗ | ✗ | `models/home_delivery.py` |
| ReadingPrize | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| ReadingRegistration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| ReadingStats | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| RecentSearch | ✗ | ✗ | ✗ | ✗ | ✗ | `models/recent_search.py` |
| ReciprocalBorrowingSettings | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| RecognitionAward | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| RecommendationEngine | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_analytics.py` |
| ReferenceQuestion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| ReferenceStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| RefreshToken | ✗ | ✗ | ✗ | ✗ | ✗ | `models/user.py` |
| RegulationAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/state_compliance.py` |
| RegulationMonitor | ✗ | ✗ | ✗ | ✗ | ✗ | `models/state_compliance.py` |
| ReportSchedule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| ResearchGuidanceSuggestion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy_research.py` |
| ResearchNote | ✗ | ✗ | ✗ | ✗ | ✗ | `models/genealogy_research.py` |
| ResearchReference | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| ResourceSharingRequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| RetaliationPreventionPolicy | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_safety.py` |
| RetentionPolicyRule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/unified_compliance_audit.py` |
| ReunificationEvent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/threat_response.py` |
| ReviewHelpfulVote | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| RiskAssessment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| RiskMitigationStrategy | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| RiskReview | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| RolePermission | ✗ | ✗ | ✗ | ✗ | ✗ | `models/permission.py` |
| RoleRequiredSkill | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning.py` |
| RoleSettings | ✗ | ✗ | ✗ | ✗ | ✗ | `models/permission.py` |
| RoomAmenity | ✗ | ✗ | ✗ | ✗ | ✗ | `models/room.py` |
| RoomEquipment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/room.py` |
| RoomOccupancySensor | ✗ | ✗ | ✗ | ✗ | ✗ | `models/room.py` |
| RoomPrepNote | ✗ | ✗ | ✗ | ✗ | ✗ | `models/room.py` |
| RoomQueue | ✗ | ✗ | ✗ | ✗ | ✗ | `models/room.py` |
| RoomReservation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/room.py` |
| RoomUsageStats | ✗ | ✗ | ✗ | ✗ | ✗ | `models/room.py` |
| RoomWaitlist | ✗ | ✗ | ✗ | ✗ | ✗ | `models/room.py` |
| RoyaltyAuditLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| RoyaltyDispute | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| RoyaltyTransaction | ✗ | ✗ | ✗ | ✗ | ✗ | `models/indie_author.py` |
| RubricAssessment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/rubric.py` |
| RubricCriterion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/rubric.py` |
| SIP2Device | ✗ | ✗ | ✗ | ✗ | ✗ | `models/book_drop.py` |
| SIP2Terminal | ✗ | ✗ | ✗ | ✗ | ✗ | `models/sip2.py` |
| SIP2Transaction | ✗ | ✗ | ✗ | ✗ | ✗ | `models/sip2.py` |
| SMSCostRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/sms.py` |
| SMSDeliveryLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/sms.py` |
| SMSOptOut | ✗ | ✗ | ✗ | ✗ | ✗ | `models/sms.py` |
| SMSQueue | ✗ | ✗ | ✗ | ✗ | ✗ | `models/sms.py` |
| SMSTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/sms.py` |
| SafetyIncident | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |
| SafetyInspection | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| ScanToEmail | ✗ | ✗ | ✗ | ✗ | ✗ | `models/print.py` |
| ScheduleBalanceMetrics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_schedule_fairness.py` |
| ScheduleExplanation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/fair_scheduling.py` |
| ScheduleGeneration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/fair_scheduling.py` |
| SchoolBadge | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| SchoolBadgeEarned | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| SchoolVerificationLetter | ✗ | ✗ | ✗ | ✗ | ✗ | `models/teen_volunteer.py` |
| SeasonalFAQ | ✗ | ✗ | ✗ | ✗ | ✗ | `models/knowledge_base.py` |
| SecurityAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/rfid.py` |
| SecurityIntegrationLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| SecuritySystem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| SecuritySystemLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| SelectionListItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/acquisition.py` |
| SemanticSearchCache | ✗ | ✗ | ✗ | ✗ | ✗ | `models/embeddings.py` |
| SeriesCompletion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/series_management.py` |
| SeriesNotificationRule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/series_management.py` |
| SeriesPopularity | ✗ | ✗ | ✗ | ✗ | ✗ | `models/series_management.py` |
| SeriesReadingOrder | ✗ | ✗ | ✗ | ✗ | ✗ | `models/series_management.py` |
| SeriesRecommendation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/series_management.py` |
| SeriesWaitlist | ✗ | ✗ | ✗ | ✗ | ✗ | `models/series_management.py` |
| ServiceContinuityPriority | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_operations.py` |
| SessionExtensionRequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/computer.py` |
| SettingDefinition | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| SettingOverride | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| ShareEvent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/social_sharing.py` |
| ShareStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/social_sharing.py` |
| SharedEvent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| SharedReadingList | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| SharedReadingListItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| ShelfReadingScan | ✗ | ✗ | ✗ | ✗ | ✗ | `models/shelf_reading.py` |
| ShelfReadingSchedule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/shelf_reading.py` |
| ShelfReadingSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/shelf_reading.py` |
| ShiftChecklistSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/end_of_shift.py` |
| ShiftConstraintViolation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_schedule_fairness.py` |
| ShiftPreference | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_schedule_fairness.py` |
| ShiftSignup | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| ShiftSwapAudit | ✗ | ✗ | ✗ | ✗ | ✗ | `models/shift_swap.py` |
| ShiftSwapClaim | ✗ | ✗ | ✗ | ✗ | ✗ | `models/shift_swap.py` |
| ShiftSwapListing | ✗ | ✗ | ✗ | ✗ | ✗ | `models/shift_swap.py` |
| ShiftSwapMatch | ✗ | ✗ | ✗ | ✗ | ✗ | `models/shift_swap.py` |
| ShiftSwapNotification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/shift_swap.py` |
| SignageAnalytics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage.py` |
| SignageBranchContent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage.py` |
| SignageContent | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage.py` |
| SignageContentOptimization | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage_advanced.py` |
| SignageDisplay | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage.py` |
| SignageEmergencyMessage | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage.py` |
| SignageEventPromotion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage.py` |
| SignageOccupancySensor | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage_advanced.py` |
| SignageOccupancyTrigger | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage_advanced.py` |
| SignageSchedule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage.py` |
| SignageTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage.py` |
| SignageWayfinderNode | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage.py` |
| SignageWeatherData | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage_advanced.py` |
| SignageWeatherTrigger | ✗ | ✗ | ✗ | ✗ | ✗ | `models/signage_advanced.py` |
| SkillAssessmentQuestion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning.py` |
| SkillOpportunity | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| SocialSharingConfig | ✗ | ✗ | ✗ | ✗ | ✗ | `models/social_sharing.py` |
| StaffAccessLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/unified_compliance_audit.py` |
| StaffBio | ✗ | ✗ | ✗ | ✗ | ✗ | `models/community.py` |
| StaffCertification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| StaffCheckIn | ✗ | ✗ | ✗ | ✗ | ✗ | `models/threat_response.py` |
| StaffCommittee | ✗ | ✗ | ✗ | ✗ | ✗ | `models/professional_judgment.py` |
| StaffCommitteeMember | ✗ | ✗ | ✗ | ✗ | ✗ | `models/professional_judgment.py` |
| StaffExpertise | ✗ | ✗ | ✗ | ✗ | ✗ | `models/professional_judgment.py` |
| StaffFatigueRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/fair_scheduling.py` |
| StaffIncidentReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_safety.py` |
| StaffKnowledgeArticle | ✗ | ✗ | ✗ | ✗ | ✗ | `models/knowledge_base.py` |
| StaffMedicalTraining | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_alert.py` |
| StaffOnboarding | ✗ | ✗ | ✗ | ✗ | ✗ | `models/onboarding.py` |
| StaffPanicAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_safety.py` |
| StaffPicksItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_picks.py` |
| StaffPicksList | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_picks.py` |
| StaffPreferenceProfile | ✗ | ✗ | ✗ | ✗ | ✗ | `models/shift_swap.py` |
| StaffProject | ✗ | ✗ | ✗ | ✗ | ✗ | `models/professional_judgment.py` |
| StaffProtectionMeasure | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_safety.py` |
| StaffQA | ✗ | ✗ | ✗ | ✗ | ✗ | `models/knowledge_base.py` |
| StaffQAQuestion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| StaffSchedulingProfile | ✗ | ✗ | ✗ | ✗ | ✗ | `models/fair_scheduling.py` |
| StaffShift | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_schedule_fairness.py` |
| StaffStatusNotification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/system_status.py` |
| StaffSupportResource | ✗ | ✗ | ✗ | ✗ | ✗ | `models/staff_safety.py` |
| StaffTrainingResource | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| StateComplianceConfig | ✗ | ✗ | ✗ | ✗ | ✗ | `models/state_compliance.py` |
| StateConfidentialityException | ✗ | ✗ | ✗ | ✗ | ✗ | `models/state_compliance.py` |
| StateLibraryRequirement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/compliance_tracking.py` |
| StateReportTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/state_compliance.py` |
| StatisticalReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| StorytimeAnnualPlan | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| StorytimeAttendance | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| StorytimeBook | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| StorytimeCraft | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| StorytimeMonthlyPlan | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| StorytimeRhyme | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| StorytimeSeries | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| StorytimeSession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| StorytimeSong | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| StorytimeSubLeader | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| StorytimeTheme | ✗ | ✗ | ✗ | ✗ | ✗ | `models/storytime.py` |
| StrainJournalEntry | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| StrainReview | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| StrainReviewEditHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| StrainReviewResponse | ✗ | ✗ | ✗ | ✗ | ✗ | `models/review_response.py` |
| StrategicAttachment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicAuditLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicBudget | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicComment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicGoal | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicGoalTemplate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicInitiative | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicKPI | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicMetric | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicMetricHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicMilestone | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicNotification | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicPlan | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StrategicRisk | ✗ | ✗ | ✗ | ✗ | ✗ | `models/strategic.py` |
| StreamingBudget | ✗ | ✗ | ✗ | ✗ | ✗ | `models/streaming.py` |
| StreamingCatalogItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/streaming.py` |
| StreamingCheckout | ✗ | ✗ | ✗ | ✗ | ✗ | `models/streaming.py` |
| StreamingServiceConfig | ✗ | ✗ | ✗ | ✗ | ✗ | `models/streaming.py` |
| StreamingUsageStats | ✗ | ✗ | ✗ | ✗ | ✗ | `models/streaming.py` |
| StudySession | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| SubscriberInterest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/marketing.py` |
| SummerReadingHelperAssignment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/teen_volunteer.py` |
| SupportTicket | ✗ | ✗ | ✗ | ✗ | ✗ | `models/support_ticket.py` |
| SwapperReliabilityScore | ✗ | ✗ | ✗ | ✗ | ✗ | `models/shift_swap.py` |
| SystemAccessProvisioning | ✗ | ✗ | ✗ | ✗ | ✗ | `models/onboarding.py` |
| SystemHealthMetrics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/system_status.py` |
| SystemSecurityCheck | ✗ | ✗ | ✗ | ✗ | ✗ | `models/emergency_routing.py` |
| SystemSettings | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| SystemStatusLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/system_status.py` |
| TakeHomeReadingBundle | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| TaskBatchSuggestion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/task_batching.py` |
| TeacherTrainingModule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| TechAssistanceBooking | ✗ | ✗ | ✗ | ✗ | ✗ | `models/tech_booking.py` |
| TechAssistanceStaff | ✗ | ✗ | ✗ | ✗ | ✗ | `models/tech_booking.py` |
| TechFollowUpBooking | ✗ | ✗ | ✗ | ✗ | ✗ | `models/tech_booking.py` |
| TechResourceHandout | ✗ | ✗ | ✗ | ✗ | ✗ | `models/tech_booking.py` |
| TechSessionNote | ✗ | ✗ | ✗ | ✗ | ✗ | `models/tech_booking.py` |
| TechSkillImpact | ✗ | ✗ | ✗ | ✗ | ✗ | `models/tech_booking.py` |
| TechVolunteerTutor | ✗ | ✗ | ✗ | ✗ | ✗ | `models/tech_booking.py` |
| TeenAchievement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/teen_volunteer.py` |
| TeenAdvisoryBoardMember | ✗ | ✗ | ✗ | ✗ | ✗ | `models/teen_volunteer.py` |
| TeenVolunteerHourLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/teen_volunteer.py` |
| TeenVolunteerTask | ✗ | ✗ | ✗ | ✗ | ✗ | `models/teen_volunteer.py` |
| TemplateBudgetItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| TemplateMarketingMilestone | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| TemplateSupplyItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/program_planning.py` |
| TerpeneEducation | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| TerpeneProfile | ✗ | ✗ | ✗ | ✗ | ✗ | `models/cannabis_strain.py` |
| TextEmbedding | ✗ | ✗ | ✗ | ✗ | ✗ | `models/embeddings.py` |
| ThankYouMessage | ✗ | ✗ | ✗ | ✗ | ✗ | `models/partner_collaboration.py` |
| ThreatAlert | ✗ | ✗ | ✗ | ✗ | ✗ | `models/threat_response.py` |
| ThreatResponsePlan | ✗ | ✗ | ✗ | ✗ | ✗ | `models/threat_response.py` |
| TrackerAuthor | ✗ | ✗ | ✗ | ✗ | ✗ | `models/release_tracker.py` |
| TrackerBook | ✗ | ✗ | ✗ | ✗ | ✗ | `models/release_tracker.py` |
| TrainingAnnouncement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/notification.py` |
| TrainingAnnouncementDismissal | ✗ | ✗ | ✗ | ✗ | ✗ | `models/notification.py` |
| TrainingCompletion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/reading.py` |
| TrainingModuleAssignment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/onboarding.py` |
| TrainingRecord | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| TrainingType | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| TransitRequest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| TransitShipment | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| TransitShipmentItem | ✗ | ✗ | ✗ | ✗ | ✗ | `models/multi_branch.py` |
| TutorProfile | ✗ | ✗ | ✗ | ✗ | ✗ | `models/literacy_tutor.py` |
| UnifiedComplianceRequirement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/unified_compliance_audit.py` |
| UnreasonableDemandLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/patron_boundaries.py` |
| UsageStatisticsSettings | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| UserAchievement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/gamification.py` |
| UserAntidote | ✗ | ✗ | ✗ | ✗ | ✗ | `models/perfectionism_antidotes.py` |
| UserBadge | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| UserCheckpoint | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| UserFollow | ✗ | ✗ | ✗ | ✗ | ✗ | `models/release_tracker.py` |
| UserInterest | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| UserLearningReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| UserMilestone | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning_platform_enhanced.py` |
| UserPreferences | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning.py` |
| UserSkill | ✗ | ✗ | ✗ | ✗ | ✗ | `models/learning.py` |
| UserStats | ✗ | ✗ | ✗ | ✗ | ✗ | `models/gamification.py` |
| VPATCriterion | ✗ | ✗ | ✗ | ✗ | ✗ | `models/state_compliance.py` |
| VPATReport | ✗ | ✗ | ✗ | ✗ | ✗ | `models/state_compliance.py` |
| VariantCover | ✗ | ✗ | ✗ | ✗ | ✗ | `models/comic_cataloging.py` |
| VendorEDIProfile | ✗ | ✗ | ✗ | ✗ | ✗ | `models/edi.py` |
| VersionHistory | ✗ | ✗ | ✗ | ✗ | ✗ | `models/version_history.py` |
| VisitCount | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| VisitStatistics | ✗ | ✗ | ✗ | ✗ | ✗ | `models/usage_statistics.py` |
| VisitorManagement | ✗ | ✗ | ✗ | ✗ | ✗ | `models/security_integration.py` |
| Volunteer | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| VolunteerApplication | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| VolunteerCommunication | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| VolunteerHourLog | ✗ | ✗ | ✗ | ✗ | ✗ | `models/home_delivery.py` |
| VolunteerMilestone | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| VolunteerReference | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| VolunteerSchedule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/home_delivery.py` |
| VolunteerShift | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| VolunteerSkill | ✗ | ✗ | ✗ | ✗ | ✗ | `models/volunteer.py` |
| WeedingCandidate | ✗ | ✗ | ✗ | ✗ | ✗ | `models/weeding.py` |
| WeedingRule | ✗ | ✗ | ✗ | ✗ | ✗ | `models/weeding.py` |
| WelcomePacketAssembly | ✗ | ✗ | ✗ | ✗ | ✗ | `models/immigrant_services.py` |
| WelcomePacketDistribution | ✗ | ✗ | ✗ | ✗ | ✗ | `models/immigrant_services.py` |
| WorkflowExecution | ✗ | ✗ | ✗ | ✗ | ✗ | `models/workflows.py` |
| WorkflowStep | ✗ | ✗ | ✗ | ✗ | ✗ | `models/workflows.py` |
| WorkshopRegistration | ✗ | ✗ | ✗ | ✗ | ✗ | `models/makerspace.py` |

## Incomplete Coverage

Models missing one or more CRUD operations:

### ADACompliance
**Missing:** List, Get, Create, Update, Delete


### AIConfiguration
**Missing:** List, Get, Create, Update, Delete


### AITool
**Missing:** List, Get, Create, Update, Delete


### Achievement
**Missing:** Get, Create, Update, Delete

- List: `GET /learning/gamification/achievements`, `GET /reading/achievements`

### AgendaItem
**Missing:** List, Get, Create, Update, Delete


### AgentAnalytics
**Missing:** List, Get, Create, Update, Delete


### AgentConversation
**Missing:** List, Get, Create, Update, Delete


### AgentKnowledgeBase
**Missing:** List, Get, Create, Update, Delete


### AlertThreshold
**Missing:** List, Get, Create, Update, Delete


### AnalyticsReport
**Missing:** List, Get, Create, Update, Delete


### Announcement
**Missing:** Create, Update, Delete

- List: `GET /announcements`
- Get: `GET /announcements/{announcement_id}`

### AnnualReport
**Missing:** Create, Update, Delete

- List: `GET /annual-reports`
- Get: `GET /annual-reports/{report_id}`

### AppreciationRecord
**Missing:** List, Get, Create, Update, Delete


### ArticleBookmark
**Missing:** List, Get, Create, Update, Delete


### ArticleVersion
**Missing:** List, Get, Create, Update, Delete


### Assessment
**Missing:** Get, Update, Delete

- List: `GET /learning-platform/assessments`
- Create: `POST /learning-platform/assessments`

### AssessmentAttempt
**Missing:** List, Get, Create, Update, Delete


### AssessmentQuestion
**Missing:** List, Get, Create, Update, Delete


### AudienceDemographics
**Missing:** List, Get, Create, Update, Delete


### AuditLog
**Missing:** List, Get, Create, Update, Delete


### AuditReadinessChecklist
**Missing:** List, Get, Create, Update, Delete


### AuditScan
**Missing:** List, Get, Create, Update, Delete


### AuthorBalance
**Missing:** List, Get, Create, Update, Delete


### AuthorDashboard
**Missing:** List, Get, Create, Update, Delete


### AuthorEmbedding
**Missing:** List, Get, Create, Update, Delete


### AuthorMetrics
**Missing:** List, Get, Create, Update, Delete


### AuthorPayoutHistory
**Missing:** List, Get, Create, Update, Delete


### AuthorPayoutSettings
**Missing:** List, Get, Create, Update, Delete


### AuthorityLink
**Missing:** Get, Update, Delete

- List: `GET /linked-data/authority-links`
- Create: `POST /linked-data/authority-links`

### AutoGeneratedQuestion
**Missing:** List, Get, Create, Update, Delete


### AutoSaveEntry
**Missing:** List, Get, Create, Update, Delete


### AvailabilityPreference
**Missing:** List, Get, Create, Update, Delete


### BackgroundCheck
**Missing:** Get, Create, Update, Delete

- List: `GET /volunteers/{volunteer_id}/background-check`

### Badge
**Missing:** Get, Create, Update, Delete

- List: `GET /learning-platform/badges`

### BibframeContributor
**Missing:** List, Get, Create, Update, Delete


### BibframeInstance
**Missing:** List, Get, Create, Update, Delete


### BibframeItem
**Missing:** List, Get, Create, Update, Delete


### BibframeSubject
**Missing:** List, Get, Create, Update, Delete


### BibframeWork
**Missing:** List, Get, Create, Update, Delete


### BoardAuditLog
**Missing:** List, Get, Create, Update, Delete


### BoardDocument
**Missing:** List, Get, Create, Update, Delete


### BoardDocumentVersion
**Missing:** List, Get, Create, Update, Delete


### BoardMeeting
**Missing:** List, Get, Create, Update, Delete


### BoardMeetingBrief
**Missing:** List, Get, Create, Update, Delete


### BoardMember
**Missing:** List, Get, Create, Update, Delete


### BoardMinutes
**Missing:** List, Get, Create, Update, Delete


### BoardMotion
**Missing:** List, Get, Create, Update, Delete


### BoardReport
**Missing:** List, Get, Create, Update, Delete


### BoardReportSchedule
**Missing:** List, Get, Create, Update, Delete


### BoardReportTemplate
**Missing:** List, Get, Create, Update, Delete


### BoardResolution
**Missing:** List, Get, Create, Update, Delete


### BoardVote
**Missing:** List, Get, Create, Update, Delete


### BoardVoteCast
**Missing:** List, Get, Create, Update, Delete


### BookAnalytics
**Missing:** List, Get, Create, Update, Delete


### BookClub
**Missing:** Delete

- List: `GET /book-clubs/`
- Get: `GET /book-clubs/{club_id}`
- Create: `POST /book-clubs/`
- Update: `PATCH /book-clubs/{club_id}`

### BookClubKit
**Missing:** List, Get, Create, Update, Delete


### BookClubMeeting
**Missing:** List, Get, Create, Update, Delete


### BookClubMember
**Missing:** List, Get, Create, Update, Delete


### BookDrop
**Missing:** List, Get, Create, Update, Delete


### BoundaryEscalation
**Missing:** List, Get, Create, Update, Delete


### BoundaryPolicy
**Missing:** List, Get, Create, Update, Delete


### BoundaryTemplate
**Missing:** List, Get, Create, Update, Delete


### Branch
**Missing:** Get, Create, Update, Delete

- List: `GET /shelf-reading/reports/branches`

### BranchSettings
**Missing:** List, Get, Create, Update, Delete


### BrightSpot
**Missing:** Get, Update, Delete

- List: `GET /staff/bright-spots`
- Create: `POST /staff/bright-spots`

### BudgetItem
**Missing:** List, Get

- Create: `POST /program-planning/budget-items`
- Update: `PATCH /program-planning/budget-items/{item_id}`
- Delete: `DELETE /program-planning/budget-items/{item_id}`

### BulkCheckout
**Missing:** Update, Delete

- List: `GET /outreach/bulk-checkouts`, `GET /school-partnerships/schools/{school_id}/bulk-checkouts`, `GET /staff/outreach/export/bulk-checkouts`
- Get: `GET /outreach/bulk-checkouts/{checkout_id}`
- Create: `POST /outreach/bulk-checkouts`

### BulkCheckoutItem
**Missing:** List, Get, Create, Update, Delete


### BundleDistribution
**Missing:** List, Get, Create, Update, Delete


### CIPACompliance
**Missing:** List, Get, Create, Update, Delete


### CIPAComplianceReport
**Missing:** List, Get, Create, Update, Delete


### COPPACompliance
**Missing:** List, Get, Create, Update, Delete


### CalloutCoverageRequest
**Missing:** List, Get, Create, Update, Delete


### CaregiverCommunication
**Missing:** Get, Update, Delete

- List: `GET /storytime/caregiver-communications`
- Create: `POST /storytime/caregiver-communications`

### CaregiverContact
**Missing:** Get, Delete

- List: `GET /storytime/caregiver-contacts`
- Create: `POST /storytime/caregiver-contacts`
- Update: `PATCH /storytime/caregiver-contacts/{contact_id}`

### CatalogItem
**Missing:** List, Get, Create, Update, Delete


### Certificate
**Missing:** Get, Update, Delete

- List: `GET /learning/certificates`, `GET /learning/courses/{course_id}/certificate`
- Create: `POST /learning/courses/{course_id}/certificate`

### CheckInException
**Missing:** List, Get, Create, Update, Delete


### CheckInMeeting
**Missing:** List, Get, Delete

- Create: `POST /onboarding/{onboarding_id}/check-in-meetings`
- Update: `PATCH /onboarding/{onboarding_id}/check-in-meetings/{meeting_id}`

### CheckInResult
**Missing:** List, Get, Create, Update, Delete


### CheckInSession
**Missing:** List, Get, Create, Update, Delete


### CheckInStatistic
**Missing:** List, Get, Create, Update, Delete


### ChecklistItem
**Missing:** List, Get, Create, Delete

- Update: `PATCH /staff/checklist-items/{item_id}`

### ChecklistTemplate
**Missing:** List, Get, Create, Update, Delete


### Checkout
**Missing:** Get, Update, Delete

- List: `GET /circulation/checkouts`, `GET /circulation/checkout`, `GET /circulation/staff/checkout`, `GET /circulation/checkout`, `GET /outreach/institutional-cards/{card_id}/checkouts`, `GET /outreach/institutional-cards/{card_id}/checkout`, `GET /overdrive/checkouts`, `GET /overdrive/account/checkouts`
- Create: `POST /circulation/checkout`, `POST /circulation/checkout`, `POST /circulation/staff/checkout`, `POST /outreach/institutional-cards/{card_id}/checkout`, `POST /overdrive/checkouts`

### CirculationStatistics
**Missing:** List, Get, Create, Update, Delete


### ClaimsReturnedDispute
**Missing:** List, Get, Create, Update, Delete


### CoachingSession
**Missing:** Get, Delete

- List: `GET /perfectionism-antidotes/coaching-sessions`
- Create: `POST /perfectionism-antidotes/coaching-sessions`
- Update: `PUT /perfectionism-antidotes/coaching-sessions/{session_id}`

### CohortMember
**Missing:** List, Get, Create, Update, Delete


### CohortTraining
**Missing:** List, Get, Create, Update, Delete


### Collection
**Missing:** Delete

- List: `GET /indie/public/collections`, `GET /indie/public/collections`, `GET /indie/public/collections`, `GET /indie/public/collections`, `GET /collections`, `GET /usage-statistics/collection`
- Get: `GET /indie/public/collection/{slug}`, `GET /indie/public/collection/{slug}`, `GET /indie/public/collection/{slug}`, `GET /indie/public/collection/{slug}`, `GET /collections/{collection_id}`
- Create: `POST /collections`, `POST /usage-statistics/collection`
- Update: `PATCH /collections/{collection_id}`

### CollectionAlert
**Missing:** Create, Update, Delete

- List: `GET /staff/collection-alerts`
- Get: `GET /staff/collection-alerts/{alert_id}`

### CollectionStatistics
**Missing:** List, Get, Create, Update, Delete


### CollegeApplicationSupport
**Missing:** List, Get, Create, Update, Delete


### ComicContentAdvisory
**Missing:** List, Get, Create, Update, Delete


### ComicIssue
**Missing:** List, Get, Create, Update, Delete


### ComicIssueCreator
**Missing:** List, Get, Create, Update, Delete


### ComicPublisherImprint
**Missing:** List, Get, Create, Update, Delete


### ComicSeries
**Missing:** List, Get, Create, Update, Delete


### CommitteeMember
**Missing:** List, Get, Create, Update, Delete


### CommunityArchiveSubmission
**Missing:** List, Get, Create, Update, Delete


### CommunityLiaisonContact
**Missing:** Delete

- List: `GET /immigrant-services/community-liaison-contacts`
- Get: `GET /immigrant-services/community-liaison-contacts/{contact_id}`
- Create: `POST /immigrant-services/community-liaison-contacts`
- Update: `PATCH /immigrant-services/community-liaison-contacts/{contact_id}`

### ComplianceAlert
**Missing:** List, Get, Create, Update, Delete


### ComplianceChecklistItem
**Missing:** List, Get, Create, Update, Delete


### ComplianceDashboardMetric
**Missing:** List, Get, Create, Update, Delete


### ComplianceDeadlineAlert
**Missing:** List, Get, Create, Update, Delete


### ComplianceDocumentLink
**Missing:** List, Get, Create, Update, Delete


### ComplianceIncident
**Missing:** List, Get, Create, Update, Delete


### ComplianceReport
**Missing:** List, Get, Create, Update, Delete


### ComplianceViolation
**Missing:** List, Get, Create, Update, Delete


### Computer
**Missing:** Create, Update, Delete

- List: `GET /computers`
- Get: `GET /computers/{computer_id}`

### ComputerReservation
**Missing:** List, Get, Create, Update, Delete


### ComputerSession
**Missing:** List, Get, Create, Update, Delete


### ComputerUsageStatistics
**Missing:** List, Get, Create, Update, Delete


### ComputerUsageStats
**Missing:** List, Get, Create, Update, Delete


### ComputerWaitlist
**Missing:** List, Get, Create, Update, Delete


### ConditionChange
**Missing:** List, Get, Create, Update, Delete


### ConsentRecord
**Missing:** Get, Create, Update, Delete

- List: `GET /privacy/consent-records`

### Consortium
**Missing:** Delete

- List: `GET /consortiums`
- Get: `GET /consortiums/{consortium_id}`
- Create: `POST /consortiums`
- Update: `PATCH /consortiums/{consortium_id}`

### ConsortiumMember
**Missing:** List, Get, Create, Update, Delete


### ConsortiumTransaction
**Missing:** List, Get, Create, Update, Delete


### ConsultationAttendee
**Missing:** List, Get, Create, Update, Delete


### ConsumableItem
**Missing:** List, Get, Create, Update, Delete


### ConsumptionLog
**Missing:** Get, Update, Delete

- List: `GET /cannabis/consumption-log`
- Create: `POST /cannabis/consumption-log`

### ContentFlag
**Missing:** Create, Update, Delete

- List: `GET /admin/content-flags/`
- Get: `GET /admin/content-flags/{flag_id}`

### ContentPerformance
**Missing:** List, Get, Create, Update, Delete


### ConversationCircle
**Missing:** Delete

- List: `GET /immigrant-services/conversation-circles`
- Get: `GET /immigrant-services/conversation-circles/{circle_id}`
- Create: `POST /immigrant-services/conversation-circles`
- Update: `PATCH /immigrant-services/conversation-circles/{circle_id}`

### CookieOfTheWeek
**Missing:** List, Get, Create, Update, Delete


### CourseAnalytics
**Missing:** List, Get, Create, Update, Delete


### CourseEnrollment
**Missing:** List, Get, Create, Update, Delete


### CourseRecommendation
**Missing:** List, Get, Create, Update, Delete


### CraftSupplyInventory
**Missing:** List, Get, Create, Update, Delete


### CrossFormatDiscovery
**Missing:** List, Get, Create, Update, Delete


### CulturalProgram
**Missing:** Delete

- List: `GET /immigrant-services/cultural-programs`
- Get: `GET /immigrant-services/cultural-programs/{program_id}`
- Create: `POST /immigrant-services/cultural-programs`
- Update: `PATCH /immigrant-services/cultural-programs/{program_id}`

### CulturalProgramRegistration
**Missing:** List, Get, Create, Update, Delete


### DNAMatch
**Missing:** List, Get, Create, Update, Delete


### DNAProfile
**Missing:** List, Get, Create, Update, Delete


### DailyWin
**Missing:** Get, Update, Delete

- List: `GET /staff/daily-wins`
- Create: `POST /staff/daily-wins`

### DamagedItem
**Missing:** Get, Update, Delete

- List: `GET /damaged-items`
- Create: `POST /emergency-operations/recovery-projects/{project_id}/damaged-items`

### DataCorrectionLog
**Missing:** List, Get, Create, Update, Delete


### DataSharingLog
**Missing:** List, Get, Create, Update, Delete


### DatabaseAccessLog
**Missing:** List, Get, Create, Update, Delete


### DatabaseRenewalNotification
**Missing:** List, Get, Create, Update, Delete


### DatabaseSubscription
**Missing:** List, Get, Create, Update, Delete


### DatabaseUsageStats
**Missing:** List, Get, Create, Update, Delete


### DatabaseVendor
**Missing:** List, Get, Create, Update, Delete


### DecisionTree
**Missing:** Delete

- List: `GET /staff-knowledge/decision-trees`
- Get: `GET /staff-knowledge/decision-trees/{tree_id}`
- Create: `POST /staff-knowledge/decision-trees`
- Update: `PUT /staff-knowledge/decision-trees/{tree_id}`

### DeclineReasonTemplate
**Missing:** List, Get, Create, Update, Delete


### DefaultPatronStreamingLimit
**Missing:** List, Get, Create, Update, Delete


### DeletedEmail
**Missing:** List, Get, Create, Update, Delete


### Delivery
**Missing:** Delete

- List: `GET /home-delivery/staff/deliveries`, `GET /home-delivery/reports/deliveries`, `GET /home-delivery/reports/analytics/deliveries`
- Get: `GET /home-delivery/staff/deliveries/{delivery_id}`
- Create: `POST /home-delivery/staff/deliveries`
- Update: `PATCH /home-delivery/staff/deliveries/{delivery_id}`

### DeliveryFeedback
**Missing:** List, Get, Create, Update, Delete


### DeliveryItem
**Missing:** List, Get, Create, Update, Delete


### DeliveryRequest
**Missing:** Update, Delete

- List: `GET /delivery-requests`
- Get: `GET /delivery-requests/{request_id}`
- Create: `POST /delivery-requests`

### DeliveryRoute
**Missing:** List, Get, Create, Update, Delete


### DeliveryVolunteer
**Missing:** List, Get, Create, Update, Delete


### DepositApplication
**Missing:** List, Get, Create, Update, Delete


### DiscussionGuide
**Missing:** List, Get, Create, Update, Delete


### DoNotDisturbHours
**Missing:** List, Get, Create, Update, Delete


### DocumentAuditLog
**Missing:** List, Get, Create, Update, Delete


### DocumentReview
**Missing:** List, Get, Create, Update, Delete


### DocumentReviewCycle
**Missing:** List, Get, Create, Update, Delete


### DocumentVersion
**Missing:** List, Get, Create, Update, Delete


### EDIInvoice
**Missing:** List, Get, Create, Update, Delete


### EDIOrderResponse
**Missing:** List, Get, Create, Update, Delete


### EDIShipmentNotice
**Missing:** List, Get, Create, Update, Delete


### EDITransaction
**Missing:** List, Get, Create, Update, Delete


### EODSecurityCheck
**Missing:** List, Get, Create, Update, Delete


### EODSession
**Missing:** List, Get, Create, Update, Delete


### EODStatistics
**Missing:** List, Get, Create, Update, Delete


### EODTask
**Missing:** List, Get, Create, Update, Delete


### EODTemplate
**Missing:** List, Get, Create, Update, Delete


### ESLClass
**Missing:** List, Get, Create, Update, Delete


### ESLEnrollment
**Missing:** List, Get, Create, Update, Delete


### EbookSubmissionReview
**Missing:** List, Get, Create, Update, Delete


### EmailUnsubscribeToken
**Missing:** List, Get, Create, Update, Delete


### EmbeddingMetadata
**Missing:** List, Get, Create, Update, Delete


### EmergencyContact
**Missing:** Get, Update, Delete

- List: `GET /api/v1/emergency/emergency-contacts`
- Create: `POST /api/v1/emergency/emergency-contacts`

### EngagementEvent
**Missing:** List, Get, Create, Update, Delete


### Enrollment
**Missing:** Get, Create, Update, Delete

- List: `GET /learning/external-resources/user/enrollments`

### Equipment
**Missing:** Delete

- List: `GET /equipment`, `GET /staff/rooms/equipment`
- Get: `GET /equipment/{equipment_id}`, `GET /staff/rooms/equipment/{equipment_id:int}`
- Create: `POST /equipment`, `POST /staff/rooms/equipment`
- Update: `PATCH /equipment/{equipment_id}`, `PUT /staff/rooms/equipment/{equipment_id:int}`

### ErnieSighting
**Missing:** List, Get, Create, Update, Delete


### EvacuationRoute
**Missing:** Get, Create, Update, Delete

- List: `GET /threat-response/branches/{branch_id}/evacuation-routes`

### EventRegistration
**Missing:** List, Get, Create, Update, Delete


### EventReview
**Missing:** List, Get, Create, Update, Delete


### EventReviewResponse
**Missing:** List, Get, Create, Update, Delete


### ExpertiseRecognition
**Missing:** List, Get, Create, Update, Delete


### ExportJob
**Missing:** List, Get, Create, Update, Delete


### ExternalRecordReference
**Missing:** List, Get, Create, Update, Delete


### ExternalResourceEnrollment
**Missing:** List, Get, Create, Update, Delete


### FAQAnalytics
**Missing:** List, Get, Create, Update, Delete


### FAQChatbotConversation
**Missing:** List, Get, Create, Update, Delete


### FAQPattern
**Missing:** List, Get, Create, Update, Delete


### FailedNotificationRecord
**Missing:** List, Get, Create, Update, Delete


### FamilyChallenggeRegistration
**Missing:** List, Get, Create, Update, Delete


### FamilyReadingChallenge
**Missing:** List, Get, Create, Update, Delete


### FamilyRelationship
**Missing:** List, Get, Create, Update, Delete


### Favorite
**Missing:** Update

- List: `GET /favorites`
- Get: `GET /favorites/{catalog_item_id}`
- Create: `POST /favorites`
- Delete: `DELETE /favorites/{catalog_item_id}`

### FilterBypassRequest
**Missing:** List, Get, Create, Update, Delete


### Fine
**Missing:** Get, Update, Delete

- List: `GET /circulation/fines`, `GET /reports/circulation/fines`, `GET /reports/analytics/fines`, `GET /staff/fines`
- Create: `POST /staff/fines`

### FinePaymentHistory
**Missing:** List, Get, Create, Update, Delete


### FirstAidKitLocation
**Missing:** Get, Create, Update, Delete

- List: `GET /staff/first-aid-kit-locations`

### FlagAnalysisResult
**Missing:** List, Get, Create, Update, Delete


### FocusTimeApproval
**Missing:** List, Get, Create, Update, Delete


### FocusTimeBlock
**Missing:** List, Get, Create, Update, Delete


### FocusTimeOverride
**Missing:** List, Get, Create, Update, Delete


### FocusTimeSettings
**Missing:** List, Get, Create, Update, Delete


### FocusTimeTracking
**Missing:** List, Get, Create, Update, Delete


### FormatSuggestion
**Missing:** List, Get, Create, Update, Delete


### FoundItem
**Missing:** Delete

- List: `GET /found-items`
- Get: `GET /found-items/{found_item_id}`
- Create: `POST /found-items`
- Update: `PUT /found-items/{found_item_id}`

### FoundItemMatch
**Missing:** List, Get, Create, Update, Delete


### Fund
**Missing:** Delete

- List: `GET /acquisition/funds`
- Get: `GET /acquisition/funds/{fund_id}`
- Create: `POST /acquisition/funds`
- Update: `PATCH /acquisition/funds/{fund_id}`

### GenealogyDocument
**Missing:** List, Get, Create, Update, Delete


### GenealogyInquiry
**Missing:** List, Get, Create, Update, Delete


### GenealogyPerson
**Missing:** List, Get, Create, Update, Delete


### GenealogyResearchProject
**Missing:** List, Get, Create, Update, Delete


### GenealogyTrainingCourse
**Missing:** List, Get, Create, Update, Delete


### GeneralVolunteerHourLog
**Missing:** List, Get, Create, Update, Delete


### GeneratedContent
**Missing:** List, Get, Create, Update, Delete


### GenreAnalysis
**Missing:** List, Get, Create, Update, Delete


### GroupHold
**Missing:** List, Get, Create, Update, Delete


### GuestPass
**Missing:** List, Update, Delete

- Get: `GET /computers/guest-passes/{pass_code}`
- Create: `POST /computers/guest-passes`

### Hold
**Missing:** Update

- List: `GET /circulation/holds`, `GET /overdrive/holds`, `GET /overdrive/account/holds`, `GET /reports/circulation/holds`
- Get: `GET /overdrive/holds/{hold_id}`
- Create: `POST /circulation/holds`, `POST /overdrive/holds`
- Delete: `DELETE /overdrive/holds/{hold_id}`

### HomeDeliveryApplication
**Missing:** List, Get, Create, Update, Delete


### HomeDeliveryEnrollment
**Missing:** List, Get, Create, Update, Delete


### HomeDeliveryItemRequest
**Missing:** List, Get, Create, Update, Delete


### HouseholdLink
**Missing:** List, Get, Create, Update, Delete


### ImmutableAuditEntry
**Missing:** List, Get, Create, Update, Delete


### ImpactStory
**Missing:** Delete

- List: `GET /immigrant-services/impact-stories`
- Get: `GET /immigrant-services/impact-stories/{story_id}`
- Create: `POST /immigrant-services/impact-stories`
- Update: `PATCH /immigrant-services/impact-stories/{story_id}`

### IncidentFollowUp
**Missing:** List, Get, Create, Update, Delete


### IndieAuthor
**Missing:** List, Get, Create, Update, Delete


### IndieAuthorFollow
**Missing:** List, Get, Create, Update, Delete


### IndieBorrowHistory
**Missing:** List, Get, Create, Update, Delete


### IndieEbook
**Missing:** List, Get, Create, Update, Delete


### IndieEbookBorrow
**Missing:** List, Get, Create, Update, Delete


### IndieEbookReviewResponse
**Missing:** List, Get, Create, Update, Delete


### IndieEbookVersion
**Missing:** List, Get, Create, Update, Delete


### IndieEbookWaitlist
**Missing:** List, Get, Create, Update, Delete


### IndieReadingList
**Missing:** List, Get, Create, Update, Delete


### IndieReadingListItem
**Missing:** List, Get, Create, Update, Delete


### InstitutionalCard
**Missing:** Delete

- List: `GET /outreach/institutional-cards`, `GET /staff/outreach/export/institutional-cards`
- Get: `GET /outreach/institutional-cards/{card_id}`
- Create: `POST /outreach/institutional-cards`
- Update: `PATCH /outreach/institutional-cards/{card_id}`

### InstitutionalCheckout
**Missing:** List, Get, Create, Update, Delete


### InsurancePolicy
**Missing:** List, Get, Create, Update, Delete


### InterestCategory
**Missing:** List, Get, Create, Update, Delete


### InternetPolicyAcceptance
**Missing:** List, Get, Create, Update, Delete


### IntroductionAnnouncement
**Missing:** Get, Delete

- List: `GET /onboarding/{onboarding_id}/introduction-announcements`
- Create: `POST /onboarding/{onboarding_id}/introduction-announcements`
- Update: `PATCH /onboarding/{onboarding_id}/introduction-announcements/{announcement_id}`

### InventoryAudit
**Missing:** List, Get, Create, Update, Delete


### ItemCopy
**Missing:** List, Create, Update, Delete

- Get: `GET /lifecycle/item-copy/{copy_id}`

### ItemLifecycleEvent
**Missing:** List, Get, Create, Update, Delete


### JourneyAlert
**Missing:** List, Get, Create, Update, Delete


### JoyJarEntry
**Missing:** List, Get, Create, Update, Delete


### KitCheckout
**Missing:** List, Get, Create, Update, Delete


### KnowledgeContentFlag
**Missing:** List, Get, Create, Update, Delete


### KnowledgeEntry
**Missing:** List, Get, Create, Update, Delete


### LawEnforcementRequest
**Missing:** List, Get, Create, Update, Delete


### Leaderboard
**Missing:** Create, Update, Delete

- List: `GET /reading/leaderboard`, `GET /reading/leaderboards/`, `GET /reading-minutes/leaderboard`, `GET /reading-programs/programs/{program_id}/leaderboard`, `GET /shelf-reading/leaderboard`
- Get: `GET /reading/leaderboards/{leaderboard_id}`

### LearnedPreference
**Missing:** List, Get, Create, Update, Delete


### LearningObjective
**Missing:** List, Get, Create, Update, Delete


### LearningPathRecommendation
**Missing:** List, Get, Create, Update, Delete


### LearningStreak
**Missing:** List, Get, Create, Update, Delete


### LegalClinicRegistration
**Missing:** List, Get, Create, Update, Delete


### LegalComplianceRequirement
**Missing:** List, Get, Create, Update, Delete


### LegalDocument
**Missing:** List, Get, Create, Update, Delete


### LessonProgress
**Missing:** List, Get, Create, Update, Delete


### LessonResource
**Missing:** Get, Update, Delete

- List: `GET /link-health/check/lesson-resources`
- Create: `POST /link-health/check/lesson-resources`

### LiabilityIncident
**Missing:** List, Get, Create, Update, Delete


### LibrarianConsultationSlot
**Missing:** List, Get, Create, Update, Delete


### LibraryAgent
**Missing:** Delete

- List: `GET /library-agents/`
- Get: `GET /library-agents/{agent_id}`
- Create: `POST /library-agents/`
- Update: `PUT /library-agents/{agent_id}`

### LibraryCardApplication
**Missing:** List, Get, Create, Update, Delete


### LibrarySystem
**Missing:** List, Get, Create, Update, Delete


### ListItem
**Missing:** List, Get, Create, Update, Delete


### LiteracyCohort
**Missing:** List, Get, Create, Update, Delete


### LiteracyGoal
**Missing:** List, Get, Create, Update, Delete


### LiteracyImpactMetrics
**Missing:** List, Get, Create, Update, Delete


### LiteracyLearner
**Missing:** List, Get, Create, Update, Delete


### LiteracyLearnerCohort
**Missing:** List, Get, Create, Update, Delete


### LiteracyOutcome
**Missing:** List, Get, Create, Update, Delete


### LiteracySessionLog
**Missing:** List, Get, Create, Update, Delete


### LiteracySessionNotes
**Missing:** List, Get, Create, Update, Delete


### LiteracySessionSchedule
**Missing:** List, Get, Create, Update, Delete


### LiteracyTutorAvailability
**Missing:** List, Get, Create, Update, Delete


### LiteracyTutorMatch
**Missing:** List, Get, Create, Update, Delete


### LiteracyTutorQualification
**Missing:** List, Get, Create, Update, Delete


### LiteracyTutorTrainingRecord
**Missing:** List, Get, Create, Update, Delete


### LostItemRecord
**Missing:** List, Get, Create, Update, Delete


### MakerspaceCertification
**Missing:** List, Get, Create, Update, Delete


### MakerspaceCertificationType
**Missing:** List, Get, Create, Update, Delete


### MakerspaceJob
**Missing:** List, Get, Create, Update, Delete


### MakerspacePayment
**Missing:** List, Get, Create, Update, Delete


### MakerspaceReservation
**Missing:** List, Get, Create, Update, Delete


### MakerspaceResource
**Missing:** List, Get, Create, Update, Delete


### MakerspaceWaitlist
**Missing:** List, Get, Create, Update, Delete


### MakerspaceWorkshop
**Missing:** List, Get, Create, Update, Delete


### MangaCatalogingTemplate
**Missing:** List, Get, Create, Update, Delete


### MangaMagazine
**Missing:** List, Get, Create, Update, Delete


### MangaMetadata
**Missing:** List, Get, Create, Update, Delete


### MangaSerialization
**Missing:** List, Get, Create, Update, Delete


### MangaVolumeRecord
**Missing:** List, Get, Create, Update, Delete


### MedicalEmergencyAlert
**Missing:** List, Get, Create, Update, Delete


### MeetingActionItem
**Missing:** List, Get, Create, Update, Delete


### MeetingAttendance
**Missing:** List, Get, Create, Update, Delete


### MendingQueue
**Missing:** Get, Create, Update, Delete

- List: `GET /mending-queue`

### MentorshipPairing
**Missing:** List, Get, Delete

- Create: `POST /teen-volunteer/mentorship-pairings`
- Update: `PUT /teen-volunteer/mentorship-pairings/{pairing_id}`

### Milestone
**Missing:** Create, Update, Delete

- List: `GET /learning-platform/milestones`
- Get: `GET /learning-platform/milestones/{milestone_id}`

### ModerationAlert
**Missing:** List, Get, Create, Update, Delete


### MultilingualResource
**Missing:** Delete

- List: `GET /immigrant-services/multilingual-resources`
- Get: `GET /immigrant-services/multilingual-resources/{resource_id}`
- Create: `POST /immigrant-services/multilingual-resources`
- Update: `PATCH /immigrant-services/multilingual-resources/{resource_id}`

### NewArrivalAlert
**Missing:** List, Get, Create, Update, Delete


### NewsletterSubscription
**Missing:** List, Get, Create, Update, Delete


### NoteAudit
**Missing:** List, Get, Create, Update, Delete


### NoteTemplate
**Missing:** List, Get, Create, Update, Delete


### Notification
**Missing:** Get, Create, Update, Delete

- List: `GET /databases/subscriptions/{subscription_id}/notifications`, `GET /shift-swap/notifications`, `GET /staff/panic-alerts/{alert_id}/notifications`, `GET /state-compliance/states/{state_code}/notification`, `GET /notifications`

### NotificationPreferences
**Missing:** List, Get, Create, Update, Delete


### OfflineModeSession
**Missing:** List, Get, Create, Update, Delete


### OnboardingAnalyticsEvent
**Missing:** List, Get, Create, Update, Delete


### OnboardingChecklist
**Missing:** List, Get, Delete

- Create: `POST /staff-knowledge/onboarding-checklists`
- Update: `PUT /staff-knowledge/onboarding-checklists/{checklist_id}`

### OnboardingFeedback
**Missing:** List, Get, Create, Update, Delete


### OperationsAuditLog
**Missing:** List, Get, Create, Update, Delete


### OrganizationFeatures
**Missing:** Get, Create, Update, Delete

- List: `GET /organization-features`

### OutOfScopeRequest
**Missing:** List, Get, Update, Delete

- Create: `POST /staff/out-of-scope-requests`

### OutreachDeposit
**Missing:** List, Get, Create, Update, Delete


### OutreachNotificationLog
**Missing:** List, Get, Create, Update, Delete


### OutreachNotificationTemplate
**Missing:** List, Get, Create, Update, Delete


### OutreachPartner
**Missing:** List, Get, Create, Update, Delete


### OutreachPartnerContact
**Missing:** List, Get, Create, Update, Delete


### OutreachStatistics
**Missing:** List, Get, Create, Update, Delete


### OutreachVisit
**Missing:** List, Get, Create, Update, Delete


### OverDriveAvailabilityCache
**Missing:** List, Get, Create, Update, Delete


### OverDriveCatalogLink
**Missing:** List, Get, Create, Update, Delete


### OverDriveCheckout
**Missing:** List, Get, Create, Update, Delete


### OverDriveCirculationStat
**Missing:** List, Get, Create, Update, Delete


### OverDriveHold
**Missing:** List, Get, Create, Update, Delete


### OverDrivePatronToken
**Missing:** List, Get, Create, Update, Delete


### PCICompliance
**Missing:** List, Get, Create, Update, Delete


### PTOBalance
**Missing:** List, Get, Create, Update, Delete


### PTOReminder
**Missing:** List, Get, Create, Update, Delete


### PTORequest
**Missing:** List, Get, Create, Update, Delete


### PTOVacationCelebration
**Missing:** List, Get, Create, Update, Delete


### PanicAlert
**Missing:** Delete

- List: `GET /staff/panic-alerts`
- Get: `GET /staff/panic-alerts/{alert_id}`
- Create: `POST /staff/panic-alerts`
- Update: `PATCH /staff/panic-alerts/{alert_id}`

### PaperBackupProcedure
**Missing:** List, Get, Create, Update, Delete


### PartnerOrganization
**Missing:** Delete

- List: `GET /immigrant-services/partner-organizations`
- Get: `GET /immigrant-services/partner-organizations/{org_id}`
- Create: `POST /immigrant-services/partner-organizations`
- Update: `PATCH /immigrant-services/partner-organizations/{org_id}`

### PasswordHistory
**Missing:** List, Get, Create, Update, Delete


### PathCourse
**Missing:** List, Get, Create, Update, Delete


### PathEnrollment
**Missing:** List, Get, Create, Update, Delete


### PatronBoundary
**Missing:** Get, Update, Delete

- List: `GET /staff/patron-boundaries`
- Create: `POST /staff/patron-boundaries`

### PatronChatbotContext
**Missing:** List, Get, Create, Update, Delete


### PatronGroupMember
**Missing:** List, Get, Create, Update, Delete


### PatronMergeAudit
**Missing:** List, Get, Create, Update, Delete


### PatronMessage
**Missing:** List, Get, Create, Update, Delete


### PatronNote
**Missing:** List, Get, Create, Update, Delete


### PatronNotification
**Missing:** List, Get, Update, Delete

- Create: `POST /law-enforcement/requests/{request_id}/patron-notification`

### PatronOnboardingProgress
**Missing:** List, Get, Create, Update, Delete


### PatronPreference
**Missing:** List, Get, Create, Update, Delete


### PatronPurchaseRequest
**Missing:** List, Get, Create, Update, Delete


### PatronReadingHistory
**Missing:** List, Get, Create, Update, Delete


### PatronStatistics
**Missing:** List, Get, Create, Update, Delete


### PatronStreamingLimit
**Missing:** List, Get, Create, Update, Delete


### PatronTag
**Missing:** List, Get, Create, Update, Delete


### PatronThankYou
**Missing:** List, Get, Update, Delete

- Create: `POST /staff/patron-thank-yous`

### PaymentPlan
**Missing:** Get, Update, Delete

- List: `GET /staff/patrons/{patron_id}/payment-plan`
- Create: `POST /staff/patrons/{patron_id}/payment-plan`

### PayrollExportBatch
**Missing:** List, Get, Create, Update, Delete


### PeerComparisonData
**Missing:** List, Get, Create, Update, Delete


### PeerComparisonLibrary
**Missing:** List, Get, Create, Update, Delete


### Permission
**Missing:** Create, Update

- List: `GET /permissions`
- Get: `GET /permissions/{permission_id}`, `GET /roles/{role_id}/permissions/{permission_id}`
- Delete: `DELETE /roles/{role_id}/permissions/{permission_id}`

### PersonDocumentLink
**Missing:** List, Get, Create, Update, Delete


### PlatformMetric
**Missing:** List, Get, Create, Update, Delete


### Policy
**Missing:** Get, Update, Delete

- List: `GET /onboarding/policies`
- Create: `POST /onboarding/policies`

### PolicyAcknowledgment
**Missing:** List, Get, Create, Update, Delete


### PolicyChangeLog
**Missing:** List, Get, Create, Update, Delete


### PolicyEnforcementTracking
**Missing:** List, Get, Create, Update, Delete


### PolicyFeedback
**Missing:** List, Get, Create, Update, Delete


### PolicyOverride
**Missing:** List, Get, Create, Update, Delete


### PolicyReview
**Missing:** List, Get, Create, Update, Delete


### PopularBookClubPick
**Missing:** List, Get, Create, Update, Delete


### PositivityEntry
**Missing:** List, Get, Create, Update, Delete


### PreArrivalChecklistItem
**Missing:** List, Get, Create, Update, Delete


### PrintJob
**Missing:** List, Get, Create, Update, Delete


### PrintNotice
**Missing:** List, Get, Create, Update, Delete


### PrintNoticeBatch
**Missing:** List, Get, Create, Update, Delete


### PrintNoticeCostConfig
**Missing:** List, Get, Create, Update, Delete


### PrintNoticeHistory
**Missing:** List, Get, Create, Update, Delete


### PrintQuota
**Missing:** List, Get, Create, Update, Delete


### PrintRefund
**Missing:** List, Get, Create, Update, Delete


### PrintReleaseStation
**Missing:** List, Get, Create, Update, Delete


### Printer
**Missing:** Get, Update, Delete

- List: `GET /print/printers`
- Create: `POST /print/printers`

### PrinterAlert
**Missing:** List, Get, Create, Update, Delete


### PrivacyAlert
**Missing:** Get, Create, Update, Delete

- List: `GET /admin/monitoring/privacy-alerts`

### ProfessionalDevelopmentActivity
**Missing:** List, Get, Create, Update, Delete


### ProfessionalDevelopmentPlan
**Missing:** List, Get, Create, Update, Delete


### ProgramStatistics
**Missing:** List, Get, Create, Update, Delete


### ProgressCheckpoint
**Missing:** List, Get, Create, Update, Delete


### ProjectCollaborator
**Missing:** List, Get, Create, Update, Delete


### ProxyConfiguration
**Missing:** List, Get, Create, Update, Delete


### Publisher
**Missing:** Delete

- List: `GET /publishers`
- Get: `GET /publishers/{publisher_id}`
- Create: `POST /publishers`
- Update: `PATCH /publishers/{publisher_id}`

### PublisherSeries
**Missing:** List, Get, Create, Update, Delete


### PurchaseOrder
**Missing:** List, Get, Create, Update, Delete


### PurchaseOrderItem
**Missing:** List, Get, Create, Update, Delete


### QuizAttempt
**Missing:** List, Get, Create, Update, Delete


### RFIDReader
**Missing:** List, Get, Create, Update, Delete


### RFIDScan
**Missing:** List, Get, Create, Update, Delete


### RFIDSession
**Missing:** List, Get, Create, Update, Delete


### RFIDTag
**Missing:** List, Get, Create, Update, Delete


### RallyPoint
**Missing:** Get, Create, Update, Delete

- List: `GET /threat-response/branches/{branch_id}/rally-points`

### ReadingAchievement
**Missing:** List, Get, Create, Update, Delete


### ReadingAmbassadorCertification
**Missing:** List, Get, Create, Update, Delete


### ReadingExport
**Missing:** List, Get, Create, Update, Delete


### ReadingList
**Missing:** List, Get, Create, Update, Delete


### ReadingLog
**Missing:** List, Get, Create, Update, Delete


### ReadingLogEntry
**Missing:** List, Get, Create, Update, Delete


### ReadingOrderEvent
**Missing:** Get, Update, Delete

- List: `GET /comic-cataloging/reading-order-events`
- Create: `POST /comic-cataloging/reading-order-events`

### ReadingOrderEventIssue
**Missing:** List, Get, Create, Update, Delete


### ReadingPreferenceProfile
**Missing:** List, Get, Create, Update, Delete


### ReadingPrize
**Missing:** List, Get, Create, Update, Delete


### ReadingProgram
**Missing:** Get, Create, Update, Delete

- List: `GET /reading-programs`

### ReadingRegistration
**Missing:** List, Get, Create, Update, Delete


### ReadingStats
**Missing:** List, Get, Create, Update, Delete


### RecognitionAward
**Missing:** List, Get, Create, Update, Delete


### RecommendationEngine
**Missing:** List, Get, Create, Update, Delete


### RecordLink
**Missing:** Get, Create, Delete

- List: `GET /genealogy/research/projects/{project_id}/record-links`
- Update: `PUT /genealogy/research/projects/{project_id}/record-links/{link_id}`

### ReferenceLetter
**Missing:** Get, Update, Delete

- List: `GET /volunteers/{volunteer_id}/reference-letters`
- Create: `POST /volunteers/{volunteer_id}/reference-letter`

### ReferenceQuestion
**Missing:** List, Get, Create, Update, Delete


### ReferenceStatistics
**Missing:** List, Get, Create, Update, Delete


### RefreshToken
**Missing:** List, Get, Create, Update, Delete


### Region
**Missing:** Delete

- List: `GET /branches/regions`, `GET /branches/systems/{system_id}/regions`
- Get: `GET /branches/regions/{region_id}`
- Create: `POST /branches/regions`
- Update: `PATCH /branches/regions/{region_id}`

### RegulatoryChange
**Missing:** Get, Update, Delete

- List: `GET /legal/reporting/regulatory-changes`
- Create: `POST /legal/reporting/regulatory-changes`

### RepeatAttendee
**Missing:** Get, Create, Update, Delete

- List: `GET /storytime/repeat-attendees`

### ResearchGuidanceSuggestion
**Missing:** List, Get, Create, Update, Delete


### ResearchNote
**Missing:** List, Get, Create, Update, Delete


### RetentionPolicyRule
**Missing:** List, Get, Create, Update, Delete


### RolePermission
**Missing:** List, Get, Create, Update, Delete


### RoleRequiredSkill
**Missing:** List, Get, Create, Update, Delete


### RoleSettings
**Missing:** List, Get, Create, Update, Delete


### RoomEquipment
**Missing:** List, Get, Create, Update, Delete


### RoomOccupancySensor
**Missing:** List, Get, Create, Update, Delete


### RoomQueue
**Missing:** List, Get, Create, Update, Delete


### RoomReservation
**Missing:** List, Get, Create, Update, Delete


### RoomUsageStats
**Missing:** List, Get, Create, Update, Delete


### RoomWaitlist
**Missing:** List, Get, Create, Update, Delete


### RoyaltyTransaction
**Missing:** List, Get, Create, Update, Delete


### RubricAssessment
**Missing:** List, Get, Create, Update, Delete


### RubricCriterion
**Missing:** List, Get, Create, Update, Delete


### SIP2Device
**Missing:** List, Get, Create, Update, Delete


### SIP2Terminal
**Missing:** List, Get, Create, Update, Delete


### SIP2Transaction
**Missing:** List, Get, Create, Update, Delete


### SMSCostRecord
**Missing:** List, Get, Create, Update, Delete


### SMSOptOut
**Missing:** List, Get, Create, Update, Delete


### SMSQueue
**Missing:** List, Get, Create, Update, Delete


### SMSTemplate
**Missing:** List, Get, Create, Update, Delete


### SafetyInspection
**Missing:** List, Get, Create, Update, Delete


### ScanToEmail
**Missing:** List, Get, Create, Update, Delete


### ScheduleBalanceMetrics
**Missing:** List, Get, Create, Update, Delete


### ScheduleExplanation
**Missing:** List, Get, Create, Update, Delete


### ScheduleGeneration
**Missing:** List, Get, Create, Update, Delete


### SchoolBadge
**Missing:** List, Get, Create, Update, Delete


### SchoolBadgeEarned
**Missing:** List, Get, Create, Update, Delete


### SeasonalFAQ
**Missing:** List, Get, Create, Update, Delete


### SecurityAlert
**Missing:** List, Get, Create, Update, Delete


### SelectionListItem
**Missing:** List, Get, Create, Update, Delete


### SeriesCompletion
**Missing:** List, Get, Create, Update, Delete


### SeriesNotificationRule
**Missing:** List, Get, Create, Update, Delete


### SeriesPopularity
**Missing:** List, Get, Create, Update, Delete


### SeriesReadingOrder
**Missing:** List, Get, Create, Update, Delete


### SeriesRecommendation
**Missing:** List, Get, Create, Update, Delete


### SeriesWaitlist
**Missing:** List, Get, Create, Update, Delete


### SessionExtensionRequest
**Missing:** List, Get, Create, Update, Delete


### ShareEvent
**Missing:** List, Get, Create, Update, Delete


### ShareStatistics
**Missing:** List, Get, Create, Update, Delete


### SharedReadingList
**Missing:** List, Get, Create, Update, Delete


### SharedReadingListItem
**Missing:** List, Get, Create, Update, Delete


### ShelfReadingScan
**Missing:** List, Get, Create, Update, Delete


### ShelfReadingSchedule
**Missing:** List, Get, Create, Update, Delete


### ShelfReadingSession
**Missing:** List, Get, Create, Update, Delete


### ShiftChecklistSession
**Missing:** List, Get, Create, Update, Delete


### ShiftSignup
**Missing:** List, Get, Create, Update, Delete


### SkillAssessmentQuestion
**Missing:** List, Get, Create, Update, Delete


### SkillMatch
**Missing:** Get, Create, Update, Delete

- List: `GET /volunteers/{volunteer_id}/skill-matches`

### SkillOpportunity
**Missing:** List, Get, Create, Update, Delete


### SocialMediaConfig
**Missing:** List, Create, Delete

- Get: `GET /event-marketing/social-media-config/{platform}`
- Update: `PUT /event-marketing/social-media-config/{platform}`

### SocialSharingConfig
**Missing:** List, Get, Create, Update, Delete


### StaffAccessLog
**Missing:** List, Get, Create, Update, Delete


### StaffBio
**Missing:** List, Get, Create, Update, Delete


### StaffCertification
**Missing:** List, Get, Create, Update, Delete


### StaffCheckIn
**Missing:** List, Get, Create, Update, Delete


### StaffExpertise
**Missing:** List, Get, Create, Update, Delete


### StaffIncidentReport
**Missing:** List, Get, Create, Update, Delete


### StaffKnowledgeArticle
**Missing:** List, Get, Create, Update, Delete


### StaffOnboarding
**Missing:** List, Get, Create, Update, Delete


### StaffProject
**Missing:** List, Get, Create, Update, Delete


### StaffQA
**Missing:** List, Get, Create, Update, Delete


### StaffSchedulingProfile
**Missing:** List, Get, Create, Update, Delete


### StaffStatusNotification
**Missing:** List, Get, Create, Update, Delete


### StateLibraryRequirement
**Missing:** List, Get, Create, Update, Delete


### StatisticalReport
**Missing:** List, Get, Create, Update, Delete


### StoryArc
**Missing:** Get, Delete

- List: `GET /comic-cataloging/series/{series_id}/story-arcs`
- Create: `POST /comic-cataloging/story-arcs`
- Update: `PUT /comic-cataloging/story-arcs/{arc_id}`

### StorytimeAnnualPlan
**Missing:** List, Get, Create, Update, Delete


### StorytimeAttendance
**Missing:** List, Get, Create, Update, Delete


### StorytimeBook
**Missing:** List, Get, Create, Update, Delete


### StorytimeCraft
**Missing:** List, Get, Create, Update, Delete


### StorytimeMonthlyPlan
**Missing:** List, Get, Create, Update, Delete


### StorytimeRhyme
**Missing:** List, Get, Create, Update, Delete


### StorytimeSeries
**Missing:** List, Get, Create, Update, Delete


### StorytimeSession
**Missing:** List, Get, Create, Update, Delete


### StorytimeSong
**Missing:** List, Get, Create, Update, Delete


### StorytimeSubLeader
**Missing:** List, Get, Create, Update, Delete


### StorytimeTheme
**Missing:** List, Get, Create, Update, Delete


### StrainReview
**Missing:** List, Get, Create, Update, Delete


### StrainReviewResponse
**Missing:** List, Get, Create, Update, Delete


### StrategicGoal
**Missing:** List, Get, Create, Update, Delete


### StrategicGoalTemplate
**Missing:** List, Get, Create, Update, Delete


### StrategicMilestone
**Missing:** List, Get, Create, Update, Delete


### StrategicPlan
**Missing:** List, Get, Create, Update, Delete


### StudySession
**Missing:** List, Get, Create, Update, Delete


### SubLeaderAssignment
**Missing:** List, Update, Delete

- Get: `GET /storytime/sub-leader-assignments/{session_id}`
- Create: `POST /storytime/sub-leader-assignments`

### SubscriberInterest
**Missing:** List, Get, Create, Update, Delete


### SupportTicket
**Missing:** List, Get, Create, Update, Delete


### SystemAccess
**Missing:** List, Get, Create, Delete

- Update: `PATCH /onboarding/{onboarding_id}/system-access/{provisioning_id}`

### SystemAccessProvisioning
**Missing:** List, Get, Create, Update, Delete


### SystemHealth
**Missing:** Get, Create, Update, Delete

- List: `GET /admin/monitoring/system-health`

### SystemHealthMetrics
**Missing:** List, Get, Create, Update, Delete


### SystemStatusLog
**Missing:** List, Get, Create, Update, Delete


### TakeHomeReadingBundle
**Missing:** List, Get, Create, Update, Delete


### TaskBatchSuggestion
**Missing:** List, Get, Create, Update, Delete


### TeacherTrainingModule
**Missing:** List, Get, Create, Update, Delete


### TechAssistanceBooking
**Missing:** List, Get, Create, Update, Delete


### TechAssistanceStaff
**Missing:** List, Get, Create, Update, Delete


### TechFollowUpBooking
**Missing:** List, Get, Create, Update, Delete


### TechResourceHandout
**Missing:** List, Get, Create, Update, Delete


### TechSessionNote
**Missing:** List, Get, Create, Update, Delete


### TechSkillImpact
**Missing:** List, Get, Create, Update, Delete


### TechVolunteerTutor
**Missing:** List, Get, Create, Update, Delete


### TeenVolunteer
**Missing:** Create, Update, Delete

- List: `GET /teen-volunteer`
- Get: `GET /teen-volunteer/{volunteer_id}`

### TeenVolunteerTask
**Missing:** List, Get, Create, Update, Delete


### TextEmbedding
**Missing:** List, Get, Create, Update, Delete


### ThreatAlert
**Missing:** List, Get, Create, Update, Delete


### TimelineEvent
**Missing:** List, Get

- Create: `POST /genealogy/research/projects/{project_id}/timeline-events`
- Update: `PUT /genealogy/research/projects/{project_id}/timeline-events/{event_id}`
- Delete: `DELETE /genealogy/research/projects/{project_id}/timeline-events/{event_id}`

### TrackerAuthor
**Missing:** List, Get, Create, Update, Delete


### TrackerBook
**Missing:** List, Get, Create, Update, Delete


### TrainingCompletion
**Missing:** List, Get, Create, Update, Delete


### TrainingModule
**Missing:** List, Get, Update, Delete

- Create: `POST /onboarding/training-modules`

### TrainingModuleAssignment
**Missing:** List, Get, Create, Update, Delete


### TrainingRecord
**Missing:** List, Get, Create, Update, Delete


### TrainingType
**Missing:** List, Get, Create, Update, Delete


### TranslationRequest
**Missing:** Get, Delete

- List: `GET /immigrant-services/translation-requests`
- Create: `POST /immigrant-services/translation-requests`
- Update: `PATCH /immigrant-services/translation-requests/{request_id}`

### TranslationService
**Missing:** Delete

- List: `GET /immigrant-services/translation-services`
- Get: `GET /immigrant-services/translation-services/{service_id}`
- Create: `POST /immigrant-services/translation-services`
- Update: `PATCH /immigrant-services/translation-services/{service_id}`

### TutorProfile
**Missing:** List, Get, Create, Update, Delete


### UnifiedComplianceRequirement
**Missing:** List, Get, Create, Update, Delete


### UnreasonableDemandLog
**Missing:** List, Get, Create, Update, Delete


### UsageStatisticsSettings
**Missing:** List, Get, Create, Update, Delete


### UserAchievement
**Missing:** List, Get, Create, Update, Delete


### UserBadge
**Missing:** List, Get, Create, Update, Delete


### UserCheckpoint
**Missing:** List, Get, Create, Update, Delete


### UserFollow
**Missing:** List, Get, Create, Update, Delete


### UserInterest
**Missing:** List, Get, Create, Update, Delete


### UserLearningReport
**Missing:** List, Get, Create, Update, Delete


### UserMilestone
**Missing:** List, Get, Create, Update, Delete


### UserPreferences
**Missing:** List, Get, Create, Update, Delete


### UserSkill
**Missing:** List, Get, Create, Update, Delete


### UserStats
**Missing:** List, Get, Create, Update, Delete


### VPATCriterion
**Missing:** List, Get, Create, Update, Delete


### VariantCover
**Missing:** List, Get, Create, Update, Delete


### Vendor
**Missing:** Delete

- List: `GET /acquisition/vendors`, `GET /acquisition/vendors`
- Get: `GET /acquisition/vendors/{vendor_id}`, `GET /acquisition/vendors/{vendor_id}`, `GET /edi/profiles/vendor/{vendor_id}`
- Create: `POST /acquisition/vendors`, `POST /acquisition/vendors`
- Update: `PATCH /acquisition/vendors/{vendor_id}`, `PATCH /acquisition/vendors/{vendor_id}`

### VendorEDIProfile
**Missing:** List, Get, Create, Update, Delete


### VideoTutorial
**Missing:** Delete

- List: `GET /staff-knowledge/video-tutorials`
- Get: `GET /staff-knowledge/video-tutorials/{video_id}`
- Create: `POST /staff-knowledge/video-tutorials`
- Update: `PUT /staff-knowledge/video-tutorials/{video_id}`

### VisitCount
**Missing:** List, Get, Create, Update, Delete


### VisitStatistics
**Missing:** List, Get, Create, Update, Delete


### Volunteer
**Missing:** List, Get, Create, Update, Delete


### VolunteerApplication
**Missing:** List, Get, Create, Update, Delete


### VolunteerCommunication
**Missing:** List, Get, Create, Update, Delete


### VolunteerHourLog
**Missing:** List, Get, Create, Update, Delete


### VolunteerMilestone
**Missing:** List, Get, Create, Update, Delete


### VolunteerSchedule
**Missing:** List, Get, Create, Update, Delete


### VolunteerShift
**Missing:** List, Get, Create, Update, Delete


### VolunteerSkill
**Missing:** List, Get, Create, Update, Delete


### WeatherAlert
**Missing:** Get, Update, Delete

- List: `GET /storytime/weather-alerts`
- Create: `POST /storytime/weather-alerts`

### WeedingCandidate
**Missing:** List, Get, Create, Update, Delete


### WeedingRule
**Missing:** List, Get, Create, Update, Delete


### WelcomePacket
**Missing:** Delete

- List: `GET /immigrant-services/welcome-packets`
- Get: `GET /immigrant-services/welcome-packets/{packet_id}`
- Create: `POST /immigrant-services/welcome-packets`
- Update: `PATCH /immigrant-services/welcome-packets/{packet_id}`

### WelcomePacketAssembly
**Missing:** List, Get, Create, Update, Delete


### WelcomePacketDistribution
**Missing:** List, Get, Create, Update, Delete


### WorkRelationship
**Missing:** List

- Get: `GET /work-relationships/{relationship_id}`
- Create: `POST /work-relationships/`
- Update: `PUT /work-relationships/{relationship_id}`
- Delete: `DELETE /work-relationships/{relationship_id}`

### WorkshopRegistration
**Missing:** List, Get, Create, Update, Delete


## Models Without Endpoints

These models have no matching API endpoints detected. They may be internal/supporting models, accessed through related model endpoints, or may need API coverage:

- **AEDLocation** — `models/emergency_alert.py` — table: `aed_locations` — 14 fields
- **AgreementAmendment** — `models/partner_collaboration.py` — table: `agreement_amendments` — 11 fields
- **AlarmSystemIntegration** — `models/security_integration.py` — table: `alarm_system_integrations` — 10 fields
- **AllClearAnnouncement** — `models/threat_response.py` — table: `allclear_announcements` — 12 fields
- **AnnualReportHistory** — `models/annual_report.py` — table: `annual_report_history` — 9 fields
- **AnnualReportValidationRule** — `models/annual_report.py` — table: `annual_report_validation_rules` — 11 fields
- **AnonymizedUsageStats** — `models/cannabis_strain.py` — table: `cannabis_anonymized_stats` — 8 fields
- **AnonymousIncidentPattern** — `models/staff_safety.py` — table: `anonymous_incident_patterns` — 9 fields
- **AttendanceCheckIn** — `models/attendance.py` — table: `attendance_check_ins` — 21 fields
- **AttendanceSession** — `models/attendance.py` — table: `attendance_sessions` — 29 fields
- **AttendanceTrend** — `models/attendance.py` — table: `attendance_trends` — 17 fields
- **BatchProcessingSession** — `models/task_batching.py` — table: `batch_processing_sessions` — 24 fields
- **BoardDecisionLink** — `models/strategic.py` — table: `board_decision_links` — 10 fields
- **BookChallengeNote** — `models/book_challenge.py` — table: `book_challenge_notes` — 7 fields
- **BranchClosure** — `models/multi_branch.py` — table: `branch_closures` — 26 fields
- **BranchHours** — `models/multi_branch.py` — table: `branch_hours` — 11 fields
- **BranchItemCopy** — `models/multi_branch.py` — table: `branch_item_copies` — 11 fields
- **BranchStatistics** — `models/multi_branch.py` — table: `branch_statistics` — 21 fields
- **BudgetAllocation** — `models/strategic.py` — table: `budget_allocations` — 12 fields
- **BudgetTransaction** — `models/strategic.py` — table: `budget_transactions` — 15 fields
- **BuildingClosure** — `models/emergency_operations.py` — table: `building_closures` — 31 fields
- **BuildingStatusLog** — `models/emergency_routing.py` — table: `building_status_logs` — 7 fields
- **CameraRecording** — `models/security_integration.py` — table: `camera_recordings` — 11 fields
- **CameraSystem** — `models/security_integration.py` — table: `camera_systems` — 13 fields
- **CampaignRecipient** — `models/marketing.py` — table: `campaign_recipients` — 10 fields
- **CannabisEducationResource** — `models/cannabis_strain.py` — table: `cannabis_education_resources` — 25 fields
- **CannabisEvent** — `models/cannabis_strain.py` — table: `cannabis_events` — 26 fields
- **CannabisEventRegistration** — `models/cannabis_strain.py` — table: `cannabis_event_registrations` — 8 fields
- **CannabisLibraryCatalogLink** — `models/cannabis_strain.py` — table: `cannabis_library_catalog_links` — 9 fields
- **CannabisStrain** — `models/cannabis_strain.py` — table: `cannabis_strains` — 49 fields
- **CascadeContactNotification** — `models/emergency_operations.py` — table: `cascade_contact_notifications` — 13 fields
- **CascadeExecutionLog** — `models/emergency_operations.py` — table: `cascade_execution_logs` — 12 fields
- **CatalogingQueue** — `models/cataloging.py` — table: `cataloging_queue` — 14 fields
- **CertificateTemplate** — `models/reading.py` — table: `certificate_templates` — 19 fields
- **CoSponsoredProgram** — `models/partner_collaboration.py` — table: `co_sponsored_programs` — 26 fields
- **CollectionRecoveryProject** — `models/emergency_operations.py` — table: `collection_recovery_projects` — 28 fields
- **CommunityResourceHub** — `models/emergency_operations.py` — table: `community_resource_hubs` — 42 fields
- **CompletionCertificate** — `models/reading.py` — table: `completion_certificates` — 24 fields
- **ComplianceDashboardConfig** — `models/state_compliance.py` — table: `compliance_dashboard_configs` — 8 fields
- **ComplianceRequirement** — `models/legal/resources.py` — table: `compliance_requirements` — 11 fields
- **ComputerSystemLog** — `models/computer.py` — table: `computer_system_logs` — 10 fields
- **ConsortiumBilling** — `models/multi_branch.py` — table: `consortium_billing` — 24 fields
- **ConsortiumPatronLink** — `models/multi_branch.py` — table: `consortium_patron_links` — 15 fields
- **ConsortiumSettings** — `models/multi_branch.py` — table: `consortium_settings` — 21 fields
- **ConsortiumWhiteLabel** — `models/multi_branch.py` — table: `consortium_white_labels` — 26 fields
- **ConsumableUsage** — `models/makerspace.py` — table: `makerspace_consumable_usage` — 13 fields
- **ContentModerationQueue** — `models/cannabis_strain.py` — table: `cannabis_moderation_queue` — 14 fields
- **ContentReport** — `models/cannabis_strain.py` — table: `cannabis_content_reports` — 13 fields
- **ConversationCircleParticipant** — `models/immigrant_services.py` — table: `conversation_circle_participants` — 10 fields
- **ConversationCircleSession** — `models/immigrant_services.py` — table: `conversation_circle_sessions` — 9 fields
- **CourtLocation** — `models/legal/providers.py` — table: `court_locations` — 44 fields
- **DailyReminder** — `models/perfectionism_antidotes.py` — table: `daily_reminders` — 9 fields
- **DamagedItemRecord** — `models/lost_damaged.py` — table: `damaged_item_records` — 38 fields
- **DashboardWidget** — `models/strategic.py` — table: `dashboard_widgets` — 14 fields
- **DataRetentionPolicy** — `models/staff_safety.py` — table: `data_retention_policies` — 13 fields
- **DataSyncQueue** — `models/emergency_operations.py` — table: `data_sync_queue` — 16 fields
- **DeadlineCalculation** — `models/legal/taxonomy.py` — table: `deadline_calculations` — 15 fields
- **DeadlineRule** — `models/legal/taxonomy.py` — table: `deadline_rules` — 18 fields
- **DiscussionReply** — `models/cannabis_strain.py` — table: `cannabis_discussion_replies` — 12 fields
- **DiscussionThread** — `models/cannabis_strain.py` — table: `cannabis_discussion_threads` — 18 fields
- **DispensaryStrainLink** — `models/cannabis_strain.py` — table: `dispensary_strain_links` — 13 fields
- **DoorLock** — `models/security_integration.py` — table: `door_locks` — 14 fields
- **DoorLockEvent** — `models/security_integration.py` — table: `door_lock_events` — 10 fields
- **DrugInteractionWarning** — `models/cannabis_strain.py` — table: `drug_interaction_warnings` — 10 fields
- **EmergencyContactCascade** — `models/emergency_operations.py` — table: `emergency_contact_cascades` — 13 fields
- **EmergencyIncident** — `models/emergency_routing.py` — table: `emergency_incidents` — 29 fields
- **EmergencyLight** — `models/security_integration.py` — table: `emergency_lights` — 11 fields
- **EmergencyNotification** — `models/emergency_routing.py` — table: `emergency_notifications` — 19 fields
- **EmergencyResource** — `models/legal/resources.py` — table: `emergency_resources` — 18 fields
- **EquipmentAgreement** — `models/equipment.py` — table: `equipment_agreements` — 21 fields
- **EquipmentAlert** — `models/equipment.py` — table: `equipment_alerts` — 26 fields
- **EquipmentCheckout** — `models/equipment.py` — table: `equipment_checkouts` — 32 fields
- **EquipmentConditionLog** — `models/equipment.py` — table: `equipment_condition_logs` — 16 fields
- **EquipmentMaintenance** — `models/equipment.py` — table: `equipment_maintenance` — 24 fields
- **EquipmentReservation** — `models/equipment.py` — table: `equipment_reservations` — 22 fields
- **EvacuationEvent** — `models/threat_response.py` — table: `evacuation_events` — 9 fields
- **EventDistribution** — `models/event_marketing.py` — table: `event_distributions` — 22 fields
- **EventFeedback** — `models/event_marketing.py` — table: `event_feedback` — 15 fields
- **EventFlyer** — `models/event_marketing.py` — table: `event_flyers` — 19 fields
- **EventGraphic** — `models/event_marketing.py` — table: `event_graphics` — 14 fields
- **EventMarketingCampaign** — `models/event_marketing.py` — table: `event_marketing_campaigns` — 23 fields
- **EventRegistrationSource** — `models/event_marketing.py` — table: `event_registration_sources` — 14 fields
- **ExecutiveDashboard** — `models/strategic.py` — table: `executive_dashboards` — 17 fields
- **ExecutiveReport** — `models/strategic.py` — table: `executive_reports` — 24 fields
- **ExpungementEligibility** — `models/legal/resources.py` — table: `expungement_eligibility` — 15 fields
- **FailedJobRecord** — `models/job_failure.py` — table: `failed_job_records` — 20 fields
- **FairnessPolicy** — `models/staff_schedule_fairness.py` — table: `fairness_policies` — 10 fields
- **FeeWaiverEligibility** — `models/legal/forms.py` — table: `fee_waiver_eligibility` — 15 fields
- **FinePolicy** — `models/fine.py` — table: `fine_policies` — 18 fields
- **FormCompletionSession** — `models/legal/forms.py` — table: `form_completion_sessions` — 18 fields
- **FormFinderQuestion** — `models/legal/forms.py` — table: `form_finder_questions` — 12 fields
- **FormFinderRule** — `models/legal/forms.py` — table: `form_finder_rules` — 9 fields
- **FormFinderWizardSession** — `models/legal/forms.py` — table: `form_finder_wizard_sessions` — 18 fields
- **FoundItemClaimVerification** — `models/found_items.py` — table: `found_item_claim_verifications` — 22 fields
- **FoundItemPhoto** — `models/found_items.py` — table: `found_item_photos` — 10 fields
- **FoundItemStorageLocation** — `models/found_items.py` — table: `found_item_storage_locations` — 12 fields
- **GutenbergBook** — `models/gutenberg.py` — table: `gutenberg_books` — 17 fields
- **GutenbergDownload** — `models/gutenberg.py` — table: `gutenberg_downloads` — 7 fields
- **GutenbergFavorite** — `models/gutenberg.py` — table: `gutenberg_favorites` — 6 fields
- **GutenbergSyncStatus** — `models/gutenberg.py` — table: `gutenberg_sync_status` — 10 fields
- **HVACControl** — `models/security_integration.py` — table: `hvac_controls` — 11 fields
- **HiddenGemScore** — `models/embeddings.py` — table: `hidden_gem_scores` — 13 fields
- **ILLCostRecord** — `models/interlibrary_loan.py` — table: `ill_cost_records` — 10 fields
- **ILLRequest** — `models/interlibrary_loan.py` — table: `ill_requests` — 39 fields
- **ILLTrackingUpdate** — `models/interlibrary_loan.py` — table: `ill_tracking_updates` — 8 fields
- **ImpactMetric** — `models/partner_collaboration.py` — table: `impact_metrics` — 10 fields
- **ImportJob** — `models/import_job.py` — table: `import_jobs` — 27 fields
- **ImportRecord** — `models/import_job.py` — table: `import_records` — 13 fields
- **InitiativeMilestone** — `models/strategic.py` — table: `initiative_milestones` — 11 fields
- **InsuranceDocumentation** — `models/emergency_operations.py` — table: `insurance_documentations` — 34 fields
- **IntellectualFreedomResource** — `models/book_challenge.py` — table: `intellectual_freedom_resources` — 8 fields
- **JobAlertThreshold** — `models/job_failure.py` — table: `job_alert_thresholds` — 13 fields
- **JobExecutionLog** — `models/job_failure.py` — table: `job_execution_logs` — 17 fields
- **JointGrantOpportunity** — `models/partner_collaboration.py` — table: `joint_grant_opportunities` — 26 fields
- **JourneyDropOff** — `models/journey_instrumentation.py` — table: `journey_dropoffs` — 16 fields
- **JourneyEvent** — `models/journey_instrumentation.py` — table: `journey_events` — 16 fields
- **JourneyMetrics** — `models/journey_instrumentation.py` — table: `journey_metrics` — 21 fields
- **KPIAlert** — `models/strategic.py` — table: `kpi_alerts` — 15 fields
- **KPIDashboard** — `models/strategic.py` — table: `kpi_dashboards` — 11 fields
- **KPIValue** — `models/strategic.py` — table: `kpi_values` — 10 fields
- **KitContents** — `models/book_club.py` — table: `kit_contents` — 7 fields
- **KnowYourRightsGuide** — `models/legal/taxonomy.py` — table: `know_your_rights_guides` — 24 fields
- **LabCompletion** — `models/gamification.py` — table: `lab_completions` — 6 fields
- **LawEnforcementAuditLog** — `models/law_enforcement_request.py` — table: `law_enforcement_audit_logs` — 10 fields
- **LawEnforcementChecklist** — `models/law_enforcement_request.py` — table: `law_enforcement_checklists` — 13 fields
- **LawEnforcementResponseTemplate** — `models/law_enforcement_request.py` — table: `law_enforcement_response_templates` — 10 fields
- **LeaderboardEntry** — `models/reading.py` — table: `leaderboard_entries` — 19 fields
- **LeaderboardHistory** — `models/reading.py` — table: `leaderboard_history` — 9 fields
- **LearningLab** — `models/gamification.py` — table: `learning_labs` — 11 fields
- **LegalCatalogLink** — `models/legal/taxonomy.py` — table: `legal_catalog_links` — 10 fields
- **LegalClinic** — `models/legal/providers.py` — table: `legal_clinics` — 37 fields
- **LegalCollection** — `models/legal/taxonomy.py` — table: `legal_collections` — 35 fields
- **LegalContentAuditLog** — `models/legal/taxonomy.py` — table: `legal_content_audit_logs` — 8 fields
- **LegalContentFeedback** — `models/legal/taxonomy.py` — table: `legal_content_feedback` — 18 fields
- **LegalForm** — `models/legal/forms.py` — table: `legal_forms` — 49 fields
- **LegalFormLinkCheck** — `models/legal/forms.py` — table: `legal_form_link_checks` — 9 fields
- **LegalFormPacket** — `models/legal/forms.py` — table: `legal_form_packets` — 24 fields
- **LegalFormPacketItem** — `models/legal/forms.py` — table: `legal_form_packet_items` — 9 fields
- **LegalGlossaryTerm** — `models/legal/resources.py` — table: `legal_glossary_terms` — 17 fields
- **LegalGuide** — `models/legal/taxonomy.py` — table: `legal_guides` — 34 fields
- **LegalResourceStatistics** — `models/legal/taxonomy.py` — table: `legal_resource_statistics` — 11 fields
- **LegalSearchLog** — `models/legal/taxonomy.py` — table: `legal_search_logs` — 8 fields
- **LegalServiceProvider** — `models/legal/providers.py` — table: `legal_service_providers` — 38 fields
- **LegalStaffGuideline** — `models/legal/taxonomy.py` — table: `legal_staff_guidelines` — 11 fields
- **LegalTopic** — `models/legal/taxonomy.py` — table: `legal_topics` — 20 fields
- **LessonVariant** — `models/learning.py` — table: `lesson_variants` — 5 fields
- **LinkHealthAlert** — `models/link_health.py` — table: `link_health_alerts` — 12 fields
- **LinkHealthCheck** — `models/link_health.py` — table: `link_health_checks` — 18 fields
- **LinkHealthConfig** — `models/link_health.py` — table: `link_health_config` — 17 fields
- **LinkHealthSummary** — `models/link_health.py` — table: `link_health_summaries` — 27 fields
- **LiteracyAccessRequest** — `models/literacy_confidentiality.py` — table: `literacy_access_requests` — 17 fields
- **LiteracyAssessmentRecord** — `models/literacy_learner.py` — table: `literacy_assessments` — 17 fields
- **LiteracyAuditLog** — `models/literacy_confidentiality.py` — table: `literacy_audit_logs` — 18 fields
- **LiteracyCelebration** — `models/literacy_learner.py` — table: `literacy_celebrations` — 9 fields
- **LiteracyCollection** — `models/literacy_resources.py` — table: `literacy_collections` — 13 fields
- **LiteracyCollectionItem** — `models/literacy_resources.py` — table: `literacy_collection_items` — 7 fields
- **LiteracyConfidentialityMask** — `models/literacy_confidentiality.py` — table: `literacy_confidentiality_masks` — 9 fields
- **LiteracyConsentRecord** — `models/literacy_confidentiality.py` — table: `literacy_consent_records` — 15 fields
- **LiteracyDataAccessPolicy** — `models/literacy_confidentiality.py` — table: `literacy_data_access_policies` — 15 fields
- **LiteracyLearnerReferral** — `models/literacy_partnerships.py` — table: `literacy_learner_referrals` — 21 fields
- **LiteracyMilestone** — `models/literacy_learner.py` — table: `literacy_milestones` — 8 fields
- **LiteracyPartnershipProgramLink** — `models/literacy_partnerships.py` — table: `literacy_partnership_program_links` — 15 fields
- **LiteracyProgress** — `models/literacy_learner.py` — table: `literacy_progress` — 16 fields
- **LiteracyResource** — `models/literacy_resources.py` — table: `literacy_resources` — 30 fields
- **LiteracyResourceRecommendation** — `models/literacy_resources.py` — table: `literacy_resource_recommendations` — 13 fields
- **LocalComplianceConfig** — `models/state_compliance.py` — table: `local_compliance_configs` — 33 fields
- **LostDamagedSettings** — `models/lost_damaged.py` — table: `lost_damaged_settings` — 24 fields
- **MakerspaceEquipmentMaintenance** — `models/makerspace.py` — table: `makerspace_maintenance` — 21 fields
- **ManagerCoachingModel** — `models/perfectionism_antidotes.py` — table: `manager_coaching_models` — 10 fields
- **MarketingCampaign** — `models/marketing.py` — table: `marketing_campaigns` — 21 fields
- **MediaResponseProtocol** — `models/threat_response.py` — table: `media_response_protocols` — 14 fields
- **MedicalConditionResource** — `models/cannabis_strain.py` — table: `medical_condition_resources` — 18 fields
- **NotificationHistory** — `models/notification.py` — table: `notification_history` — 9 fields
- **NotificationMetrics** — `models/notification_failure.py` — table: `notification_metrics` — 10 fields
- **NotificationQueue** — `models/notification.py` — table: `notification_queue` — 14 fields
- **OfflineMode** — `models/emergency_operations.py` — table: `offline_modes` — 20 fields
- **OnCallSchedule** — `models/emergency_routing.py` — table: `oncall_schedules` — 11 fields
- **OperationContactCascade** — `models/emergency_operations.py` — table: `operation_contact_cascades` — 22 fields
- **OrderTemplate** — `models/acquisition.py` — table: `order_templates` — 11 fields
- **OrientationSchedule** — `models/onboarding.py` — table: `orientation_schedules` — 13 fields
- **PASystem** — `models/security_integration.py` — table: `pa_systems` — 9 fields
- **PTOApproval** — `models/pto.py` — table: `pto_approvals` — 8 fields
- **PTOConflict** — `models/pto.py` — table: `pto_conflicts` — 10 fields
- **PTOCoverage** — `models/pto.py` — table: `pto_coverage` — 9 fields
- **PTORecurrence** — `models/pto.py` — table: `pto_recurrences` — 10 fields
- **PTOStatusHistory** — `models/pto.py` — table: `pto_status_history` — 9 fields
- **PanicAlertHistory** — `models/panic_alert.py` — table: `panic_alert_history` — 10 fields
- **PanicAlertNotificationPreferences** — `models/panic_alert.py` — table: `panic_alert_notification_preferences` — 11 fields
- **PaperBackupForm** — `models/emergency_operations.py` — table: `paper_backup_forms` — 12 fields
- **PaperBackupSubmission** — `models/emergency_operations.py` — table: `paper_backup_submissions` — 25 fields
- **ParentGuardianConsent** — `models/teen_volunteer.py` — table: `parent_guardian_consents` — 23 fields
- **PartnerContactDirectory** — `models/partner_collaboration.py` — table: `partner_contact_directory` — 22 fields
- **PartnerImpactReport** — `models/partner_collaboration.py` — table: `partner_impact_reports` — 25 fields
- **PartnerLibrary** — `models/interlibrary_loan.py` — table: `ill_partner_libraries` — 26 fields
- **PartnerRecognition** — `models/partner_collaboration.py` — table: `partner_recognition` — 23 fields
- **PartnerResource** — `models/cannabis_strain.py` — table: `cannabis_partner_resources` — 13 fields
- **PartnershipAgreement** — `models/partner_collaboration.py` — table: `partnership_agreements` — 26 fields
- **PartnershipMeeting** — `models/partner_collaboration.py` — table: `partnership_meetings` — 24 fields
- **PatronActivity** — `models/patron_activity.py` — table: `patron_activities` — 19 fields
- **PatronAgeVerification** — `models/cannabis_strain.py` — table: `patron_age_verifications` — 11 fields
- **PatronMedicalInfo** — `models/emergency_alert.py` — table: `patron_medical_info` — 17 fields
- **PatronStrainList** — `models/cannabis_strain.py` — table: `patron_strain_lists` — 8 fields
- **PatronStrainListItem** — `models/cannabis_strain.py` — table: `patron_strain_list_items` — 8 fields
- **PatronTolerancePreferences** — `models/cannabis_strain.py` — table: `patron_tolerance_preferences` — 14 fields
- **PayrollRecord** — `models/fair_scheduling.py` — table: `payroll_records` — 29 fields
- **PerfectionismAntidote** — `models/perfectionism_antidotes.py` — table: `perfectionism_antidotes` — 17 fields
- **PhoneVerification** — `models/sms.py` — table: `phone_verifications` — 11 fields
- **PolicyException** — `models/staff_schedule_fairness.py` — table: `policy_exceptions` — 19 fields
- **PopularStrainReport** — `models/cannabis_strain.py` — table: `cannabis_popular_reports` — 13 fields
- **PostDisasterAssessment** — `models/emergency_operations.py` — table: `post_disaster_assessments` — 41 fields
- **PrintPricing** — `models/print.py` — table: `print_pricing` — 14 fields
- **PrizeRedemption** — `models/reading.py` — table: `prize_redemptions` — 23 fields
- **ProgramBudgetItem** — `models/program_planning.py` — table: `program_budget_items` — 12 fields
- **ProgramEquipmentBooking** — `models/program_planning.py` — table: `program_equipment_bookings` — 9 fields
- **ProgramEvaluation** — `models/program_planning.py` — table: `program_evaluations` — 23 fields
- **ProgramMarketingMilestone** — `models/program_planning.py` — table: `program_marketing_milestones` — 13 fields
- **ProgramPlan** — `models/program_planning.py` — table: `program_plans` — 21 fields
- **ProgramRegistration** — `models/program.py` — table: `program_registrations` — 22 fields
- **ProgramRoomBooking** — `models/program_planning.py` — table: `program_room_bookings` — 10 fields
- **ProgramSession** — `models/partner_collaboration.py` — table: `program_sessions` — 18 fields
- **ProgramSupplyItem** — `models/program_planning.py` — table: `program_supply_items` — 16 fields
- **ProgramTemplate** — `models/program_planning.py` — table: `program_templates` — 26 fields
- **ProgramVolunteerAssignment** — `models/program_planning.py` — table: `program_volunteer_assignments` — 12 fields
- **ProgressMilestone** — `models/perfectionism_antidotes.py` — table: `perfectionism_milestones` — 12 fields
- **PublicComment** — `models/board/public_comment.py` — table: `board_public_comments` — 44 fields
- **PublicCommentPeriod** — `models/board/public_comment.py` — table: `board_public_comment_periods` — 25 fields
- **PublicDomainHash** — `models/indie_author.py` — table: `public_domain_hashes` — 5 fields
- **PublicRecordsAuditLog** — `models/public_records_request.py` — table: `public_records_audit_logs` — 10 fields
- **PublicRecordsRedaction** — `models/public_records_request.py` — table: `public_records_redactions` — 15 fields
- **PublicRecordsRequest** — `models/public_records_request.py` — table: `public_records_requests` — 50 fields
- **QuizQuestion** — `models/learning.py` — table: `quiz_questions` — 8 fields
- **RecentSearch** — `models/recent_search.py` — table: `recent_searches` — 6 fields
- **ReciprocalBorrowingSettings** — `models/multi_branch.py` — table: `reciprocal_borrowing_settings` — 11 fields
- **RegulationAlert** — `models/state_compliance.py` — table: `regulation_alerts` — 15 fields
- **RegulationMonitor** — `models/state_compliance.py` — table: `regulation_monitors` — 31 fields
- **ReportSchedule** — `models/strategic.py` — table: `report_schedules` — 15 fields
- **ResearchReference** — `models/cannabis_strain.py` — table: `cannabis_research_references` — 15 fields
- **ResourceSharingRequest** — `models/partner_collaboration.py` — table: `resource_sharing_requests` — 30 fields
- **RetaliationPreventionPolicy** — `models/staff_safety.py` — table: `retaliation_prevention_policies` — 12 fields
- **ReunificationEvent** — `models/threat_response.py` — table: `reunification_events` — 18 fields
- **ReviewHelpfulVote** — `models/cannabis_strain.py` — table: `review_helpful_votes` — 6 fields
- **RiskAssessment** — `models/strategic.py` — table: `risk_assessments` — 12 fields
- **RiskMitigationStrategy** — `models/strategic.py` — table: `risk_mitigation_strategies` — 16 fields
- **RiskReview** — `models/strategic.py` — table: `risk_reviews` — 12 fields
- **RoomAmenity** — `models/room.py` — table: `room_amenities` — 8 fields
- **RoomPrepNote** — `models/room.py` — table: `room_prep_notes` — 10 fields
- **RoyaltyAuditLog** — `models/indie_author.py` — table: `royalty_audit_logs` — 11 fields
- **RoyaltyDispute** — `models/indie_author.py` — table: `royalty_disputes` — 12 fields
- **SMSDeliveryLog** — `models/sms.py` — table: `sms_delivery_log` — 10 fields
- **SafetyIncident** — `models/makerspace.py` — table: `makerspace_safety_incidents` — 33 fields
- **SchoolVerificationLetter** — `models/teen_volunteer.py` — table: `school_verification_letters` — 26 fields
- **SecurityIntegrationLog** — `models/security_integration.py` — table: `security_integration_logs` — 10 fields
- **SecuritySystem** — `models/security_integration.py` — table: `security_systems` — 17 fields
- **SecuritySystemLog** — `models/security_integration.py` — table: `security_system_logs` — 7 fields
- **SemanticSearchCache** — `models/embeddings.py` — table: `semantic_search_cache` — 9 fields
- **ServiceContinuityPriority** — `models/emergency_operations.py` — table: `service_continuity_priorities` — 19 fields
- **SettingDefinition** — `models/multi_branch.py` — table: `setting_definitions` — 13 fields
- **SettingOverride** — `models/multi_branch.py` — table: `setting_overrides` — 17 fields
- **SharedEvent** — `models/partner_collaboration.py` — table: `shared_events` — 27 fields
- **ShiftConstraintViolation** — `models/staff_schedule_fairness.py` — table: `shift_constraint_violations` — 16 fields
- **ShiftPreference** — `models/staff_schedule_fairness.py` — table: `shift_preferences` — 12 fields
- **ShiftSwapAudit** — `models/shift_swap.py` — table: `shift_swap_audits` — 7 fields
- **ShiftSwapClaim** — `models/shift_swap.py` — table: `shift_swap_claims` — 17 fields
- **ShiftSwapListing** — `models/shift_swap.py` — table: `shift_swap_listings` — 19 fields
- **ShiftSwapMatch** — `models/shift_swap.py` — table: `shift_swap_matches` — 12 fields
- **ShiftSwapNotification** — `models/shift_swap.py` — table: `shift_swap_notifications` — 14 fields
- **SignageAnalytics** — `models/signage.py` — table: `signage_analytics` — 12 fields
- **SignageBranchContent** — `models/signage.py` — table: `signage_branch_content` — 12 fields
- **SignageContent** — `models/signage.py` — table: `signage_content` — 26 fields
- **SignageContentOptimization** — `models/signage_advanced.py` — table: `signage_content_optimization` — 14 fields
- **SignageDisplay** — `models/signage.py` — table: `signage_display` — 27 fields
- **SignageEmergencyMessage** — `models/signage.py` — table: `signage_emergency_message` — 17 fields
- **SignageEventPromotion** — `models/signage.py` — table: `signage_event_promotion` — 14 fields
- **SignageOccupancySensor** — `models/signage_advanced.py` — table: `signage_occupancy_sensor` — 15 fields
- **SignageOccupancyTrigger** — `models/signage_advanced.py` — table: `signage_occupancy_trigger` — 9 fields
- **SignageSchedule** — `models/signage.py` — table: `signage_schedule` — 20 fields
- **SignageTemplate** — `models/signage.py` — table: `signage_template` — 13 fields
- **SignageWayfinderNode** — `models/signage.py` — table: `signage_wayfinder_node` — 16 fields
- **SignageWeatherData** — `models/signage_advanced.py` — table: `signage_weather_data` — 14 fields
- **SignageWeatherTrigger** — `models/signage_advanced.py` — table: `signage_weather_trigger` — 13 fields
- **StaffCommittee** — `models/professional_judgment.py` — table: `committees` — 13 fields
- **StaffCommitteeMember** — `models/professional_judgment.py` — table: `committee_members` — 10 fields
- **StaffFatigueRecord** — `models/fair_scheduling.py` — table: `staff_fatigue_records` — 18 fields
- **StaffMedicalTraining** — `models/emergency_alert.py` — table: `staff_medical_training` — 11 fields
- **StaffPanicAlert** — `models/staff_safety.py` — table: `staff_panic_alerts` — 16 fields
- **StaffPicksItem** — `models/staff_picks.py` — table: `staff_picks_items` — 10 fields
- **StaffPicksList** — `models/staff_picks.py` — table: `staff_picks_lists` — 8 fields
- **StaffPreferenceProfile** — `models/shift_swap.py` — table: `staff_preference_profiles` — 15 fields
- **StaffProtectionMeasure** — `models/staff_safety.py` — table: `staff_protection_measures` — 14 fields
- **StaffQAQuestion** — `models/cannabis_strain.py` — table: `cannabis_staff_qa` — 11 fields
- **StaffShift** — `models/staff_schedule_fairness.py` — table: `staff_shifts` — 19 fields
- **StaffSupportResource** — `models/staff_safety.py` — table: `staff_support_resources` — 13 fields
- **StaffTrainingResource** — `models/cannabis_strain.py` — table: `cannabis_staff_training` — 9 fields
- **StateComplianceConfig** — `models/state_compliance.py` — table: `state_compliance_configs` — 47 fields
- **StateConfidentialityException** — `models/state_compliance.py` — table: `state_confidentiality_exceptions` — 10 fields
- **StateReportTemplate** — `models/state_compliance.py` — table: `state_report_templates` — 14 fields
- **StrainJournalEntry** — `models/cannabis_strain.py` — table: `strain_journal_entries` — 17 fields
- **StrainReviewEditHistory** — `models/cannabis_strain.py` — table: `strain_review_edit_history` — 20 fields
- **StrategicAttachment** — `models/strategic.py` — table: `strategic_attachments` — 11 fields
- **StrategicAuditLog** — `models/strategic.py` — table: `strategic_audit_logs` — 8 fields
- **StrategicBudget** — `models/strategic.py` — table: `strategic_budgets` — 20 fields
- **StrategicComment** — `models/strategic.py` — table: `strategic_comments` — 9 fields
- **StrategicInitiative** — `models/strategic.py` — table: `strategic_initiatives` — 24 fields
- **StrategicKPI** — `models/strategic.py` — table: `strategic_kpis` — 23 fields
- **StrategicMetric** — `models/strategic.py` — table: `strategic_metrics` — 13 fields
- **StrategicMetricHistory** — `models/strategic.py` — table: `strategic_metric_history` — 7 fields
- **StrategicNotification** — `models/strategic.py` — table: `strategic_notifications` — 12 fields
- **StrategicRisk** — `models/strategic.py` — table: `strategic_risks` — 21 fields
- **StreamingBudget** — `models/streaming.py` — table: `streaming_budgets` — 11 fields
- **StreamingCatalogItem** — `models/streaming.py` — table: `streaming_catalog_items` — 22 fields
- **StreamingCheckout** — `models/streaming.py` — table: `streaming_checkouts` — 17 fields
- **StreamingServiceConfig** — `models/streaming.py` — table: `streaming_service_configs` — 15 fields
- **StreamingUsageStats** — `models/streaming.py` — table: `streaming_usage_stats` — 9 fields
- **SummerReadingHelperAssignment** — `models/teen_volunteer.py` — table: `summer_reading_helper_assignments` — 21 fields
- **SwapperReliabilityScore** — `models/shift_swap.py` — table: `swapper_reliability_scores` — 16 fields
- **SystemSecurityCheck** — `models/emergency_routing.py` — table: `system_security_checks` — 16 fields
- **SystemSettings** — `models/multi_branch.py` — table: `system_settings` — 29 fields
- **TeenAchievement** — `models/teen_volunteer.py` — table: `teen_achievements` — 18 fields
- **TeenAdvisoryBoardMember** — `models/teen_volunteer.py` — table: `teen_advisory_board_members` — 21 fields
- **TeenVolunteerHourLog** — `models/teen_volunteer.py` — table: `teen_volunteer_hour_logs` — 25 fields
- **TemplateBudgetItem** — `models/program_planning.py` — table: `template_budget_items` — 7 fields
- **TemplateMarketingMilestone** — `models/program_planning.py` — table: `template_marketing_milestones` — 7 fields
- **TemplateSupplyItem** — `models/program_planning.py` — table: `template_supply_items` — 9 fields
- **TerpeneEducation** — `models/cannabis_strain.py` — table: `terpene_education` — 14 fields
- **TerpeneProfile** — `models/cannabis_strain.py` — table: `terpene_profiles` — 10 fields
- **ThankYouMessage** — `models/partner_collaboration.py` — table: `thank_you_messages` — 20 fields
- **ThreatResponsePlan** — `models/threat_response.py` — table: `threat_response_plans` — 27 fields
- **TrainingAnnouncement** — `models/notification.py` — table: `training_announcements` — 12 fields
- **TrainingAnnouncementDismissal** — `models/notification.py` — table: `training_announcement_dismissals` — 6 fields
- **TransitRequest** — `models/multi_branch.py` — table: `transit_requests` — 29 fields
- **TransitShipment** — `models/multi_branch.py` — table: `transit_shipments` — 18 fields
- **TransitShipmentItem** — `models/multi_branch.py` — table: `transit_shipment_items` — 12 fields
- **UserAntidote** — `models/perfectionism_antidotes.py` — table: `user_antidotes` — 14 fields
- **VPATReport** — `models/state_compliance.py` — table: `vpat_reports` — 24 fields
- **VersionHistory** — `models/version_history.py` — table: `version_history` — 17 fields
- **VisitorManagement** — `models/security_integration.py` — table: `visitor_management_systems` — 9 fields
- **VolunteerReference** — `models/volunteer.py` — table: `volunteer_references` — 10 fields
- **WorkflowExecution** — `models/workflows.py` — table: `workflow_executions` — 12 fields
- **WorkflowStep** — `models/workflows.py` — table: `workflow_steps` — 13 fields

## Full CRUD Coverage Details

### BookChallenge
- List: `GET /book-challenges`, `GET /book-challenges`
- Get: `GET /book-challenges/{challenge_id}`, `GET /book-challenges/{resource_id}`
- Create: `POST /book-challenges`, `POST /book-challenges`
- Update: `PUT /book-challenges/{challenge_id}`, `PUT /book-challenges/{resource_id}`
- Delete: `DELETE /book-challenges/{challenge_id}`, `DELETE /book-challenges/{resource_id}`

### CitizenshipResource
- List: `GET /immigrant-services/citizenship-resources`
- Get: `GET /immigrant-services/citizenship-resources/{resource_id}`
- Create: `POST /immigrant-services/citizenship-resources`
- Update: `PATCH /immigrant-services/citizenship-resources/{resource_id}`
- Delete: `DELETE /immigrant-services/citizenship-resources/{resource_id}`

### Cohort
- List: `GET /cohorts`
- Get: `GET /cohorts/{cohort_id}`
- Create: `POST /cohorts`
- Update: `PUT /cohorts/{cohort_id}`
- Delete: `DELETE /cohorts/{cohort_id}`

### Committee
- List: `GET /board/committees`, `GET /board/committees`, `GET /professional-judgment/committees`
- Get: `GET /board/committees/{committee_id}`, `GET /board/committees/{committee_id}`, `GET /professional-judgment/committees/{committee_id}`
- Create: `POST /board/committees`, `POST /board/committees`, `POST /professional-judgment/committees`
- Update: `PUT /board/committees/{committee_id}`, `PUT /board/committees/{committee_id}`, `PATCH /professional-judgment/committees/{committee_id}`
- Delete: `DELETE /board/committees/{committee_id}`, `DELETE /board/committees/{committee_id}`

### Course
- List: `GET /learning/courses`, `GET /learning/admin/courses`, `GET /learning-platform/recommendations/courses`
- Get: `GET /learning/courses/{course_id}`, `GET /learning-paths/courses/{path_course_id}`, `GET /learning-platform/analytics/courses/{course_id}`
- Create: `POST /learning/courses`, `POST /learning-paths/{path_id}/courses`
- Update: `PUT /learning/courses/{course_id}`, `PUT /learning-paths/courses/{path_course_id}`
- Delete: `DELETE /learning/courses/{course_id}`, `DELETE /learning-paths/courses/{path_course_id}`

### Event
- List: `GET /events`, `GET /marketing-hub/events`
- Get: `GET /events/{event_id}`
- Create: `POST /events`
- Update: `PUT /events/{event_id}`
- Delete: `DELETE /events/{event_id}`

### ExternalResource
- List: `GET /learning/external-resources`
- Get: `GET /learning/external-resources/{resource_id}`
- Create: `POST /learning/external-resources`
- Update: `PATCH /learning/external-resources/{resource_id}`
- Delete: `DELETE /learning/external-resources/{resource_id}`

### LearningPath
- List: `GET /learning-paths`
- Get: `GET /learning-paths/{path_id}`
- Create: `POST /learning-paths`
- Update: `PUT /learning-paths/{path_id}`
- Delete: `DELETE /learning-paths/{path_id}`

### Lesson
- List: `GET /learning/modules/{module_id}/lessons`
- Get: `GET /learning/lessons/{lesson_id}`
- Create: `POST /learning/modules/{module_id}/lessons`
- Update: `PUT /learning/lessons/{lesson_id}`
- Delete: `DELETE /learning/lessons/{lesson_id}`

### Module
- List: `GET /learning/courses/{course_id}/modules`
- Get: `GET /learning/modules/{module_id}`
- Create: `POST /learning/courses/{course_id}/modules`
- Update: `PUT /learning/modules/{module_id}`
- Delete: `DELETE /learning/modules/{module_id}`

### PatronGroup
- List: `GET /staff/patron-groups`
- Get: `GET /staff/patron-groups/{group_id}`
- Create: `POST /staff/patron-groups`
- Update: `PUT /staff/patron-groups/{group_id}`
- Delete: `DELETE /staff/patron-groups/{group_id}`

### Program
- List: `GET /marketing-hub/programs`, `GET /reading-programs/programs`, `GET /rfid/tags/program`, `GET /school-partnerships/schools/{school_id}/programs`, `GET /usage-statistics/program`
- Get: `GET /reading-programs/programs/{program_id}`
- Create: `POST /partner-collaboration/programs`, `POST /reading-programs/programs`, `POST /rfid/tags/program`, `POST /school-partnerships/schools/{school_id}/programs`, `POST /usage-statistics/program`
- Update: `PUT /reading-programs/programs/{program_id}`
- Delete: `DELETE /reading-programs/programs/{program_id}`

### Room
- List: `GET /rooms`, `GET /staff/rooms`
- Get: `GET /rooms/{room_id}`, `GET /staff/rooms/{room_id:int}`
- Create: `POST /staff/rooms`
- Update: `PUT /staff/rooms/{room_id:int}`
- Delete: `DELETE /staff/rooms/{room_id:int}`

### Rubric
- List: `GET /rubrics`
- Get: `GET /rubrics/{rubric_id}`
- Create: `POST /rubrics`
- Update: `PUT /rubrics/{rubric_id}`
- Delete: `DELETE /rubrics/{rubric_id}`

### Skill
- List: `GET /training/skills`
- Get: `GET /training/skills/{skill_id}`
- Create: `POST /training/skills`
- Update: `PUT /training/skills/{skill_id}`
- Delete: `DELETE /training/skills/{skill_id}`

### Tag
- List: `GET /staff/tags`, `GET /staff/patrons/{patron_id}/tags`
- Get: `GET /staff/patrons/{patron_id}/tags/{tag_id}`
- Create: `POST /staff/tags`, `POST /staff/patrons/{patron_id}/tags`
- Update: `PUT /staff/tags/{tag_id}`
- Delete: `DELETE /staff/tags/{tag_id}`, `DELETE /staff/patrons/{patron_id}/tags/{tag_id}`

### User
- List: `GET /training/skills/{skill_id}/users`, `GET /users`
- Get: `GET /admin/audit/privacy-changes/user/{user_id}`, `GET /gutenberg/downloads/user/{user_id}`, `GET /staff-knowledge/onboarding-checklists/user/{user_id}`, `GET /streaming/checkouts/user/{patron_id}`, `GET /users/{user_id}`
- Create: `POST /users`
- Update: `PUT /users/{user_id}`
- Delete: `DELETE /users/{user_id}`

### Workflow
- List: `GET /staff/workflows`
- Get: `GET /staff/workflows/{workflow_id}`
- Create: `POST /staff/workflows`
- Update: `PUT /staff/workflows/{workflow_id}`
- Delete: `DELETE /staff/workflows/{workflow_id}`
