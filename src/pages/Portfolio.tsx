import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";
import SeoHead from "@/components/SeoHead";
import { OG_PORTFOLIO } from "@/data/ogImages";

const displayHost = (url: string) =>
  url.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];

export default function Portfolio() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <SeoHead
        title="Portfolio — Pixcellor"
        description="Selected work from Pixcellor — modern, animated, and interactive websites and apps built for ambitious brands."
        path="/portfolio"
        image={OG_PORTFOLIO}
      />
        <div className="mx-auto w-full max-w-6xl px-5 py-10 md:px-8 md:py-16">
          <div className="mb-8 flex items-center justify-between gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-foreground/60 hover:text-foreground transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back home
            </Link>
            <span className="text-[10px] uppercase tracking-[0.22em] text-foreground/40">
              {PORTFOLIO.length} projects
            </span>
          </div>

          <header className="mb-10 md:mb-14">
            <h1 className="text-4xl md:text-6xl font-extrabold leading-[1.05] tracking-tight">
              Full portfolio
            </h1>
            <p className="mt-4 max-w-2xl text-base md:text-lg text-foreground/70">
              Websites, apps and brands we've worked on.
            </p>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {PORTFOLIO.map((p, i) => {
              const Card = p.url ? motion.a : motion.div;
              return (
                <Card
                  key={p.name}
                  {...(p.url ? { href: p.url, target: "_blank", rel: "noopener noreferrer" } : {})}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.4, delay: Math.min(i, 8) * 0.04 }}
                  className="group relative overflow-hidden rounded-xl border border-foreground/10 bg-foreground/[0.03] backdrop-blur-md transition hover:border-foreground/30"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-black">
                    <img
                      src={p.image.replace(/\.png$/, "-lg.webp")}
                      alt={`${p.name} — ${p.category}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/95 via-background/20 to-transparent" />
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-[0.18em] text-foreground/50">{p.category}</div>
                        <div className="mt-1 text-base font-semibold truncate">{p.name}</div>
                      </div>
                      {p.url && (
                        <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-foreground/40 transition group-hover:text-foreground" />
                      )}
                    </div>
                    {p.description && (
                      <p className="mt-2 text-sm text-foreground/70 line-clamp-2 leading-relaxed">{p.description}</p>
                    )}
                    {p.url && <div className="mt-2 text-xs text-foreground/50 truncate">{displayHost(p.url)}</div>}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </main>
  );
}
