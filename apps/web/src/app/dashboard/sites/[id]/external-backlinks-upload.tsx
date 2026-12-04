"use client";

import { Button } from "@repo/ui/components/button";
import { ClientReadyForm } from "@repo/ui/compositions/client-ready-form";
import { FormAlert } from "@repo/ui/compositions/form-alert";
import { SwapLabel } from "@repo/ui/compositions/swap-label";
import { useClientReady } from "@repo/ui/hooks/use-client-ready";
import { useId, useRef, useState, useTransition } from "react";

import { startGscBacklinkBackfillAction, uploadExternalBacklinksAction } from "../actions";

type CsvFeedback =
  | { kind: "idle" }
  | { imported: number; kind: "success"; skipped: number }
  | { kind: "error"; message: string };

type ApiFeedback =
  | { kind: "idle" }
  | { kind: "queued" }
  | { kind: "running" }
  | { kind: "error"; message: string };

export const ExternalBacklinksUpload = ({
  hasGoogleConnection,
  siteId,
}: {
  hasGoogleConnection: boolean;
  siteId: string;
}) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [csvFeedback, setCsvFeedback] = useState<CsvFeedback>({ kind: "idle" });
  const [apiFeedback, setApiFeedback] = useState<ApiFeedback>({ kind: "idle" });
  const [isCsvPending, startCsvTransition] = useTransition();
  const [isApiPending, startApiTransition] = useTransition();
  const ready = useClientReady();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setCsvFeedback({ kind: "idle" });
    setFile(event.target.files?.[0] ?? null);
  };

  const handleCsvSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!file) {
      return;
    }

    startCsvTransition(async () => {
      const result = await uploadExternalBacklinksAction(siteId, await file.text());

      if (!result.ok) {
        setCsvFeedback({ kind: "error", message: result.error });

        return;
      }

      setCsvFeedback({ kind: "success", ...result.data });
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    });
  };

  const handleApiStart = () => {
    setApiFeedback({ kind: "idle" });
    startApiTransition(async () => {
      const result = await startGscBacklinkBackfillAction(siteId);

      if (result.ok) {
        setApiFeedback({ kind: result.data.queued > 0 ? "queued" : "running" });
      } else {
        setApiFeedback({ kind: "error", message: result.error });
      }
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <ClientReadyForm className="flex flex-col gap-2" onSubmit={handleCsvSubmit}>
        <FormAlert message={csvFeedback.kind === "error" ? csvFeedback.message : null} />
        <label className="text-xs font-medium text-muted-foreground" htmlFor={inputId}>
          Import GSC backlinks (CSV)
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            accept=".csv,text/csv"
            aria-describedby={`${inputId}-help`}
            className="block w-full max-w-xs text-xs file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-2 file:py-1 file:text-xs file:font-medium hover:file:bg-accent"
            disabled={isCsvPending}
            id={inputId}
            onChange={handleFileChange}
            ref={inputRef}
            type="file"
          />
          <Button disabled={!file || isCsvPending} size="sm" type="submit" variant="outline">
            <SwapLabel alternate="Importing…" swapped={isCsvPending}>
              Import
            </SwapLabel>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground" id={`${inputId}-help`}>
          Export from Search Console → Links → Top linking sites → Export → Download CSV.
        </p>
        {csvFeedback.kind === "success" && (
          <output className="text-xs text-primary">
            Imported {csvFeedback.imported.toLocaleString()} referring{" "}
            {csvFeedback.imported === 1 ? "domain" : "domains"}
            {csvFeedback.skipped > 0
              ? `, skipped ${csvFeedback.skipped.toLocaleString()} row(s)`
              : ""}
            .
          </output>
        )}
      </ClientReadyForm>

      <div className="flex flex-col gap-2 border-t pt-4">
        <p className="text-xs font-medium text-muted-foreground">
          Auto-import from Search Console (URL Inspection)
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            disabled={!ready || !hasGoogleConnection || isApiPending}
            onClick={handleApiStart}
            size="sm"
            type="button"
            variant="outline"
          >
            <SwapLabel alternate="Starting…" swapped={isApiPending}>
              Auto-import from Search Console
            </SwapLabel>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {hasGoogleConnection
            ? "Drips URL Inspection calls under the daily quota (~500/day). A full site takes a few days."
            : "Connect Google in Settings to enable automatic imports."}
        </p>
        {apiFeedback.kind === "queued" && (
          <output className="text-xs text-primary">
            Backfill queued. Referring URLs will populate as the worker processes posts.
          </output>
        )}
        {apiFeedback.kind === "running" && (
          <output className="text-xs text-primary">
            An import is already running for this site.
          </output>
        )}
        {apiFeedback.kind === "error" && (
          <p className="text-xs text-destructive" role="alert">
            {apiFeedback.message}
          </p>
        )}
      </div>
    </div>
  );
};
