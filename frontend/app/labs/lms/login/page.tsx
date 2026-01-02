"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { nodeApiClient } from "@/lib/node-api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

const registerSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(32),
  password: z.string().min(8),
  firstName: z.string().optional(),
  lastName: z.string().optional()
});

export default function LmsLabLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" }
  });

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", username: "", password: "", firstName: "", lastName: "" }
  });

  return (
    <div className="mx-auto max-w-xl p-6 space-y-4">
      <div className="flex gap-3">
        <Button variant={mode === "login" ? "default" : "outline"} onClick={() => setMode("login")}>
          Login
        </Button>
        <Button variant={mode === "register" ? "default" : "outline"} onClick={() => setMode("register")}>
          Register
        </Button>
      </div>

      {mode === "login" ? (
        <Card>
          <CardHeader>
            <CardTitle>Login (Node API)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Email" {...loginForm.register("email")} />
            <Input type="password" placeholder="Password" {...loginForm.register("password")} />
            <Button
              className="w-full"
              onClick={loginForm.handleSubmit(async (values) => {
                await nodeApiClient.login(values);
                router.push("/labs/lms/courses");
              })}
            >
              Sign in
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Register (Learner)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Email" {...registerForm.register("email")} />
            <Input placeholder="Username" {...registerForm.register("username")} />
            <Input type="password" placeholder="Password" {...registerForm.register("password")} />
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="First name" {...registerForm.register("firstName")} />
              <Input placeholder="Last name" {...registerForm.register("lastName")} />
            </div>
            <Button
              className="w-full"
              onClick={registerForm.handleSubmit(async (values) => {
                await nodeApiClient.register(values);
                router.push("/labs/lms/courses");
              })}
            >
              Create account
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

