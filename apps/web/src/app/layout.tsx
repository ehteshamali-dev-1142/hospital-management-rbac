import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "ClinicalOps HMS — Multi-Department RBAC Workbench",
  description:
    "Full-stack Hospital Management System workbench demonstrating RBAC, department scoping, state machines, and audit trails.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          backgroundColor: "#0b1020",
          color: "#e6edf3",
        }}
      >
        {children}
      </body>
    </html>
  );
}