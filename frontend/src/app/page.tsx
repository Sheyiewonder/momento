
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  ChevronRight,
  Gift,
  Heart,
  Image as ImageIcon,
  Menu,
  MessageCircleHeart,
  PartyPopper,
  Sparkles,
  Star,
  Users,
} from "lucide-react";

const occasions = [
  {
    name: "Birthdays",
    description: "Make their special day unforgettable.",
    icon: Gift,
    color: "bg-[#F4F5F6]",
    iconColor: "text-[#737B84]",
  },
  {
    name: "Weddings",
    description: "Celebrate love and new beginnings.",
    icon: Heart,
    color: "bg-[#F4F5F6]",
    iconColor: "text-[#737B84]",
  },
  {
    name: "Graduations",
    description: "Honour every milestone and achievement.",
    icon: Star,
    color: "bg-[#D9DDE1]",
    iconColor: "text-[#737B84]",
  },
  {
    name: "Anniversaries",
    description: "Celebrate beautiful journeys together.",
    icon: Sparkles,
    color: "bg-[#F4F5F6]",
    iconColor: "text-[#737B84]",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your moment",
    description:
      "Choose your occasion, add your pictures and create your own beautiful celebration page.",
    icon: PartyPopper,
  },
  {
    number: "02",
    title: "Share your link",
    description:
      "Invite your friends, family and loved ones to celebrate with you. No account needed to send wishes.",
    icon: Users,
  },
  {
    number: "03",
    title: "Collect beautiful memories",
    description:
      "Receive heartfelt messages and favourite pictures from the people who make life special.",
    icon: Camera,
  },
];

const memories = [
  {
    name: "Sarah's Birthday",
    type: "BIRTHDAY CELEBRATION",
    image:
      "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=900&q=85",
    position: "center",
  },
  {
    name: "Forever Begins",
    type: "WEDDING CELEBRATION",
    image:
      "https://images.unsplash.com/photo-1519741497674-611481863552?w=900&q=85",
    position: "center",
  },
  {
    name: "A New Chapter",
    type: "GRADUATION",
    image:
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=900&q=85",
    position: "center",
  },
];

