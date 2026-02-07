"""
Governance Bounded Context

Aggregate Roots:
- BoardMeeting: Meeting lifecycle management (schedule, convene, adjourn)
- Motion: Parliamentary procedure for formal proposals (propose, second, vote)

Domain Events:
- MeetingScheduled, MeetingConvened, MeetingAdjourned
- MotionProposed, MotionSeconded, VoteRecorded, MotionPassed, MotionFailed

Integration Events (published to other contexts):
- MeetingScheduled -> Notification (alert board members)
- MotionPassed -> Finance (authorize budgetary motions)
- MeetingAdjourned -> Notification (publish minutes)
"""
