"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Lead } from "@/types/lead";
import { NOT_INTERESTED_REASONS } from "../constants/lead-table.constants";
import { AlertCircle, HelpCircle } from "lucide-react";

interface NotInterestedModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (updatedLead: Partial<Lead>) => void;
}

function NotInterestedForm({
  lead,
  onClose,
  onConfirm,
}: {
  lead: Lead;
  onClose: () => void;
  onConfirm: (updatedLead: Partial<Lead>) => void;
}) {
  const [reason, setReason] = useState<string>(
    lead.notInterestedReason || NOT_INTERESTED_REASONS[0]
  );
  const [notes, setNotes] = useState<string>(lead.notInterestedNotes || "");

  const handleSave = () => {
    onConfirm({
      status: "not_interested",
      notInterestedReason: reason,
      notInterestedNotes: notes,
    });
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-2 text-rose-600">
          <AlertCircle className="h-5 w-5" />
          <DialogTitle>Mark as Not Interested</DialogTitle>
        </div>
        <DialogDescription>
          Specify why <span className="font-semibold text-foreground">{lead.name}</span>{" "}
          ({lead.restaurantName || lead.company}) declined or dropped out of the funnel.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-2">
        {/* Reason Select */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
            Primary Reason
          </label>
          <Select value={reason} onValueChange={setReason}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Select reason" />
            </SelectTrigger>
            <SelectContent>
              {NOT_INTERESTED_REASONS.map((r) => (
                <SelectItem key={r} value={r} className="text-xs">
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Optional Notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            Additional Feedback / Notes (Optional)
          </label>
          <textarea
            className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="e.g. Client mentioned they will reconsider after 3 months when new branch opens..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button variant="outline" onClick={onClose} size="sm">
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          size="sm"
          variant="destructive"
        >
          Mark as Not Interested
        </Button>
      </DialogFooter>
    </>
  );
}

export function NotInterestedModal({
  lead,
  isOpen,
  onClose,
  onConfirm,
}: NotInterestedModalProps) {
  if (!lead) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <NotInterestedForm
          key={`${lead.id}-${isOpen}`}
          lead={lead}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      </DialogContent>
    </Dialog>
  );
}
