import "dotenv/config";

import { JobKind, JobStatus, createPrismaClient } from "@repo/db";
import type { Niche, PostStatus } from "@repo/db";
import { recordSeedPost } from "@repo/posts";

import { seedAdmin } from "./admin";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");

const requireWorstDatabase = () => {
  const databaseUrl = new URL(process.env.DATABASE_URL ?? "");

  if (
    process.env.DEMO_SEED !== "true" ||
    !["localhost", "127.0.0.1"].includes(databaseUrl.hostname) ||
    !databaseUrl.pathname.endsWith("_worst_demo")
  ) {
    throw new Error(
      "Worst-case seed requires DEMO_SEED=true and a local database whose name ends in _worst_demo.",
    );
  }

  const password = process.env.DEMO_ADMIN_PASSWORD;

  if (password === undefined || password.length < 12) {
    throw new Error("Set DEMO_ADMIN_PASSWORD to a unique password of at least 12 characters.");
  }

  process.env.SEED_ADMIN_EMAIL = "bartholomew.fitzgerald@northwind-industries-holdings.example.com";
  process.env.SEED_ADMIN_NAME = "Aleksandra Wiśniewska-Kowalczyk";
  process.env.SEED_ADMIN_PASSWORD = password;
};

const ago = (days: number) => new Date(Date.now() - days * 86_400_000);

const rowValue = <T>(index: number, first: T, second: T, rest: T): T => {
  if (index === 0) {
    return first;
  }

  return index === 1 ? second : rest;
};

const ALL_NICHES: Array<Niche> = [
  "PHOTOGRAPHY",
  "VIDEOGRAPHY",
  "FILM",
  "AUDIO",
  "ARCHITECTURE",
  "REAL_ESTATE",
  "FASHION",
  "CULTURE",
  "EVENTS",
  "WEDDING",
  "PORTRAIT",
  "COMMERCIAL",
  "TECH",
  "LIFESTYLE",
  "TRAVEL",
  "FOOD",
  "BUSINESS",
];

const LONG_DOMAIN =
  "fotografia-de-casamentos-e-eventos-corporativos-em-lisboa.northwind-industries-holdings.example";

const LONG_URL =
  "https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved&utm_source=newsletter&utm_campaign=2026-autumn-destination-weddings";

const LONG_ERROR = `PrismaClientKnownRequestError: Invalid \`prisma.post.update()\` invocation in /app/apps/worker/dist/handlers/publish-9f8e7d6c5b4a4c3d8e2f1a0b9c8d7e6f.mjs:1284:42\n\nUnique constraint failed on the fields: (\`siteId\`,\`slug\`)\n    at async Object.completePublish (/app/packages/posts/src/transitions.ts:211:9)\n    at async fetch ${LONG_URL}`;

const TOPIC_HINTS =
  "Focus on destination weddings in coastal Portugal, elopements in the Douro valley and editorial portraits shot on medium format film. ".repeat(
    15,
  );

const TITLES = [
  "Donaudampfschifffahrtsgesellschaftskapitänswitwe: Hochzeitsfotografie und Veranstaltungsdokumentation für anspruchsvolle Paare an der Donau im Spätsommer 2026",
  "A",
  "🦊 Fox on film: 👩🏽‍💻 a field test",
  "نور الهدى عبد الرحمن: دليل التصوير في ضوء النهار",
  "王秀英的自然光人像摄影完全指南",
  "<script>alert(1)</script> &amp; **bold** portraits",
  "Đặng Thị Ngọc Hân chụp ảnh cưới ở Đà Nẵng",
  "Paramètres de confidentialité et de sécurité pour photographes d'événements",
];

const STATUSES: Array<PostStatus> = ["DRAFT", "SCHEDULED", "PUBLISHED", "FAILED", "ARCHIVED"];

