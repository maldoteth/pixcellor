import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { z } from "zod";
import { Check, Loader2, Phone, X } from "lucide-react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { ImageAttachmentUploader } from "@/components/ImageAttachmentUploader";
import HoneypotField from "@/components/HoneypotField";
import { useAntiSpam } from "@/lib/anti-spam";
import { ENQUIRY_FAILED, sendEnquiry, type EnquiryPromptDetail } from "@/lib/enquiries";

type Mode = NonNullable<EnquiryPromptDetail["mode"]>;
type Step = "name" | "company" | "email" | "phone" | "dream" | "colours" | "media" | "done";

const nameSchema = z.string().trim().min(1, "Please enter your name").max(80);
const companySchema = z.string().trim().min(1, "Please enter your company or brand name").max(120);
const emailSchema = z.string().trim().email("Enter a valid email").max(200);
const phoneSchema = z
  .string()
  .trim()
  .min(6, "Enter a valid number")
  .max(30)
  .regex(/^[0-9+()\-\s]+$/, "Numbers only");
const longTextSchema = z.string().trim().min(3, "Tell us a little more").max(2000);

const KINDS: Record<Mode, string> = {
  talk: "Call back request",
  request: "Free sample request",
  order: "Order request",
};

const LetsTalkPrompt = () => {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("talk");
  const [order, setOrder] = useState<{ packageName: string; billing: string }>({ packageName: "", billing: "" });
  const [step, setStep] = useState<Step>("name");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dream, setDream] = useState("");
  const [colours, setColours] = useState("");
  const [media, setMedia] = useState<File[]>([]);
  const [emailSkipped, setEmailSkipped] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { honeypotValue, setHoneypotValue, isHuman } = useAntiSpam();

  useEffect(() => {
    const start = (detail: EnquiryPromptDetail) => {
      setMode(detail.mode ?? "talk");
      setOrder({ packageName: detail.packageName ?? "", billing: detail.billing ?? "" });
      setName("");
      setCompany("");
      setEmail("");
      setPhone("");
      setDream("");
      setColours("");
      setMedia([]);
      setEmailSkipped(false);
      setError(null);
      setStep("name");
      setOpen(true);
    };
    const onEnquiry = (e: Event) => start((e as CustomEvent<EnquiryPromptDetail>).detail ?? {});
    const onFreeSample = () => start({ mode: "request" });
    window.addEventListener("pixcellor:open-letstalk", onEnquiry);
    window.addEventListener("pixcellor:open-vision", onFreeSample);
    return () => {
      window.removeEventListener("pixcellor:open-letstalk", onEnquiry);
      window.removeEventListener("pixcellor:open-vision", onFreeSample);
    };
  }, []);

  useEffect(() => {
    if (open) {
      window.dispatchEvent(new Event("pixcellor:letstalk-open"));
    } else {
      window.dispatchEvent(new Event("pixcellor:letstalk-close"));
    }
  }, [open]);

  const submit = async (contact: { phone: string }) => {
    if (!isHuman()) { setStep("done"); return; }
    setSubmitting(true);
    try {
      await sendEnquiry({
        kind: KINDS[mode],
        name: name.trim(),
        company: company.trim(),
        email: email.trim(),
        phone: contact.phone.trim(),
        details: {
          Package: order.packageName,
          Billing: order.billing,
          "Dream website": dream.trim(),
          "Colours and styles": colours.trim(),
        },
        files: media,
        honeypot: honeypotValue,
      });
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : ENQUIRY_FAILED);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (submitting) return;
    setError(null);
    const check = (schema: z.ZodString, value: string) => {
      const result = schema.safeParse(value);
      if (result.success === false) setError(result.error.issues[0].message);
      return result.success;
    };
    if (step === "name") {
      if (check(nameSchema, name)) setStep("company");
    } else if (step === "company") {
      if (check(companySchema, company)) setStep("email");
    } else if (step === "email") {
      if (!check(emailSchema, email)) return;
      setEmailSkipped(false);
      setStep("phone");
    } else if (step === "phone") {
      if (!check(phoneSchema, phone)) return;
      if (mode === "request") setStep("dream");
      else await submit({ phone });
    } else if (step === "dream") {
      if (check(longTextSchema, dream)) setStep("colours");
    } else if (step === "colours") {
      if (check(longTextSchema, colours)) setStep("media");
    } else if (step === "media") {
      await submit({ phone });
    }
  };

  const handleSkip = async () => {
    if (submitting) return;
    setError(null);
    if (step === "email") {
      setEmailSkipped(true);
      setEmail("");
      setStep("phone");
    } else if (step === "phone") {
      setPhone("");
      if (mode === "request") setStep("dream");
      else await submit({ phone: "" });
    } else if (step === "media") {
      await submit({ phone });
    }
  };

  const canSkip = step === "email" || (step === "phone" && !emailSkipped) || step === "media";

  const isTextStep = step === "name" || step === "company" || step === "email" || step === "phone";
  const isLongStep = step === "dream" || step === "colours";
  const isLastStep = step === "media" || (step === "phone" && mode !== "request");

  const title =
    mode === "request"
      ? "Request Free Sample"
      : mode === "order"
        ? `Order ${order.packageName}`
        : "Let's Talk";

  const promptLabel = (() => {
    if (step === "name") return "What's your name?";
    if (step === "company") return "What's your company or brand name?";
    if (step === "email") return `What's the best email for ${company || "you"}?`;
    if (step === "phone")
      return emailSkipped
        ? "Please share your phone number so we can reach you."
        : "And a phone number? (optional)";
    if (step === "dream") return "Your dream website — describe it to us";
    if (step === "colours") return "Colours and styles you'd love";
    if (step === "media") return "Example images (optional)";
    return "";
  })();

  const thanks = {
    talk: "We'll be in touch shortly.",
    request: "We'll review your brief and send a free sample shortly.",
    order: `We'll be in touch shortly to confirm your ${order.packageName} order and arrange payment.`,
  }[mode];

  const content = (
    <div className="flex flex-col gap-4 px-1 pb-2">
      {mode === "order" && step !== "done" && (
        <div className="pr-8">
          <p className="text-base font-semibold text-foreground">Order {order.packageName}</p>
          <p className="mt-1 text-sm text-foreground/70">
            {order.billing ? `${order.billing}. ` : ""}Nothing to pay now. We'll confirm the details with you first.
          </p>
        </div>
      )}
      <AnimatePresence mode="wait">
        {step === "done" ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center gap-3 py-0"
          >
            <motion.div
              initial={{ scale: 0, rotate: -90, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }}
              className="flex items-center justify-center"
            >
              <Check className="w-12 h-12 text-foreground my-0" strokeWidth={2.5} />
            </motion.div>
            <p className="text-foreground text-base font-medium text-center">Thanks, {name.trim().split(" ")[0]}!</p>
            <p className="text-foreground/70 text-center text-xl">{thanks}</p>
            <a
              href="tel:+441483912430"
              className="inline-flex h-10 w-full max-w-sm items-center justify-center gap-2 rounded-md border border-foreground/20 bg-foreground/5 px-4 text-sm font-semibold text-foreground transition hover:bg-foreground/10"
            >
              <Phone className="h-4 w-4" />
              +44 1483 912430
            </a>
          </motion.div>
        ) : (
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="flex flex-col gap-3"
          >
            <label className="text-foreground/70 text-xs uppercase tracking-wider">
              {promptLabel}
            </label>

            {isTextStep && (
              <input
                autoFocus
                type={step === "email" ? "email" : step === "phone" ? "tel" : "text"}
                inputMode={step === "phone" ? "tel" : step === "email" ? "email" : "text"}
                value={step === "name" ? name : step === "company" ? company : step === "email" ? email : phone}
                onChange={(e) => {
                  const v = e.target.value;
                  if (step === "name") setName(v);
                  else if (step === "company") setCompany(v);
                  else if (step === "email") setEmail(v);
                  else setPhone(v);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleNext();
                  }
                }}
                placeholder={
                  step === "name"
                    ? "Your name"
                    : step === "company"
                    ? "Company or brand name"
                    : step === "email"
                    ? "you@example.com"
                    : "+44 7000 000000"
                }
                className="w-full bg-foreground/5 border border-foreground/15 rounded-md px-3 py-3 text-foreground placeholder:text-foreground/40 outline-none focus:border-foreground/40 transition"
                maxLength={step === "phone" ? 30 : 200}
              />
            )}

            {isLongStep && (
              <textarea
                autoFocus
                value={step === "dream" ? dream : colours}
                onChange={(e) => {
                  const v = e.target.value;
                  if (step === "dream") setDream(v);
                  else setColours(v);
                  if (error) setError(null);
                }}
                placeholder={
                  step === "dream"
                    ? "Tell us about the site you've always wanted…"
                    : "e.g. dark navy + gold, minimal, lots of whitespace…"
                }
                rows={5}
                maxLength={2000}
                className="w-full bg-foreground/5 border border-foreground/15 rounded-md px-3 py-3 text-foreground placeholder:text-foreground/40 outline-none focus:border-foreground/40 transition resize-none"
              />
            )}

            {step === "media" && <ImageAttachmentUploader value={media} onChange={setMedia} disabled={submitting} />}

            {error && <p role="alert" className="text-red-400 text-xs">{error}</p>}
            <div className="flex gap-2 mt-2">
              {canSkip && (
                <Button
                  type="button"
                  variant="pricing"
                  onClick={handleSkip}
                  disabled={submitting}
                  className="flex-1 h-12 font-semibold"
                >
                  Skip
                </Button>
              )}
              <Button
                type="button"
                variant="pricing"
                onClick={handleNext}
                disabled={submitting}
                className="flex-1 h-12 font-semibold"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : isLastStep ? "Submit" : "Next"}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const lockClose = step === "done";
  const forceClose = () => {
    setStep("name");
    setOpen(false);
  };

  if (isMobile) {
    return (
      <Drawer
        open={open}
        onOpenChange={(o) => {
          if (!o && lockClose) return;
          setOpen(o);
        }}
        dismissible={!lockClose}
      >
        <DrawerContent className="carousel-label-glass border-foreground/10 text-foreground">
          <DrawerHeader className="sr-only">
            <DrawerTitle>{title}</DrawerTitle>
          </DrawerHeader>
          {lockClose && (
            <button
              type="button"
              onClick={forceClose}
              aria-label="Close"
              className="absolute right-3 top-3 rounded-md p-2 text-foreground/70 hover:text-foreground hover:bg-foreground/10 transition"
            >
              <X className="h-5 w-5" />
            </button>
          )}
          <div className="px-4 pb-6">{content}</div>
          <HoneypotField value={honeypotValue} onChange={setHoneypotValue} />
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
      }}
    >
      <DialogContent
        className="sm:max-w-[460px] carousel-label-glass lets-talk-dialog-glass text-foreground"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => {
          if (lockClose) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (lockClose) e.preventDefault();
        }}
        onInteractOutside={(e) => {
          if (lockClose) e.preventDefault();
        }}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {content}
        <HoneypotField value={honeypotValue} onChange={setHoneypotValue} />
      </DialogContent>
    </Dialog>
  );
};

export default LetsTalkPrompt;
