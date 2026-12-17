
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { getJwtExpirationTime } from "@/lib/api";

type NotificationType = "success" | "error" | "info";

type Notification = {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
};

type NotificationContextType = {
  showSuccess: (message: string, title?: string) => void;
  showError: (message: string, title?: string) => void;
  showInfo: (message: string, title?: string) => void;
  dismissNotification: (id: number) => void;
};

const NotificationContext =
  createContext<NotificationContextType | null>(null);

const SESSION_EXPIRED_EVENT = "momento:session-expired";
const SESSION_UPDATED_EVENT = "momento:session-updated";

export function useNotification() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotification must be used within NotificationProvider"
    );
  }

  return context;
}

export default function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const sessionExpiredHandled = useRef(false);

  const [notifications, setNotifications] = useState<Notification[]>([]);

  const dismissNotification = useCallback((id: number) => {
    setNotifications((current) =>
      current.filter((notification) => notification.id !== id)
    );
  }, []);

  const addNotification = useCallback(
    (
      type: NotificationType,
      message: string,
      title?: string
    ) => {
      const id = Date.now() + Math.random();

      const defaultTitles: Record<NotificationType, string> = {
        success: "Successful",
        error: "Something went wrong",
        info: "Just so you know",
      };

      setNotifications((current) => [
        ...current,
        {
          id,
          type,
          title: title || defaultTitles[type],
          message,
        },
      ]);
    },
    []
  );

  const showSuccess = useCallback(
    (message: string, title?: string) => {
      addNotification("success", message, title);
    },
    [addNotification]
  );

  const showError = useCallback(
    (message: string, title?: string) => {
      addNotification("error", message, title);
    },
    [addNotification]
  );

  const showInfo = useCallback(
    (message: string, title?: string) => {
      addNotification("info", message, title);
    },
    [addNotification]
  );

  // Automatically dismiss notifications.
  useEffect(() => {
    const timers = notifications.map((notification) => {
      const duration =
        notification.type === "error" ? 6500 : 4500;

      return window.setTimeout(() => {
        dismissNotification(notification.id);
      }, duration);
    });

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [notifications, dismissNotification]);

  // Monitor JWT expiry and handle expired sessions.
  useEffect(() => {
    let expiryTimeout: number | undefined;

    const clearExpiryTimeout = () => {
      if (expiryTimeout !== undefined) {
        window.clearTimeout(expiryTimeout);
        expiryTimeout = undefined;
      }
    };

    const scheduleExpiryCheck = () => {
      clearExpiryTimeout();

      const token = sessionStorage.getItem("momento_access_token");

      if (!token) return;

      const expiresAt = getJwtExpirationTime(token);

      if (expiresAt === null) return;

      const remainingTime = expiresAt - Date.now();

      if (remainingTime <= 0) {
        window.dispatchEvent(
          new Event(SESSION_EXPIRED_EVENT)
        );
        return;
      }

      // Respect the maximum supported setTimeout delay.
      const delay = Math.min(remainingTime, 2_147_000_000);

      expiryTimeout = window.setTimeout(() => {
        scheduleExpiryCheck();
      }, delay);
    };

    const handleSessionExpired = () => {
      if (sessionExpiredHandled.current) return;

      sessionExpiredHandled.current = true;

      clearExpiryTimeout();

      sessionStorage.removeItem("momento_access_token");
      sessionStorage.removeItem("momento_username");

      showError(
        "Your session has expired. Please sign in again to continue.",
        "Session expired"
      );

      router.replace("/login?session=expired");
    };

    const handleSessionUpdated = () => {
      sessionExpiredHandled.current = false;
      scheduleExpiryCheck();
    };

    window.addEventListener(
      SESSION_EXPIRED_EVENT,
      handleSessionExpired
    );

    window.addEventListener(
      SESSION_UPDATED_EVENT,
      handleSessionUpdated
    );

    // Check an existing session when the provider mounts.
    scheduleExpiryCheck();

    return () => {
      clearExpiryTimeout();

      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        handleSessionExpired
      );

      window.removeEventListener(
        SESSION_UPDATED_EVENT,
        handleSessionUpdated
      );
    };
  }, [router, showError]);

  const icons = {
    success: CheckCircle2,
    error: AlertCircle,
    info: Info,
  };

  const styles = {
    success: {
      icon: "text-[#16845B]",
      background: "bg-[#F0F8F4]",
      border: "border-[#D8EDE1]",
    },
    error: {
      icon: "text-[#C74747]",
      background: "bg-[#FFF4F3]",
      border: "border-[#F3DAD7]",
    },
    info: {
      icon: "text-[#64748B]",
      background: "bg-[#F4F6F8]",
      border: "border-[#E1E5E9]",
    },
  };

  return (
    <NotificationContext.Provider
      value={{
        showSuccess,
        showError,
        showInfo,
        dismissNotification,
      }}
    >
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-[390px] flex-col gap-3 sm:right-6 sm:top-6"
      >
        {notifications.map((notification) => {
          const Icon = icons[notification.type];
          const style = styles[notification.type];

          return (
            <div
              key={notification.id}
              role={
                notification.type === "error"
                  ? "alert"
                  : "status"
              }
              className={`pointer-events-auto relative overflow-hidden rounded-2xl border ${style.border} bg-white p-4 shadow-[0_12px_40px_rgba(32,35,39,0.12)] animate-in slide-in-from-top-3 fade-in duration-300`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.background}`}
                >
                  <Icon size={21} className={style.icon} />
                </div>

                <div className="min-w-0 flex-1 pt-0.5">
                  <h3 className="text-sm font-semibold text-[#202327]">
                    {notification.title}
                  </h3>

                  <p className="mt-1 text-[13px] leading-5 text-[#737B84]">
                    {notification.message}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    dismissNotification(notification.id)
                  }
                  aria-label="Dismiss notification"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#AEB4BC] transition hover:bg-[#F4F5F6] hover:text-[#343A40]"
                >
                  <X size={16} />
                </button>
              </div>

              <div
                className={`absolute bottom-0 left-0 h-[3px] w-full ${style.background}`}
              />
            </div>
          );
        })}
      </div>
    </NotificationContext.Provider>
  );
}
