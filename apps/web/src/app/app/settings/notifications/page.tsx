"use client";
import { Card, PageHeader } from "@/components/shell";

export default function NotifSettings() {
  return (
    <div>
      <PageHeader title="Notifications" />
      <Card className="space-y-2 text-sm text-zinc-400">
        {["Critical only", "Warnings", "Daily digest", "Weekly report", "Integration errors", "Competitor updates"].map((x) => (
          <label key={x} className="flex items-center gap-2">
            <input type="checkbox" defaultChecked={x !== "Critical only"} /> {x}
          </label>
        ))}
      </Card>
    </div>
  );
}
