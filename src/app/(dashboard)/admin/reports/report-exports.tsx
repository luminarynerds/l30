"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Download,
  FileSpreadsheet,
  FileText,
  ChevronDown,
  Users,
  GraduationCap,
  TrendingUp,
  ClipboardCheck,
  Activity,
  Loader2,
} from "lucide-react";
import {
  getEnrollmentReport,
  getCompletionReport,
  getProgressReport,
  getQuizReport,
  getUserActivityReport,
} from "@/app/actions/reports";
import {
  type DateRange,
  type ExportColumn,
  getDateRangeFromPreset,
  formatDateRange,
  generateCSV,
  downloadCSV,
  generatePDFHTML,
  downloadPDF,
  formatDate,
  formatDateTime,
  formatPercent,
  formatMinutes,
} from "@/lib/export-utils";

type ReportTab = "enrollments" | "completions" | "progress" | "quizzes" | "activity";

interface TabConfig {
  id: ReportTab;
  label: string;
  icon: typeof Users;
  description: string;
}

const TABS: TabConfig[] = [
  { id: "enrollments", label: "Enrollments", icon: Users, description: "User enrollment data" },
  { id: "completions", label: "Completions", icon: GraduationCap, description: "Completed courses" },
  { id: "progress", label: "Progress", icon: TrendingUp, description: "Active course progress" },
  { id: "quizzes", label: "Quiz Performance", icon: ClipboardCheck, description: "Quiz attempts and scores" },
  { id: "activity", label: "User Activity", icon: Activity, description: "Daily learning activity" },
];

const DATE_PRESETS = [
  { value: "7days", label: "Last 7 days" },
  { value: "30days", label: "Last 30 days" },
  { value: "90days", label: "Last 90 days" },
  { value: "all", label: "All time" },
];

type ReportData = {
  enrollments: Awaited<ReturnType<typeof getEnrollmentReport>> | null;
  completions: Awaited<ReturnType<typeof getCompletionReport>> | null;
  progress: Awaited<ReturnType<typeof getProgressReport>> | null;
  quizzes: Awaited<ReturnType<typeof getQuizReport>> | null;
  activity: Awaited<ReturnType<typeof getUserActivityReport>> | null;
};

const ENROLLMENT_COLUMNS: ExportColumn[] = [
  { key: "userName", label: "User Name" },
  { key: "userEmail", label: "Email" },
  { key: "courseTitle", label: "Course" },
  { key: "courseCategory", label: "Category" },
  { key: "status", label: "Status" },
  { key: "progress", label: "Progress", format: (v) => formatPercent(v as number) },
  { key: "enrolledAt", label: "Enrolled", format: (v) => formatDate(v as Date) },
  { key: "completedAt", label: "Completed", format: (v) => formatDate(v as Date) },
  { key: "isRequired", label: "Required", format: (v) => (v ? "Yes" : "No") },
];

const COMPLETION_COLUMNS: ExportColumn[] = [
  { key: "userName", label: "User Name" },
  { key: "userEmail", label: "Email" },
  { key: "courseTitle", label: "Course" },
  { key: "courseCategory", label: "Category" },
  { key: "courseDifficulty", label: "Difficulty" },
  { key: "enrolledAt", label: "Enrolled", format: (v) => formatDate(v as Date) },
  { key: "completedAt", label: "Completed", format: (v) => formatDate(v as Date) },
  { key: "daysToComplete", label: "Days to Complete" },
];

const PROGRESS_COLUMNS: ExportColumn[] = [
  { key: "userName", label: "User Name" },
  { key: "userEmail", label: "Email" },
  { key: "courseTitle", label: "Course" },
  { key: "courseCategory", label: "Category" },
  { key: "progress", label: "Progress", format: (v) => formatPercent(v as number) },
  { key: "enrolledAt", label: "Enrolled", format: (v) => formatDate(v as Date) },
  { key: "daysSinceEnrolled", label: "Days Enrolled" },
  { key: "dueDate", label: "Due Date", format: (v) => formatDate(v as Date) },
  { key: "isRequired", label: "Required", format: (v) => (v ? "Yes" : "No") },
];

