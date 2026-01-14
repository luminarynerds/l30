"use client";

import { useState, useEffect, useTransition } from "react";
import {
  FileText,
  File,
  Table2,
  Presentation,
  Image,
  Code,
  Link2,
  Download,
  Plus,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  Loader2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
  getResourcesForLesson,
  addResource,
  updateResource,
  deleteResource,
  reorderResources,
  type LessonResource,
  type LessonResourceType,
} from "@/app/actions/lesson-resources";

const RESOURCE_TYPES: { value: LessonResourceType; label: string; icon: typeof FileText }[] = [
  { value: "pdf", label: "PDF", icon: FileText },
  { value: "document", label: "Document", icon: File },
  { value: "spreadsheet", label: "Spreadsheet", icon: Table2 },
  { value: "presentation", label: "Presentation", icon: Presentation },
  { value: "image", label: "Image", icon: Image },
  { value: "code", label: "Code", icon: Code },
  { value: "link", label: "Link", icon: Link2 },
  { value: "download", label: "Download", icon: Download },
  { value: "focus-tool", label: "Focus Tool", icon: Loader2 },
  { value: "checklist", label: "Checklist", icon: FileText },
  { value: "script", label: "Script", icon: FileText },
  { value: "reflection", label: "Reflection", icon: FileText },
];

function getResourceIcon(type: LessonResourceType) {
  const config = RESOURCE_TYPES.find((t) => t.value === type);
  const Icon = config?.icon ?? FileText;
  return <Icon className="h-4 w-4" />;
}

function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function parseFileSize(input: string): number | null {
  if (!input.trim()) return null;
  const match = input.match(/^([\d.]+)\s*(B|KB|MB|GB)?$/i);
  if (!match) return parseInt(input) || null;
  const value = parseFloat(match[1]);
  const unit = (match[2] || "B").toUpperCase();
  switch (unit) {
    case "KB": return Math.round(value * 1024);
    case "MB": return Math.round(value * 1024 * 1024);
    case "GB": return Math.round(value * 1024 * 1024 * 1024);
    default: return Math.round(value);
  }
}

interface ResourceFormData {
  title: string;
  description: string;
  type: LessonResourceType;
  url: string;
  fileSize: string;
  isRequired: boolean;
}

const initialFormData: ResourceFormData = {
  title: "",
  description: "",
  type: "pdf",
  url: "",
  fileSize: "",
  isRequired: false,
};

interface LessonResourcesManagerProps {
  lessonId: string;
  onResourcesChange?: () => void;
}

