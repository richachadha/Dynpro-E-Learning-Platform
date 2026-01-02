"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { nodeApiClient } from "@/lib/node-api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LmsLabCoursesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["node-courses"],
    queryFn: () => nodeApiClient.listCourses({ page: 1, pageSize: 20 })
  });

  return (
    <div className="mx-auto max-w-4xl p-6 space-y-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">Courses</h1>
        <Link className="underline" href="/labs/lms/login">
          Login / Register
        </Link>
      </div>

      {isLoading ? <div>Loading…</div> : null}
      {error ? <div className="text-red-600">Failed to load courses.</div> : null}

      <div className="grid gap-4">
        {(data?.items ?? []).map((c: any) => (
          <Card key={c.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{c.title}</span>
                <Link className="underline text-sm" href={`/labs/lms/courses/${c.id}`}>
                  View
                </Link>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="text-muted-foreground">{c.description}</div>
              <div className="text-sm">
                Difficulty: <span className="font-medium">{c.difficulty}</span>
              </div>
              <div className="text-sm text-muted-foreground">Tags: {(c.tags ?? []).join(", ") || "—"}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

