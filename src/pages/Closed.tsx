import { Link, useLocation } from "react-router-dom";
import { Mail, Phone } from "lucide-react";
import SeoHead from "@/components/SeoHead";
import { Button } from "@/components/ui/button";
import { openEnquiry } from "@/lib/enquiries";

/** Shown where the customer portal, checkout and website builder used to be. */
export default function Closed() {
  const { pathname } = useLocation();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <SeoHead
        title="Get in touch · Pixcellor™"
        description="This part of Pixcellor is closed. Send us a message or call and we'll help you directly."
        path={pathname}
        noindex
      />
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold">This page is closed</h1>
          <p className="text-muted-foreground">
            We now handle orders, edits and account questions in person. Send us a message or call and we'll sort it out.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button variant="pricing" className="h-12 gap-2 px-6 font-semibold" onClick={() => openEnquiry()}>
            <Mail className="h-4 w-4" /> Send a message
          </Button>
          <Button asChild variant="outline" className="h-12 gap-2 px-6 font-semibold">
            <a href="tel:+441483912430"><Phone className="h-4 w-4" /> 01483 912430</a>
          </Button>
        </div>
        <Link to="/" className="inline-block text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
          Back to Pixcellor
        </Link>
      </div>
    </main>
  );
}
