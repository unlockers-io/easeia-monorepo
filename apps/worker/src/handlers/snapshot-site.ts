import { dataForSeo } from "@repo/dataforseo";
import type { Prisma } from "@repo/db";
import { computeHealthScore } from "@repo/health";
import { JobSkippedError } from "@repo/jobs";
import { log } from "@repo/observability";
import { forSite } from "@repo/search-console";
import * as Sites from "@repo/sites";

import { prisma } from "../lib/db";
import type { JobContext } from "../lib/job-log";

type Outcome<T> = { kind: "ok"; value: T } | { error: string; kind: "err" };

const tryFetch = async <T>(label: string, fn: () => Promise<T>): Promise<Outcome<T>> => {
  try {
    return { kind: "ok", value: await fn() };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    log.warn({ err: error, label, message: "snapshot fetcher failed" });

    return { error: msg, kind: "err" };
  }
};

const synthesizeDomainRank = (
  overview: {
    pos1: number;
    pos11to20: number;
    pos2to3: number;
    pos4to10: number;
  } | null,
): number | null => {
  if (!overview) {
    return null;
  }

  const weighted =
    overview.pos1 * 4 + overview.pos2to3 * 2 + overview.pos4to10 + overview.pos11to20 * 0.3;

  if (weighted <= 0) {
    return 0;
  }

  return Math.min(100, Math.round(Math.log10(weighted + 1) * 33));
};

const fetchPublishingStats = async (siteId: string) => {
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const sevenDaysAgo = new Date(now.getTime() - 7 * dayMs);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * dayMs);

  const [postsLast7d, postsLast30d, mostRecent] = await Promise.all([
    prisma.post.count({ where: { publishedAt: { gte: sevenDaysAgo }, siteId } }),
    prisma.post.count({ where: { publishedAt: { gte: thirtyDaysAgo }, siteId } }),
    prisma.post.findFirst({
      orderBy: { publishedAt: "desc" },
      select: { publishedAt: true },
      where: { publishedAt: { not: null }, siteId },
    }),
  ]);

  const daysSinceLastPublish = mostRecent?.publishedAt
    ? Math.floor((now.getTime() - mostRecent.publishedAt.getTime()) / dayMs)
    : null;

  return { daysSinceLastPublish, postsLast30d, postsLast7d };
};

const checkReachability = async (siteId: string): Promise<boolean> => {
  // oxlint-disable-next-line unicorn/no-array-method-this-argument -- Sites.find looks a Site up; it is not Array#find
  const site = await Sites.find(prisma, siteId);

  if (!site) {
    return false;
  }

  const controller = new AbortController();

  const timer = setTimeout(() => {
    controller.abort();
  }, 10_000);

  let reachable = false;

  try {
    const res = await fetch(`https://${site.domain}`, {
      method: "HEAD",
      redirect: "follow",
      signal: controller.signal,
    });

    reachable = res.ok;
  } catch {
    // DNS, TLS, refused connection or timeout: the site is unreachable.
  } finally {
    clearTimeout(timer);
  }

  return reachable;
};

const fetchGsc = async (
  domain: string,
): Promise<{
  avgPosition: number | null;
  clicks: number | null;
  errorCode: "not_connected" | "not_verified" | null;
  impressions: number | null;
}> => {
  const site = await forSite(prisma, domain);

  if (site.status !== "ok") {
    return { avgPosition: null, clicks: null, errorCode: site.status, impressions: null };
  }

  const t = await site.totals(7);

  if (t === null) {
    // Connected and verified, but the property has no rows in the window.
    // Null metrics drop the search component from the health score entirely;
    // zero-filling would score it as a first-place ranking.
    return { avgPosition: null, clicks: null, errorCode: null, impressions: null };
  }

  return {
    avgPosition: t.position,
    clicks: t.clicks,
    errorCode: null,
    impressions: t.impressions,
  };
};

const handleSnapshotSite = async ({
  log: jobLog,
  payload,
}: JobContext<"SNAPSHOT_SITE">): Promise<void> => {
  const { siteId } = payload;
  jobLog.set({ siteId });
  // oxlint-disable-next-line unicorn/no-array-method-this-argument -- Sites.find looks a Site up; it is not Array#find
  const site = await Sites.find(prisma, siteId);

  if (!site) {
    throw new JobSkippedError("Site no longer exists");
  }

  const [reachable, publishing, dfsRank, dfsBacklinks, gsc] = await Promise.all([
    checkReachability(siteId),
    fetchPublishingStats(siteId),
    tryFetch("dataforseo.domainRank", () => dataForSeo.domainRankOverview(site)),
    tryFetch("dataforseo.backlinks", () => dataForSeo.backlinkSummary(site.domain)),
    tryFetch("gsc.totals", () => fetchGsc(site.domain)),
  ]);

  const domainRank = dfsRank.kind === "ok" ? synthesizeDomainRank(dfsRank.value) : null;

  const backlinksTotal =
    dfsBacklinks.kind === "ok" ? (dfsBacklinks.value?.backlinks ?? null) : null;

  const referringDomains =
    dfsBacklinks.kind === "ok" ? (dfsBacklinks.value?.referringDomains ?? null) : null;

  const gscMetrics =
    gsc.kind === "ok" ? gsc.value : { avgPosition: null, clicks: null, impressions: null };

  const {
    avgPosition: gscAvgPosition,
    clicks: gscClicks,
    impressions: gscImpressions,
  } = gscMetrics;

  const errors: Record<string, string> = Object.fromEntries(
    [
      ["dataforseo.domainRank", dfsRank.kind === "err" ? dfsRank.error : null],
      ["dataforseo.backlinks", dfsBacklinks.kind === "err" ? dfsBacklinks.error : null],
      ["gsc", gsc.kind === "err" ? `fetch_failed: ${gsc.error}` : (gsc.value.errorCode ?? null)],
      ["reachability", reachable ? null : "site_unreachable"],
    ].filter((entry): entry is [string, string] => entry[1] !== null),
  );

  const healthScore = computeHealthScore({
    daysSinceLastPublish: publishing.daysSinceLastPublish,
    domainRank,
    gscAvgPosition,
    gscClicks,
    postsLast30d: publishing.postsLast30d,
    reachable,
    referringDomains,
  });

  const date = Sites.snapshotDay(new Date());
  const errorsJson: Prisma.InputJsonValue = errors;

  await prisma.siteSnapshot.upsert({
    create: {
      backlinksTotal,
      date,
      daysSinceLastPublish: publishing.daysSinceLastPublish,
      domainRank,
      errors: errorsJson,
      gscAvgPosition,
      gscClicks,
      gscImpressions,
      healthScore,
      postsLast30d: publishing.postsLast30d,
      postsLast7d: publishing.postsLast7d,
      reachable,
      referringDomains,
      siteId,
    },
    update: {
      backlinksTotal,
      daysSinceLastPublish: publishing.daysSinceLastPublish,
      domainRank,
      errors: errorsJson,
      gscAvgPosition,
      gscClicks,
      gscImpressions,
      healthScore,
      postsLast30d: publishing.postsLast30d,
      postsLast7d: publishing.postsLast7d,
      reachable,
      referringDomains,
    },
    where: { siteId_date: { date, siteId } },
  });

  jobLog.set({ errors: Object.keys(errors), healthScore, reachable });
  jobLog.info("snapshot complete");
};

export { handleSnapshotSite };