export function LessonResourcesManager({
  lessonId,
  onResourcesChange,
}: LessonResourcesManagerProps) {
  const [resources, setResources] = useState<LessonResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<LessonResource | null>(null);
  const [formData, setFormData] = useState<ResourceFormData>(initialFormData);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    async function loadResources() {
      setLoading(true);
      const data = await getResourcesForLesson(lessonId);
      setResources(data);
      setLoading(false);
    }
    loadResources();
  }, [lessonId]);

  async function refreshResources() {
    setLoading(true);
    const data = await getResourcesForLesson(lessonId);
    setResources(data);
    setLoading(false);
  }

  function openAddDialog() {
    setEditingResource(null);
    setFormData(initialFormData);
    setDialogOpen(true);
  }

  function openEditDialog(resource: LessonResource) {
    setEditingResource(resource);
    setFormData({
      title: resource.title,
      description: resource.description ?? "",
      type: resource.type,
      url: resource.url,
      fileSize: resource.fileSize ? formatFileSize(resource.fileSize) : "",
      isRequired: resource.isRequired ?? false,
    });
    setDialogOpen(true);
  }

  async function handleSave() {
    startTransition(async () => {
      const data = {
        title: formData.title,
        description: formData.description || undefined,
        type: formData.type,
        url: formData.url,
        fileSize: parseFileSize(formData.fileSize) ?? undefined,
        isRequired: formData.isRequired,
      };

      if (editingResource) {
        await updateResource(editingResource.id, data);
      } else {
        await addResource(lessonId, data);
      }

      await refreshResources();
      setDialogOpen(false);
      onResourcesChange?.();
    });
  }

  async function handleDelete(resourceId: string) {
    startTransition(async () => {
      await deleteResource(resourceId);
      await refreshResources();
      setDeleteConfirmId(null);
      onResourcesChange?.();
    });
  }

  async function handleReorder(resourceId: string, direction: "up" | "down") {
    const currentIndex = resources.findIndex((r) => r.id === resourceId);
    if (currentIndex === -1) return;

    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= resources.length) return;

    const newResources = [...resources];
    [newResources[currentIndex], newResources[targetIndex]] = [
      newResources[targetIndex],
      newResources[currentIndex],
    ];

    setResources(newResources);

    startTransition(async () => {
      await reorderResources(lessonId, newResources.map((r) => r.id));
      onResourcesChange?.();
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Resources ({resources.length})</h3>
        <Button size="sm" onClick={openAddDialog}>
          <Plus className="h-4 w-4 mr-1" />
          Add Resource
        </Button>
      </div>

      {resources.length === 0 ? (
        <div className="text-center py-8 border rounded-lg bg-muted/20">
          <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            No resources added yet
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {resources.map((resource, index) => (
            <div
              key={resource.id}
              className="flex items-center gap-3 p-3 border rounded-lg bg-card hover:bg-accent/50 transition-colors"
            >
              <div className="flex-shrink-0 p-2 rounded bg-muted">
                {getResourceIcon(resource.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium truncate">{resource.title}</span>
                  {resource.isRequired && (
                    <Badge variant="secondary" className="text-xs">
                      Required
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="capitalize">{resource.type}</span>
                  {resource.fileSize && (
                    <>
                      <span>-</span>
                      <span>{formatFileSize(resource.fileSize)}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => handleReorder(resource.id, "up")}
                  disabled={index === 0 || isPending}
                >
                  <ChevronUp className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => handleReorder(resource.id, "down")}
                  disabled={index === resources.length - 1 || isPending}
                >
                  <ChevronDown className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => openEditDialog(resource)}
                  disabled={isPending}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  onClick={() => setDeleteConfirmId(resource.id)}
                  disabled={isPending}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingResource ? "Edit Resource" : "Add Resource"}
            </DialogTitle>
            <DialogDescription>
              {editingResource
                ? "Update the resource details below."
                : "Add a supplementary resource to this lesson."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Title *</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Resource title"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Description</label>
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of the resource"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Type *</label>
              <div className="relative">
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData({ ...formData, type: value as LessonResourceType })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {RESOURCE_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        <span className="flex items-center gap-2">
                          <type.icon className="h-4 w-4" />
                          {type.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">URL *</label>
              <Input
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                placeholder="https://..."
                type="url"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">File Size</label>
              <Input
                value={formData.fileSize}
                onChange={(e) => setFormData({ ...formData, fileSize: e.target.value })}
                placeholder="e.g., 2.5 MB"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Optional. Enter size like &quot;500 KB&quot; or &quot;2.5 MB&quot;
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isRequired"
                checked={formData.isRequired}
                onChange={(e) => setFormData({ ...formData, isRequired: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300"
              />
              <label htmlFor="isRequired" className="text-sm font-medium">
                Required resource
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isPending || !formData.title || !formData.url}
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : null}
              {editingResource ? "Update" : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteConfirmId} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Delete Resource
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this resource? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirmId(null)} disabled={isPending}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : null}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function LessonResourcesList({ resources }: { resources: LessonResource[] }) {
  if (resources.length === 0) return null;

  return (
    <div className="space-y-3">
      <h3 className="font-semibold flex items-center gap-2">
        <FileText className="h-5 w-5" />
        Resources
      </h3>
      <div className="grid gap-2">
        {resources.map((resource) => {
          const isExternal = resource.type === "link";
          const Icon = RESOURCE_TYPES.find((t) => t.value === resource.type)?.icon ?? FileText;

          return (
            <a
              key={resource.id}
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 border rounded-lg hover:bg-accent/50 transition-colors group"
            >
              <div className="flex-shrink-0 p-2 rounded bg-muted">
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium group-hover:text-primary truncate">
                    {resource.title}
                  </span>
                  {resource.isRequired && (
                    <Badge variant="secondary" className="text-xs">
                      Required
                    </Badge>
                  )}
                </div>
                {resource.description && (
                  <p className="text-sm text-muted-foreground line-clamp-1">
                    {resource.description}
                  </p>
                )}
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                  <span className="capitalize">{resource.type}</span>
                  {resource.fileSize && (
                    <>
                      <span>-</span>
                      <span>{formatFileSize(resource.fileSize)}</span>
                    </>
                  )}
                </div>
              </div>
              <div className="flex-shrink-0">
                {isExternal ? (
                  <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                ) : (
                  <Download className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                )}
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
