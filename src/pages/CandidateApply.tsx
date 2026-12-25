import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, CheckCircle2, Upload, Paperclip } from "lucide-react";
import SeoHead from "@/components/SeoHead";
import HoneypotField from "@/components/HoneypotField";
import { useAntiSpam } from "@/lib/anti-spam";
import { ENQUIRY_FAILED, sendEnquiry } from "@/lib/enquiries";
import { toast } from "sonner";

const RIGHT_TO_WORK: Record<string, string> = {
  unknown: "Prefer not to say",
  uk_citizen: "UK citizen",
  settled: "Settled / ILR",
  visa_required: "Need visa sponsorship",
};
const MAX_CV_BYTES = 6_000_000;
const CV_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export default function CandidateApply() {
  const [form, setForm] = useState({
    full_name: "", email: "", phone: "", location: "", headline: "",
    current_role_title: "", years_experience: "" as string,
    desired_work_type: "any", desired_arrangement: "any", right_to_work: "unknown",
    skills: "", linkedin_url: "", portfolio_url: "", notes: "",
  });
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const { honeypotValue, setHoneypotValue, isHuman } = useAntiSpam();

  const update = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleCvUpload = (file: File | null) => {
    if (!file) { setCvFile(null); return; }
    const type = CV_TYPES[file.name.split(".").pop()?.toLowerCase() ?? ""];
    if (!type) { toast.error("Please choose a PDF or Word file"); return; }
    if (file.size > MAX_CV_BYTES) { toast.error("Your CV needs to be under 6MB"); return; }
    setCvFile(new File([file], file.name, { type }));
  };

  const submit = async () => {
    if (!form.full_name.trim()) { toast.error("Please enter your name"); return; }
    if (!form.email.trim() && !form.phone.trim()) { toast.error("Email or phone required"); return; }
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) { toast.error("Please check your email address"); return; }
    if (!isHuman()) { setDone(true); return; }
    setSubmitting(true);
    try {
      await sendEnquiry({
        kind: "Job application",
        name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        message: form.notes.trim(),
        details: {
          Headline: form.headline,
          Location: form.location,
          "Current role": form.current_role_title,
          "Years experience": form.years_experience,
          "Work type": form.desired_work_type,
          Arrangement: form.desired_arrangement,
          "Right to work in UK": RIGHT_TO_WORK[form.right_to_work],
          Skills: form.skills,
          LinkedIn: form.linkedin_url,
          Portfolio: form.portfolio_url,
          CV: cvFile ? "Attached" : "Not attached",
        },
        files: cvFile ? [cvFile] : [],
        honeypot: honeypotValue,
      });
      setDone(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : ENQUIRY_FAILED);
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <SeoHead title="Application received · Pixcellor" description="Your application has been received." path="/jobs/apply" noindex />
        <Card className="max-w-md w-full p-8 text-center">
          <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-emerald-400" />
          <h1 className="text-xl font-semibold">Thanks, {form.full_name.split(" ")[0]}</h1>
          <p className="mt-2 text-sm text-muted-foreground">We've received your details. Our recruitment team will be in touch if there's a match.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-10 px-4">
      <SeoHead title="Apply for a role · Pixcellor" description="Submit your details and CV to be considered for roles we're recruiting for." path="/jobs/apply" />
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="text-center space-y-2">
          <h1 className="text-3xl font-semibold">Looking for work?</h1>
          <p className="text-muted-foreground">Fill in your details, attach your CV and send it over.</p>
        </header>

        <Card className="p-6 border-dashed border-2">
          <Label className="text-sm font-medium flex items-center gap-2">
            <Upload className="h-4 w-4" /> Upload your CV (PDF / DOC)
          </Label>
          <p className="text-xs text-muted-foreground mt-1 mb-3">Up to 6MB. We'll receive it with your details.</p>
          <Input
            type="file"
            accept=".pdf,.doc,.docx"
            disabled={submitting}
            onChange={e => handleCvUpload(e.target.files?.[0] ?? null)}
          />
          {cvFile && (
            <p className="text-xs text-emerald-500 mt-2 flex items-center gap-2">
              <Paperclip className="h-3 w-3" /> {cvFile.name} attached
            </p>
          )}
        </Card>

        <Card className="p-6 space-y-4">
          <Grid>
            <F label="Full name *"><Input value={form.full_name} onChange={e => update("full_name", e.target.value)} /></F>
            <F label="Headline (e.g. Senior plumber)"><Input value={form.headline} onChange={e => update("headline", e.target.value)} /></F>
            <F label="Email"><Input type="email" value={form.email} onChange={e => update("email", e.target.value)} /></F>
            <F label="Phone"><Input value={form.phone} onChange={e => update("phone", e.target.value)} /></F>
            <F label="Location"><Input value={form.location} onChange={e => update("location", e.target.value)} /></F>
            <F label="Years experience"><Input type="number" value={form.years_experience} onChange={e => update("years_experience", e.target.value)} /></F>
            <F label="Current role"><Input value={form.current_role_title} onChange={e => update("current_role_title", e.target.value)} /></F>
            <F label="LinkedIn"><Input value={form.linkedin_url} onChange={e => update("linkedin_url", e.target.value)} /></F>
            <F label="Portfolio / website"><Input value={form.portfolio_url} onChange={e => update("portfolio_url", e.target.value)} /></F>
            <F label="Work type">
              <Select value={form.desired_work_type} onValueChange={v => update("desired_work_type", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["any","permanent","contract","temp","freelance"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
              </Select>
            </F>
            <F label="Arrangement">
              <Select value={form.desired_arrangement} onValueChange={v => update("desired_arrangement", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["any","onsite","hybrid","remote"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
              </Select>
            </F>
            <F label="Right to work in UK">
              <Select value={form.right_to_work} onValueChange={v => update("right_to_work", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(RIGHT_TO_WORK).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </F>
          </Grid>
          <F label="Skills (comma-separated)"><Input value={form.skills} onChange={e => update("skills", e.target.value)} placeholder="React, Node, AWS" /></F>
          <F label="Anything else we should know?"><Textarea rows={4} value={form.notes} onChange={e => update("notes", e.target.value)} /></F>
          <HoneypotField value={honeypotValue} onChange={setHoneypotValue} />
          <Button className="w-full" onClick={submit} disabled={submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Submit Work Profile
          </Button>
        </Card>
      </div>
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{children}</div>;
}
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1"><Label className="text-xs">{label}</Label>{children}</div>;
}