export default function HomePage() {
  return (
    <main className="overflow-hidden bg-[#FFFFFF]">

      {/* NAVIGATION */}
      <header className="relative z-20 border-b border-[#343A40]/10">
        <div className="mx-auto flex h-[82px] max-w-[1440px] items-center justify-between px-5 md:px-10 lg:px-16">

          <Link href="/" className="font-display text-[32px] font-bold tracking-tight text-[#343A40]">
            Momento<span className="text-[#737B84]">.</span>
          </Link>

          <nav className="hidden items-center gap-9 md:flex">
            <a href="#occasions" className="text-sm font-medium text-[#202327]/70 transition hover:text-[#737B84]">
              Occasions
            </a>
            <a href="#how-it-works" className="text-sm font-medium text-[#202327]/70 transition hover:text-[#737B84]">
              How it works
            </a>
            <a href="#memories" className="text-sm font-medium text-[#202327]/70 transition hover:text-[#737B84]">
              Explore memories
            </a>
          </nav>

          <div className="hidden items-center gap-5 md:flex">
            <Link
              href="/login"
              className="text-sm font-semibold text-[#343A40] transition hover:text-[#737B84]"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="flex items-center gap-2 rounded-full bg-[#343A40] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#65475F]"
            >
              Get started <ArrowUpRight size={16} />
            </Link>
          </div>

          <button
            aria-label="Open navigation"
            className="rounded-full border border-[#343A40]/10 p-3 text-[#343A40] md:hidden"
          >
            <Menu size={21} />
          </button>
        </div>
      </header>

      {/* HERO */}
      <section className="relative mx-auto grid max-w-[1440px] items-center gap-12 px-5 pb-20 pt-16 md:px-10 md:pb-28 md:pt-24 lg:grid-cols-[1fr_1.05fr] lg:px-16">

        <div className="relative z-10 max-w-[590px]">

          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#737B84]/25 bg-[#F4F5F6] px-4 py-2">
            <Sparkles size={14} className="text-[#737B84]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8E4C43]">
              Every celebration deserves a story
            </span>
          </div>

          <h1 className="font-display text-[52px] leading-[1.08] tracking-[-0.04em] text-[#343A40] sm:text-6xl lg:text-[76px]">
            Your moments.
            <br />
            <span className="italic text-[#737B84]">
              Their words.
            </span>
            <br />
            Forever memories.
          </h1>

          <p className="mt-7 max-w-[490px] text-base leading-8 text-[#202327]/65 md:text-lg">
            Life is made up of beautiful moments. Let the people
            who matter fill yours with heartfelt wishes, lovely
            photographs and memories worth keeping.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-3 rounded-full bg-[#343A40] px-8 py-4 text-sm font-bold text-white shadow-lg shadow-[#343A40]/15 transition hover:-translate-y-1 hover:bg-[#65475F]"
            >
              Create your moment
              <ArrowRight size={17} />
            </Link>

            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#343A40]/20 px-8 py-4 text-sm font-semibold text-[#343A40] transition hover:bg-white"
            >
              Discover how it works
            </a>
          </div>

          <div className="mt-12 flex items-center gap-4">
            <div className="flex -space-x-3">
              {[
                "photo-1534528741775-53994a69daeb",
                "photo-1500648767791-00dcc994a43e",
                "photo-1531123897727-8f129e1688ce",
              ].map((photo) => (
                <div
                  key={photo}
                  className="h-10 w-10 overflow-hidden rounded-full border-[3px] border-[#FFFFFF] bg-[#F4F5F6]"
                >
                  <img
                    src={`https://images.unsplash.com/${photo}?w=100&h=100&fit=crop&crop=faces`}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
            <div>
              <div className="flex gap-0.5 text-[#AEB4BC]">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} size={12} fill="currentColor" />
                ))}
              </div>
              <p className="mt-1 text-xs text-[#202327]/55">
                A beautiful way to celebrate together
              </p>
            </div>
          </div>
        </div>

        {/* HERO IMAGE COLLAGE */}
        <div className="relative mx-auto h-[490px] w-full max-w-[600px] sm:h-[570px]">

          <div className="absolute right-0 top-4 h-[410px] w-[75%] overflow-hidden rounded-[180px_180px_25px_25px] bg-[#F4F5F6] shadow-xl sm:h-[475px]">
            <img
              src="https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=1200&q=90"
              alt="Beautiful celebration with flowers and a decorated table"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#343A40]/35 via-transparent to-transparent" />
          </div>

          <div className="absolute bottom-2 left-0 h-[210px] w-[48%] overflow-hidden rounded-[100px_100px_20px_20px] border-[7px] border-[#FFFFFF] bg-[#D9DDE1] shadow-xl sm:h-[250px]">
            <img
              src="https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=700&q=85"
              alt="Friends celebrating a special occasion"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="absolute right-[-5px] top-0 flex h-[76px] w-[76px] rotate-12 items-center justify-center rounded-2xl bg-[#D9DDE1] text-[#343A40] shadow-lg sm:right-2 sm:h-24 sm:w-24">
            <Gift size={35} strokeWidth={1.4} />
          </div>

          <div className="absolute bottom-[80px] right-[-4px] max-w-[220px] rounded-2xl border border-white/60 bg-white/95 p-4 shadow-xl backdrop-blur-md sm:right-[-10px] sm:max-w-[245px]">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F5F6] text-[#737B84]">
                <Heart size={15} fill="currentColor" />
              </div>
              <span className="text-xs font-bold text-[#343A40]">
                A little love from home
              </span>
            </div>
            <p className="font-display text-sm italic leading-6 text-[#343A40]/80">
              "May your new year be filled with beautiful moments and endless joy!"
            </p>
            <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-[#737B84]">
              With love, always.
            </p>
          </div>

          <div className="absolute left-5 top-[95px] flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#737B84] shadow-lg">
            <Sparkles size={22} />
          </div>

        </div>
      </section>

      {/* OCCASIONS */}
      <section id="occasions" className="bg-white py-24">
        <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-16">

          <div className="mx-auto max-w-[620px] text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#737B84]">
              Whatever the occasion
            </span>
            <h2 className="mt-4 font-display text-4xl leading-tight text-[#343A40] md:text-5xl">
              Every milestone deserves to be celebrated.
            </h2>
            <p className="mt-5 text-sm leading-7 text-[#202327]/60 md:text-base">
              Big or small, every special moment becomes even more
              meaningful when shared with the people you love.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {occasions.map((occasion) => {
              const Icon = occasion.icon;

              return (
                <div
                  key={occasion.name}
                  className="group rounded-[25px] border border-[#343A40]/5 bg-[#FFFFFF]/60 p-7 transition duration-300 hover:-translate-y-2 hover:border-[#737B84]/30 hover:bg-white hover:shadow-xl hover:shadow-[#343A40]/5"
                >
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${occasion.color} ${occasion.iconColor}`}>
                    <Icon size={25} strokeWidth={1.6} />
                  </div>

                  <h3 className="mt-7 font-display text-2xl text-[#343A40]">
                    {occasion.name}
                  </h3>

                  <p className="whitespace-pre-wrap break-words mt-3 text-sm leading-6 text-[#202327]/60">
                    {occasion.description}
                  </p>

                  <div className="mt-6 flex items-center gap-2 text-xs font-bold text-[#737B84]">
                    Celebrate this <ArrowUpRight size={15} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" />
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="relative overflow-hidden bg-[#343A40] py-24 text-white">

        <div className="pointer-events-none absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-[350px] w-[350px] rounded-full border border-white/10" />

        <div className="relative mx-auto max-w-[1440px] px-5 md:px-10 lg:px-16">

          <div className="mx-auto max-w-[650px] text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#D9DDE1]">
              Simple. Beautiful. Meaningful.
            </span>
            <h2 className="mt-4 font-display text-4xl leading-tight md:text-5xl">
              Three little steps.
              <br />
              <span className="italic text-[#D9DDE1]">A lifetime of memories.</span>
            </h2>
            <p className="mt-5 text-sm leading-7 text-white/60 md:text-base">
              Creating a space for the people you love to celebrate you
              has never been easier.
            </p>
          </div>

          <div className="mt-16 grid gap-12 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <div key={step.number} className="relative">
                  <div className="mb-7 flex items-center justify-between">
                    <span className="font-display text-5xl text-[#D9DDE1]/40">
                      {step.number}
                    </span>
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-[#D9DDE1]">
                      <Icon size={25} strokeWidth={1.5} />
                    </div>
                  </div>

                  <h3 className="font-display text-2xl">
                    {step.title}
                  </h3>

                  <p className="mt-4 max-w-[340px] text-sm leading-7 text-white/60">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* MEMORY GALLERY */}
      <section id="memories" className="bg-[#FFFFFF] py-24">
        <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:px-16">

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#737B84]">
                A thousand reasons to smile
              </span>
              <h2 className="mt-4 font-display text-4xl text-[#343A40] md:text-5xl">
                Memories worth keeping.
              </h2>
              <p className="mt-4 max-w-[520px] text-sm leading-7 text-[#202327]/60">
                More than just messages. A beautiful collection of
                photographs, stories and words from the people who matter.
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm font-semibold text-[#343A40]">
              <ImageIcon size={18} className="text-[#737B84]" />
              Your memories, beautifully collected
            </div>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {memories.map((memory) => (
              <div
                key={memory.name}
                className="group relative h-[370px] overflow-hidden rounded-[28px] bg-[#F4F5F6] shadow-sm"
              >
                <img
                  src={memory.image}
                  alt={memory.name}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#202327]/85 via-transparent to-transparent" />

                <div className="absolute bottom-0 left-0 p-7 text-white">
                  <span className="text-[10px] font-bold tracking-[0.2em] text-[#D9DDE1]">
                    {memory.type}
                  </span>
                  <h3 className="mt-2 font-display text-3xl">
                    {memory.name}
                  </h3>
                </div>

                <div className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#737B84] opacity-0 transition group-hover:opacity-100">
                  <Heart size={19} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white px-5 py-24 md:px-10">
        <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-[35px] bg-[#F4F5F6] px-7 py-16 text-center md:px-16 md:py-20">

          <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-white/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-[#737B84]/15 blur-3xl" />

          <div className="relative mx-auto max-w-[650px]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#737B84] shadow-sm">
              <MessageCircleHeart size={26} />
            </div>

            <h2 className="mt-7 font-display text-4xl leading-tight text-[#343A40] md:text-5xl">
              Your next special moment starts here.
            </h2>

            <p className="mx-auto mt-5 max-w-[480px] text-sm leading-7 text-[#343A40]/65 md:text-base">
              Bring your favourite people together. Create a celebration
              page and give them a place to share their love.
            </p>

            <Link
              href="/register"
              className="mt-9 inline-flex items-center gap-3 rounded-full bg-[#343A40] px-8 py-4 text-sm font-bold text-white shadow-lg shadow-[#343A40]/15 transition hover:-translate-y-1 hover:bg-[#65475F]"
            >
              Create your free account
              <ArrowRight size={17} />
            </Link>

            <p className="mt-5 text-xs text-[#343A40]/50">
              Your moments. Your people. Your memories.
            </p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#202327] px-5 pb-8 pt-16 text-white md:px-10">
        <div className="mx-auto max-w-[1440px]">

          <div className="grid gap-12 border-b border-white/10 pb-12 md:grid-cols-2">

            <div className="max-w-[400px]">
              <Link href="/" className="font-display text-4xl font-bold">
                Momento<span className="text-[#737B84]">.</span>
              </Link>

              <p className="mt-5 text-sm leading-7 text-white/55">
                Every moment deserves to be remembered.
                Bringing people together through love, words
                and beautiful memories.
              </p>

              <div className="mt-6 flex items-center gap-2 text-sm text-[#D9DDE1]">
                <Heart size={15} fill="currentColor" />
                Made for life's beautiful moments.
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 md:justify-items-end">
              <div>
                <h4 className="text-sm font-bold">Explore</h4>
                <div className="mt-5 flex flex-col gap-4 text-sm text-white/55">
                  <a href="#occasions" className="hover:text-white">Occasions</a>
                  <a href="#how-it-works" className="hover:text-white">How it works</a>
                  <a href="#memories" className="hover:text-white">Memories</a>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold">Your account</h4>
                <div className="mt-5 flex flex-col gap-4 text-sm text-white/55">
                  <Link href="/register" className="hover:text-white">Get started</Link>
                  <Link href="/login" className="hover:text-white">Log in</Link>
                </div>
              </div>
            </div>

          </div>

          <div className="flex flex-col justify-between gap-4 pt-7 text-xs text-white/40 sm:flex-row">
            <p>© 2026 Momento. All rights reserved.</p>
            <p>Every moment deserves to be remembered.</p>
          </div>

        </div>
      </footer>

    </main>
  );
}

