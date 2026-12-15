
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";

export default function PublicMobileMenu() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const closeMenu = () => setIsOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={isOpen}
        aria-controls="public-mobile-navigation"
        className="rounded-full border border-[#343A40]/10 p-3 text-[#343A40] transition hover:bg-[#F4F5F6] md:hidden"
      >
        <Menu size={21} />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[100] md:hidden">
          {/* Overlay */}
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={closeMenu}
            className="absolute inset-0 h-full w-full bg-[#202327]/45 backdrop-blur-[2px]"
          />

          {/* Drawer */}
          <aside
            id="public-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Main navigation"
            className="absolute right-0 top-0 flex h-full w-[min(88%,380px)] flex-col bg-white shadow-2xl motion-safe:animate-[momento-drawer-in_250ms_ease-out]"
          >
            <div className="flex h-[82px] items-center justify-between border-b border-[#E8EAEC] px-6">
              <Link
                href="/"
                onClick={closeMenu}
                className="font-display text-[30px] font-bold tracking-tight text-[#343A40]"
              >
                Momento<span className="text-[#737B84]">.</span>
              </Link>

              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close navigation menu"
                className="rounded-full border border-[#E8EAEC] p-2.5 text-[#343A40] transition hover:bg-[#F4F5F6]"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="flex flex-1 flex-col px-6 py-8">
              <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#AEB4BC]">
                Explore Momento
              </p>

              <div className="flex flex-col">
                {[
                  { label: "Occasions", href: "/#occasions" },
                  { label: "How it works", href: "/#how-it-works" },
                  { label: "Explore memories", href: "/#memories" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                    className="border-b border-[#EEF0F1] py-5 font-display text-2xl text-[#343A40] transition hover:pl-2 hover:text-[#737B84]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="mt-auto border-t border-[#E8EAEC] pt-7">

                <Link
                  href="/register"
                  onClick={closeMenu}
                  className="mt-3 flex h-12 items-center justify-center gap-2 rounded-xl bg-[#343A40] text-sm font-semibold text-white transition hover:bg-[#202327]"
                >
                  Get started
                  <ArrowUpRight size={16} />
                </Link>

                <p className="mt-6 text-center text-[11px] text-[#AEB4BC]">
                  Every moment deserves to be remembered.
                </p>
              </div>
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}
