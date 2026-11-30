import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { AntigravityOrchestrator } from "@/lib/antigravity/orchestrator";
import { TaskStateManager } from "@/lib/antigravity/task-state";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const isDev = process.env.NODE_ENV !== "production";

    if (!session?.user && !isDev) {
      return NextResponse.json(
        { error: "Unauthorized. Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const taskId = searchParams.get("taskId");
    const userId = session?.user?.email || (session?.user as any)?.id || "dev-user";

    if (!taskId) {
      return NextResponse.json({ error: "Parameter 'taskId' diperlukan." }, { status: 400 });
    }

    const task = await TaskStateManager.getTask(taskId);
    if (!task) {
      return NextResponse.json({ error: "Task tidak ditemukan." }, { status: 404 });
    }

    // Otorisasi: Pastikan task milik user pemohon
    if (task.userId !== userId && !isDev) {
      return NextResponse.json({ error: "Akses ditolak ke task ini." }, { status: 403 });
    }

    return NextResponse.json({
      taskId: task.taskId,
      status: task.status,
      goal: task.goal,
      subtasks: task.subtasks || [],
      activeSubtaskId: task.activeSubtaskId,
      isSimpleTask: task.isSimpleTask,
      verificationEvidence: task.verificationEvidence,
      finalReport: task.finalReport,
      logs: task.logs || [],
      updatedAt: task.updatedAt,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const isDev = process.env.NODE_ENV !== "production";

    if (!session?.user && !isDev) {
      return NextResponse.json(
        { error: "Unauthorized. Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const action = body.action || "run";
    const userId = session?.user?.email || (session?.user as any)?.id || "dev-user";

    // Dukungan pembatalan tugas (Task Cancellation)
    if (action === "cancel") {
      const taskIdToCancel = typeof body.taskId === "string" ? body.taskId.trim() : "";
      if (!taskIdToCancel) {
        return NextResponse.json({ error: "taskId diperlukan untuk pembatalan." }, { status: 400 });
      }
      const cancelled = await TaskStateManager.requestCancel(taskIdToCancel, userId);
      return NextResponse.json({ success: cancelled, taskId: taskIdToCancel, status: "cancelled" });
    }

    // Dukungan pengecekan status tugas
    if (action === "status") {
      const taskIdToCheck = typeof body.taskId === "string" ? body.taskId.trim() : "";
      if (!taskIdToCheck) {
        return NextResponse.json({ error: "taskId diperlukan." }, { status: 400 });
      }
      const task = await TaskStateManager.getTask(taskIdToCheck);
      if (!task) {
        return NextResponse.json({ error: "Task tidak ditemukan." }, { status: 404 });
      }
      if (task.userId !== userId && !isDev) {
        return NextResponse.json({ error: "Akses ditolak ke task ini." }, { status: 403 });
      }
      return NextResponse.json({
        taskId: task.taskId,
        status: task.status,
        goal: task.goal,
        subtasks: task.subtasks || [],
        verificationEvidence: task.verificationEvidence,
        finalReport: task.finalReport,
        logs: task.logs || [],
      });
    }

    const goal = typeof body.goal === "string" ? body.goal.trim() : "";
    const modelId = body.modelId || "auto";
    const grantedPermissions = body.grantedPermissions || {};

    if (!goal) {
      return NextResponse.json(
        { error: "Goal atau instruksi tugas tidak boleh kosong." },
        { status: 400 }
      );
    }

    // Jalankan siklus orkestrasi otonom Antigravity (Streaming SSE)
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        // Kirim sinyal awal agar koneksi HTTP segera terbuka di Vercel
        try {
          controller.enqueue(encoder.encode(": connected\n\n"));
        } catch {}

        // Kirim keepalive setiap 2.5 detik agar Vercel tidak timeout
        const keepalive = setInterval(() => {
          try {
            controller.enqueue(encoder.encode(": keepalive\n\n"));
          } catch {
            clearInterval(keepalive);
          }
        }, 2500);

        try {
          const result = await AntigravityOrchestrator.executeAutonomousGoal(
            goal,
            modelId,
            userId,
            grantedPermissions
          );

          const taskDetails = await TaskStateManager.getTask(result.taskId);

          const payload = {
            success: result.success,
            taskId: result.taskId,
            status: taskDetails?.status || (result.success ? "completed" : "failed"),
            finalAnswer: result.finalAnswer,
            stepsTaken: result.stepsTaken,
            toolsUsed: result.toolsUsed,
            subtasks: taskDetails?.subtasks || [],
            verificationEvidence: taskDetails?.verificationEvidence,
            pendingPermission: result.pendingPermission,
            logs: taskDetails?.logs || [],
          };

          controller.enqueue(
            encoder.encode("data: " + JSON.stringify(payload) + "\n\n")
          );
        } catch (e: any) {
          const errPayload = {
            success: false,
            error: "Orchestrator error: " + e.message,
          };
          controller.enqueue(
            encoder.encode("data: " + JSON.stringify(errPayload) + "\n\n")
          );
        } finally {
          clearInterval(keepalive);
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("[Antigravity Orchestration API Error]:", err);
    return NextResponse.json(
      {
        error: "Terjadi kesalahan internal pada orchestrator: " + (err as Error).message,
      },
      { status: 500 }
    );
  }
}
