
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

interface AuthShellProps {
  children: React.ReactNode;
  eyebrow: string;
  title: string;
  description: string;
  footer?: React.ReactNode;
}

export default function AuthShell({
  children,
  eyebrow,
  title,
  description,
  footer,
}: AuthShellProps) {
  return (
    <main className="min-h-screen bg-white">
      <div className="grid min-h-screen lg:grid-cols-[1fr_0.9fr]">
        {/* Form section */}
        <section className="relative flex min-h-screen flex-col px-5 py-7 sm:px-10 lg:px-16 xl:px-24">
          <header className="flex items-center justify-between">
            <Link
              href="/"
              className="group inline-flex items-center gap-2.5"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-charcoal text-white shadow-sm">
                <Sparkles size={19} strokeWidth={1.7} />
              </span>

              <span className="font-display text-2xl font-semibold tracking-tight text-charcoal">
                Momento<span className="text-sterling">.</span>
              </span>
            </Link>

            <Link
              href="/"
              className="hidden items-center gap-2 text-sm text-slate transition hover:text-charcoal sm:inline-flex"
            >
              <ArrowLeft size={15} />
              Back to home
            </Link>
          </header>

          <div className="flex flex-1 items-center justify-center py-12">
            <div className="w-full max-w-[440px]">
              <div className="mb-9">
                <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.24em] text-sterling">
                  {eyebrow}
                </p>

                <h1 className="font-display text-4xl leading-[1.15] tracking-tight text-charcoal sm:text-[46px]">
                  {title}
                </h1>

                <p className="mt-4 max-w-md text-sm leading-7 text-slate sm:text-[15px]">
                  {description}
                </p>
              </div>

              {children}

              {footer && (
                <div className="mt-8 border-t border-border pt-6 text-center text-sm text-slate">
                  {footer}
                </div>
              )}
            </div>
          </div>

          <footer className="flex flex-col items-center justify-between gap-2 border-t border-border py-5 text-[11px] text-slate sm:flex-row">
            <span>© {new Date().getFullYear()} Momento. All rights reserved.</span>
            <span>Every moment deserves to be remembered.</span>
          </footer>
        </section>

        {/* Editorial visual section */}
        <aside className="relative hidden overflow-hidden bg-[#F4F5F6] lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:p-12 xl:p-16">
          <div className="absolute -right-32 -top-32 h-[480px] w-[480px] rounded-full border border-[#D9DDE1]/70" />
          <div className="absolute -right-16 -top-16 h-[350px] w-[350px] rounded-full border border-[#D9DDE1]/70" />
          <div className="absolute -bottom-48 -left-40 h-[520px] w-[520px] rounded-full border border-[#D9DDE1]/70" />

          <div className="relative z-10 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate">
            <span className="h-px w-7 bg-sterling" />
            A place for your memories
          </div>

          <div className="relative z-10 mx-auto w-full max-w-lg py-16">
            <div className="relative">
              <div className="absolute -left-8 -top-8 h-24 w-24 rounded-full bg-white/70 blur-2xl" />

              <div className="relative rounded-[30px] border border-white bg-white/80 p-5 shadow-[0_30px_90px_rgba(32,35,39,0.09)] backdrop-blur-xl">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <span className="font-display text-lg text-charcoal">
                    A moment to remember
                  </span>
                  <Sparkles size={18} className="text-sterling" />
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="col-span-2 overflow-hidden rounded-2xl">
                    <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-[#E8EAEC] via-[#F7F7F7] to-[#D5D9DE]">
                      <div className="text-center">
                        <Sparkles
                          size={30}
                          strokeWidth={1.1}
                          className="mx-auto text-[#9299A1]"
                        />
                        <p className="mt-3 font-display text-2xl text-[#545C65]">
                          Your story.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-[#ECEEF0]">
                    <div className="h-14 w-14 rounded-full border border-white/80 bg-gradient-to-br from-white to-[#D5D9DE]" />
                  </div>

                  <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-[#E4E7EA]">
                    <div className="h-14 w-14 rounded-2xl border border-white/80 bg-gradient-to-br from-white to-[#C8CDD3]" />
                  </div>
                </div>

                <div className="mt-5 rounded-2xl bg-[#F5F6F7] p-4">
                  <p className="font-display text-lg text-charcoal">
                    The best memories are shared.
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate">
                    Bring your favourite people together in one beautiful place.
                  </p>
                </div>
              </div>

              <div className="absolute -bottom-7 -right-5 rounded-2xl border border-white bg-white px-5 py-3 shadow-xl">
                <p className="font-display text-lg text-charcoal">
                  Made to last.
                </p>
                <p className="text-[10px] uppercase tracking-widest text-slate">
                  Memories, together
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 max-w-md">
            <p className="font-display text-4xl leading-[1.25] text-charcoal xl:text-5xl">
              Some moments deserve more than a simple message.
            </p>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate">
              Create a beautiful space for the people you love to celebrate,
              share memories and make every occasion unforgettable.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
