import "dotenv/config";

import { JobKind, JobStatus, createPrismaClient } from "@repo/db";
import { recordSeedPost } from "@repo/posts";

import { seedAdmin } from "./admin";
import {
  ALL_NICHES,
  LONG_DOMAIN,
  LONG_ERROR,
  LONG_URL,
  SITES,
  SNAPSHOT_DAYS,
  SPECIAL_SNAPSHOTS,
  STATUSES,
  TITLES,
  TOPIC_HINTS,
  ago,
  bulkSnapshot,
  cycle,
  rowValue,
} from "./worst-fixtures";

const DATABASE_URL = process.env.DATABASE_URL ?? "";
const prisma = createPrismaClient(DATABASE_URL);

const requireWorstDatabase = () => {
  const databaseUrl = new URL(DATABASE_URL);

  if (
    process.env.DEMO_SEED !== "true" ||
    !["localhost", "127.0.0.1"].includes(databaseUrl.hostname) ||
    !databaseUrl.pathname.endsWith("_worst_demo")
  ) {
    throw new Error(
      "Worst-case seed requires DEMO_SEED=true and a local database whose name ends in _worst_demo.",
    );
  }
};

const setWorstAdmin = () => {
  const password = process.env.DEMO_ADMIN_PASSWORD;

  if (password === undefined || password.length < 12) {
    throw new Error("Set DEMO_ADMIN_PASSWORD to a unique password of at least 12 characters.");
  }

  process.env.SEED_ADMIN_EMAIL = "bartholomew.fitzgerald@northwind-industries-holdings.example.com";
  process.env.SEED_ADMIN_NAME = "Aleksandra Wiśniewska-Kowalczyk";
  process.env.SEED_ADMIN_PASSWORD = password;
};

const seedSites = async () => {
  await prisma.moneySite.createMany({
    data: [
      {
        contentPathPrefix: `/${"espacos-para-eventos-e-estudios-fotograficos/".repeat(11)}`.slice(
          0,
          500,
        ),
        domain: `estudios.${LONG_DOMAIN}`,
        id: "worst-money-long",
        name: "Northwind Industries Holdings — Estúdios Fotográficos, Espaços para Eventos Corporativos e Produção Audiovisual em Lisboa, Porto, Faro, Madrid, Barcelona e São Paulo (Grupo Internacional) Ltda.".slice(
          0,
          200,
        ),
        sitemapUrl: `${LONG_URL}&sitemap=index.xml`,
      },
      {
        domain: "j.example",
        id: "worst-money-short",
        isEnabled: false,
        name: "J",
        sitemapUrl: "https://j.example/s.xml",
      },
    ],
    skipDuplicates: true,
  });

  await prisma.moneySitePage.createMany({
    data: Array.from({ length: 1284 }, (_, index) => ({
      excerpt: index % 3 === 0 ? "" : TOPIC_HINTS.slice(0, 600),
      id: `worst-money-page-${index}`,
      lastCrawledAt: index % 5 === 0 ? null : ago(index % 400),
      moneySiteId: "worst-money-long",
      ...(index % 4 === 0
        ? {
            niches: ALL_NICHES,
            tags: ["customer-feedback-from-enterprise-onboarding", "q3", "urgent"],
          }
        : { niches: [], tags: [] }),
      title: cycle(TITLES, index, "Untitled"),
      url: `${LONG_URL}&page=${index}`,
    })),
    skipDuplicates: true,
  });

  await prisma.site.createMany({
    data: SITES.map((site, index) => ({
      autoPublishEnabled: index % 2 === 0,
      cadenceDays: index % 2 === 0 ? 1 : null,
      defaultCategory: "journal",
      domain: site.domain,
      id: `worst-site-${index}`,
      isEnabled: index % 7 !== 3,
      language: (["PT", "EN", "ES"] as const)[index % 3],
      moneySiteId: "worst-money-short",
      niches: site.niches,
      ...site.row,
    })),
    skipDuplicates: true,
  });

  await prisma.siteSnapshot.createMany({
    data: SITES.flatMap((_, index) =>
      Array.from({ length: SNAPSHOT_DAYS[index] ?? 14 }, (__, day) => {
        const date = ago(day);
        date.setUTCHours(0, 0, 0, 0);

        return {
          ...(SPECIAL_SNAPSHOTS[index] ?? bulkSnapshot(index, day)),
          date,
          siteId: `worst-site-${index}`,
        };
      }),
    ),
    skipDuplicates: true,
  });

  await prisma.externalBacklink.createMany({
    data: Array.from({ length: 300 }, (_, index) => ({
      linkingPages: rowValue(index, 1_000_000, 1, index),
      siteId: "worst-site-0",
      source: index % 2 === 0 ? ("CSV" as const) : ("GSC_API" as const),
      sourceDomain: rowValue(index, `blog.${LONG_DOMAIN}`, "a.test", `referrer-${index}.example`),
    })),
    skipDuplicates: true,
  });
};

