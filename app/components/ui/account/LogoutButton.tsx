
"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { LogOut, Loader2 } from "lucide-react";

type LogoutButtonProps = {
  theme?: "light" | "dark";
};

export default function LogoutButton({
  theme = "light",
}: LogoutButtonProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setError("");

    try {
      await signOut({
        redirectTo: "/",
      });
    } catch {
      setError("Unable to sign out. Please try again.");
      setIsLoggingOut(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoggingOut}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
          theme === "light"
            ? "border-[#07111F]/15 text-[#07111F] hover:bg-[#07111F]/5"
            : "border-white/10 text-white hover:bg-white/5"
        }`}
      >
        {isLoggingOut ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <LogOut className="size-4" />
        )}

        {isLoggingOut ? "Signing out..." : "Sign out"}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-xs text-[#FB4D3D]">
          {error}
        </p>
      )}
    </div>
  );
}

