import { Link } from "react-router-dom";
import { ArrowRight, Play } from "lucide-react";
import Logo from "../components/common/Logo";
import laptop from "../assets/laptop.webp";

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-8 w-8 fill-white" aria-hidden="true">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

function StoreButton({ icon, small, label }) {
  return (
    <a
      href="#"
      className="flex h-[57px] items-center gap-3 rounded-2xl border border-white/[0.06] bg-[#0f0f0f] px-6 transition-colors hover:bg-[#181818]"
    >
      {icon}
      <span className="flex flex-col text-left leading-tight text-white">
        <span className="text-xs text-white/80">{small}</span>
        <span className="text-lg font-medium">{label}</span>
      </span>
    </a>
  );
}

export default function Landing() {
  return (
    <section className="relative overflow-hidden bg-black font-sans text-white">
      {/* Blue glow, bottom-left of the full-width section */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_45%_55%_at_0%_75%,rgba(18,98,160,0.55),transparent_70%)]" />

      {/* Design-sized stage: on desktop it keeps the 1440:903 ratio at any width */}
      <div className="relative mx-auto flex w-full max-w-[1440px] flex-col lg:block lg:aspect-[1440/903]">
        {/* Nav */}
        <header className="absolute inset-x-0 top-0 z-20 flex h-20 items-center justify-between px-5 sm:px-[52px] lg:h-[102px]">
          <Link to="/" className="flex items-center gap-2.5">
            <Logo variant="brand" className="h-[26px] w-[26px]" />
            <span className="text-[17px] font-medium">Paysplit</span>
          </Link>

          <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-10 text-base md:flex">
            <a href="#" className="hover:text-white/80">About PaySplit</a>
            <a href="#" className="hover:text-white/80">Blog</a>
            <a href="#" className="hover:text-white/80">Contact</a>
          </nav>

          <div className="flex items-center gap-4 sm:gap-8">
            <Link to="/login" className="flex items-center gap-2 text-[15px] hover:text-white/80">
              Login <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/register"
              className="flex h-11 items-center gap-2 rounded-xl bg-brand-500 px-4 text-[15px] transition-colors hover:bg-brand-600 lg:h-[60px]"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </header>

        {/* Headline + store buttons */}
        <div className="relative z-10 px-5 pt-28 sm:px-[52px] lg:absolute lg:left-0 lg:top-[29%] lg:px-[57px] lg:pt-0">
          <h1 className="text-[40px] font-normal leading-[0.9] tracking-[-0.02em] sm:text-[56px] lg:text-[length:min(4.72vw,68px)]">
            <span className="block">We automate</span>
            <span className="block">salary partitions</span>
            <span className="block">that ignite</span>
            <span className="block">financial clarity.</span>
          </h1>

          <div className="mt-7 flex flex-wrap gap-2">
            <StoreButton icon={<AppleIcon />} small="Download on the" label="App Store" />
            <StoreButton
              icon={<Play className="h-7 w-7 fill-white" />}
              small="Download on the"
              label="Google play"
            />
          </div>
        </div>

        {/* Laptop image */}
        <div className="relative aspect-[5/4] w-full overflow-hidden lg:absolute lg:inset-0 lg:aspect-auto">
          <img
            src={laptop}
            alt=""
            fetchPriority="high"
            className="-ml-[42%] -mt-[26%] block w-[170%] max-w-none lg:absolute lg:left-[5.6%] lg:top-[-5.8%] lg:ml-0 lg:mt-0 lg:w-[111%] lg:[mask-image:radial-gradient(ellipse_48%_62%_at_58%_62%,#000_55%,transparent_100%)]"
          />
        </div>
      </div>
    </section>
  );
}