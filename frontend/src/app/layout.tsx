import type { Metadata } from "next";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "DigiTaf Viewer",
  description: "Browse official DigiTaf activities for parents in Tel Aviv.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
