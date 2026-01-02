import axios, { type AxiosInstance, type AxiosError } from "axios";
import { toast } from "sonner";

const NODE_API_URL = process.env.NEXT_PUBLIC_NODE_API_URL || "http://localhost:8080/api";
const TOKEN_KEY = "lp_node_access_token";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

function setToken(token: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(TOKEN_KEY);
}

class NodeApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: NODE_API_URL,
      headers: { "Content-Type": "application/json" }
    });

    this.client.interceptors.request.use((config) => {
      const token = getToken();
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });

    this.client.interceptors.response.use(
      (r) => r,
      (error: AxiosError) => {
        const message = ((error.response?.data as any)?.error?.message ||
          (error.response?.data as any)?.message ||
          "Request failed") as string;
        toast.error(message);
        return Promise.reject(error);
      }
    );
  }

  // Auth
  async register(input: { email: string; username: string; password: string; firstName?: string; lastName?: string }) {
    const res = await this.client.post("/auth/register", input);
    setToken(res.data.access_token);
    return res.data.user;
  }

  async login(input: { email: string; password: string }) {
    const res = await this.client.post("/auth/login", input);
    setToken(res.data.access_token);
    return res.data.user;
  }

  logout() {
    clearToken();
  }

  async me() {
    const res = await this.client.get("/auth/me");
    return res.data.user as { id: string; role: "LEARNER" | "INSTRUCTOR" | "ADMIN"; email: string; username: string };
  }

  // Courses
  async listCourses(params?: { page?: number; pageSize?: number; status?: "DRAFT" | "PUBLISHED" | "ARCHIVED"; q?: string }) {
    const res = await this.client.get("/courses", { params });
    return res.data as { items: any[]; meta: { page: number; page_size: number; total: number } };
  }

  async getCourse(courseId: string) {
    const res = await this.client.get(`/courses/${courseId}`);
    return res.data.course as any;
  }

  async enroll(courseId: string) {
    const res = await this.client.post(`/courses/${courseId}/enroll`);
    return res.data.enrollment as any;
  }

  async unenroll(courseId: string) {
    const res = await this.client.delete(`/courses/${courseId}/enroll`);
    return res.data.enrollment as any;
  }

  async listModules(courseId: string) {
    const res = await this.client.get(`/courses/${courseId}/modules`);
    return res.data.modules as any[];
  }

  async resume(courseId: string) {
    const res = await this.client.get(`/courses/${courseId}/resume`);
    return res.data as { lesson_id: string | null };
  }

  async courseProgress(courseId: string) {
    const res = await this.client.get(`/courses/${courseId}/progress`);
    return res.data as { percent: number };
  }

  // Lessons + Progress
  async getLesson(lessonId: string) {
    const res = await this.client.get(`/lessons/${lessonId}`);
    return res.data as { lesson: any; assessment_id: string | null };
  }

  async upsertLessonProgress(input: {
    lessonId: string;
    time_spent_seconds_delta: number;
    last_position_seconds: number;
    mark_completed?: boolean;
  }) {
    const res = await this.client.post(`/lessons/${input.lessonId}/progress`, {
      time_spent_seconds_delta: input.time_spent_seconds_delta,
      last_position_seconds: input.last_position_seconds,
      mark_completed: input.mark_completed ?? false
    });
    return res.data.progress as any;
  }

  // Assessments
  async getAssessment(assessmentId: string) {
    const res = await this.client.get(`/assessments/${assessmentId}`);
    return res.data.assessment as any;
  }

  async submitAttempt(assessmentId: string, answers: Array<{ question_id: string; answer_text?: string; answer_boolean?: boolean; answer_option_index?: number }>) {
    const res = await this.client.post(`/assessments/${assessmentId}/attempt`, { answers });
    return res.data as any;
  }

  // Enrollments
  async myEnrollments() {
    const res = await this.client.get("/enrollments/me");
    return res.data.items as any[];
  }

  // Admin analytics
  async adminOverview() {
    const res = await this.client.get("/admin/analytics/overview");
    return res.data as any;
  }
}

export const nodeApiClient = new NodeApiClient();

