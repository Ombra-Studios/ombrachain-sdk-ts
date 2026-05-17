import { fetchJSON, type FetchOptions } from "./http.js";
import type { TaskView, TaskType } from "../types.js";

export interface TaskSubmitRequest {
  prompt: string;
  taskType: TaskType;
  fee: bigint | string;
  submitter: string;
}

export interface TaskSubmitResponse {
  taskId: string;
  status: string;
  createdAt: number;
}

export class TasksRest {
  constructor(private opts: FetchOptions) {}

  /** Low-level: submit prin REST direct (NU semnează — folosi client.submitTask pentru flow complet). */
  submit(req: TaskSubmitRequest): Promise<TaskSubmitResponse> {
    return fetchJSON("/api/tasks/submit", this.opts, {
      method: "POST",
      body: JSON.stringify({ ...req, fee: req.fee.toString() }),
    });
  }

  get(taskId: string): Promise<TaskView> {
    return fetchJSON(`/api/tasks/${taskId}`, this.opts);
  }

  /** Detailed via chain endpoint (include responses + reward + timeline). */
  getDetailed(taskId: string): Promise<TaskView> {
    return fetchJSON(`/api/chain/task/${taskId}`, this.opts);
  }

  active(): Promise<TaskView[]> {
    return fetchJSON("/api/tasks/active", this.opts);
  }

  list(
    params: { limit?: number; offset?: number } = {}
  ): Promise<{ tasks: TaskView[]; total: number; offset: number; limit: number }> {
    const q = new URLSearchParams();
    if (params.limit != null) q.set("limit", String(params.limit));
    if (params.offset != null) q.set("offset", String(params.offset));
    const qs = q.toString() ? `?${q.toString()}` : "";
    return fetchJSON(`/api/chain/tasks${qs}`, this.opts);
  }
}
