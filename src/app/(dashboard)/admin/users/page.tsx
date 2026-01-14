"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Search,
  MoreVertical,
  Shield,
  GraduationCap,
  UserCog,
  BookOpen,
  CheckCircle,
  Clock,
  Calendar,
  Loader2,
  X,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getAllUsers,
  updateUserRole,
  getUserDetails,
  assignCourseToUser,
  removeUserEnrollment,
  getAssignableCourses,
  bulkAssignCourse,
  bulkUpdateRole,
  createUser,
} from "@/app/actions/user-management";
import { Checkbox } from "@/components/ui/checkbox";

type UserWithStats = Awaited<ReturnType<typeof getAllUsers>>[number];
type UserDetails = Awaited<ReturnType<typeof getUserDetails>>;
type Course = Awaited<ReturnType<typeof getAssignableCourses>>[number];

const roleConfig = {
  admin: { label: "Admin", icon: Shield, color: "text-red-600 bg-red-50" },
  instructor: { label: "Instructor", icon: UserCog, color: "text-blue-600 bg-blue-50" },
  learner: { label: "Learner", icon: GraduationCap, color: "text-green-600 bg-green-50" },
};

interface CreateUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUserCreated: () => void;
  onError: (message: string | null) => void;
}

function CreateUserDialog({
  open,
  onOpenChange,
  onUserCreated,
  onError,
}: CreateUserDialogProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("learner");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const reset = () => {
    setName("");
    setEmail("");
    setRole("learner");
    onError(null);
  };

  const handleClose = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      reset();
    }
  };

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim()) {
      onError("Name and email are required to create a user.");
      return;
    }
    setIsSubmitting(true);
    onError(null);
    try {
      await createUser({
        email: email.trim(),
        name: name.trim(),
        role: role as "learner" | "instructor" | "admin",
      });
      handleClose(false);
      onUserCreated();
    } catch (err: any) {
      console.error("Failed to create user:", err);
      onError(
        err?.message ||
          "Could not create user. Please check configuration and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add new user</DialogTitle>
            <DialogDescription>
              Create a new learner, instructor, or admin. They will be able to
              sign in with this email address once credentials are configured.
            </DialogDescription>
          </DialogHeader>
        <div className="space-y-4 px-6 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="create-name">
              Name
            </label>
            <Input
              id="create-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              autoComplete="name"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="create-email">
              Email
            </label>
            <Input
              id="create-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.org"
              autoComplete="email"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Role</label>
            <Select
              value={role}
              onValueChange={setRole}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="learner">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4" />
                    Learner
                  </div>
                </SelectItem>
                <SelectItem value="instructor">
                  <div className="flex items-center gap-2">
                    <UserCog className="h-4 w-4" />
                    Instructor
                  </div>
                </SelectItem>
                <SelectItem value="admin">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Admin
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => handleClose(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create user"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<UserWithStats[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserWithStats[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // User details modal
  const [selectedUser, setSelectedUser] = useState<UserDetails | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Course assignment modal
  const [assignOpen, setAssignOpen] = useState(false);
  const [assigningUserId, setAssigningUserId] = useState<string | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>("");
  const [assigning, setAssigning] = useState(false);

  // Bulk selection state
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());

  // Bulk assign modal
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [bulkAssigning, setBulkAssigning] = useState(false);
  const [bulkCourse, setBulkCourse] = useState<string>("");
  const [bulkDueDate, setBulkDueDate] = useState<string>("");

  // Bulk role change modal
  const [bulkRoleOpen, setBulkRoleOpen] = useState(false);
  const [bulkRole, setBulkRole] = useState<string>("");
  const [bulkRoleChanging, setBulkRoleChanging] = useState(false);

  // Create user modal state
  const [createOpen, setCreateOpen] = useState(false);

  // Remove enrollment confirmation
  const [removeConfirmOpen, setRemoveConfirmOpen] = useState(false);
  const [pendingEnrollment, setPendingEnrollment] = useState<{
    id: string;
    courseTitle: string;
    dueDate?: string | null;
  } | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    let result = users;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (u) =>
          u.email.toLowerCase().includes(q) ||
          u.name?.toLowerCase().includes(q)
      );
    }
    if (roleFilter !== "all") {
      result = result.filter((u) => u.role === roleFilter);
    }
    setFilteredUsers(result);
  }, [users, searchQuery, roleFilter]);

  const loadUsers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAllUsers();
      setUsers(data);
      setFilteredUsers(data);
    } catch (error) {
      console.error("Failed to load users:", error);
      setError("Could not load users. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewDetails = async (userId: string) => {
    setLoadingDetails(true);
    setDetailsOpen(true);
    try {
      const details = await getUserDetails(userId);
      setSelectedUser(details);
    } catch (error) {
      console.error("Failed to load user details:", error);
      setError("Could not load user details. Please try again.");
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    startTransition(async () => {
      try {
        await updateUserRole(userId, newRole);
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
        );
      } catch (error) {
        console.error("Failed to update role:", error);
        setError("Could not update user role. Please try again.");
      }
    });
  };

  const openAssignModal = async (userId: string) => {
    setAssigningUserId(userId);
    setSelectedCourse("");
    setDueDate("");
    setAssignOpen(true);
    try {
      const coursesData = await getAssignableCourses();
      setCourses(coursesData);
    } catch (error) {
      console.error("Failed to load courses:", error);
      setError("Could not load courses. Please try again.");
    }
  };

  const handleAssignCourse = async () => {
    if (!assigningUserId || !selectedCourse) return;
    setAssigning(true);
    try {
      await assignCourseToUser(assigningUserId, selectedCourse, {
        dueDate: dueDate ? new Date(dueDate) : undefined,
        isRequired: true,
      });
      setAssignOpen(false);
      // Refresh user details if open
      if (selectedUser && selectedUser.id === assigningUserId) {
        const details = await getUserDetails(assigningUserId);
        setSelectedUser(details);
      }
      loadUsers();
    } catch (error) {
      console.error("Failed to assign course:", error);
      setError("Could not assign course. Please try again.");
    } finally {
      setAssigning(false);
    }
  };

  const openRemoveEnrollmentDialog = (enrollment: {
    id: string;
    course: { title: string };
    dueDate?: Date | null;
  }) => {
    const dueDateString = enrollment.dueDate
      ? new Date(enrollment.dueDate).toISOString()
      : null;
    setPendingEnrollment({
      id: enrollment.id,
      courseTitle: enrollment.course.title,
      dueDate: dueDateString,
    });
    setRemoveConfirmOpen(true);
  };

  const confirmRemoveEnrollment = async () => {
    if (!pendingEnrollment) return;
    const enrollmentId = pendingEnrollment.id;
    try {
      await removeUserEnrollment(enrollmentId);
      if (selectedUser) {
        setSelectedUser({
          ...selectedUser,
          enrollments: selectedUser.enrollments.filter((e) => e.id !== enrollmentId),
        });
      }
      loadUsers();
    } catch (error) {
      console.error("Failed to remove enrollment:", error);
      setError("Could not remove enrollment. Please try again.");
    } finally {
      setRemoveConfirmOpen(false);
      setPendingEnrollment(null);
    }
  };

  // Bulk selection handlers
  const toggleSelectAll = () => {
    if (selectedUserIds.size === filteredUsers.length) {
      setSelectedUserIds(new Set());
    } else {
      setSelectedUserIds(new Set(filteredUsers.map((u) => u.id)));
    }
  };

  const toggleSelectUser = (userId: string) => {
    const next = new Set(selectedUserIds);
    if (next.has(userId)) {
      next.delete(userId);
    } else {
      next.add(userId);
    }
    setSelectedUserIds(next);
  };

  const clearSelection = () => {
    setSelectedUserIds(new Set());
  };

  const openBulkAssignModal = async () => {
    setBulkCourse("");
    setBulkDueDate("");
    setBulkAssignOpen(true);
    try {
      const coursesData = await getAssignableCourses();
      setCourses(coursesData);
    } catch (error) {
      console.error("Failed to load courses:", error);
      setError("Could not load courses. Please try again.");
    }
  };

  const handleBulkAssign = async () => {
    if (!bulkCourse || selectedUserIds.size === 0) return;
    setBulkAssigning(true);
    try {
      await bulkAssignCourse(Array.from(selectedUserIds), bulkCourse, {
        dueDate: bulkDueDate ? new Date(bulkDueDate) : undefined,
        isRequired: true,
      });
      setBulkAssignOpen(false);
      clearSelection();
      loadUsers();
    } catch (error) {
      console.error("Failed to bulk assign course:", error);
      setError("Could not bulk assign course. Please try again.");
    } finally {
      setBulkAssigning(false);
    }
  };

  const openBulkRoleModal = () => {
    setBulkRole("");
    setBulkRoleOpen(true);
  };

  const handleBulkRoleChange = async () => {
    if (!bulkRole || selectedUserIds.size === 0) return;
    setBulkRoleChanging(true);
    try {
      await bulkUpdateRole(Array.from(selectedUserIds), bulkRole);
      setBulkRoleOpen(false);
      clearSelection();
      loadUsers();
    } catch (error) {
      console.error("Failed to bulk update roles:", error);
      setError("Could not bulk update roles. Please try again.");
    } finally {
      setBulkRoleChanging(false);
    }
  };

  const stats = {
    total: users.length,
    admins: users.filter((u) => u.role === "admin").length,
    instructors: users.filter((u) => u.role === "instructor").length,
    learners: users.filter((u) => u.role === "learner").length,
  };

  const assigningUser =
    assigningUserId ? users.find((u) => u.id === assigningUserId) : undefined;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10">
            <Users className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">User Management</h1>
            <p className="text-muted-foreground">
              Showing {filteredUsers.length} of {stats.total} users
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="default"
            onClick={() => setCreateOpen(true)}
            className="gap-2"
          >
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Add User</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>
      </div>

      {error && (
        <div
          className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          <AlertTriangle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total Users</p>
              </div>
              <Users className="h-8 w-8 text-muted-foreground opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-red-50 border-red-100">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{stats.admins}</p>
                <p className="text-sm text-muted-foreground">Admins</p>
              </div>
              <Shield className="h-8 w-8 text-red-600 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-100">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{stats.instructors}</p>
                <p className="text-sm text-muted-foreground">Instructors</p>
              </div>
              <UserCog className="h-8 w-8 text-blue-600 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-green-50 border-green-100">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{stats.learners}</p>
                <p className="text-sm text-muted-foreground">Learners</p>
              </div>
              <GraduationCap className="h-8 w-8 text-green-600 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or email..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search users by name or email"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="admin">Admins</SelectItem>
            <SelectItem value="instructor">Instructors</SelectItem>
            <SelectItem value="learner">Learners</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Bulk Actions Bar */}
      {selectedUserIds.size > 0 && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-primary text-primary-foreground rounded-lg shadow-lg px-6 py-3 flex items-center gap-4"
          role="status"
          aria-live="polite"
          aria-label="Bulk user actions"
        >
          <span className="font-medium">
            {selectedUserIds.size} user{selectedUserIds.size > 1 ? "s" : ""} selected
          </span>
          <div className="h-4 w-px bg-primary-foreground/30" />
          <Button
            size="sm"
            variant="secondary"
            onClick={openBulkAssignModal}
          >
            <BookOpen className="h-4 w-4 mr-2" />
            Assign course to selected
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={openBulkRoleModal}
          >
            <UserCog className="h-4 w-4 mr-2" />
            Change role
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-primary-foreground hover:bg-primary-foreground/20"
            onClick={clearSelection}
          >
            <X className="h-4 w-4 mr-2" />
            Clear
          </Button>
        </div>
      )}

      {/* Users Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">
                <Checkbox
                  checked={filteredUsers.length > 0 && selectedUserIds.size === filteredUsers.length}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Select all users"
                />
              </TableHead>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Enrollments</TableHead>
              <TableHead>Completed</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  {searchQuery || roleFilter !== "all"
                    ? "No users match these filters"
                    : "No users found yet"}
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => {
                const role = roleConfig[user.role as keyof typeof roleConfig] || roleConfig.learner;
                const RoleIcon = role.icon;
                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedUserIds.has(user.id)}
                        onCheckedChange={() => toggleSelectUser(user.id)}
                        aria-label={`Select ${user.name || user.email}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center text-sm font-medium">
                          {user.name?.charAt(0).toUpperCase() || user.email.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium">{user.name || "Unnamed"}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={role.color}>
                        <RoleIcon className="h-3 w-3 mr-1" />
                        {role.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                        {user.enrollmentCount}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        {user.completedCourses}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.createdAt
                        ? new Date(user.createdAt).toLocaleDateString()
                        : "-"}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleViewDetails(user.id)}>
                            <Users className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openAssignModal(user.id)}>
                            <BookOpen className="h-4 w-4 mr-2" />
                            Assign Course
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuLabel>Change Role</DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => handleRoleChange(user.id, "learner")}
                            disabled={user.role === "learner" || isPending}
                          >
                            <GraduationCap className="h-4 w-4 mr-2" />
                            Learner
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleRoleChange(user.id, "instructor")}
                            disabled={user.role === "instructor" || isPending}
                          >
                            <UserCog className="h-4 w-4 mr-2" />
                            Instructor
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleRoleChange(user.id, "admin")}
                            disabled={user.role === "admin" || isPending}
                          >
                            <Shield className="h-4 w-4 mr-2" />
                            Admin
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* User Details Modal */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Person record</DialogTitle>
            <DialogDescription>
              See this person&apos;s courses and make gentle updates.
            </DialogDescription>
          </DialogHeader>
          {loadingDetails ? (
            <div className="py-8 text-center">
              <Loader2 className="h-6 w-6 animate-spin mx-auto" />
            </div>
          ) : selectedUser ? (
            <div className="space-y-6">
              {/* User info */}
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center text-2xl font-medium">
                  {selectedUser.name?.charAt(0).toUpperCase() || selectedUser.email.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{selectedUser.name || "Unnamed"}</h3>
                  <p className="text-muted-foreground">{selectedUser.email}</p>
                  <Badge variant="secondary" className="mt-1">
                    {selectedUser.role}
                  </Badge>
                </div>
              </div>

              {/* Enrollments */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold">
                    Courses ({selectedUser.enrollments.length})
                  </h4>
                  <Button size="sm" onClick={() => openAssignModal(selectedUser.id)}>
                    Assign course
                  </Button>
                </div>
                {selectedUser.enrollments.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No courses yet. Use &quot;Assign course&quot; to get them started.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedUser.enrollments.map((enrollment) => (
                      <Card key={enrollment.id}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className="font-medium">{enrollment.course.title}</p>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {enrollment.progress}% complete
                                </span>
                                <Badge variant={enrollment.status === "completed" ? "default" : "secondary"}>
                                  {enrollment.status}
                                </Badge>
                                {enrollment.isRequired && (
                                  <Badge variant="outline">Required</Badge>
                                )}
                                {enrollment.dueDate && (
                                  <span className="flex items-center gap-1">
                                    <Calendar className="h-3 w-3" />
                                    Due: {new Date(enrollment.dueDate).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openRemoveEnrollmentDialog(enrollment)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Remove Enrollment Confirm Modal */}
      <Dialog open={removeConfirmOpen} onOpenChange={setRemoveConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove course enrollment</DialogTitle>
            <DialogDescription>
              {pendingEnrollment
                ? `This will remove "${pendingEnrollment.courseTitle}" from the user's enrollments.`
                : "This will remove the selected course from the user's enrollments."}
            </DialogDescription>
          </DialogHeader>
          {pendingEnrollment && (
            <div className="space-y-2 text-sm text-muted-foreground py-2">
              {pendingEnrollment.dueDate && (
                <p>
                  Due date:{" "}
                  {new Date(pendingEnrollment.dueDate).toLocaleDateString()}
                </p>
              )}
              <p>You can re-assign this course later if needed.</p>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setRemoveConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmRemoveEnrollment}>
              Remove
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Assign Course Modal */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign course</DialogTitle>
            <DialogDescription>
              Choose a course to add for{" "}
              {assigningUser?.name || assigningUser?.email || "this person"}.
              You can set a due date if there is a target timeframe.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Course</label>
              <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a course" />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Due Date (optional)</label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setAssignOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAssignCourse} disabled={!selectedCourse || assigning}>
                {assigning ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  "Assign course"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Assign Course Modal */}
      <Dialog open={bulkAssignOpen} onOpenChange={setBulkAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign course to selected people</DialogTitle>
            <DialogDescription>
              Choose one course to assign to {selectedUserIds.size} selected
              user{selectedUserIds.size > 1 ? "s" : ""}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Course</label>
              <Select value={bulkCourse} onValueChange={setBulkCourse}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a course" />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Due Date (optional)</label>
              <Input
                type="date"
                value={bulkDueDate}
                onChange={(e) => setBulkDueDate(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setBulkAssignOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleBulkAssign} disabled={!bulkCourse || bulkAssigning}>
                {bulkAssigning ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  `Assign to ${selectedUserIds.size} user${selectedUserIds.size > 1 ? "s" : ""}`
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Role Change Modal */}
      <Dialog open={bulkRoleOpen} onOpenChange={setBulkRoleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update roles</DialogTitle>
            <DialogDescription>
              Change the role for {selectedUserIds.size} selected
              user{selectedUserIds.size > 1 ? "s" : ""}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">New Role</label>
              <Select value={bulkRole} onValueChange={setBulkRole}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="learner">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-4 w-4" />
                      Learner
                    </div>
                  </SelectItem>
                  <SelectItem value="instructor">
                    <div className="flex items-center gap-2">
                      <UserCog className="h-4 w-4" />
                      Instructor
                    </div>
                  </SelectItem>
                  <SelectItem value="admin">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      Admin
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setBulkRoleOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleBulkRoleChange} disabled={!bulkRole || bulkRoleChanging}>
                {bulkRoleChanging ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  `Update ${selectedUserIds.size} user${selectedUserIds.size > 1 ? "s" : ""}`
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <CreateUserDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onUserCreated={loadUsers}
        onError={setError}
      />
    </div>
  );
}
