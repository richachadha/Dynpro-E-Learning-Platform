"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { nodeApiClient } from "@/lib/node-api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LmsLabLessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const startedAtRef = useRef<number | null>(null);
  const [markedComplete, setMarkedComplete] = useState(false);

  const lessonQ = useQuery({
    queryKey: ["node-lesson", lessonId],
    queryFn: () => nodeApiClient.getLesson(lessonId),
    retry: false
  });

  const saveProgressM = useMutation({
    mutationFn: (input: { markCompleted?: boolean }) => {
      const startedAt = startedAtRef.current ?? Date.now();
      const delta = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
      startedAtRef.current = Date.now();
      return nodeApiClient.upsertLessonProgress({
        lessonId,
        time_spent_seconds_delta: delta,
        last_position_seconds: 0,
        mark_completed: input.markCompleted ?? false
      });
    }
  });

  useEffect(() => {
    startedAtRef.current = Date.now();
    return () => {
      // Best-effort save on exit (avoid blocking navigation)
      const startedAt = startedAtRef.current ?? Date.now();
      const delta = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
      if (delta <= 0) return;
      nodeApiClient
        .upsertLessonProgress({ lessonId, time_spent_seconds_delta: delta, last_position_seconds: 0 })
        .catch(() => {});
    };
  }, [lessonId]);

  const lesson = lessonQ.data?.lesson;
  const assessmentId = lessonQ.data?.assessment_id ?? null;

  const content = useMemo(() => {
    if (!lesson) return "";
    if (lesson.lesson_type === "TEXT") return lesson.content_text || "";
    if (lesson.lesson_type === "MARKDOWN") return lesson.content_markdown || "";
    return "";
  }, [lesson]);

  return (
    <div className="mx-auto max-w-4xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <Link className="underline" href="/labs/lms/courses">
          ← Courses
        </Link>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => saveProgressM.mutate({})} disabled={saveProgressM.isPending}>
            Save progress
          </Button>
          <Button
            onClick={async () => {
              await saveProgressM.mutateAsync({ markCompleted: true });
              setMarkedComplete(true);
            }}
            disabled={saveProgressM.isPending}
          >
            Mark complete
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{lesson?.title ?? "Lesson"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {lessonQ.isLoading ? <div>Loading…</div> : null}
          {lessonQ.error ? <div className="text-red-600">Failed to load lesson (are you enrolled?).</div> : null}

          {lesson?.lesson_type === "VIDEO" ? (
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">Video</div>
              <a className="underline" href={lesson.video_url} target="_blank" rel="noreferrer">
                {lesson.video_url}
              </a>
            </div>
          ) : (
            <pre className="whitespace-pre-wrap rounded-md bg-muted p-4 text-sm">{content}</pre>
          )}

          {assessmentId ? (
            <div className="pt-2">
              <Link className="underline" href={`/labs/lms/assessments/${assessmentId}/take`}>
                Take assessment
              </Link>
            </div>
          ) : null}

          {markedComplete ? <div className="text-sm text-green-700">Marked complete.</div> : null}
        </CardContent>
      </Card>
    </div>
  );
}

