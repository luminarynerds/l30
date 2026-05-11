/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Patron Session Details Card
 *
 * Display past session details with notes, resources, and impact recorded.
 */

import { useState } from 'react'
import {
  FileText,
  Download,
  TrendingUp,
  BookOpen,
  Award,
  MessageSquare,
  Calendar,
  Clock,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/Button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { format } from 'date-fns'
import * as techBookingAPI from '@/api/tech-booking-api'

interface PatronSessionDetailsCardProps {
  booking: techBookingAPI.BookingDetailResponse
}

export function PatronSessionDetailsCard({
  booking,
}: PatronSessionDetailsCardProps) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null)

  const startTime = new Date(booking.start_time)
  const impact = booking.impact_tracking
  const confidenceImprovement = impact
    ? impact.confidence_after && impact.confidence_before
      ? impact.confidence_after - impact.confidence_before
      : 0
    : 0

  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <CardHeader className="bg-gradient-to-r from-blue-50 to-lsc-rose/10 dark:from-blue-900/20 dark:to-lsc-rose/20 pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">
              {booking.topic.replace(/_/g, ' ')}
            </CardTitle>
            <div className="flex items-center gap-2 mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <Calendar className="w-4 h-4" />
              {format(startTime, 'MMM d, yyyy')}
              <Clock className="w-4 h-4 ml-3" />
              {format(startTime, 'h:mm a')}
            </div>
          </div>
          <Badge
            variant={booking.status === 'completed' ? 'default' : 'secondary'}
          >
            {booking.status.replace(/_/g, ' ')}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {/* Quick Stats */}
        {impact && (
          <div className="grid grid-cols-2 gap-3 p-3 bg-status-success-50 dark:bg-status-success-900/20 rounded-lg border border-status-success-200 dark:border-status-success-800">
            <div className="text-center">
              <div className="text-2xl font-bold text-status-success-600">
                +{confidenceImprovement}
              </div>
              <div className="text-xs text-status-success-700 dark:text-status-success-300">Confidence Level</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-status-success-600">
                {impact.satisfaction_rating || '-'}
              </div>
              <div className="text-xs text-status-success-700 dark:text-status-success-300">Satisfaction</div>
            </div>
            {impact.goal_achieved && (
              <div className="col-span-2 text-center">
                <Badge className="bg-status-success-600">✓ Goal Achieved</Badge>
              </div>
            )}
          </div>
        )}

        {/* Session Notes */}
        {booking.session_notes && booking.session_notes.length > 0 && (
          <Collapsible
            open={expandedSection === 'notes'}
            onOpenChange={(open) =>
              setExpandedSection(open ? 'notes' : null)
            }
          >
            <CollapsibleTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
              >
                <FileText className="w-4 h-4 mr-2" />
                Session Notes ({booking.session_notes.length})
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-3 mt-3">
              {booking.session_notes.map((note) => (
                <div key={note.id} className="p-3 bg-earth-50 dark:bg-earth-900 rounded border dark:border-earth-700">
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">{note.content}</p>
                  {note.topics_covered && note.topics_covered.length > 0 && (
                    <div className="mb-2">
                      <div className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        Topics Covered:
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {note.topics_covered.map((topic) => (
                          <Badge key={topic} variant="secondary" className="text-xs">
                            {topic}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {note.patron_comprehension_level && (
                    <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                      Comprehension Level: {note.patron_comprehension_level}/5
                    </div>
                  )}
                </div>
              ))}
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Resources */}
        {booking.resources && booking.resources.length > 0 && (
          <Collapsible
            open={expandedSection === 'resources'}
            onOpenChange={(open) =>
              setExpandedSection(open ? 'resources' : null)
            }
          >
            <CollapsibleTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Resources ({booking.resources.length})
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2 mt-3">
              {booking.resources.map((resource) => (
                <div
                  key={resource.id}
                  className="p-3 bg-earth-50 dark:bg-earth-800/20 rounded border border-lsc-border dark:border-earth-700 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-medium text-sm text-lsc-dark dark:text-lsc-cream">
                      {resource.title}
                    </div>
                    {resource.description && (
                      <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                        {resource.description}
                      </div>
                    )}
                    {resource.sent_to_patron && (
                      <div className="text-xs text-status-success-700 dark:text-status-success-300 mt-1">
                        ✓ Sent {resource.sent_at ? format(new Date(resource.sent_at), 'MMM d') : 'to you'}
                      </div>
                    )}
                  </div>
                  {resource.resource_url && (
                    <a
                      href={resource.resource_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-shrink-0 inline-flex items-center justify-center gap-2 px-3 py-2 text-sm min-h-[44px] bg-transparent text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/30 border-none rounded-lg font-medium transition-all"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ))}
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Impact Summary */}
        {impact && (
          <Collapsible
            open={expandedSection === 'impact'}
            onOpenChange={(open) =>
              setExpandedSection(open ? 'impact' : null)
            }
          >
            <CollapsibleTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                Impact & Growth
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-3 mt-3">
              {impact.skills_learned && impact.skills_learned.length > 0 && (
                <div>
                  <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                    <Award className="w-4 h-4" />
                    Skills Learned
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {impact.skills_learned.map((skill) => (
                      <Badge key={skill} className="bg-category-100 dark:bg-category-900/30 text-category-800 dark:text-category-300">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {impact.patron_feedback && (
                <div>
                  <div className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Your Feedback
                  </div>
                  <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic">
                    "{impact.patron_feedback}"
                  </div>
                </div>
              )}

              <div className="p-3 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded border border-lsc-rose/30 dark:border-lsc-rose/30">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-lsc-dark/70 dark:text-lsc-cream/70">Before</div>
                    <div className="text-lg font-bold text-lsc-rose">
                      {impact.confidence_before || '-'}/5
                    </div>
                  </div>
                  <div>
                    <div className="text-lsc-dark/70 dark:text-lsc-cream/70">After</div>
                    <div className="text-lg font-bold text-status-success-600">
                      {impact.confidence_after || '-'}/5
                    </div>
                  </div>
                </div>
              </div>

              {impact.staff_recommendation && (
                <div className="p-3 bg-status-warning-50 dark:bg-status-warning-900/20 rounded border border-status-warning-200 dark:border-status-warning-800 text-sm">
                  <div className="font-semibold text-status-warning-900 dark:text-status-warning-100 mb-1">
                    Recommendation for Follow-up
                  </div>
                  <div className="text-status-warning-800 dark:text-status-warning-300">{impact.staff_recommendation}</div>
                </div>
              )}

              {impact.interested_in_future_sessions && (
                <Badge className="w-full justify-center bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-rose-light">
                  Interested in Future Sessions
                </Badge>
              )}
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  )
}

export default PatronSessionDetailsCard
