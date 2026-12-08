"use client";

import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { useClientReady } from "@repo/ui/hooks/use-client-ready";
import { AlertTriangle, Check, Copy, Loader2, Sparkles, XCircle } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { Skeleton } from "skullet/react";
import { toast } from "sonner";

import { BulkAdviceStatus } from "./bulk-advice-status";
import type { BulkState } from "./bulk-advice-status";
import { bulkGenerateFixAdviceAction, getFixAdviceAction } from "./fix-advice-actions";
import type { FixAdvice, FixAdviceSeverity, FixStep } from "./fix-advice-generator";

const VISIBLE_CHECK_LIMIT = 8;

const SAMPLE_ADVICE: FixAdvice = {
  category: "hosting",
  problem:
    "The server is not setting a Content-Encoding header, so responses ship uncompressed and load slower than they should.",
  severity: "medium",
  steps: [
    {
      description: "Enable gzip in the hosting panel under Advanced > Cache.",
      manual: true,
      snippet: null,
    },
    {
      description: "Purge the CDN cache so visitors get the compressed responses.",
      manual: true,
      snippet: null,
    },
  ],
};

type Props = {
  failing: ReadonlyArray<string>;
  siteId: string;
};

const FailingChecksList = ({ failing, siteId }: Props) => {
  const [active, setActive] = useState<string | null>(null);
  const [adviceOpen, setAdviceOpen] = useState(false);
  const [bulk, setBulk] = useState<BulkState>({ kind: "idle" });
  const [bulkPending, startBulkTransition] = useTransition();
  const clientReady = useClientReady();

  const handleClose = () => {
    setAdviceOpen(false);
  };

  const expanded = bulk.kind === "done";
  const visible = expanded ? failing : failing.slice(0, VISIBLE_CHECK_LIMIT);
  const overflow = expanded ? 0 : failing.length - visible.length;

  const handleGenerateAll = () => {
    setBulk({ kind: "running", total: failing.length });
    startBulkTransition(async () => {
      const result = await bulkGenerateFixAdviceAction(siteId, failing);

      if (!result.ok) {
        setBulk({ kind: "error", message: result.error });

        return;
      }

      const ready = new Set(result.data.flatMap((r) => (r.result.ok ? [r.checkName] : [])));

      setBulk({
        failedCount: result.data.length - ready.size,
        kind: "done",
        readyChecks: ready,
        total: result.data.length,
      });
    });
  };

  return (
    <>
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {failing.length === 0
            ? "No failing checks."
            : `${failing.length} failing check${failing.length === 1 ? "" : "s"}`}
        </p>
        {failing.length > 0 ? (
          <Button
            disabled={!clientReady || bulkPending || bulk.kind === "done"}
            onClick={handleGenerateAll}
            size="sm"
            type="button"
            variant="outline"
          >
            {bulkPending ? (
              <Loader2 aria-hidden="true" className="size-3.5 motion-safe:animate-spin" />
            ) : (
              <Sparkles aria-hidden="true" className="size-3.5" />
            )}
            {bulk.kind === "done" ? "Advice ready" : `Generate all (${failing.length})`}
          </Button>
        ) : null}
      </div>

      <BulkAdviceStatus bulk={bulk} />

      <ul className="mt-2 flex max-h-112 flex-col gap-1 overflow-y-auto text-xs">
        {visible.map((name) => {
          const ready = bulk.kind === "done" && bulk.readyChecks.has(name);

          return (
            <li key={name}>
              <button
                className="-mx-1 flex w-full items-baseline gap-2 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                disabled={!clientReady}
                onClick={() => {
                  setActive(name);
                  setAdviceOpen(true);
                }}
                type="button"
              >
                <XCircle aria-hidden="true" className="size-3 h-lh shrink-0 text-destructive" />
                <code className="flex-1 text-xs">{name}</code>
                <span
                  className={`inline-flex items-center gap-1 text-xs ${ready ? "text-primary" : "text-muted-foreground"}`}
                >
                  <Sparkles aria-hidden="true" className="size-3" />
                  {ready ? "Ready" : "Get AI fix"}
                </span>
              </button>
            </li>
          );
        })}
        {overflow > 0 ? (
          <li className="text-muted-foreground">+{overflow} more failing checks</li>
        ) : null}
      </ul>

      <FixAdviceDialog checkName={active} onClose={handleClose} open={adviceOpen} siteId={siteId} />
    </>
  );
};

type DialogProps = {
  checkName: string | null;
  onClose: () => void;
  open: boolean;
  siteId: string;
};

type Phase =
  | { kind: "idle" }
  | { checkName: string; kind: "loading" }
  | { advice: FixAdvice; checkName: string; kind: "ready" }
  | { checkName: string; kind: "error"; message: string };

