import { useEffect, useRef, useState } from "react";
import { Outlet } from "react-router-dom";
import { useAppDispatch } from "./hooks/useAppDispatch";
import { useAppSelector } from "./hooks/useAppSelector";
import { socket } from "./services/socket";
import { clearSession, setSession } from "./store/slices/authSlice";
import { applyThemeToDocument } from "./utils/themeStorage";

export default function App() {
  const dispatch = useAppDispatch();
  const themeMode = useAppSelector((state) => state.theme.mode);
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const bootstrapStarted = useRef(false);

  useEffect(() => {
    applyThemeToDocument(themeMode);
  }, [themeMode]);

  useEffect(() => {
    socket.setSessionCallbacks({
      onSessionUpdated: (user, reLoginCode) => {
        dispatch(setSession({ user, reLoginCode }));
      },
      onSessionInvalid: () => {
        dispatch(clearSession());
      },
    });

    if (!bootstrapStarted.current) {
      bootstrapStarted.current = true;
      void bootstrap();
    }

    return () => {
      socket.setSessionCallbacks({});
    };

    async function bootstrap() {
      try {
        await socket.connect();
        const user = localStorage.getItem("user");
        const code = localStorage.getItem("reLoginCode");

        if (!user || !code) {
          dispatch(clearSession());
          return;
        }

        const recovered = await socket.tryRelogin();
        if (!recovered) {
          dispatch(clearSession());
        }
      } catch (error) {
        console.error(error);
        dispatch(clearSession());
      } finally {
        setIsRestoringSession(false);
      }
    }
  }, [dispatch]);

  if (isRestoringSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-950">
        <p className="text-slate-500 dark:text-slate-400">Đang khôi phục phiên đăng nhập...</p>
      </main>
    );
  }

  return <Outlet />;
}
