// Every form on the site sends its enquiry here. The endpoint emails it to the
// team inbox and stores nothing. Its code is in workers/enquiries.

import { getAffiliateRef } from "@/lib/affiliateRef";

const ENQUIRY_URL = "https://enquiries.riftn.com/";
const MAX_TOTAL_BYTES = 6_000_000;
const MAX_IMAGE_SIDE = 2000;

export const MAX_ENQUIRY_FILES = 10;
export const ENQUIRY_FAILED = "We couldn't send that. Please try again, or call us on 01483 912430.";

export type Enquiry = {
  kind: string;
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  message?: string;
  details?: Record<string, string | number | null | undefined>;
  files?: File[];
  /** Hidden field that only bots fill in. */
  honeypot?: string;
};

export type EnquiryPromptDetail = {
  /** talk: call back. request: free sample. order: a chosen package. */
  mode?: "talk" | "request" | "order";
  packageName?: string;
  billing?: string;
};

/** Opens the enquiry form that App keeps ready on every page. */
export const openEnquiry = (detail: EnquiryPromptDetail = {}) =>
  window.dispatchEvent(new CustomEvent("pixcellor:open-letstalk", { detail }));

const loadImage = (file: File) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("unreadable image")); };
    image.src = url;
  });

/** Phone photos are several MB each, so large images are resized before sending. */
const shrinkImage = async (file: File): Promise<File> => {
  if (!file.type.startsWith("image/")) return file;
  const emailable = /^image\/(png|jpeg|webp)$/.test(file.type);
  if (emailable && file.size < 500_000) return file;
  try {
    const image = await loadImage(file);
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || (emailable && blob.size >= file.size)) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
};

const toBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/** Resolves once the enquiry has been emailed. Throws with a message to show the visitor if it wasn't. */
export async function sendEnquiry({ files = [], honeypot, details = {}, ...contact }: Enquiry): Promise<void> {
  const ready = await Promise.all(files.slice(0, MAX_ENQUIRY_FILES).map(shrinkImage));
  if (ready.reduce((total, file) => total + file.size, 0) > MAX_TOTAL_BYTES) {
    throw new Error("Those files are too big to send together. Remove one, or paste a link to them instead.");
  }

  const body = JSON.stringify({
    ...contact,
    details: { ...details, "Referral code": getAffiliateRef() },
    page: window.location.origin + window.location.pathname,
    hp: honeypot,
    files: await Promise.all(ready.map(async (file) => ({ name: file.name, type: file.type, data: await toBase64(file) }))),
  });

  for (let attempt = 1; ; attempt++) {
    let status = 0;
    try {
      const response = await fetch(ENQUIRY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (response.ok) return;
      status = response.status;
    } catch (error) {
      console.error("enquiry failed to send", error);
    }
    if (status === 429) throw new Error("That's a lot of messages at once. Please wait a minute and try again.");
    const worthRetrying = status === 0 || status >= 500;
    if (!worthRetrying || attempt === 3) throw new Error(ENQUIRY_FAILED);
    await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
  }
}
