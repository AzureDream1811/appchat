import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, LoaderCircle, TriangleAlert } from "lucide-react";
import { useAppDispatch } from "../../hooks/useAppDispatch";
import { enterRoom } from "../../store/chatThunks";

export default function JoinRoomByLink() {
  const { roomName } = useParams<{ roomName: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const targetRoom = roomName?.trim() ?? "";
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    targetRoom ? "loading" : "error",
  );
  const [errorMessage, setErrorMessage] = useState(
    targetRoom ? "" : "Đường dẫn lời mời không hợp lệ.",
  );
  const attemptedRoomRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  const redirectTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    mountedRef.current = true;

    if (!targetRoom) {
      return () => {
        mountedRef.current = false;
      };
    }

    if (attemptedRoomRef.current !== targetRoom) {
      attemptedRoomRef.current = targetRoom;

      void dispatch(
        enterRoom({ roomName: targetRoom, operation: "join" }),
      )
        .unwrap()
        .then(() => {
          if (!mountedRef.current) return;
          setStatus("success");
          redirectTimerRef.current = window.setTimeout(() => {
            navigate("/chat", { replace: true });
          }, 900);
        })
        .catch((error: unknown) => {
          if (!mountedRef.current) return;
          const message =
            typeof error === "string"
              ? error
              : error instanceof Error
                ? error.message
                : "Không thể tham gia nhóm.";
          setStatus("error");
          setErrorMessage(
            message === "Room not found"
              ? `Không tìm thấy phòng "${targetRoom}".`
              : message,
          );
        });
    }

    return () => {
      mountedRef.current = false;
      if (redirectTimerRef.current !== undefined) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, [dispatch, navigate, targetRoom]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg">
        {status === "loading" && (
          <div className="flex flex-col items-center gap-3">
            <LoaderCircle className="h-12 w-12 animate-spin text-[#0068ff]" />
            <h1 className="text-lg font-bold text-slate-800">
              Đang tham gia nhóm "{roomName}"...
            </h1>
            <p className="text-sm text-slate-500">
              Vui lòng chờ trong giây lát để kết nối vào phòng trò chuyện.
            </p>
          </div>
        )}

        {status === "success" && (
          <div className="flex flex-col items-center gap-3">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
            <h1 className="text-lg font-bold text-slate-800">
              Tham gia nhóm thành công!
            </h1>
            <p className="text-sm text-slate-500">
              Đang chuyển vào phòng trò chuyện "{roomName}"...
            </p>
            <button
              type="button"
              onClick={() => navigate("/chat", { replace: true })}
              className="mt-2 rounded-xl bg-[#0068ff] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              Vào phòng chat ngay
            </button>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center gap-3">
            <TriangleAlert className="h-12 w-12 text-rose-500" />
            <h1 className="text-lg font-bold text-slate-800">
              Không thể tham gia nhóm
            </h1>
            <p className="text-sm text-rose-600">{errorMessage}</p>
            <button
              type="button"
              onClick={() => navigate("/chat", { replace: true })}
              className="mt-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 transition-colors"
            >
              Quay lại trang chat
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
