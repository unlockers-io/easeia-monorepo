import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { cn } from "@repo/ui/lib/utils";

import { fetchWeeklyPublishes } from "./insights";

export const PublishFrequencyCard = async ({ siteId }: { siteId: string }) => {
  const publishesPerWeek = await fetchWeeklyPublishes(siteId);
  const max = Math.max(1, ...publishesPerWeek.map((w) => w.count));
  const total = publishesPerWeek.reduce((s, w) => s + w.count, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Publish frequency</h2>
        </CardTitle>
        <CardDescription>
          Posts published through Easeia, grouped by week. Last 12 weeks · {total.toLocaleString()}{" "}
          total.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex publish-frequency-min-height items-end gap-1.5">
          {publishesPerWeek.map((w, index) => (
            <div className="flex min-w-0 flex-1 flex-col items-center gap-1" key={w.weekStart}>
              <div
                className="publish-frequency-height w-full rounded-sm bg-primary/80"
                style={{ "--publish-frequency-card-height": `${(w.count / max) * 80 + 4}px` }}
                title={`${w.count} on week of ${new Date(w.weekStart).toLocaleDateString()}`}
              />
              <span
                className={cn(
                  "flex w-0 justify-center text-xs whitespace-nowrap text-muted-foreground tabular-nums",
                  index % 3 !== 0 && "max-sm:invisible",
                )}
              >
                {new Date(w.weekStart).toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "short",
                })}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