const FixAdviceDialog = ({ checkName, onClose, open, siteId }: DialogProps) => {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [, startTransition] = useTransition();

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      onClose();
    }
  };

  const handleOpenChangeComplete = (next: boolean) => {
    if (!next) {
      setPhase({ kind: "idle" });
    }
  };

  useEffect(() => {
    if (!open || checkName === null || checkName === "") {
      return undefined;
    }

    let cancelled = false;
    startTransition(async () => {
      const result = await getFixAdviceAction(siteId, checkName);

      if (cancelled) {
        return;
      }

      if (!result.ok) {
        setPhase({ checkName, kind: "error", message: result.error });

        return;
      }

      setPhase({ advice: result.data, checkName, kind: "ready" });
    });

    return () => {
      cancelled = true;
    };
  }, [checkName, open, siteId, startTransition]);

  const visiblePhase: Phase =
    checkName !== null &&
    checkName !== "" &&
    (phase.kind === "idle" || phase.checkName !== checkName)
      ? { checkName, kind: "loading" }
      : phase;

  return (
    <Dialog
      onOpenChange={handleOpenChange}
      onOpenChangeComplete={handleOpenChangeComplete}
      open={open}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles aria-hidden="true" className="size-4 text-primary" />
            AI fix advice
          </DialogTitle>
          <DialogDescription>
            {checkName !== null && checkName !== "" ? (
              <>
                Failing check: <code className="text-foreground">{checkName}</code>
              </>
            ) : (
              "Pick a failing check to see context-aware fix steps."
            )}
          </DialogDescription>
        </DialogHeader>

        {visiblePhase.kind === "idle" ? null : (
          <Skeleton
            data={visiblePhase.kind === "ready" ? visiblePhase.advice : undefined}
            error={
              visiblePhase.kind === "error" ? (
                <ErrorState message={visiblePhase.message} />
              ) : undefined
            }
            label="Asking the model for a fix recipe"
            sample={SAMPLE_ADVICE}
          >
            {(advice) => <AdviceView advice={advice} />}
          </Skeleton>
        )}

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const ErrorState = ({ message }: { message: string }) => (
  <div aria-live="polite" className="flex items-start gap-2 rounded-md bg-destructive/10 p-3">
    <AlertTriangle aria-hidden="true" className="size-4 h-lh shrink-0 text-destructive" />
    <p className="text-sm text-destructive">{message}</p>
  </div>
);

const AdviceView = ({ advice }: { advice: FixAdvice }) => (
  <div className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center gap-2">
      <SeverityBadge severity={advice.severity} />
      <CategoryBadge category={advice.category} />
    </div>

    <section className="flex flex-col gap-1">
      <h3 className="text-xs font-medium text-muted-foreground">What this means</h3>
      <p className="text-sm leading-relaxed">{advice.problem}</p>
    </section>

    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-muted-foreground">Steps to fix</h3>
      <ol className="flex flex-col gap-3 text-sm">
        {advice.steps.map((step, idx) => (
          <StepRow index={idx + 1} key={step.description} step={step} />
        ))}
      </ol>
    </section>
  </div>
);

const StepRow = ({ index, step }: { index: number; step: FixStep }) => (
  <li className="flex flex-col gap-2 rounded-md border border-border/60 p-3">
    <div className="flex items-start gap-2">
      <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums">
        {index}
      </span>
      <p className="flex-1 text-sm">{step.description}</p>
    </div>
    {step.snippet !== null && step.snippet !== "" ? <SnippetBlock snippet={step.snippet} /> : null}
  </li>
);

const SnippetBlock = ({ snippet }: { snippet: string }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch {
      toast.error("Copy failed. Select the snippet and copy it manually.");
    }
  };

  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs whitespace-pre-wrap">
        {snippet}
      </pre>
      <Button
        aria-label="Copy snippet"
        className="absolute top-1.5 right-1.5"
        onClick={() => {
          void handleCopy();
        }}
        size="icon-sm"
        type="button"
        variant="ghost"
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </Button>
    </div>
  );
};

const SEVERITY_LABEL = {
  high: "High severity",
  low: "Low severity",
  medium: "Medium severity",
} satisfies Record<FixAdviceSeverity, string>;

const SeverityBadge = ({ severity }: { severity: FixAdviceSeverity }) => {
  if (severity === "high") {
    return <Badge variant="destructive">{SEVERITY_LABEL[severity]}</Badge>;
  }

  if (severity === "medium") {
    return <Badge variant="secondary">{SEVERITY_LABEL[severity]}</Badge>;
  }

  return <Badge variant="outline">{SEVERITY_LABEL[severity]}</Badge>;
};

const CATEGORY_LABEL = new Map([
  ["content", "Content"],
  ["hosting", "Hosting"],
  ["structure", "Structure"],
]);

const CategoryBadge = ({ category }: { category: string }) => {
  const label = CATEGORY_LABEL.get(category);

  return label === undefined ? null : <Badge variant="outline">{label}</Badge>;
};

export { FailingChecksList };
