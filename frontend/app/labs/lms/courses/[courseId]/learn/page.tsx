"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { nodeApiClient } from "@/lib/node-api-client";

export default function LmsLabResumePage() {
  const { courseId } = useParams<{ courseId: string }>();
  const router = useRouter();

  const { data } = useQuery({
    queryKey: ["node-course-resume", courseId],
    queryFn: () => nodeApiClient.resume(courseId),
    retry: false
  });

  useEffect(() => {
    if (!data) return;
    if (data.lesson_id) router.replace(`/labs/lms/lessons/${data.lesson_id}`);
  }, [data, router]);

  return (
    <div className="mx-auto max-w-2xl p-6">
      {!data ? <div>Finding your next lesson…</div> : null}
      {data && !data.lesson_id ? <div>No lessons found for this course yet.</div> : null}
    </div>
  );
}