const QUIZ_COLUMNS: ExportColumn[] = [
  { key: "userName", label: "User Name" },
  { key: "userEmail", label: "Email" },
  { key: "lessonTitle", label: "Quiz" },
  { key: "courseTitle", label: "Course" },
  { key: "score", label: "Score", format: (v) => formatPercent(v as number) },
  { key: "passed", label: "Passed", format: (v) => (v ? "Yes" : "No") },
  { key: "correctAnswers", label: "Correct" },
  { key: "totalQuestions", label: "Total Questions" },
  { key: "attemptNumber", label: "Attempt #" },
  { key: "completedAt", label: "Date", format: (v) => formatDateTime(v as Date) },
];

const ACTIVITY_COLUMNS: ExportColumn[] = [
  { key: "date", label: "Date", format: (v) => formatDate(v as Date) },
  { key: "userName", label: "User Name" },
  { key: "userEmail", label: "Email" },
  { key: "minutesLearned", label: "Time Spent", format: (v) => formatMinutes(v as number) },
  { key: "lessonsCompleted", label: "Lessons Completed" },
];

export function ReportExports() {
  const [activeTab, setActiveTab] = useState<ReportTab>("enrollments");
  const [datePreset, setDatePreset] = useState("30days");
  const [isPending, startTransition] = useTransition();
  const [reportData, setReportData] = useState<ReportData>({
    enrollments: null,
    completions: null,
    progress: null,
    quizzes: null,
    activity: null,
  });
  const [loadingTab, setLoadingTab] = useState<ReportTab | null>(null);

  const dateRange = getDateRangeFromPreset(datePreset);

  const loadReport = async (tab: ReportTab) => {
    setLoadingTab(tab);
    startTransition(async () => {
      try {
        switch (tab) {
          case "enrollments": {
            const enrollmentData = await getEnrollmentReport(dateRange);
            setReportData((prev) => ({ ...prev, enrollments: enrollmentData }));
            break;
          }
          case "completions": {
            const completionData = await getCompletionReport(dateRange);
            setReportData((prev) => ({ ...prev, completions: completionData }));
            break;
          }
          case "progress": {
            const progressData = await getProgressReport(dateRange);
            setReportData((prev) => ({ ...prev, progress: progressData }));
            break;
          }
          case "quizzes": {
            const quizData = await getQuizReport(dateRange);
            setReportData((prev) => ({ ...prev, quizzes: quizData }));
            break;
          }
          case "activity": {
            const activityData = await getUserActivityReport(dateRange);
            setReportData((prev) => ({ ...prev, activity: activityData }));
            break;
          }
        }
      } finally {
        setLoadingTab(null);
      }
    });
  };

  const handleTabChange = (tab: ReportTab) => {
    setActiveTab(tab);
    if (!reportData[tab]) {
      loadReport(tab);
    }
  };

  const handleDateChange = (preset: string) => {
    setDatePreset(preset);
    setReportData({
      enrollments: null,
      completions: null,
      progress: null,
      quizzes: null,
      activity: null,
    });
    setTimeout(() => loadReport(activeTab), 0);
  };

  const handleExportCSV = () => {
    const data = getCurrentData();
    if (!data) return;

    const columns = getColumnsForTab(activeTab);
    const csv = generateCSV(data as Record<string, unknown>[], columns);
    const filename = `${activeTab}-report-${new Date().toISOString().split("T")[0]}.csv`;
    downloadCSV(csv, filename);
  };

  const handleExportPDF = () => {
    const data = getCurrentData();
    const summary = getCurrentSummary();
    if (!data) return;

    const columns = getColumnsForTab(activeTab);
    const tabConfig = TABS.find((t) => t.id === activeTab);
    const title = `${tabConfig?.label || "Report"} - ${formatDateRange(dateRange)}`;

    const summaryItems = summary ? Object.entries(summary).map(([key, value]) => ({
      label: formatLabel(key),
      value: typeof value === "object" ? JSON.stringify(value) : String(value),
    })) : undefined;

    const html = generatePDFHTML(title, data as Record<string, unknown>[], columns, summaryItems);
    downloadPDF(html, `${activeTab}-report.pdf`);
  };

  const getCurrentData = () => {
    const current = reportData[activeTab];
    return current?.data || null;
  };

  const getCurrentSummary = () => {
    const current = reportData[activeTab];
    return current?.summary || null;
  };

  const getColumnsForTab = (tab: ReportTab): ExportColumn[] => {
    switch (tab) {
      case "enrollments": return ENROLLMENT_COLUMNS;
      case "completions": return COMPLETION_COLUMNS;
      case "progress": return PROGRESS_COLUMNS;
      case "quizzes": return QUIZ_COLUMNS;
      case "activity": return ACTIVITY_COLUMNS;
    }
  };

  const formatLabel = (key: string): string => {
    return key
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  };

  const currentData = getCurrentData();
  const currentSummary = getCurrentSummary();
  const isLoading = loadingTab === activeTab;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <Button
                key={tab.id}
                variant={isActive ? "default" : "outline"}
                size="sm"
                onClick={() => handleTabChange(tab.id)}
                className="whitespace-nowrap"
              >
                <Icon className="h-4 w-4 mr-1.5" />
                {tab.label}
              </Button>
            );
          })}
        </div>

        <div className="flex gap-2">
          <div className="relative w-40">
            <Select value={datePreset} onValueChange={handleDateChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select period" />
              </SelectTrigger>
              <SelectContent>
                {DATE_PRESETS.map((preset) => (
                  <SelectItem key={preset.value} value={preset.value}>
                    {preset.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" disabled={!currentData || currentData.length === 0}>
                <Download className="h-4 w-4 mr-2" />
                Export
                <ChevronDown className="h-4 w-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExportCSV}>
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Export as CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportPDF}>
                <FileText className="h-4 w-4 mr-2" />
                Export as PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {currentSummary && (
        <div className="grid gap-4 md:grid-cols-4">
          {Object.entries(currentSummary)
            .filter(([key]) => typeof currentSummary[key as keyof typeof currentSummary] !== "object")
            .slice(0, 4)
            .map(([key, value]) => (
              <Card key={key}>
                <CardHeader className="pb-2">
                  <CardDescription>{formatLabel(key)}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{String(value)}</div>
                </CardContent>
              </Card>
            ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{TABS.find((t) => t.id === activeTab)?.label}</CardTitle>
          <CardDescription>
            {TABS.find((t) => t.id === activeTab)?.description} - {formatDateRange(dateRange)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : !currentData ? (
            <div className="text-center py-12">
              <Button onClick={() => loadReport(activeTab)}>Load Report</Button>
            </div>
          ) : currentData.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No data available for the selected period
            </div>
          ) : (
            <ReportTable tab={activeTab} data={currentData} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ReportTable({ tab, data }: { tab: ReportTab; data: unknown[] }) {
  switch (tab) {
    case "enrollments":
      return <EnrollmentsTable data={data as Awaited<ReturnType<typeof getEnrollmentReport>>["data"]} />;
    case "completions":
      return <CompletionsTable data={data as Awaited<ReturnType<typeof getCompletionReport>>["data"]} />;
    case "progress":
      return <ProgressTable data={data as Awaited<ReturnType<typeof getProgressReport>>["data"]} />;
    case "quizzes":
      return <QuizzesTable data={data as Awaited<ReturnType<typeof getQuizReport>>["data"]} />;
    case "activity":
      return <ActivityTable data={data as Awaited<ReturnType<typeof getUserActivityReport>>["data"]} />;
  }
}

function EnrollmentsTable({ data }: { data: Awaited<ReturnType<typeof getEnrollmentReport>>["data"] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>User</TableHead>
          <TableHead>Course</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Progress</TableHead>
          <TableHead>Enrolled</TableHead>
          <TableHead>Required</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.slice(0, 50).map((row) => (
          <TableRow key={row.id}>
            <TableCell>
              <div className="font-medium">{row.userName || "Unknown"}</div>
              <div className="text-sm text-muted-foreground">{row.userEmail}</div>
            </TableCell>
            <TableCell>
              <div className="font-medium">{row.courseTitle}</div>
              <div className="text-sm text-muted-foreground">{row.courseCategory}</div>
            </TableCell>
            <TableCell>
              <Badge variant={row.status === "completed" ? "default" : row.status === "active" ? "secondary" : "outline"}>
                {row.status}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <Progress value={row.progress ?? 0} className="w-16 h-2" />
                <span className="text-sm">{row.progress ?? 0}%</span>
              </div>
            </TableCell>
            <TableCell className="text-sm">{formatDate(row.enrolledAt)}</TableCell>
            <TableCell>{row.isRequired && <Badge variant="outline">Required</Badge>}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function CompletionsTable({ data }: { data: Awaited<ReturnType<typeof getCompletionReport>>["data"] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>User</TableHead>
          <TableHead>Course</TableHead>
          <TableHead>Difficulty</TableHead>
          <TableHead>Completed</TableHead>
          <TableHead>Days to Complete</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.slice(0, 50).map((row) => (
          <TableRow key={row.id}>
            <TableCell>
              <div className="font-medium">{row.userName || "Unknown"}</div>
              <div className="text-sm text-muted-foreground">{row.userEmail}</div>
            </TableCell>
            <TableCell>
              <div className="font-medium">{row.courseTitle}</div>
              <div className="text-sm text-muted-foreground">{row.courseCategory}</div>
            </TableCell>
            <TableCell>
              <Badge variant="outline">{row.courseDifficulty}</Badge>
            </TableCell>
            <TableCell className="text-sm">{formatDate(row.completedAt)}</TableCell>
            <TableCell>{row.daysToComplete ?? "-"} days</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function ProgressTable({ data }: { data: Awaited<ReturnType<typeof getProgressReport>>["data"] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>User</TableHead>
          <TableHead>Course</TableHead>
          <TableHead>Progress</TableHead>
          <TableHead>Enrolled</TableHead>
          <TableHead>Due Date</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.slice(0, 50).map((row) => (
          <TableRow key={row.id}>
            <TableCell>
              <div className="font-medium">{row.userName || "Unknown"}</div>
              <div className="text-sm text-muted-foreground">{row.userEmail}</div>
            </TableCell>
            <TableCell>
              <div className="font-medium">{row.courseTitle}</div>
              <div className="text-sm text-muted-foreground">{row.courseCategory}</div>
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <Progress value={row.progress ?? 0} className="w-20 h-2" />
                <span className="text-sm font-medium">{row.progress ?? 0}%</span>
              </div>
            </TableCell>
            <TableCell>
              <div className="text-sm">{formatDate(row.enrolledAt)}</div>
              <div className="text-xs text-muted-foreground">{row.daysSinceEnrolled} days ago</div>
            </TableCell>
            <TableCell>
              {row.dueDate ? (
                <Badge variant={new Date(row.dueDate) < new Date() ? "destructive" : "secondary"}>
                  {formatDate(row.dueDate)}
                </Badge>
              ) : (
                "-"
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function QuizzesTable({ data }: { data: Awaited<ReturnType<typeof getQuizReport>>["data"] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>User</TableHead>
          <TableHead>Quiz</TableHead>
          <TableHead>Score</TableHead>
          <TableHead>Result</TableHead>
          <TableHead>Attempt</TableHead>
          <TableHead>Date</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.slice(0, 50).map((row) => (
          <TableRow key={row.id}>
            <TableCell>
              <div className="font-medium">{row.userName || "Unknown"}</div>
              <div className="text-sm text-muted-foreground">{row.userEmail}</div>
            </TableCell>
            <TableCell>
              <div className="font-medium">{row.lessonTitle}</div>
              <div className="text-sm text-muted-foreground">{row.courseTitle}</div>
            </TableCell>
            <TableCell>
              <div className="font-medium">{row.score}%</div>
              <div className="text-xs text-muted-foreground">
                {row.correctAnswers}/{row.totalQuestions} correct
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={row.passed ? "default" : "destructive"}>
                {row.passed ? "Passed" : "Failed"}
              </Badge>
            </TableCell>
            <TableCell>#{row.attemptNumber}</TableCell>
            <TableCell className="text-sm">{formatDateTime(row.completedAt)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function ActivityTable({ data }: { data: Awaited<ReturnType<typeof getUserActivityReport>>["data"] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>User</TableHead>
          <TableHead>Time Spent</TableHead>
          <TableHead>Lessons Completed</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.slice(0, 50).map((row, idx) => (
          <TableRow key={idx}>
            <TableCell className="font-medium">{formatDate(row.date)}</TableCell>
            <TableCell>
              <div className="font-medium">{row.userName || "Unknown"}</div>
              <div className="text-sm text-muted-foreground">{row.userEmail}</div>
            </TableCell>
            <TableCell>{formatMinutes(row.minutesLearned)}</TableCell>
            <TableCell>{row.lessonsCompleted}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
