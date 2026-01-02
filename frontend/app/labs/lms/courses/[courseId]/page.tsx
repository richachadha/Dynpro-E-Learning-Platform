"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { nodeApiClient } from "@/lib/node-api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LmsLabCourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const courseQ = useQuery({
    queryKey: ["node-course", courseId],
    queryFn: () => nodeApiClient.getCourse(courseId)
  });

  const modulesQ = useQuery({
    queryKey: ["node-course-modules", courseId],
    queryFn: () => nodeApiClient.listModules(courseId)
  });

  const progressQ = useQuery({
    queryKey: ["node-course-progress", courseId],
    queryFn: () => nodeApiClient.courseProgress(courseId),
    retry: false
  });

  const enrollM = useMutation({
    mutationFn: () => nodeApiClient.enroll(courseId),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["node-course-progress", courseId] }),
        qc.invalidateQueries({ queryKey: ["node-my-enrollments"] })
      ]);
    }
  });

  const unenrollM = useMutation({
    mutationFn: () => nodeApiClient.unenroll(courseId),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["node-course-progress", courseId] }),
        qc.invalidateQueries({ queryKey: ["node-my-enrollments"] })
      ]);
    }
  });

  return (
    <div className="mx-auto max-w-4xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <Link className="underline" href="/labs/lms/courses">
          ← Back
        </Link>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => enrollM.mutate()} disabled={enrollM.isPending}>
            Enroll
          </Button>
          <Button variant="outline" onClick={() => unenrollM.mutate()} disabled={unenrollM.isPending}>
            Unenroll
          </Button>
          <Button onClick={() => router.push(`/labs/lms/courses/${courseId}/learn`)}>Start / Resume</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{courseQ.data?.title ?? "Course"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="text-muted-foreground">{courseQ.data?.description}</div>
          <div className="text-sm text-muted-foreground">
            Tags: {(courseQ.data?.tags ?? []).join(", ") || "—"}
          </div>
          <div className="text-sm">
            Progress:{" "}
            <span className="font-medium">
              {typeof progressQ.data?.percent === "number" ? `${progressQ.data.percent}%` : "— (enroll to track)"}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Modules</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(modulesQ.data ?? []).map((m: any) => (
            <div key={m.id} className="space-y-1">
              <div className="font-medium">
                {m.position}. {m.title}
              </div>
              <div className="text-sm text-muted-foreground">{m.description}</div>
              <div className="text-sm">
                Lessons:{" "}
                {(m.lessons ?? []).map((l: any) => (
                  <span key={l.id} className="mr-2">
                    <Link className="underline" href={`/labs/lms/lessons/${l.id}`}>
                      {l.position}. {l.title}
                    </Link>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

