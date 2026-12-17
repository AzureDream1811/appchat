import type { LoginResponse } from "../types/auth";
import type { ChatEvent, WsRequest, WsResponse } from "../types/ws";
import { toast } from "sonner";

const SOCKET_URL = "wss://chat.longapp.io.vn/chat/chat";
const REQUEST_TIMEOUT = 10_000;
const RECONNECT_DELAY_MS = 1_500;
const RECONNECT_TOAST_ID = "socket-reconnect";

const PUBLIC_EVENTS = new Set<ChatEvent>([
  "LOGIN",
  "REGISTER",
  "RE_LOGIN",
  "LOGOUT",
]);

type SocketListener = (response: WsResponse<unknown>) => void;

interface PendingRequest {
  event: ChatEvent;
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  timeoutId: number;
}

interface SessionCallbacks {
  onSessionUpdated?: (user: string, reLoginCode: string) => void;
  onSessionInvalid?: () => void;
}

class SocketService {
  private ws: WebSocket | null = null;
  private listeners = new Set<SocketListener>();
  private connecting: Promise<void> | null = null;
  private pendingRequests = new Set<PendingRequest>();
  private isAuthenticated = false;
  private reloginPromise: Promise<boolean> | null = null;
  private reconnectTimer: number | null = null;
  private reconnectNoticeActive = false;
  private manualDisconnect = false;
  private sessionCallbacks: SessionCallbacks = {};

  setSessionCallbacks(callbacks: SessionCallbacks): void {
    this.sessionCallbacks = callbacks;
  }

  // Connect to the WebSocket server
  connect(): Promise<void> {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.ws?.readyState === WebSocket.OPEN) return Promise.resolve();
    if (this.connecting) return this.connecting;

    this.connecting = new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(SOCKET_URL);
      this.ws = ws;
      this.manualDisconnect = false;

