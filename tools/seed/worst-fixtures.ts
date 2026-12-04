import type { Niche, PostStatus } from "@repo/db";

export const ago = (days: number) => new Date(Date.now() - days * 86_400_000);

export const rowValue = <T>(index: number, first: T, second: T, rest: T): T => {
  if (index === 0) {
    return first;
  }

  return index === 1 ? second : rest;
};

export const cycle = <T>(values: ReadonlyArray<T>, index: number, fallback: T): T =>
  values[index % values.length] ?? fallback;

export const ALL_NICHES: Array<Niche> = [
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

export const LONG_DOMAIN =
  "fotografia-de-casamentos-e-eventos-corporativos-em-lisboa.northwind-industries-holdings.example";

export const LONG_URL =
  "https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved&utm_source=newsletter&utm_campaign=2026-autumn-destination-weddings";

export const LONG_ERROR = `PrismaClientKnownRequestError: Invalid \`prisma.post.update()\` invocation in /app/apps/worker/dist/handlers/publish-9f8e7d6c5b4a4c3d8e2f1a0b9c8d7e6f.mjs:1284:42\n\nUnique constraint failed on the fields: (\`siteId\`,\`slug\`)\n    at async Object.completePublish (/app/packages/posts/src/transitions.ts:211:9)\n    at async fetch ${LONG_URL}`;

export const TOPIC_HINTS =
  "Focus on destination weddings in coastal Portugal, elopements in the Douro valley and editorial portraits shot on medium format film. ".repeat(
    15,
  );

export const TITLES = [
  "Donaudampfschifffahrtsgesellschaftskapitänswitwe: Hochzeitsfotografie und Veranstaltungsdokumentation für anspruchsvolle Paare an der Donau im Spätsommer 2026",
  "A",
  "🦊 Fox on film: 👩🏽‍💻 a field test",
  "نور الهدى عبد الرحمن: دليل التصوير في ضوء النهار",
  "王秀英的自然光人像摄影完全指南",
  "<script>alert(1)</script> &amp; **bold** portraits",
  "Đặng Thị Ngọc Hân chụp ảnh cưới ở Đà Nẵng",
  "Paramètres de confidentialité et de sécurité pour photographes d'événements",
];

export const STATUSES: Array<PostStatus> = [
  "DRAFT",
  "SCHEDULED",
  "PUBLISHED",
  "FAILED",
  "ARCHIVED",
];

export const SITES = [
  {
    domain: LONG_DOMAIN,
    niches: ALL_NICHES,
    row: {
      authorBio: TOPIC_HINTS,
      authorName: "Christopher Alexander Montgomery III",
      bucketRefillAt: 999,
      bucketTarget: 1000,
      cadenceDays: 365,
      defaultCategory: "fotografia-de-casamentos-e-eventos-corporativos",
      lastAutoPublishedAt: ago(1284),
      moneySiteId: "worst-money-long",
      topicHints: TOPIC_HINTS,
      vercelProjectName: "fotografia-de-casamentos-e-eventos-corporativos-em-lisboa-astro",
    },
  },
  {
    domain: "x.example",
    niches: [] as Array<Niche>,
    row: { cadenceDays: null, moneySiteId: null },
  },
  {
    domain: "xn--fotografa-de-bodas-en-mlaga-y-la-costa-del-sol-bcd4dxb.example",
    niches: ALL_NICHES.slice(0, 3),
    row: {},
  },
  ...Array.from({ length: 37 }, (_, index) => ({
    domain: `rede-${index + 4}.example`,
    niches: ALL_NICHES.slice(index % 17, (index % 17) + 2),
    row: {},
  })),
];

export const SNAPSHOT_DAYS = [14, 1, 0];

export const SPECIAL_SNAPSHOTS = [
  {
    backlinksTotal: 12_345_678,
    daysSinceLastPublish: 1284,
    domainRank: 1000,
    errors: { dataforseo: LONG_ERROR, gsc: LONG_ERROR, reachability: LONG_ERROR },
    gscAvgPosition: 0.1 + 0.2,
    gscClicks: 1_000_000,
    gscImpressions: 123_456_789,
    healthScore: 100,
    postsLast30d: 1284,
    postsLast7d: 1284,
    reachable: true,
    referringDomains: 1_000_000,
  },
  {
    backlinksTotal: 1,
    daysSinceLastPublish: 1,
    domainRank: 0,
    errors: {},
    gscAvgPosition: 100,
    gscClicks: 1,
    gscImpressions: 1,
    healthScore: 0,
    postsLast30d: 1,
    postsLast7d: 1,
    reachable: true,
    referringDomains: 1,
  },
];

export const bulkSnapshot = (index: number, day: number) => ({
  ...(index % 4 === 0
    ? { backlinksTotal: null, domainRank: null }
    : { backlinksTotal: index, domainRank: 0 }),
  daysSinceLastPublish: null,
  errors:
    index % 5 === 0 ? { dataforseo: LONG_ERROR, gsc: LONG_ERROR, reachability: LONG_ERROR } : {},
  gscAvgPosition: null,
  gscClicks: 0,
  gscImpressions: 0,
  healthScore: index % 6 === 0 ? null : (index * 7 + day) % 101,
  postsLast30d: 0,
  postsLast7d: 0,
  reachable: index % 6 !== 0,
  referringDomains: 0,
});
