import type { Metadata } from "next";
import "./globals.css";

import NotificationProvider from "@/components/providers/notification-provider";

export const metadata: Metadata = {
  title: {
    default: "Momento — Every moment deserves to be remembered",
    template: "%s | Momento",
  },
  description:
    "Celebrate life's special moments with the people who matter. Create your occasion, share your link and collect beautiful wishes and memories.",
  applicationName: "Momento",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <NotificationProvider>
          {children}
        </NotificationProvider>
      </body>
    </html>
  );
}