      ws.onopen = () => {
        this.connecting = null;
        resolve();
      };
      ws.onerror = () => {
        this.connecting = null;
        reject(new Error("WebSocket connection error."));
      };
      ws.onmessage = (e) => this.handleMessage(e);
      ws.onclose = () => this.handleClose(ws);
    });

    return this.connecting;
  }

  async tryRelogin(): Promise<boolean> {
    if (this.isAuthenticated && this.ws?.readyState === WebSocket.OPEN) {
      return true;
    }
    if (this.reloginPromise) {
      return this.reloginPromise;
    }

    const user = localStorage.getItem("user");
    const code = localStorage.getItem("reLoginCode");
    if (!user || !code) {
      return false;
    }

    this.reloginPromise = (async () => {
      try {
        const result = await this.rawRequest<LoginResponse>("RE_LOGIN", {
          user,
          code,
        });
        const nextCode = result?.RE_LOGIN_CODE || code;
        this.isAuthenticated = true;
        this.sessionCallbacks.onSessionUpdated?.(user, nextCode);
        return true;
      } catch (error) {
        this.isAuthenticated = false;
        const message =
          error instanceof Error ? error.message : "Reconnect failed.";
        if (
          message !== "Request timed out." &&
          message !== "WebSocket connection closed." &&
          message !== "WebSocket connection error." &&
          message !== "WebSocket is not connected."
        ) {
          this.sessionCallbacks.onSessionInvalid?.();
        }
        return false;
      } finally {
        this.reloginPromise = null;
      }
    })();

    return this.reloginPromise;
  }

  private async ensureAuthenticated(): Promise<void> {
    await this.connect();
    if (this.isAuthenticated) return;

    const recovered = await this.tryRelogin();
    if (!recovered) {
      throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
    }
  }

  // Handle incoming WebSocket messages by parsing the JSON and notifying listeners
  // resolve/reject pending requests based on the event type and status
  private handleMessage(event: MessageEvent): void {
    let res: WsResponse<unknown>;

    try {
      res = JSON.parse(String(event.data)) as WsResponse<unknown>;
    } catch {
      console.error("Invalid WebSocket JSON response.");
      return;
    }

    if (
      (res.event === "LOGIN" || res.event === "RE_LOGIN") &&
      res.status === "success"
    ) {
      this.isAuthenticated = true;
    } else if (res.event === "LOGOUT" && res.status === "success") {
      this.isAuthenticated = false;
    } else if (res.event === "AUTH" && res.status === "error") {
      this.isAuthenticated = false;
      const authError = new Error(
        res.mes || "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
      );
      for (const p of [...this.pendingRequests]) {
        if (!PUBLIC_EVENTS.has(p.event)) {
          window.clearTimeout(p.timeoutId);
          this.pendingRequests.delete(p);
          p.reject(authError);
        }
      }
      if (!this.reloginPromise) {
        void this.tryRelogin();
      }
    }

    this.listeners.forEach((listener) => {
      try {
        listener(res);
      } catch (error) {
        console.error(error);
      }
    });

    const pending = [...this.pendingRequests].find(
      (p) => p.event === res.event,
    );
    if (!pending) return;

    window.clearTimeout(pending.timeoutId);
    this.pendingRequests.delete(pending);

    if (res.status === "error") {
      pending.reject(new Error(res.mes || "Request failed."));
    } else {
      pending.resolve(res.data);
    }
  }

  // Handle WebSocket close event
  private handleClose(ws: WebSocket): void {
    if (this.ws !== ws) return;
    this.ws = null;
    this.connecting = null;
    this.isAuthenticated = false;
    this.rejectAllPending(new Error("WebSocket connection closed."));

    const hasStoredSession =
      Boolean(localStorage.getItem("user")) &&
      Boolean(localStorage.getItem("reLoginCode"));

    if (!this.manualDisconnect && hasStoredSession && this.reconnectTimer === null) {
      if (!this.reconnectNoticeActive) {
        toast.warning("Mất kết nối đến máy chủ. Đang thử kết nối lại.", {
          id: RECONNECT_TOAST_ID,
        });
        this.reconnectNoticeActive = true;
      }

      this.reconnectTimer = window.setTimeout(() => {
        this.reconnectTimer = null;
        void this.connect()
          .then(async () => {
            const recovered = await this.tryRelogin();
            if (!this.reconnectNoticeActive) return;

            if (recovered) {
              toast.success("Đã kết nối lại máy chủ.", {
                id: RECONNECT_TOAST_ID,
              });
              this.reconnectNoticeActive = false;
              return;
            }

            const hasStoredSession =
              Boolean(localStorage.getItem("user")) &&
              Boolean(localStorage.getItem("reLoginCode"));
            toast.error(
              hasStoredSession
                ? "Không thể khôi phục kết nối. Vui lòng thử lại."
                : "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
              { id: RECONNECT_TOAST_ID },
            );
            this.reconnectNoticeActive = false;
          })
          .catch(() => {
            if (!this.reconnectNoticeActive) return;

            toast.error("Chưa thể kết nối lại máy chủ. Đang tiếp tục thử lại.", {
              id: RECONNECT_TOAST_ID,
            });
          });
      }, RECONNECT_DELAY_MS);
    }
  }

  // Reject all pending requests with the provided error
  private rejectAllPending(error: Error): void {
    for (const p of this.pendingRequests) {
      window.clearTimeout(p.timeoutId);
      p.reject(error);
    }
    this.pendingRequests.clear();
  }

  // Send a message to the WebSocket server
  async send<T>(event: ChatEvent, data?: T): Promise<boolean> {
    if (PUBLIC_EVENTS.has(event)) {
      await this.connect();
    } else {
      await this.ensureAuthenticated();
    }

    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }

    const message: WsRequest<T> = {
      action: "onchat",
      data: { event, data },
    };

    this.ws.send(JSON.stringify(message));
    return true;
  }

  // Request a response from the WebSocket server
  async request<T>(event: ChatEvent, data?: unknown): Promise<T> {
    if (PUBLIC_EVENTS.has(event)) {
      await this.connect();
    } else {
      await this.ensureAuthenticated();
    }

    return this.rawRequest<T>(event, data);
  }

  private async rawRequest<T>(event: ChatEvent, data?: unknown): Promise<T> {
    await this.connect();

    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error("WebSocket is not connected.");
    }

    const message: WsRequest<unknown> = {
      action: "onchat",
      data: { event, data },
    };

    return new Promise<T>((resolve, reject) => {
      const pendingRequest: PendingRequest = {
        event,
        resolve: (value) => resolve(value as T),
        reject,
        timeoutId: 0,
      };

      pendingRequest.timeoutId = window.setTimeout(() => {
        this.pendingRequests.delete(pendingRequest);
        reject(new Error("Request timed out."));
      }, REQUEST_TIMEOUT);

      this.pendingRequests.add(pendingRequest);

      try {
        this.ws?.send(JSON.stringify(message));
      } catch (error) {
        console.error("Failed to send WebSocket request:", error);
        this.pendingRequests.delete(pendingRequest);
        window.clearTimeout(pendingRequest.timeoutId);
        reject(new Error("Failed to send WebSocket request."));
      }
    });
  }

  // Subscribe to WebSocket messages
  subscribe(listener: SocketListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // Disconnect from the WebSocket server
  disconnect(): void {
    this.manualDisconnect = true;
    this.isAuthenticated = false;
    if (this.reconnectNoticeActive) {
      toast.dismiss(RECONNECT_TOAST_ID);
      this.reconnectNoticeActive = false;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
    this.connecting = null;
    this.rejectAllPending(new Error("WebSocket disconnected."));
  }
}

export const socket = new SocketService();
