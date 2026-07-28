import type { Metadata } from "next";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "צופה דיגיטף",
  description: "עיינו בפעילויות דיגיטף הרשמיות להורים בתל אביב.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