const SPECIAL_POSTS: Array<Partial<Parameters<typeof recordSeedPost>[1]>> = [
  {
    categories: Array.from({ length: 12 }, (_, n) => `categoria-${n}`),
    createdAt: new Date(),
    excerpt: TOPIC_HINTS.slice(0, 300),
    focusKeyword:
      "fotografia de casamentos e eventos corporativos em lisboa e arredores 2026".slice(0, 80),
    niches: ALL_NICHES,
    slug: "donaudampfschifffahrtsgesellschaftskapitaenswitwe-hochzeitsfotografie-und-veranstaltungsdokumentation-fuer-anspruchsvolle-paare-an-der-donau-im-spaetsommer-2026",
    tags: [
      "customer-feedback-from-enterprise-onboarding",
      "design",
      "frontend",
      "q3",
      "urgent",
      "needs-review",
      "film",
      "35mm",
      "medium-format",
      "lisboa",
      "porto",
      "douro",
    ],
  },
  { body: "." },
];

const seedPosts = async () => {
  for (const [index, title] of TITLES.entries()) {
    await recordSeedPost(prisma, {
      body: `## ${title}\n\n${TOPIC_HINTS}\n\n[${"related editorial guide ".repeat(5).trim()}](${LONG_URL})\n\n| a | b |\n| - | - |\n| ${LONG_URL} | 12345678.9 |\n\n\`\`\`\n${LONG_ERROR}\n\`\`\``,
      createdAt: ago(cycle([0, 12, 330, 1095], index, 0)),
      id: `worst-post-${index}`,
      publishedAt: index % 5 === 2 ? ago(12) : null,
      scheduledAt: index % 5 === 1 ? new Date(Date.now() + 3 * 86_400_000) : null,
      siteId: "worst-site-0",
      slug: `p-${index}`,
      status: cycle(STATUSES, index, "DRAFT"),
      title,
      ...SPECIAL_POSTS[index],
    });
  }

  await prisma.post.createMany({
    data: Array.from({ length: 1284 - TITLES.length }, (_, index) => ({
      body: "Synthetic worst-case body.",
      createdAt: ago(index % 1100),
      id: `worst-bulk-${index}`,
      publishedAt: index % 5 === 2 ? ago(index % 1100) : null,
      siteId: "worst-site-0",
      slug: `bulk-${index}`,
      status: cycle(STATUSES, index, "DRAFT"),
      title: index % 2 === 0 ? "Identical title" : cycle(TITLES, index, "Untitled"),
    })),
    skipDuplicates: true,
  });

  await recordSeedPost(prisma, {
    body: "One.",
    id: "worst-only-post",
    siteId: "worst-site-1",
    slug: "j",
    status: "DRAFT",
    title: "J",
  });

  await prisma.link.createMany({
    data: Array.from({ length: 240 }, (_, index) => {
      const [fromPostId, otherPostId] =
        index % 2 === 0
          ? ["worst-post-0", `worst-bulk-${index}`]
          : [`worst-bulk-${index}`, "worst-post-0"];

      return {
        anchorText: rowValue(
          index % 3,
          "fotografia de casamentos e eventos corporativos em lisboa, porto e no vale do douro para casais internacionais exigentes".slice(
            0,
            120,
          ),
          "ok",
          "Benachrichtigungseinstellungen",
        ),
        approved: cycle([null, true, false, false], index, null),
        fromPostId,
        id: `worst-link-${index}`,
        source: cycle(
          ["SUGGESTED", "SUGGESTED", "SUGGESTED", "IMPORTED"] as const,
          index,
          "SUGGESTED",
        ),
        suggestedAt: ago(index % 400),
        ...(index % 3 === 0
          ? { toPostId: null, toUrl: `${LONG_URL}&n=${index}` }
          : { toPostId: otherPostId, toUrl: `https://${LONG_DOMAIN}/p/${index}` }),
        type: cycle(["EXTERNAL", "PBN", "INTERNAL"] as const, index, "PBN"),
      };
    }),
    skipDuplicates: true,
  });
};

