"use client";

import { useEffect, useState, useTransition, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  createLessonVariant,
  deleteLessonVariant,
  getLessonVariants,
  updateLessonVariant,
  reorderLessonVariants,
  type LessonVariant,
} from "@/app/actions/lesson-variants";
import { Loader2, Pencil, Trash2, ChevronUp, ChevronDown } from "lucide-react";

const VARIANT_TYPES: { value: LessonVariant["type"]; label: string }[] = [
  { value: "summary", label: "Summary" },
  { value: "audio", label: "Audio" },
  { value: "visual", label: "Visual" },
  { value: "interactive", label: "Interactive" },
  { value: "reflection", label: "Reflection Prompt" },
  { value: "script", label: "Patron Script" },
];

type FormState = {
  title: string;
  description: string;
  content: string;
  payload: string;
  type: LessonVariant["type"];
  isEditing: boolean;
  variantId?: string;
};

const initialFormState: FormState = {
  title: "",
  description: "",
  content: "",
  payload: "",
  type: "summary",
  isEditing: false,
};

export function LessonVariantsManager({ lessonId }: { lessonId: string }) {
  const [variants, setVariants] = useState<LessonVariant[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [formState, setFormState] = useState<FormState>(initialFormState);
  const [isPending, startTransition] = useTransition();

  const loadVariants = useCallback(async () => {
    setLoading(true);
    const data = await getLessonVariants(lessonId);
    setVariants(data);
    setLoading(false);
  }, [lessonId]);

  useEffect(() => {
    loadVariants();
  }, [loadVariants]);

  function openCreateForm() {
    setFormState(initialFormState);
    setFormOpen(true);
  }

  function openEditForm(variant: LessonVariant) {
    setFormState({
      title: variant.title,
      description: variant.description ?? "",
      content: variant.content ?? "",
      payload: variant.payload ? JSON.stringify(variant.payload, null, 2) : "",
      type: variant.type,
      isEditing: true,
      variantId: variant.id,
    });
    setFormOpen(true);
  }

  function closeForm() {
    setFormState(initialFormState);
    setFormOpen(false);
  }

  function parsePayload(content: string) {
    if (!content.trim()) return null;
    try {
      return JSON.parse(content);
    } catch {
      throw new Error("Payload must be valid JSON");
    }
  }

  function handleSubmit() {
    startTransition(async () => {
      try {
        const payload = parsePayload(formState.payload);
        if (formState.isEditing && formState.variantId) {
          await updateLessonVariant(formState.variantId, {
            title: formState.title,
            description: formState.description,
            content: formState.content,
            payload,
            type: formState.type,
          });
        } else {
          await createLessonVariant(lessonId, {
            title: formState.title,
            description: formState.description,
            content: formState.content,
            payload,
            type: formState.type,
          });
        }
        await loadVariants();
        closeForm();
      } catch (error) {
        console.error(error);
        alert("Unable to save variant. Check the payload JSON.");
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteLessonVariant(id);
      await loadVariants();
    });
  }

  function handleReorder(id: string, direction: "up" | "down") {
    startTransition(async () => {
      await reorderLessonVariants(lessonId, id, direction);
      await loadVariants();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-lg">Lesson Variants</h3>
          <p className="text-sm text-muted-foreground">
            Create quick-scan summaries, scripts, or visual notes learners can switch to.
          </p>
        </div>
        <Button variant="outline" onClick={openCreateForm}>
          + Add Variant
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading variants...
        </div>
      ) : variants.length === 0 ? (
        <p className="text-sm text-muted-foreground">No variants yet.</p>
      ) : (
        <div className="space-y-3">
          {variants.map((variant, index) => (
            <div key={variant.id} className="rounded-lg border p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{variant.type}</Badge>
                  <p className="font-medium">{variant.title}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={isPending || index === 0}
                    onClick={() => handleReorder(variant.id, "up")}
                  >
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  </button>
                  <button
                    disabled={isPending || index === variants.length - 1}
                    onClick={() => handleReorder(variant.id, "down")}
                  >
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </button>
                  <button onClick={() => openEditForm(variant)}>
                    <Pencil className="h-4 w-4 text-muted-foreground" />
                  </button>
                  <button onClick={() => handleDelete(variant.id)}>
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </button>
                </div>
              </div>
              {variant.description && (
                <p className="text-sm text-muted-foreground">{variant.description}</p>
              )}
              {variant.content && (
                <p className="text-sm whitespace-pre-wrap bg-muted/40 rounded p-2">{variant.content}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {formOpen && (
        <div className="rounded-lg border p-4 space-y-3 bg-muted/30">
          <div className="flex items-center justify-between">
            <p className="font-medium">
              {formState.isEditing ? "Edit Variant" : "New Variant"}
            </p>
            <Button variant="ghost" size="sm" onClick={closeForm}>
              Close
            </Button>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Type</label>
              <Select
                value={formState.type}
                onValueChange={(value) =>
                  setFormState((state) => ({ ...state, type: value as LessonVariant["type"] }))
                }
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VARIANT_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Title</label>
              <Input
                value={formState.title}
                onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                placeholder="Quick Scan Highlights"
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Description</label>
            <Input
              value={formState.description}
              onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
              placeholder="Optional short description"
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Content</label>
            <Textarea
              rows={4}
              value={formState.content}
              onChange={(e) => setFormState((s) => ({ ...s, content: e.target.value }))}
              placeholder="Markdown or plain text content"
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Payload (JSON)</label>
            <Textarea
              rows={3}
              value={formState.payload}
              onChange={(e) => setFormState((s) => ({ ...s, payload: e.target.value }))}
              placeholder='Optional structured payload, e.g. {"url":"https://..."}'
            />
          </div>
          <Button onClick={handleSubmit} disabled={isPending || !formState.title.trim()}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            {formState.isEditing ? "Save Changes" : "Create Variant"}
          </Button>
        </div>
      )}
    </div>
  );
}
