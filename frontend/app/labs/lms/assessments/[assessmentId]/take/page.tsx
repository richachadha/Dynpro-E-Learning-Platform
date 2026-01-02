"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { nodeApiClient } from "@/lib/node-api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export default function LmsLabTakeAssessmentPage() {
  const { assessmentId } = useParams<{ assessmentId: string }>();
  const [submitted, setSubmitted] = useState<any>(null);

  const assessmentQ = useQuery({
    queryKey: ["node-assessment", assessmentId],
    queryFn: () => nodeApiClient.getAssessment(assessmentId),
    retry: false
  });

  const assessment = assessmentQ.data;

  const formSchema = useMemo(() => {
    const shape: Record<string, z.ZodTypeAny> = {};
    for (const q of assessment?.questions ?? []) {
      if (q.question_type === "MULTIPLE_CHOICE") {
        shape[q.id] = z.coerce.number().int().min(0);
      } else if (q.question_type === "TRUE_FALSE") {
        shape[q.id] = z.coerce.boolean();
      } else {
        shape[q.id] = z.string().max(10_000).optional();
      }
    }
    return z.object(shape);
  }, [assessment]);

  const form = useForm<any>({
    resolver: zodResolver(formSchema),
    defaultValues: {}
  });

  const submitM = useMutation({
    mutationFn: async (values: any) => {
      const answers = (assessment?.questions ?? []).map((q: any) => {
        const raw = values[q.id];
        if (q.question_type === "MULTIPLE_CHOICE") return { question_id: q.id, answer_option_index: Number(raw) };
        if (q.question_type === "TRUE_FALSE") return { question_id: q.id, answer_boolean: Boolean(raw) };
        return { question_id: q.id, answer_text: typeof raw === "string" ? raw : "" };
      });
      return nodeApiClient.submitAttempt(assessmentId, answers);
    },
    onSuccess: (data) => setSubmitted(data)
  });

  return (
    <div className="mx-auto max-w-4xl p-6 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{assessment?.title ?? "Assessment"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {assessmentQ.isLoading ? <div>Loading…</div> : null}
          {assessmentQ.error ? <div className="text-red-600">Failed to load assessment.</div> : null}

          {assessment ? (
            <form
              className="space-y-4"
              onSubmit={form.handleSubmit(async (values) => {
                await submitM.mutateAsync(values);
              })}
            >
              {(assessment.questions ?? []).map((q: any) => (
                <div key={q.id} className="space-y-2 rounded-md border p-4">
                  <div className="font-medium">
                    {q.position}. {q.prompt}
                  </div>

                  {q.question_type === "MULTIPLE_CHOICE" ? (
                    <div className="space-y-1">
                      {(q.options ?? []).map((opt: string, idx: number) => (
                        <label key={idx} className="flex items-center gap-2 text-sm">
                          <input type="radio" value={idx} {...form.register(q.id)} />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  ) : null}

                  {q.question_type === "TRUE_FALSE" ? (
                    <div className="flex gap-4 text-sm">
                      <label className="flex items-center gap-2">
                        <input type="radio" value="true" {...form.register(q.id)} />
                        True
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="radio" value="false" {...form.register(q.id)} />
                        False
                      </label>
                    </div>
                  ) : null}

                  {q.question_type === "SHORT_ANSWER" ? (
                    <Textarea placeholder="Your answer…" {...form.register(q.id)} />
                  ) : null}
                </div>
              ))}

              <Button type="submit" disabled={submitM.isPending}>
                Submit attempt
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>

      {submitted ? (
        <Card>
          <CardHeader>
            <CardTitle>Result</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              Score: <span className="font-medium">{submitted.score_percentage}%</span>
            </div>
            <div>
              Passed: <span className="font-medium">{submitted.passed ? "Yes" : "No"}</span>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