const JOB_TARGETS = [
  { phase: "SUGGEST_LINKS" as const, runId: "worst-run-network", siteId: null },
  { phase: null, runId: null, siteId: "worst-site-0" },
  { phase: null, runId: null, siteId: "worst-site-1" },
];

const FINISHED = new Set<JobStatus>([JobStatus.DONE, JobStatus.FAILED]);
const ERRORED = new Set<JobStatus>([JobStatus.FAILED, JobStatus.SKIPPED]);

const jobOutcome = (status: JobStatus, at: Date) => ({
  finishedAt: FINISHED.has(status) ? at : null,
  lastError: ERRORED.has(status) ? LONG_ERROR : null,
  startedAt: status === JobStatus.QUEUED ? null : at,
});

const seedJobs = async () => {
  const kinds = Object.values(JobKind);
  const statuses = Object.values(JobStatus);

  await prisma.backfillRun.createMany({
    data: [
      {
        id: "worst-run-network",
        kind: "NETWORK",
        moneySiteIds: ["worst-money-long"],
        phase: "SUGGEST_LINKS",
        postIds: Array.from({ length: 1276 }, (_, n) => `worst-bulk-${n}`),
      },
      {
        finishedAt: ago(1),
        id: "worst-run-rewrite",
        kind: "REWRITE",
        phase: "REWRITE_POST",
        postIds: ["worst-post-0"],
        status: "FAILED",
      },
    ],
    skipDuplicates: true,
  });

  await prisma.job.createMany({
    data: Array.from({ length: 1500 }, (_, index) => {
      const status = cycle(statuses, index, JobStatus.QUEUED);

      return {
        attempts: index === 0 ? 1284 : index % 4,
        createdAt: index < 5 ? new Date() : ago(index % 1100),
        id: `worst-job-${index}`,
        kind: cycle(kinds, index, JobKind.PUBLISH),
        ...(index % 2 === 0
          ? {
              payload: { postId: "worst-post-0", trace: LONG_ERROR, url: LONG_URL },
              postId: "worst-post-0",
            }
          : { payload: {}, postId: null }),
        ...JOB_TARGETS[index % 3],
        ...jobOutcome(status, ago(index % 1100)),
        status,
      };
    }),
    skipDuplicates: true,
  });

  await prisma.apiKey.createMany({
    data: [
      {
        hash: "worst-hash-0",
        id: "worst-key-0",
        name: "N8N production automation — Northwind Industries Holdings editorial pipeline (Lisbon)".slice(
          0,
          80,
        ),
        prefix: "cm_live_",
        scopes: [
          "posts:read",
          "posts:write",
          "sites:read",
          "sites:write",
          "links:read",
          "links:write",
          "jobs:read",
          "sync:write",
          "content:read",
        ],
      },
      {
        hash: "worst-hash-1",
        id: "worst-key-1",
        lastUsed: new Date(),
        name: "J",
        prefix: "cm_live_",
        revokedAt: ago(1095),
        scopes: ["jobs:read"],
      },
      {
        hash: "worst-hash-2",
        id: "worst-key-2",
        lastUsed: ago(330),
        name: "Benachrichtigungseinstellungen",
        prefix: "cm_live_",
        scopes: ["content:read"],
        siteId: "worst-site-0",
      },
    ],
    skipDuplicates: true,
  });
};

try {
  requireWorstDatabase();
  setWorstAdmin();
  await seedAdmin(prisma);
  await seedSites();
  await seedPosts();
  await seedJobs();
  console.log(
    "Seeded worst case: 40 sites, 1,285 posts, 1,500 jobs, 240 links, 1,284 money-site pages.",
  );
} finally {
  await prisma.$disconnect();
}
