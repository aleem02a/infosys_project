"use client";

import React, { useState } from "react";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import { AuthGuard } from "@/components/auth-guard";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <AuthGuard>
      <div className="flex min-h-[100dvh] bg-muted/30 overflow-x-clip">
        <Sidebar 
          isOpen={sidebarOpen} 
          onToggle={() => setSidebarOpen(!sidebarOpen)}
          onClose={() => setSidebarOpen(false)}
          onMouseEnter={() => {
            if (typeof window !== "undefined" && window.innerWidth >= 768) {
              setSidebarOpen(true);
            }
          }}
          onMouseLeave={() => {
            if (typeof window !== "undefined" && window.innerWidth >= 768) {
              setSidebarOpen(false);
            }
          }}
        />

        <div
          className={`flex-1 min-w-0 flex flex-col min-h-[100dvh] transition-all duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)] pl-0 ${
            sidebarOpen ? "md:pl-64" : "md:pl-[68px]"
          }`}
        >
          <Topbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
          <main className="flex-1 min-w-0 pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] pt-3.5 sm:p-6 md:p-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            <div className="mx-auto max-w-6xl w-full min-w-0">
              {children}
            </div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
