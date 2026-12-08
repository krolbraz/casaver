"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CasaVerLogo } from "./CasaVerLogo";

type HeaderProps = {
  userEmail?: string | null;
};

export function Header({ userEmail }: HeaderProps) {
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#CDBC99]/45 bg-[#EDE9DD]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <CasaVerLogo className="h-8 w-11" />
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold tracking-tight text-[#325E3C]">
              CasaVer
            </span>
            <span className="hidden text-xs text-[#373E39]/60 sm:inline">
              Veja seu lar sempre verde
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-4">
          {userEmail && (
            <span className="hidden text-xs text-[#373E39]/60 sm:inline">
              {userEmail}
            </span>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="text-xs font-medium text-[#373E39]/75 transition hover:text-[#325E3C]"
          >
            Sair
          </button>
        </div>
      </div>
    </header>
  );
}
