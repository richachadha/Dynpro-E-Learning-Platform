import Link from "next/link";

export default function LmsLabHomePage() {
  return (
    <div className="mx-auto max-w-3xl p-6 space-y-4">
      <h1 className="text-2xl font-semibold">LMS Lab (Node API)</h1>
      <p className="text-muted-foreground">
        This area is an isolated example UI that talks to the new Node.js backend (does not affect the main app).
      </p>
      <div className="flex gap-3">
        <Link className="underline" href="/labs/lms/login">
          Login / Register
        </Link>
        <Link className="underline" href="/labs/lms/courses">
          Browse Courses
        </Link>
      </div>
    </div>
  );
}

