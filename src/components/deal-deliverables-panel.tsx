"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Video, X } from "lucide-react";
import { DeliverableCard } from "@/components/features/deliverables/deliverable-card";
import { DeliverableCreateForm } from "@/components/features/deliverables/deliverable-create-form";
import type {
  DeliverableItem,
  RevisionNoteItem,
} from "@/components/features/deliverables/types";
import {
  AlertBanner,
  Button,
  EmptyState,
  SectionHeader,
  SurfaceCard,
} from "@/components/ui";
import type { DealStatus, UserRole } from "@/server/db/schema";

export type { DeliverableItem, RevisionNoteItem };

interface Props {
  dealId: string;
  dealStatus: DealStatus;
  userRole: UserRole;
  isCreatorOwner: boolean;
  deliverables: DeliverableItem[];
}

export function DealDeliverablesPanel({
  dealId,
  dealStatus,
  userRole,
  isCreatorOwner,
  deliverables,
}: Props) {
  const router = useRouter();
  const isReviewer =
    userRole === "campaign_manager" || userRole === "brand_admin";
  const isActive = dealStatus === "active";

  const [showAddForm, setShowAddForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function handleSuccess(message?: string) {
    setError(null);
    if (message) {
      setNotice(message);
    }
    router.refresh();
  }

  function handleError(message: string) {
    setNotice(null);
    setError(message);
  }

  return (
    <SurfaceCard>
      <SectionHeader
        title={
          <span className="inline-flex items-center gap-2">
            <Video aria-hidden="true" className="h-4 w-4 text-accent" />
            Deliverables &amp; Timestamped Revision Notes ({deliverables.length})
          </span>
        }
        action={
          isReviewer && isActive ? (
            <Button
              variant={showAddForm ? "secondary" : "primary"}
              size="sm"
              onClick={() => {
                setShowAddForm((prev) => !prev);
                setError(null);
              }}
            >
              {showAddForm ? (
                <>
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                  Cancel
                </>
              ) : (
                <>
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  Add Deliverable
                </>
              )}
            </Button>
          ) : undefined
        }
      />

      {error && (
        <AlertBanner tone="danger" className="mt-3">
          {error}
        </AlertBanner>
      )}
      {notice && (
        <AlertBanner tone="verified" className="mt-3">
          {notice}
        </AlertBanner>
      )}

      {showAddForm && isReviewer && isActive && (
        <DeliverableCreateForm
          dealId={dealId}
          onSuccess={(msg) => {
            setShowAddForm(false);
            handleSuccess(msg);
          }}
          onError={handleError}
          onCancel={() => setShowAddForm(false)}
        />
      )}

      <div className="mt-4 space-y-4">
        {deliverables.length === 0 ? (
          <EmptyState
            title="No deliverables yet"
            description={
              isActive
                ? "Campaign Manager or Brand Admin can add deliverables above."
                : "Deliverables will be managed once the deal is locked and active."
            }
          />
        ) : (
          deliverables.map((del) => (
            <DeliverableCard
              key={del.id}
              deliverable={del}
              isActiveDeal={isActive}
              isReviewer={isReviewer}
              isCreatorOwner={isCreatorOwner}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          ))
        )}
      </div>
    </SurfaceCard>
  );
}
