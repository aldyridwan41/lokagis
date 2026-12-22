import type { ReactNode } from "react";

interface AuthPageFrameProps {
  children: ReactNode;
}

export default function AuthPageFrame({ children }: AuthPageFrameProps) {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#07090b] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20 bg-[radial-gradient(circle_at_50%_0%,rgba(16,185,129,0.14),transparent_38%),radial-gradient(circle_at_85%_85%,rgba(56,189,248,0.06),transparent_30%),#07090b]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 opacity-[0.025]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 1px, transparent 14px)",
        }}
      />
      <main className="relative z-10 flex min-h-screen w-full items-center justify-center px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
