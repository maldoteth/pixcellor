import { useState, useCallback, useEffect, useRef, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Code2, Megaphone, Briefcase, Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { useLavaCursor } from "@/hooks/use-lava-cursor";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { getServiceByName } from "@/data/services";
import ServiceSalesView from "@/components/services/ServiceSalesView";
import { openEnquiry } from "@/lib/enquiries";

const PACKAGES = {
  fullWorks: {
    name: "Full Works",
    price: "£169",
    priceId: "price_1Tkw9XBtUjwejeUwEQlAv42p",
    mode: "payment" as const,
    features: ["Industry leading website", "First 25 leads included", "Lifetime warranty", "Base animations ", "Up to 3 pages"],
  },
  elite: {
    name: "Elite Build",
    price: "£479",
    priceId: "price_1Tkw9YBtUjwejeUwrSxZXLl6",
    mode: "payment" as const,
    featured: true,
    features: ["Smart self improving website/app", "First 150 leads included", "AI chat bot & lead generation", "Unlimited revisions", "SEO & AEO optimisation"],
  },
  retainer: {
    name: "Custom",
    monthlyPriceId: "price_1Tkw9cBtUjwejeUwitF4y9sg",
    yearlyPriceId: "price_1Tkw9dBtUjwejeUwOG2jdnoV",
    mode: "subscription" as const,
    features: ["Fractional CTO & CMO", "Development & operations", "Consultancy & execution", "Monthly MVP sprints", "Daily updates"],
  },
  enterprise: {
    name: "Custom",
    features: ["Fractional CTO & CMO", "Weekly MVP sprints", "Daily turnarounds & edits", "Quarterly & annual reviews", "Dedicated team 24/7 - 365"],
  },
};

export const RETAINER_TIERS = {
  growth: {
    key: "growth" as const,
    name: "Growth",
    monthly: 89,
    yearly: 890,
    monthlyLabel: "£89.00/mo",
    yearlyLabel: "£890.00/yr",
    monthlyPriceId: "price_1Tkw9ZBtUjwejeUwzikiU5cp",
    yearlyPriceId: "price_1Tkw9ZBtUjwejeUw6PkwTVs8",
    features: [
      "Bespoke CRM\u00a0",
      "Hosting, domain & cloud",
      "AI chat bots",
      "Lead Generation",
      "Analytics & tracking",
    ],
  },
  scale: {
    key: "scale" as const,
    name: "Scale",
    monthly: 369,
    yearly: 3690,
    monthlyLabel: "£369/mo",
    yearlyLabel: "£3,690/yr",
    monthlyPriceId: "price_1TwRfYBtUjwejeUwPbdGfsPk",
    yearlyPriceId: "price_1TwRfdBtUjwejeUwIeiTES4W",
    features: [
      "Unlimited seats & users",
      "Unlimited edits & revisions",
      "Priority support 24/7 - 365",
      "Monthly strategy calls",
      "SEO, AEO & GEO",
    ],
  },
  enterprise: {
    key: "enterprise" as const,
    name: "Enterprise",
    monthly: 2469,
    yearly: 24690,
    monthlyLabel: "£2,469/mo",
    yearlyLabel: "£24,690/yr",
    monthlyPriceId: "price_1Tkw9cBtUjwejeUwitF4y9sg",
    yearlyPriceId: "price_1Tkw9dBtUjwejeUwOG2jdnoV",
    features: [
      "Fractional CTO & CMO",
      "Dedicated dev & ops team",
      "Weekly MVP sprints",
      "Daily progress updates",
      "24/7 priority support",
    ],
  },
} as const;

// Sub-tier for the Enterprise retainer card: Small (default) and Medium businesses.
// Small mirrors the original Enterprise pricing; Medium is a higher tier handled via sales.
export const ENTERPRISE_SIZES = {
  small: { key: "small" as const, name: "Small", monthly: 2469, yearly: 24690, monthlyLabel: "£2,469/mo", yearlyLabel: "£24,690/yr" },
  large: { key: "large" as const, name: "Large", monthly: 4690, yearly: 46900, monthlyLabel: "£4,690/mo", yearlyLabel: "£46,900/yr" },
} as const;
type EnterpriseSizeKey = keyof typeof ENTERPRISE_SIZES;
const ENTERPRISE_SIZE_ORDER: EnterpriseSizeKey[] = ["small", "large"];

type RetainerTierKey = keyof typeof RETAINER_TIERS;
const RETAINER_TIER_ORDER: RetainerTierKey[] = ["growth", "scale", "enterprise"];


// Services info shown on the back of each desktop pricing card when flipped.
// Keys map to card slot: fullWorks=left, elite=center, retainer=right.
const SERVICE_BACKS = {
  fullWorks: {
    icon: Megaphone,
    title: "Marketing Solutions",
    action: "sales" as const,
    items: [
      { name: "Telesales campaigns", info: "Every call recorded on your custom client CRM with regular feedback and reviews." },
      { name: "GTM and Lead Generation", info: "From industry veterans with 9 figure market caps and multi 7 figure Q1 revenue background." },
      { name: "Tokenization & launches", info: "We will help you create a buzz and get the word out with targeted messaging." },
      { name: "SEO & AEO optimisation", info: "Get ranked instantly with our team of experts stemming from some of the largest companies in the world." },
      { name: "Social media automation", info: "Generate leads while you sleep with automated social media management and save 90% on SMM salaries." },
      { name: "Paid ads & retargeting", info: "Leverage the latest techniques and strategies to maximise ROI with our advertising services." },
      { name: "Creative & branding", info: "Full brand identities, rebrands and creative makeovers — logos, guidelines, campaign assets and packaging from senior designers." },
      { name: "Email marketing", info: "Lifecycle flows, broadcasts, deliverability and revenue-driven email programmes on Klaviyo, HubSpot, Mailchimp, Brevo or custom stacks." },
    ],
  },
  elite: {
    icon: Code2,
    title: "Tech Solutions",
    action: "pricing" as const,
    items: [
      { name: "Smart sites & apps", info: "Self-improving websites and full-stack apps with built-in AI support agents that handle customers, refunds and disputes — 24/7, fairly, by the book." },
      { name: "Animated & Interactive 3JS", info: "£10K websites last year are now £479 websites if you speak to the right people — we are the right people." },
      { name: "Landing pages", info: "Save time and have our team take care of all your landing page needs." },
      { name: "Cyber-security\u00a0", info: "Custom systems, automations, agentic flows and more saving you potentially tens of thousands a year." },
      { name: "Internal tools & CRM\u00a0", info: "Want a CRM that suits your exact needs powered by a swarm of AI agents that work to your will, saving you and your staff time and money while ensuring nothing is ever missed? Look no further." },
      { name: "E-commerce stores", info: "Our Shopify stores have scaled tens of thousands of sales on launch days and we're ready to help you get the same results." },
      { name: "AI & blockchain integrations", info: "Our team have scaled top 300 crypto projects and generated hundreds of millions in market cap, and millions in year 1 revenue for multiple projects, as well as numerous 7 figure fundraises." },
      { name: "Video & 3D animations", info: "Cinematic video, motion graphics and full 3D animations for product launches, ads, explainers and immersive web experiences." },
    ],
  },
  retainer: {
    icon: Briefcase,
    title: "Business Solutions",
    action: "sales" as const,
    items: [
      { name: "Recruitment & ATS", info: "Our team come from senior roles at the largest agencies in the world, including award-winning annual top billers across multiple sectors such as tech, medical, crypto, construction, hospitality, education and more. Whether it's a quick hire or your own custom recruiting software with AI agent recruitment consultants that ensure you never have to pay hefty middle-man fees again." },
      { name: "Payroll & HR tooling", info: "Fully automated payroll. We act as your brokerage first — shortlisting only the biggest, longest-standing and most trusted UK payroll providers, fully FCA licensed and regulated, and only the ones we know we can automate to the fullest. Then we rebuild your entire payroll flow on top so it's managed by a few clicks and a conversational assistant you talk to just like your payroll clerk. Construction specialists on the panel too: employer-of-record cover, CIS and CITB handled, and 1% cashback on your wage bill every week." },
      { name: "AI agents and integrations", info: "Automate your entire business and workflow with highly secure and sophisticated agents that work 24/7, 365, custom built to maximise your ROI." },
      { name: "Visitor intel & fall off capture", info: "Speak to our team of expert senior consultants from some of the largest companies in the world, including start-up founders who scaled to half a billion market cap and multi 7 figure Q1 revenues." },
      { name: "Analytics dashboards", info: "View your business like never before with a custom analytics dashboard that maps your entire company activity and cashflow, giving you information a thousand men would take years to conclude." },
      { name: "API & third-party support", info: "We will help you set up systems requiring technical knowledge." },
      { name: "Product/project management", info: "If you want something as stunning as this website or any of our portfolio work, then look no further." },
      { name: "Documents and decks", info: "Investor decks, sales decks, proposals, reports and operational docs — written, designed and built to win the room." },
    ],
  },
} as const;

type ServiceItem = { name: string; info?: string };

function ServiceItemRow({ item }: { item: ServiceItem }) {
  const [open, setOpen] = useState(false);
  const service = getServiceByName(item.name);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  useEffect(() => {
    if (open && scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [open]);

  const content = service ? (
    <ServiceSalesView service={service} showPermalink onAction={() => setOpen(false)} />
  ) : (
    <div className="mx-auto max-w-2xl px-5 py-16 text-foreground">
      <h2 className="text-2xl font-bold">{item.name}</h2>
      <p className="mt-4 text-sm leading-relaxed text-foreground/80">{item.info}</p>
    </div>
  );

  return (
    <>
      <Check className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
      <span className="flex-1">{item.name}</span>
      {item.info && (
        <div className="relative shrink-0">
          <button
            type="button"
            aria-label={`More info about ${item.name}`}
            onClick={(e) => {
              e.stopPropagation();
              setOpen((v) => !v);
            }}
            className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-foreground/60 transition-colors hover:text-foreground focus:outline-none focus-visible:ring-1 focus-visible:ring-foreground/40"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
          {isMobile ? (
            <Drawer open={open} onOpenChange={setOpen}>
              <DrawerContent
                className="z-[10030] max-h-[90dvh] border-border bg-background/95 backdrop-blur-xl flex flex-col"
                overlayClassName="z-[10020]"
              >
                <DrawerTitle className="sr-only">{item.name}</DrawerTitle>
                <DrawerDescription className="sr-only">{item.info}</DrawerDescription>
                <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
                  {content}
                </div>
              </DrawerContent>
            </Drawer>
          ) : (
            <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
              <DrawerContent
                className="z-[10030] inset-0 mt-0 h-[100dvh] w-screen max-w-none rounded-none border-0 bg-background/95 backdrop-blur-xl [&>div:first-child]:hidden flex flex-col"
                overlayClassName="z-[10020]"
              >
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-foreground/20 bg-background/60 text-foreground/80 backdrop-blur transition-colors hover:bg-background hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
                <DrawerTitle className="sr-only">{item.name}</DrawerTitle>
                <DrawerDescription className="sr-only">{item.info}</DrawerDescription>
                <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain">
                  {content}
                </div>
              </DrawerContent>
            </Drawer>
          )}
        </div>
      )}
    </>
  );
}


function PackageExamples({ label, items }: { label: string; items: { name: string; url: string }[] }) {
  return (
    <div className="mb-4 -mt-1">
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((it) => (
          <a
            key={it.url}
            href={it.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded-sm border border-foreground/20 bg-foreground/[0.04] px-2 py-0.5 text-[11px] font-medium text-foreground/90 transition hover:bg-foreground/10 hover:text-foreground"
          >
            {it.name}
          </a>
        ))}
      </div>
    </div>
  );
}



function FreeSamplesBadge({ className = "" }: { className?: string }) {
  // 24-point starburst polygon
  const points = Array.from({ length: 48 }, (_, i) => {
    const angle = (i / 48) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 50 : 40;
    return `${50 + r * Math.cos(angle)},${50 + r * Math.sin(angle)}`;
  }).join(" ");
  const openRequest = () =>
    window.dispatchEvent(new CustomEvent("pixcellor:open-vision"));
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty("--gx", `${x}%`);
    e.currentTarget.style.setProperty("--gy", `${y}%`);
  };
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={openRequest}
      onMouseMove={handleMouseMove}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openRequest();
        }
      }}
      aria-label="Request a free sample — don't pay until you're happy"
      className={`group free-samples-glow relative inline-flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer ${className}`}
        style={{ width: 143, height: 143, filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.3))" }}
      >
        <div className="free-samples-cursor-glow" aria-hidden="true" />
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <polygon
            points={points}
            fill="hsl(var(--background))"
            stroke="url(#fsGoldEdge)"
            strokeWidth="1.2"
          />
          <polygon
            points={points}
            fill="url(#fsGloss)"
            opacity="0.25"
          />
          <defs>
            <linearGradient id="fsGloss" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--foreground))" stopOpacity="0.4" />
              <stop offset="100%" stopColor="hsl(var(--foreground))" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="fsGoldEdge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f5e6a8" />
              <stop offset="50%" stopColor="#d4af37" />
              <stop offset="100%" stopColor="#8a6a1f" />
            </linearGradient>
          </defs>
        </svg>
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 leading-tight">
        <span className="text-[13px] font-extrabold tracking-wide text-foreground uppercase">GUARANTEE</span>
        <span className="text-[10px] font-extrabold tracking-wide text-foreground uppercase mt-0.5">DON'T PAY TILL</span>
        <span className="text-[10px] font-extrabold tracking-wide text-foreground uppercase">YOU'RE HAPPY</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openRequest();
          }}
          className="pricing-button-gold mt-1 px-2 py-[2px] text-[8px] font-extrabold uppercase tracking-wider"
        >
          Request
        </button>
      </div>
    </div>
  );
}