const SITES = [
  { domain: LONG_DOMAIN, niches: ALL_NICHES, posts: 1284 },
  { domain: "x.example", niches: [] as Array<Niche>, posts: 1 },
  {
    domain: "xn--fotografa-de-bodas-en-mlaga-y-la-costa-del-sol-bcd4dxb.example",
    niches: ALL_NICHES.slice(0, 3),
    posts: 0,
  },
  ...Array.from({ length: 37 }, (_, index) => ({
    domain: `rede-${index + 4}.example`,
    niches: ALL_NICHES.slice(index % 17, (index % 17) + 2),
    posts: 0,
  })),
];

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
      niches: index % 4 === 0 ? ALL_NICHES : [],
      tags: index % 4 === 0 ? ["customer-feedback-from-enterprise-onboarding", "q3", "urgent"] : [],
      title: TITLES[index % TITLES.length] ?? "Untitled",
      url: `${LONG_URL}&page=${index}`,
    })),
    skipDuplicates: true,
  });

  await prisma.site.createMany({
    data: SITES.map((site, index) => ({
      authorBio: index === 0 ? TOPIC_HINTS : null,
      authorName: index === 0 ? "Christopher Alexander Montgomery III" : null,
      autoPublishEnabled: index % 2 === 0,
      bucketRefillAt: index === 0 ? 999 : null,
      bucketTarget: index === 0 ? 1000 : null,
      cadenceDays: rowValue<number | null>(index, 365, null, index % 2 === 0 ? 1 : null),
      defaultCategory: index === 0 ? "fotografia-de-casamentos-e-eventos-corporativos" : "journal",
      domain: site.domain,
      id: `worst-site-${index}`,
      isEnabled: index % 7 !== 3,
      language: (["PT", "EN", "ES"] as const)[index % 3],
      lastAutoPublishedAt: index === 0 ? ago(1284) : null,
      moneySiteId: rowValue<string | null>(index, "worst-money-long", null, "worst-money-short"),
      niches: site.niches,
      topicHints: index === 0 ? TOPIC_HINTS : null,
      vercelProjectName:
        index === 0 ? "fotografia-de-casamentos-e-eventos-corporativos-em-lisboa-astro" : null,
    })),
    skipDuplicates: true,
  });

  await prisma.siteSnapshot.createMany({
    data: SITES.flatMap((_, index) =>
      index === 2
        ? []
        : Array.from({ length: index === 1 ? 1 : 14 }, (__, day) => {
            const date = ago(day);
            date.setUTCHours(0, 0, 0, 0);

            return {
              backlinksTotal: rowValue<number | null>(
                index,
                12_345_678,
                1,
                index % 4 === 0 ? null : index,
              ),
              date,
              daysSinceLastPublish: rowValue<number | null>(index, 1284, 1, null),
              domainRank: rowValue<number | null>(index, 1000, 0, index % 4 === 0 ? null : 0),
              errors:
                index % 5 === 0
                  ? { dataforseo: LONG_ERROR, gsc: LONG_ERROR, reachability: LONG_ERROR }
                  : {},
              gscAvgPosition: rowValue<number | null>(index, 0.1 + 0.2, 100, null),
              gscClicks: rowValue(index, 1_000_000, 1, 0),
              gscImpressions: rowValue(index, 123_456_789, 1, 0),
              healthScore: rowValue<number | null>(
                index,
                100,
                0,
                index % 6 === 0 ? null : (index * 7 + day) % 101,
              ),
              postsLast30d: rowValue(index, 1284, 1, 0),
              postsLast7d: rowValue(index, 1284, 1, 0),
              reachable: index % 6 !== 0 || index === 0,
              referringDomains: rowValue(index, 1_000_000, 1, 0),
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

const seedPosts = async () => {
  for (const [index, title] of TITLES.entries()) {
    await recordSeedPost(prisma, {
      body:
        index === 1
          ? "."
          : `## ${title}\n\n${TOPIC_HINTS}\n\n[${"related editorial guide ".repeat(5).trim()}](${LONG_URL})\n\n| a | b |\n| - | - |\n| ${LONG_URL} | 12345678.9 |\n\n\`\`\`\n${LONG_ERROR}\n\`\`\``,
      categories: index === 0 ? Array.from({ length: 12 }, (_, n) => `categoria-${n}`) : [],
      createdAt: index === 0 ? new Date() : ago([0, 12, 330, 1095][index % 4] ?? 0),
      excerpt: index === 0 ? TOPIC_HINTS.slice(0, 300) : null,
      focusKeyword:
        index === 0
          ? "fotografia de casamentos e eventos corporativos em lisboa e arredores 2026".slice(
              0,
              80,
            )
          : null,
      id: `worst-post-${index}`,
      niches: index === 0 ? ALL_NICHES : [],
      publishedAt: index % 5 === 2 ? ago(12) : null,
      scheduledAt: index % 5 === 1 ? new Date(Date.now() + 3 * 86_400_000) : null,
      siteId: "worst-site-0",
      slug:
        index === 0
          ? "donaudampfschifffahrtsgesellschaftskapitaenswitwe-hochzeitsfotografie-und-veranstaltungsdokumentation-fuer-anspruchsvolle-paare-an-der-donau-im-spaetsommer-2026"
          : `p-${index}`,
      status: STATUSES[index % 5] ?? "DRAFT",
      tags:
        index === 0
          ? [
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
            ]
          : [],
      title,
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
      status: STATUSES[index % 5] ?? "DRAFT",
      title: index % 2 === 0 ? "Identical title" : (TITLES[index % TITLES.length] ?? "Untitled"),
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
    data: Array.from({ length: 240 }, (_, index) => ({
      anchorText: rowValue(
        index % 3,
        "fotografia de casamentos e eventos corporativos em lisboa, porto e no vale do douro para casais internacionais exigentes".slice(
          0,
          120,
        ),
        "ok",
        "Benachrichtigungseinstellungen",
      ),
      approved: index % 4 === 0 ? null : index % 4 === 1,
      fromPostId: index % 2 === 0 ? "worst-post-0" : `worst-bulk-${index}`,
      id: `worst-link-${index}`,
      source: index % 4 === 3 ? ("IMPORTED" as const) : ("SUGGESTED" as const),
      suggestedAt: ago(index % 400),
      toPostId: index % 3 === 0 ? null : ["worst-post-0", `worst-bulk-${index}`][(index + 1) % 2],
      toUrl: index % 3 === 0 ? `${LONG_URL}&n=${index}` : `https://${LONG_DOMAIN}/p/${index}`,
      type: (["EXTERNAL", "PBN", "INTERNAL"] as const)[index % 3] ?? "PBN",
    })),
    skipDuplicates: true,
  });
};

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
      const status = statuses[index % statuses.length] ?? JobStatus.QUEUED;

      return {
        attempts: index === 0 ? 1284 : index % 4,
        createdAt: index < 5 ? new Date() : ago(index % 1100),
        finishedAt:
          status === JobStatus.DONE || status === JobStatus.FAILED ? ago(index % 1100) : null,
        id: `worst-job-${index}`,
        kind: kinds[index % kinds.length] ?? JobKind.PUBLISH,
        lastError: status === JobStatus.FAILED || status === JobStatus.SKIPPED ? LONG_ERROR : null,
        payload:
          index % 2 === 0 ? { postId: "worst-post-0", trace: LONG_ERROR, url: LONG_URL } : {},
        phase: index % 3 === 0 ? ("SUGGEST_LINKS" as const) : null,
        postId: index % 2 === 0 ? "worst-post-0" : null,
        runId: index % 3 === 0 ? "worst-run-network" : null,
        siteId: index % 3 === 0 ? null : `worst-site-${index % 3 === 1 ? 0 : 1}`,
        startedAt: status === JobStatus.QUEUED ? null : ago(index % 1100),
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
