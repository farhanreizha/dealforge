"use client";

import { useState } from "react";
import { Button, FormField, Input, Select } from "@/components/ui";
import { useCreateDeliverableMutation } from "@/hooks/use-deliverable-mutations";
import { extractErrorMessage, extractFieldErrors } from "@/lib/client-api";
import {
  DELIVERABLE_TYPE_LABELS,
  DELIVERABLE_TYPE_OPTIONS,
} from "@/lib/labels";
import type { DeliverableType } from "@/server/db/schema";

interface DeliverableCreateFormProps {
  dealId: string;
  onSuccess: (notice: string) => void;
  onError: (message: string) => void;
  onCancel: () => void;
}

export function DeliverableCreateForm({
  dealId,
  onSuccess,
  onError,
  onCancel,
}: DeliverableCreateFormProps) {
  const createMutation = useCreateDeliverableMutation();
  const [type, setType] = useState<DeliverableType>("youtube_video");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState(() =>
    new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10)
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFieldErrors({});
    try {
      await createMutation.mutateAsync({
        dealId,
        type,
        title,
        description,
        dueDate,
      });
      setTitle("");
      setDescription("");
      onSuccess("Deliverable added to deal.");
    } catch (err) {
      setFieldErrors(extractFieldErrors(err));
      onError(extractErrorMessage(err, "Failed to create deliverable."));
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="mt-4 space-y-3 rounded-xl border border-accent/25 bg-accent-soft/45 p-4"
    >
      <p className="font-display text-xs font-bold uppercase tracking-wide text-accent">
        New Deliverable
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <FormField
          id="new-deliverable-type"
          label="Type"
          error={fieldErrors.type}
        >
          <Select
            id="new-deliverable-type"
            value={type}
            hasError={Boolean(fieldErrors.type)}
            onChange={(e) => setType(e.target.value as DeliverableType)}
          >
            {DELIVERABLE_TYPE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {DELIVERABLE_TYPE_LABELS[option]}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          id="new-deliverable-title"
          label="Title"
          required
          error={fieldErrors.title}
        >
          <Input
            id="new-deliverable-title"
            required
            placeholder="e.g., Dedicated YouTube Review (8-12m)"
            hasError={Boolean(fieldErrors.title)}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </FormField>

        <FormField
          id="new-deliverable-due"
          label="Due Date"
          required
          error={fieldErrors.dueDate}
        >
          <Input
            id="new-deliverable-due"
            required
            type="date"
            hasError={Boolean(fieldErrors.dueDate)}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </FormField>
      </div>

      <FormField
        id="new-deliverable-desc"
        label="Brief / Requirements"
        error={fieldErrors.description}
      >
        <Input
          id="new-deliverable-desc"
          placeholder="Key talking points, CTA link, or aspect ratio notes..."
          hasError={Boolean(fieldErrors.description)}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </FormField>

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={createMutation.isPending}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          loading={createMutation.isPending}
          loadingText="Adding..."
        >
          Save Deliverable
        </Button>
      </div>
    </form>
  );
}
