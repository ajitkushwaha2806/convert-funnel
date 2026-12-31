"use client";

import { PAYMENTS_COPY } from "./payments.constants";
import type { PaymentLinkItem } from "./payments.types";
import type { GlobalTableColumn } from "@/components/global";
import { Check, Copy, ExternalLink, Send, User } from "lucide-react";
import { GlobalBadge, GlobalButton, GlobalUser } from "@/components/global";
import { formatINR, formatPaymentDate, getCollectionProgress, getPaymentBadgeMeta, renderPaymentBadgeIcon } from "./payments.helper";

interface PaymentRowActionArgs {
  copiedId: string;
  resendingId: string;
  resentId: string;
  onCopy: (id: string, url: string) => void;
  onResend: (item: PaymentLinkItem) => void;
}

export function buildPaymentTableColumns({
  copiedId,
  resendingId,
  resentId,
  onCopy,
  onResend,
}: PaymentRowActionArgs): GlobalTableColumn<PaymentLinkItem>[] {
  return [
    {
      key: "customer",
      header: PAYMENTS_COPY.COL_CUSTOMER,
      render: (item) => {
        const displayName = item.restaurantName || item.name || item.phone;
        return (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary">
              <User className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                {displayName}
              </div>
              {item.phone && displayName !== item.phone && (
                <div className="text-[11px] text-slate-400 truncate">
                  {item.phone}
                </div>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: "linkAmount",
      header: PAYMENTS_COPY.COL_LINK_AMOUNT,
      cellClassName:
        "text-xs font-bold text-slate-900 dark:text-zinc-100 tabular-nums",
      render: (item) => formatINR(item.paymentLinkAmount),
    },
    {
      key: "dealValue",
      header: PAYMENTS_COPY.COL_DEAL_VALUE,
      cellClassName:
        "text-xs font-medium text-slate-600 dark:text-zinc-300 tabular-nums",
      render: (item) => (item.dealAmount > 0 ? formatINR(item.dealAmount) : "—"),
    },
    {
      key: "status",
      header: PAYMENTS_COPY.COL_STATUS,
      render: (item) => {
        const badge = getPaymentBadgeMeta(item.paymentLinkStatus);
        return (
          <GlobalBadge
            size="xs"
            variant={badge.variant}
            icon={renderPaymentBadgeIcon(badge.icon)}
            text={badge.label}
          />
        );
      },
    },
    {
      key: "sentBy",
      header: PAYMENTS_COPY.COL_SENT_BY,
      render: (item) => (
        <GlobalUser
          size="sm"
          name={item.sentBy?.name || PAYMENTS_COPY.DEFAULT_STAFF}
          avatar={item.sentBy?.avatar}
          initials={item.sentBy?.initials}
          subtitle={item.sentBy?.email}
        />
      ),
    },
    {
      key: "sentAt",
      header: PAYMENTS_COPY.COL_SENT_AT,
      cellClassName:
        "text-xs text-slate-500 dark:text-zinc-400 whitespace-nowrap",
      render: (item) => formatPaymentDate(item.paymentLinkSentAt) || "—",
    },
    {
      key: "actions",
      header: PAYMENTS_COPY.COL_ACTIONS,
      align: "right",
      render: (item) => {
        const isResending = resendingId === item.id;
        const isResent = resentId === item.id;
        return (
          <div className="inline-flex items-center gap-1">
            <GlobalButton
              variant="outline"
              size="icon"
              className="h-7 w-7 rounded-sm"
              title={
                copiedId === item.id
                  ? PAYMENTS_COPY.BTN_COPIED
                  : PAYMENTS_COPY.BTN_COPY
              }
              aria-label={PAYMENTS_COPY.BTN_COPY}
              leftIcon={
                copiedId === item.id ? (
                  <Check className="size-3.5 text-emerald-600" />
                ) : (
                  <Copy className="size-3.5" />
                )
              }
              action={() => onCopy(item.id, item.paymentLinkUrl)}
            />
            <GlobalButton
              variant="outline"
              size="icon"
              className="h-7 w-7 rounded-sm"
              href={item.paymentLinkUrl}
              external
              target="_blank"
              title={PAYMENTS_COPY.BTN_OPEN}
              aria-label={PAYMENTS_COPY.BTN_OPEN}
              leftIcon={<ExternalLink className="size-3.5" />}
            />
            <GlobalButton
              variant="default"
              size="icon"
              className="h-7 w-7 rounded-sm"
              title={isResent ? PAYMENTS_COPY.BTN_SENT : PAYMENTS_COPY.BTN_RESEND}
              aria-label={PAYMENTS_COPY.BTN_RESEND}
              loading={isResending}
              disabled={isResending || item.paymentLinkStatus === "paid"}
              leftIcon={
                isResent ? (
                  <Check className="size-3.5" />
                ) : (
                  <Send className="size-3.5" />
                )
              }
              action={() => onResend(item)}
            />
          </div>
        );
      },
    },
  ];
}

export function PaymentMobileCard({
  item,
  copiedId,
  resendingId,
  resentId,
  onCopy,
  onResend,
}: { item: PaymentLinkItem } & PaymentRowActionArgs) {
  const badge = getPaymentBadgeMeta(item.paymentLinkStatus);
  const displayName = item.restaurantName || item.name || item.phone;
  const { collected, progressPct } = getCollectionProgress(item);
  const isResending = resendingId === item.id;
  const isResent = resentId === item.id;

  return (
    <div className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-900/50 p-3 space-y-2.5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
            {displayName}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <GlobalUser
              size="xs"
              name={item.sentBy?.name || PAYMENTS_COPY.DEFAULT_STAFF}
              avatar={item.sentBy?.avatar}
              initials={item.sentBy?.initials}
              subtitle={item.sentBy?.email}
            />
            <span className="text-[11px] text-slate-400">
              · {formatPaymentDate(item.paymentLinkSentAt)}
            </span>
          </div>
        </div>
        <GlobalBadge
          size="xs"
          variant={badge.variant}
          icon={renderPaymentBadgeIcon(badge.icon)}
          text={badge.label}
        />
      </div>

      <div className="flex items-center justify-between text-xs tabular-nums">
        <span className="font-semibold text-slate-800 dark:text-zinc-200">
          Link {formatINR(item.paymentLinkAmount)}
        </span>
        {item.dealAmount > 0 && (
          <span className="text-slate-500">
            Deal {formatINR(item.dealAmount)}
          </span>
        )}
      </div>

      <div className="space-y-1">
        <div className="text-[11px] text-slate-500 dark:text-zinc-400">
          {formatINR(collected)} of {formatINR(item.paymentLinkAmount)} collected
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-zinc-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              item.paymentLinkStatus === "paid" ? "bg-emerald-500" : "bg-primary"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 pt-1">
        <GlobalButton
          fullWidth
          variant="outline"
          size="sm"
          className="rounded-sm"
          leftIcon={
            copiedId === item.id ? (
              <Check className="size-3.5 text-emerald-600" />
            ) : (
              <Copy className="size-3.5" />
            )
          }
          text={
            copiedId === item.id
              ? PAYMENTS_COPY.BTN_COPIED
              : PAYMENTS_COPY.BTN_COPY
          }
          action={() => onCopy(item.id, item.paymentLinkUrl)}
        />
        <GlobalButton
          fullWidth
          variant="outline"
          size="sm"
          className="rounded-sm"
          href={item.paymentLinkUrl}
          external
          target="_blank"
          leftIcon={<ExternalLink className="size-3.5" />}
          text={PAYMENTS_COPY.BTN_OPEN}
        />
        <GlobalButton
          fullWidth
          variant="default"
          size="sm"
          className="rounded-sm"
          loading={isResending}
          disabled={isResending || item.paymentLinkStatus === "paid"}
          leftIcon={
            isResent ? (
              <Check className="size-3.5" />
            ) : (
              <Send className="size-3.5" />
            )
          }
          text={isResent ? PAYMENTS_COPY.BTN_SENT : PAYMENTS_COPY.BTN_RESEND}
          action={() => onResend(item)}
        />
      </div>
    </div>
  );
}