function SnakeFlipButton({
  label,
  onClick,
  active,
  onComplete,
  sizeClass = "h-7 px-2 text-[10px]",
  durationMs = 5000,
}: {
  label: string;
  onClick: () => void;
  active: boolean;
  onComplete: () => void;
  sizeClass?: string;
  durationMs?: number;
}) {
  const [seconds, setSeconds] = useState(Math.ceil(durationMs / 1000));

  useEffect(() => {
    if (!active) {
      setSeconds(Math.ceil(durationMs / 1000));
      return;
    }
    const start = performance.now();
    setSeconds(Math.ceil(durationMs / 1000));
    const tickId = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const remaining = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));
      setSeconds(remaining);
    }, 200);
    const flipId = window.setTimeout(() => {
      onComplete();
    }, durationMs);
    return () => {
      window.clearInterval(tickId);
      window.clearTimeout(flipId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, durationMs]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative inline-flex items-center justify-center gap-1 overflow-visible rounded-md border border-border bg-background font-medium text-foreground transition-colors hover:bg-accent ${sizeClass}`}
    >
      <span className="relative z-10 whitespace-nowrap">
        {label}
        {active ? ` · ${seconds}s` : ""}
      </span>
      {active && (
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          preserveAspectRatio="none"
        >
          {/* faint track */}
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            rx="6"
            ry="6"
            fill="none"
            stroke="hsl(var(--foreground) / 0.15)"
            strokeWidth="1.5"
          />
          {/* snake — repeats forever so it never re-mounts mid-cycle */}
          <motion.rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            rx="6"
            ry="6"
            fill="none"
            stroke="hsl(var(--foreground))"
            strokeWidth="2"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="28 72"
            initial={{ strokeDashoffset: 0 }}
            animate={{ strokeDashoffset: -100 }}
            transition={{ duration: durationMs / 1000, ease: "linear", repeat: Infinity }}
            style={{ filter: "drop-shadow(0 0 3px hsl(var(--foreground) / 0.6))" }}
          />
        </svg>
      )}
    </button>
  );
}


interface PackagesDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  mobileTop?: boolean;
  hidden?: boolean;
  chatOpen?: boolean;
}

export default function PackagesDialog({ open, onOpenChange, mobileTop = false, hidden = false, chatOpen = false }: PackagesDialogProps = {}) {
  const isMobile = useIsMobile();
  useLavaCursor();
  const [internalOpen, setInternalOpen] = useState(false);
  const [spinIn, setSpinIn] = useState(false);
  const [initialServices, setInitialServices] = useState(false);
  // Mobile-only: track whether we entered via Services so closing pricing returns to services first
  const [mobileShowServices, setMobileShowServices] = useState(false);
  const [mobileCameFromServices, setMobileCameFromServices] = useState(false);
  // When no external `open` is provided, fall back to internal state so the dialog
  // can be opened by the global "pixcellor:open-packages" event on any page.
  const isExternallyControlled = open !== undefined;
  const effectiveOpen = mobileTop || !isExternallyControlled ? internalOpen : open;

  useEffect(() => {
    if (!mobileTop || !isMobile) return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ services?: boolean }>).detail;
      const services = Boolean(detail?.services);
      setInitialServices(services);
      setMobileShowServices(services);
      setMobileCameFromServices(services);
      setInternalOpen(true);
    };
    window.addEventListener("pixcellor:open-packages", handler);
    return () => window.removeEventListener("pixcellor:open-packages", handler);
  }, [mobileTop, isMobile]);

  // Desktop: capture spinIn / initial services intent, and open internally if
  // this instance isn't externally controlled (e.g. on the /services pages).
  useEffect(() => {
    if (isMobile) return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ spinIn?: boolean; services?: boolean }>).detail;
      setSpinIn(Boolean(detail?.spinIn));
      setInitialServices(Boolean(detail?.services));
      if (!isExternallyControlled) setInternalOpen(true);
    };
    window.addEventListener("pixcellor:open-packages", handler);
    return () => window.removeEventListener("pixcellor:open-packages", handler);
  }, [isMobile, isExternallyControlled]);

  // Reset transient flags on close
  useEffect(() => {
    if (!effectiveOpen) {
      setSpinIn(false);
      setInitialServices(false);
      setMobileShowServices(false);
      setMobileCameFromServices(false);
    }
  }, [effectiveOpen]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("pixcellor:packages-open-change", { detail: { open: effectiveOpen } }));
  }, [effectiveOpen]);

  if (mobileTop && !isMobile) return null;
  if (isMobile && !mobileTop) return null;

  const handleOpenChange = (next: boolean) => {
    if (mobileTop) {
      // Mobile: if user opened via Services then drilled into Pricing,
      // closing the drawer should go back to Services instead of closing.
      if (!next && mobileCameFromServices && !mobileShowServices) {
        setMobileShowServices(true);
        return;
      }
      setInternalOpen(next);
    } else if (!isExternallyControlled) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  const trigger = isMobile ? null : (
    <Button
      variant="pricing"
      className={`mb-6 h-auto w-[265px] px-8 py-3 text-base font-semibold ${hidden ? "hidden" : ""}`}
      aria-label="View our web development pricing"
    >
      Pricing
    </Button>
  );

  if (isMobile) {
    return (
      <>
        {trigger}
        <Drawer open={Boolean(effectiveOpen)} onOpenChange={handleOpenChange}>
          <DrawerContent
            className="h-[85vh] border-0 border-t-0 bg-background/95 backdrop-blur-xl [&>div:first-child]:hidden"
          >
            <DrawerHeader className="sr-only">
              <DrawerTitle>Our Pricing</DrawerTitle>
            </DrawerHeader>
            <MobileShell
              showServices={mobileShowServices}
              onShowServicesChange={(v) => {
                setMobileShowServices(v);
                if (v) setMobileCameFromServices(true);
              }}
              key={effectiveOpen ? "open" : "closed"}
            />
          </DrawerContent>
        </Drawer>
      </>
    );
  }

  return (
    <Dialog open={effectiveOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="top-[calc(54%-10px)] max-w-none w-auto h-auto border-none bg-transparent p-0 shadow-none sm:rounded-none [&>button]:hidden" style={{ background: "transparent", perspective: "1600px" }}>
        <DesktopShell spinIn={spinIn} initialServices={initialServices} />
      </DialogContent>
    </Dialog>
  );
}

function DesktopShell({ spinIn, initialServices = false }: { spinIn: boolean; initialServices?: boolean }) {
  const [servicesFlipped, setServicesFlipped] = useState(initialServices);
  useEffect(() => { setServicesFlipped(initialServices); }, [initialServices]);
  return (
    <>
      <motion.div
        initial={spinIn
          ? { opacity: 1, scale: 1, rotateY: -90 }
          : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0, rotateY: 0 }}
        transition={spinIn
          ? { duration: 0.3, ease: "linear" }
          : { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
        style={{ transformStyle: "preserve-3d", transformOrigin: "center" }}
      >
        <DesktopCards
          servicesFlipped={servicesFlipped}
          onServiceAction={(action) => {
            if (action === "pricing") setServicesFlipped(false);
            else window.location.href = "/get-started";
          }}
        />
      </motion.div>
      <div className="mt-6 -translate-y-[10px] flex justify-center gap-3 md:max-lg:scale-[0.8] min-[880px]:max-lg:scale-[0.89] min-[960px]:max-lg:scale-[1.0] md:max-lg:origin-top lg:scale-[1.05] lg:origin-top">
        <Button
          variant="pricing"
          className="h-auto w-[153px] py-2 font-semibold [perspective:600px]"
          onClick={() => setServicesFlipped((v) => !v)}
        >
          <span className="relative inline-block w-full h-[1.25em] [transform-style:preserve-3d]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={servicesFlipped ? "pricing" : "services"}
                initial={{ rotateX: -90, opacity: 0 }}
                animate={{ rotateX: 0, opacity: 1 }}
                exit={{ rotateX: 90, opacity: 0 }}
                transition={{ duration: 0.4, ease: "easeInOut" }}
                className="absolute inset-0 flex items-center justify-center [backface-visibility:hidden]"
              >
                {servicesFlipped ? "Pricing" : "Services"}
              </motion.span>
            </AnimatePresence>
          </span>
        </Button>
        <DialogClose asChild>
          <Button variant="pricing" className="h-auto w-[153px] py-2 font-semibold">
            Close
          </Button>
        </DialogClose>
      </div>
    </>
  );
}

function GlassBuyButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <Button
      variant="pricing"
      onClick={onClick}
      className="h-auto w-full py-2 font-semibold"
    >
      {label}
    </Button>
  );
}

function BillingToggle({
  value,
  onChange,
  className = "",
}: {
  value: "monthly" | "yearly";
  onChange: (next: "monthly" | "yearly") => void;
  className?: string;
}) {
  const toggle = () => onChange(value === "monthly" ? "yearly" : "monthly");
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value === "yearly"}
      aria-label={`Switch to ${value === "monthly" ? "yearly" : "monthly"} billing`}
      onPointerDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggle();
        }
      }}
      className={`relative h-5 w-[72px] rounded-[5px] bg-secondary border border-border overflow-hidden flex-shrink-0 shadow-[inset_0_1px_3px_hsl(var(--background)/0.8)] ${className}`}
    >
      <span
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-3.5 w-3.5 rounded-[3px] bg-foreground transition-transform duration-200 ease-out shadow-[0_1px_8px_hsl(var(--background)/0.7),inset_0_1px_1px_hsl(var(--background)/0.18)]"
        style={{ transform: `translateY(-50%) ${value === "yearly" ? "translateX(3px)" : "translateX(54px)"}` }}
      />
      <span className={`absolute inset-y-0 z-20 flex items-center justify-center text-[9px] font-semibold uppercase text-foreground transition-all duration-200 ${value === "yearly" ? "left-6 right-1.5" : "left-1.5 right-6"}`}>
        {value === "yearly" ? "Yearly" : "Monthly"}
      </span>
    </button>
  );
}

type ServiceAction = "pricing" | "sales";
function DesktopCards({ servicesFlipped = false, onServiceAction }: { servicesFlipped?: boolean; onServiceAction?: (action: ServiceAction) => void }) {

  const [growthBilling, setGrowthBilling] = useState<"monthly" | "yearly">("monthly");
  const [scaleBilling, setScaleBilling] = useState<"monthly" | "yearly">("monthly");
  const [enterpriseBilling, setEnterpriseBilling] = useState<"monthly" | "yearly">("monthly");
  const [enterpriseSize, setEnterpriseSize] = useState<EnterpriseSizeKey>("small");
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    e.currentTarget.style.setProperty("--mouse-x", x.toString());
    e.currentTarget.style.setProperty("--mouse-y", y.toString());
  }, []);

  const handleMouseLeave = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--mouse-x", "0");
    e.currentTarget.style.setProperty("--mouse-y", "0");
  }, []);

  const growth = RETAINER_TIERS.growth;
  const scale = RETAINER_TIERS.scale;

  return (
    <>
    <div className="relative" style={{ perspective: "1800px" }}>
    <motion.div
      animate={{ rotateY: servicesFlipped ? 180 : 0 }}
      transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] }}
      style={{ transformStyle: "preserve-3d", transformOrigin: "center center" }}
      className="relative"
    >
    <div
      className="relative flex items-end justify-center gap-6 h-full w-full md:max-lg:scale-[0.745] min-[880px]:max-lg:scale-[0.84] min-[960px]:max-lg:scale-[0.955] md:max-lg:origin-bottom lg:scale-100"
      style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
    >

      {/* Growth - tilted left */}
      <div className="md:max-lg:translate-x-[16px]">
      <motion.div data-lava-card
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        initial={{ opacity: 0, y: 40, rotate: -6, scale: 1 }}
        animate={{ opacity: 1, y: -60, rotate: -6, scale: 1 }}
        whileHover={{ scale: 1.05 }}
        transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.1 }}
        className="relative z-10 w-[332px] rounded-none border border-border/40 bg-background px-8 py-10 shadow-[0_0_0_1px_rgba(255,255,255,.05)_inset] overflow-hidden"
        style={{
          willChange: "transform",
          boxShadow: `
            0 8px 32px rgba(0,0,0,0.3),
            inset 0 1px 1px rgba(255,255,255,0.15),
            inset 0 -1px 1px rgba(0,0,0,0.1)
          `,
        }}
      >
        <div className="lava-blob lava-blob-1" />
        <div className="lava-blob lava-blob-2" />
        <div className="lava-blob lava-blob-3" />
        <div className="relative z-10">
        <div className="mb-2 text-lg font-bold text-foreground">Growth</div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="text-3xl font-extrabold text-foreground">
            {growthBilling === "monthly" ? growth.monthlyLabel : growth.yearlyLabel}
          </div>
          <BillingToggle value={growthBilling} onChange={setGrowthBilling} />
        </div>
        <div className="mb-2 text-xs text-muted-foreground">
          {growthBilling === "yearly"
            ? `Save £${(growth.monthly * 12 - growth.yearly).toLocaleString()} vs monthly`
            : `Save £${(growth.monthly * 12 - growth.yearly).toLocaleString()} with yearly`}
        </div>
        <ul className="mb-4 space-y-2 text-base text-foreground">
          <li className="flex items-start gap-2">
            <Check className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
            Cutting edge "smart site"
          </li>
          {growth.features.map((f) => (
            <li key={f} className="flex items-start gap-2">
              <Check className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
              {f}
            </li>
          ))}
        </ul>
        <GlassBuyButton
          onClick={() =>
            openEnquiry({
              mode: "order",
              packageName: "Growth",
              billing: growthBilling === "monthly" ? "Monthly subscription" : "Yearly subscription",
            })
          }
          label="Subscribe"
        />
        <Link to="/packages/retainer-growth" className="mt-2 block text-center text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground transition">
          See full details →
        </Link>
        </div>
      </motion.div>
      </div>

      {/* Scale - center, elevated */}
      <motion.div data-lava-card
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        initial={{ opacity: 0, y: 40, rotate: 0, scale: 1.1 }}
        animate={{ opacity: 1, y: 5, rotate: 0, scale: 1.1 }}
        whileHover={{ scale: 1.12 }}
        transition={{ duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.2 }}
        className="relative z-20 w-[370px] rounded-none border-2 border-foreground/30 bg-background/80 px-10 pt-3 pb-5 shadow-xl"
        style={{
          willChange: "transform",
          transformOrigin: "center bottom",
          boxShadow: `
            0 12px 40px rgba(0,0,0,0.4),
            0 0 30px rgba(255,255,255,0.08),
            inset 0 1px 2px rgba(255,255,255,0.2),
            inset 0 -1px 1px rgba(0,0,0,0.1)
          `,
        }}
      >
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="lava-blob lava-blob-featured-1" />
          <div className="lava-blob lava-blob-featured-2" />
          <div className="lava-blob lava-blob-featured-3" />
        </div>
        <FreeSamplesBadge className="pointer-events-auto absolute left-full top-full -translate-x-[414px] translate-y-[282px] z-30 -rotate-[18deg]" />
        <motion.div
          animate={{ boxShadow: [
            "0 0 0px 0px rgba(212,165,74,0)",
            "0 0 14px 2px rgba(212,165,74,0.45)",
            "0 0 0px 0px rgba(212,165,74,0)",
          ] }}
          transition={{ repeat: Infinity, duration: 2.6, ease: "easeInOut" }}
          className="absolute top-2 right-2 rounded-sm border border-[#a8802a]/60 px-3 text-[10px] font-extrabold z-20 uppercase tracking-wider py-[2px]"
          style={{
            background: "linear-gradient(135deg, #b8862a 0%, #f5d77a 35%, #e6b94a 55%, #a8732a 100%)",
            color: "#2a1d05",
            textShadow: "0 1px 0 rgba(255,236,179,0.4)",
          }}
        >
          MOST POPULAR
        </motion.div>

        <div className="relative z-10 -mt-28">
        <div className="mb-2 flex items-center justify-between gap-2 pr-24">
          <div className="text-lg font-bold text-foreground">Scale</div>
        </div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="text-5xl font-black text-foreground">
            {scaleBilling === "monthly" ? scale.monthlyLabel : scale.yearlyLabel}
          </div>
          <BillingToggle value={scaleBilling} onChange={setScaleBilling} />
        </div>
        <div className="mb-2 text-xs text-muted-foreground">
          {scaleBilling === "yearly"
            ? `Save £${(scale.monthly * 12 - scale.yearly).toLocaleString()} vs monthly`
            : `Save £${(scale.monthly * 12 - scale.yearly).toLocaleString()} with yearly`}
        </div>
        <ul className="mb-4 space-y-1.5 text-base text-foreground">
          <li className="flex items-start gap-2">
            <Check className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
            Self improving website or app
          </li>
          {scale.features.map((f) => (
            <li key={f} className="flex items-start gap-2">
              <Check className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
              {f}
            </li>
          ))}
        </ul>
        <div className="mt-3">
        <GlassBuyButton
          onClick={() =>
            openEnquiry({
              mode: "order",
              packageName: "Scale",
              billing: scaleBilling === "monthly" ? "Monthly subscription" : "Yearly subscription",
            })
          }
          label="Subscribe"
        />
        </div>
        <Link to="/packages/retainer-scale" className="mt-2 block text-center text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground transition">
          See full details →
        </Link>
        </div>
      </motion.div>

      {/* Enterprise - tilted right (no flip, no tier toggles) */}
      <div className="md:max-lg:-translate-x-[16px]">
      <motion.div data-lava-card
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        initial={{ opacity: 0, y: 40, rotate: 6, scale: 1 }}
        animate={{ opacity: 1, y: -60, rotate: 6, scale: 1 }}
        whileHover={{ scale: 1.05 }}
        transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay: 0.3 }}
        className="relative z-10 w-[332px] rounded-none border border-border/40 bg-background px-8 py-10 shadow-[0_0_0_1px_rgba(255,255,255,.05)_inset] overflow-hidden"
        style={{
          willChange: "transform",
          boxShadow: `
            0 8px 32px rgba(0,0,0,0.3),
            inset 0 1px 1px rgba(255,255,255,0.15),
            inset 0 -1px 1px rgba(0,0,0,0.1)
          `,
        }}
      >
        <div className="lava-blob lava-blob-1" />
        <div className="lava-blob lava-blob-2" />
        <div className="lava-blob lava-blob-3" />
        <div className="relative z-10">
          <div className="mb-2 text-lg font-bold text-foreground">Enterprise</div>
          <div className="mb-2 inline-flex rounded-md border border-border overflow-hidden text-[10px] font-semibold uppercase tracking-wider">
            {ENTERPRISE_SIZE_ORDER.map((k) => {
              const active = enterpriseSize === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setEnterpriseSize(k)}
                  className={`px-2.5 py-1 transition-colors ${active ? "bg-foreground text-background" : "bg-background text-foreground/70 hover:text-foreground"}`}
                >
                  {ENTERPRISE_SIZES[k].name}
                </button>
              );
            })}
          </div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="text-3xl font-extrabold text-foreground">
              {enterpriseBilling === "monthly" ? ENTERPRISE_SIZES[enterpriseSize].monthlyLabel : ENTERPRISE_SIZES[enterpriseSize].yearlyLabel}
            </div>
            <BillingToggle value={enterpriseBilling} onChange={setEnterpriseBilling} />
          </div>
          <p className="text-muted-foreground text-sm mb-4">Save £5,000 with yearly</p>
          <ul className="mb-6 space-y-2 text-base text-foreground">
            {PACKAGES.enterprise.features.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Check className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
                {f}
              </li>
            ))}
          </ul>
          {enterpriseSize === "small" ? (
            <GlassBuyButton
              onClick={() =>
                openEnquiry({
                  mode: "order",
                  packageName: "Enterprise",
                  billing: enterpriseBilling === "monthly" ? "Monthly subscription" : "Yearly subscription",
                })
              }
              label="Subscribe"
            />
          ) : (
            <GlassBuyButton onClick={() => { window.location.href = "/get-started"; }} label="Talk to sales" />
          )}
        </div>
      </motion.div>
      </div>
    </div>


    {/* Services back side - absolutely positioned, rotated 180° */}
    <div
      className="absolute inset-0"
      style={{
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        transform: "rotateY(180deg)",
      }}
    >
      {/* Desktop (lg+): tilted 3-card row */}
      <div className="hidden lg:flex items-end justify-center gap-6 h-full w-full">
        <ServiceBackCard variant="side" rotate={-6} data={SERVICE_BACKS.fullWorks} onAction={onServiceAction} />
        <ServiceBackCard variant="center" rotate={0} data={SERVICE_BACKS.elite} onAction={onServiceAction} />
        <ServiceBackCard variant="side" rotate={6} data={SERVICE_BACKS.retainer} onAction={onServiceAction} />
      </div>
      {/* Tablet (md to lg): compact static 3-card row */}
      <div className="lg:hidden flex items-end justify-center gap-6 h-full w-full md:max-lg:scale-[0.745] min-[880px]:max-lg:scale-[0.84] min-[960px]:max-lg:scale-[0.955] md:max-lg:origin-bottom">

        <div className="md:max-lg:translate-x-[18px]">
          <ServiceBackCard variant="side" rotate={-6} data={SERVICE_BACKS.fullWorks} onAction={onServiceAction} />
        </div>
        <ServiceBackCard variant="center" rotate={0} data={SERVICE_BACKS.elite} onAction={onServiceAction} />
        <div className="md:max-lg:-translate-x-[18px]">
          <ServiceBackCard variant="side" rotate={6} data={SERVICE_BACKS.retainer} onAction={onServiceAction} />
        </div>
      </div>
    </div>
    </motion.div>
    </div>
    </>
  );
}

function ServiceBackCard({
  variant,
  rotate,
  data,
  onAction,
}: {
  variant: "side" | "center";
  rotate: number;
  data: { icon: typeof Code2; title: string; action: ServiceAction; items: readonly ServiceItem[] };
  onAction?: (action: ServiceAction) => void;
}) {
  const isCenter = variant === "center";
  const Icon = data.icon;
  const shadow = isCenter
    ? `0 12px 40px rgba(0,0,0,0.4), 0 0 30px rgba(255,255,255,0.08), inset 0 1px 2px rgba(255,255,255,0.2), inset 0 -1px 1px rgba(0,0,0,0.1)`
    : `0 8px 32px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.15), inset 0 -1px 1px rgba(0,0,0,0.1)`;
  return (
    <motion.div data-lava-card
      className={`relative ${isCenter ? "z-20 w-[370px] border-2 border-foreground/30 bg-background/80 px-8 pt-8 pb-5" : "z-10 w-[332px] border border-border/40 bg-background px-7 py-10"} rounded-none overflow-hidden flex flex-col`}
      initial={{ rotate, y: isCenter ? -5 : -20, scale: isCenter ? 1.1 : 1 }}
      animate={{ rotate, y: isCenter ? -5 : -20, scale: isCenter ? 1.1 : 1 }}
      whileHover={{ scale: isCenter ? 1.12 : 1.05 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      style={{ boxShadow: shadow, willChange: "transform" }}
    >
      <div className={`lava-blob ${isCenter ? "lava-blob-featured-1" : "lava-blob-1"}`} />
      <div className={`lava-blob ${isCenter ? "lava-blob-featured-2" : "lava-blob-2"}`} />
      <div className={`lava-blob ${isCenter ? "lava-blob-featured-3" : "lava-blob-3"}`} />
      <div className="relative z-10 flex flex-col flex-1">
        <div className="flex items-center gap-3 mb-4">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-lg"
            style={{
              background: "linear-gradient(135deg, rgba(255,255,255,0.15), rgba(255,255,255,0.05))",
              border: "1px solid rgba(255,255,255,0.2)",
            }}
          >
            <Icon className="h-5 w-5 text-foreground" />
          </div>
          <h3 className="text-lg font-bold text-foreground">{data.title}</h3>
        </div>
        <ul className={`space-y-2 text-base text-foreground ${isCenter ? "mb-4" : "flex-1 mb-6"}`}>
          {data.items.map((item) => (
            <li key={item.name} className="flex items-start gap-2">
              <ServiceItemRow item={item} />
            </li>
          ))}
        </ul>
        <Button
          variant="pricing"
          onClick={() => onAction?.(data.action)}
          className="h-auto w-full py-2 font-semibold"
        >
          {data.action === "pricing" ? "View Pricing" : "Talk to Sales"}
        </Button>
      </div>
    </motion.div>
  );
}

function MobileFreeSamplesCard() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("pixcellor:open-vision"))}
      className="group relative w-full overflow-hidden rounded-none border border-[hsl(45,65%,55%)]/40 bg-background p-5 text-left transition-transform active:scale-[0.99] my-[10px]"
      style={{ boxShadow: "0 0 0 1px hsl(45 65% 55% / 0.15), 0 8px 30px -10px hsl(45 65% 55% / 0.35)" }}
      aria-label="Request free samples — don't pay until you're happy"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, hsl(45 65% 55% / 0.08) 0%, transparent 40%, transparent 60%, hsl(45 65% 55% / 0.08) 100%)",
        }}
      />
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex flex-col">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[hsl(45,65%,55%)]/30 bg-[hsl(45,65%,55%)]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[hsl(45,65%,55%)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[hsl(45,65%,55%)] animate-pulse" />
            NO UPFRONT COSTS
          </span>
          <h3 className="mt-2 text-lg font-bold text-[hsl(45,65%,75%)] leading-tight">FREE SAMPLES</h3>
          <p className="text-xs text-[hsl(45,65%,55%)]/70 mt-0.5">Don't pay till you're happy. SMEs only.</p>
        </div>
        <div className="pricing-button-gold flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full font-bold text-xs uppercase tracking-wide">
          Try
        </div>
      </div>
    </button>
  );
}

function MobileShell({
  showServices,
  onShowServicesChange,
}: {
  showServices: boolean;
  onShowServicesChange: (v: boolean) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [showServices]);
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="relative flex-shrink-0 px-4 pt-3 pb-2 text-center">
        <h2 id="packages-dialog-title" className="tracking-tight text-2xl font-bold text-foreground text-center py-[10px]">
          {showServices ? "Our Services" : "Our Pricing"}
        </h2>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(env(safe-area-inset-bottom)+5rem)] [-webkit-overflow-scrolling:touch]">
        {!showServices && (
          <div className="mb-4 my-[4px]">
            <MobileFreeSamplesCard />
          </div>
        )}
        {showServices ? <MobileServicesList onShowPricing={() => onShowServicesChange(false)} /> : <MobileCards />}
      </div>
    </div>
  );
}

function MobileServicesList({ onShowPricing }: { onShowPricing: () => void }) {
  const groups = [SERVICE_BACKS.elite, SERVICE_BACKS.fullWorks, SERVICE_BACKS.retainer];
  const handleAction = (action: ServiceAction) => {
    if (action === "pricing") onShowPricing();
    else window.location.href = "/get-started";
  };
  return (
    <div className="grid grid-cols-1 gap-4">
      {groups.map((g) => {
        const Icon = g.icon;
        return (
          <div data-lava-card key={g.title} className="rounded-none p-5 flex flex-col border border-border bg-background relative overflow-hidden">
            <div className="lava-blob lava-blob-1" />
            <div className="lava-blob lava-blob-2" />
            <div className="lava-blob lava-blob-3" />
            <div className="relative z-10 flex flex-col flex-1">
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-lg"
                  style={{
                    background: "linear-gradient(135deg, rgba(255,255,255,0.15), rgba(255,255,255,0.05))",
                    border: "1px solid rgba(255,255,255,0.2)",
                  }}
                >
                  <Icon className="h-5 w-5 text-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground">{g.title}</h3>
              </div>
              <ul className="space-y-2 flex-1 mb-4">
                {g.items.map((item) => (
                  <li key={item.name} className="flex items-start gap-2 text-base text-foreground">
                    <ServiceItemRow item={item} />
                  </li>
                ))}
              </ul>
              <Button
                variant="pricing"
                onClick={() => handleAction(g.action)}
                className="h-auto w-full py-2 font-semibold"
              >
                {g.action === "pricing" ? "View Pricing" : "Talk to Sales"}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MobileCards() {
  const [growthBilling, setGrowthBilling] = useState<"monthly" | "yearly">("monthly");
  const [scaleBilling, setScaleBilling] = useState<"monthly" | "yearly">("monthly");
  const [enterpriseBilling, setEnterpriseBilling] = useState<"monthly" | "yearly">("monthly");
  const [enterpriseSize, setEnterpriseSize] = useState<EnterpriseSizeKey>("small");
  const growth = RETAINER_TIERS.growth;
  const scale = RETAINER_TIERS.scale;

  return (
    <>
    <div className="grid grid-cols-1 gap-4">
      {/* Growth */}
      <div data-lava-card className="rounded-none p-5 flex flex-col border border-border bg-background relative overflow-hidden">
        <div className="lava-blob lava-blob-1" />
        <div className="lava-blob lava-blob-2" />
        <div className="lava-blob lava-blob-3" />
        <div className="relative z-10 flex flex-col flex-1">
        <h3 className="text-lg font-bold text-foreground">Growth</h3>
        <div className="mt-3 mb-1 flex items-center justify-between gap-2">
          <div className="text-3xl font-extrabold text-foreground">
            {growthBilling === "monthly" ? growth.monthlyLabel : growth.yearlyLabel}
          </div>
          <BillingToggle value={growthBilling} onChange={setGrowthBilling} />
        </div>
        <div className="mb-3 text-xs text-muted-foreground">
          {growthBilling === "yearly"
            ? `Save £${(growth.monthly * 12 - growth.yearly).toLocaleString()} vs monthly`
            : `Save £${(growth.monthly * 12 - growth.yearly).toLocaleString()} with yearly`}
        </div>
        <ul className="space-y-2 flex-1 mb-3">
          <li className="flex items-start gap-2 text-base text-foreground">
            <Check className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
            Cutting edge "smart site"
          </li>
          {growth.features.map((f) => (
            <li key={f} className="flex items-start gap-2 text-base text-foreground">
              <Check className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
              {f}
            </li>
          ))}
        </ul>
        <GlassBuyButton
          onClick={() =>
            openEnquiry({
              mode: "order",
              packageName: "Growth",
              billing: growthBilling === "monthly" ? "Monthly subscription" : "Yearly subscription",
            })
          }
          label="Subscribe"
        />
        <Link to="/packages/retainer-growth" className="mt-2 block text-center text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground transition">
          See full details →
        </Link>
        </div>
      </div>

      {/* Scale */}
      <div data-lava-card className="rounded-none p-5 flex flex-col border border-foreground/30 bg-background ring-1 ring-foreground/10 relative overflow-hidden">
        <div className="lava-blob lava-blob-featured-1" />
        <div className="lava-blob lava-blob-featured-2" />
        <div className="lava-blob lava-blob-featured-3" />
        <div className="relative z-10 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-foreground">Scale</h3>
            <span
              className="rounded-sm border border-[#a8802a]/60 px-2 py-[2px] text-[10px] font-extrabold uppercase tracking-wider"
              style={{
                background: "linear-gradient(135deg, #b8862a 0%, #f5d77a 35%, #e6b94a 55%, #a8732a 100%)",
                color: "#2a1d05",
                textShadow: "0 1px 0 rgba(255,236,179,0.4)",
              }}
            >
              MOST POPULAR
            </span>
          </div>
        </div>

        <div className="mt-3 mb-1 flex items-center justify-between gap-2">
          <div className="text-3xl font-extrabold text-foreground">
            {scaleBilling === "monthly" ? scale.monthlyLabel : scale.yearlyLabel}
          </div>
          <BillingToggle value={scaleBilling} onChange={setScaleBilling} />
        </div>
        <div className="mb-3 text-xs text-muted-foreground">
          {scaleBilling === "yearly"
            ? `Save £${(scale.monthly * 12 - scale.yearly).toLocaleString()} vs monthly`
            : `Save £${(scale.monthly * 12 - scale.yearly).toLocaleString()} with yearly`}
        </div>
        <ul className="space-y-2 flex-1 mb-3">
          <li className="flex items-start gap-2 text-base text-foreground">
            <Check className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
            Self improving website or app
          </li>
          {scale.features.map((f) => (
            <li key={f} className="flex items-start gap-2 text-base text-foreground">
              <Check className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
              {f}
            </li>
          ))}
        </ul>
        <GlassBuyButton
          onClick={() =>
            openEnquiry({
              mode: "order",
              packageName: "Scale",
              billing: scaleBilling === "monthly" ? "Monthly subscription" : "Yearly subscription",
            })
          }
          label="Subscribe"
        />
        <Link to="/packages/retainer-scale" className="mt-2 block text-center text-[11px] uppercase tracking-wider text-muted-foreground hover:text-foreground transition">
          See full details →
        </Link>
        </div>
      </div>

      {/* Enterprise (no flip, no tier toggles) */}
      <div data-lava-card className="rounded-none p-5 flex flex-col border border-border bg-background relative overflow-hidden">
        <div className="lava-blob lava-blob-1" />
        <div className="lava-blob lava-blob-2" />
        <div className="lava-blob lava-blob-3" />
        <div className="relative z-10 flex flex-col flex-1">
          <h3 className="text-lg font-bold text-foreground">Enterprise</h3>
          <div className="mt-2 mb-1 inline-flex w-fit rounded-md border border-border overflow-hidden text-[10px] font-semibold uppercase tracking-wider">
            {ENTERPRISE_SIZE_ORDER.map((k) => {
              const active = enterpriseSize === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setEnterpriseSize(k)}
                  className={`px-2.5 py-1 transition-colors ${active ? "bg-foreground text-background" : "bg-background text-foreground/70 hover:text-foreground"}`}
                >
                  {ENTERPRISE_SIZES[k].name}
                </button>
              );
            })}
          </div>
          <div className="mt-2 mb-1 flex items-center justify-between gap-2">
            <div className="text-3xl font-extrabold text-foreground">
              {enterpriseBilling === "monthly" ? ENTERPRISE_SIZES[enterpriseSize].monthlyLabel : ENTERPRISE_SIZES[enterpriseSize].yearlyLabel}
            </div>
            <BillingToggle value={enterpriseBilling} onChange={setEnterpriseBilling} />
          </div>
          <p className="text-muted-foreground text-sm mb-4">Save £5,000 with yearly</p>
          <ul className="space-y-2 flex-1 mb-4">
            {PACKAGES.enterprise.features.map((f) => (
              <li key={f} className="flex items-start gap-2 text-base text-foreground">
                <Check className="w-5 h-5 text-foreground mt-0.5 shrink-0" />
                {f}
              </li>
            ))}
          </ul>
          {enterpriseSize === "small" ? (
            <GlassBuyButton
              onClick={() =>
                openEnquiry({
                  mode: "order",
                  packageName: "Enterprise",
                  billing: enterpriseBilling === "monthly" ? "Monthly subscription" : "Yearly subscription",
                })
              }
              label="Subscribe"
            />
          ) : (
            <GlassBuyButton onClick={() => { window.location.href = "/get-started"; }} label="Talk to sales" />
          )}
        </div>
      </div>
    </div>
    </>
  );
}
