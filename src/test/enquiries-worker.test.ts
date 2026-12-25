import { describe, expect, it, vi } from "vitest";
import worker, { buildEmail } from "../../workers/enquiries/worker.js";

const env = (send = vi.fn().mockResolvedValue({}), allowed = true) => ({
  TO: "team@example.com",
  FROM: "website@example.com",
  EMAIL: { send },
  LIMIT: { limit: async () => ({ success: allowed }) },
});

const post = (body: unknown, origin = "https://pixcellor.com") =>
  new Request("https://enquiries.example.com/", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

describe("enquiries worker", () => {
  it("emails an enquiry to the team, with replies going to the visitor", async () => {
    const e = env();
    const response = await worker.fetch(post({ kind: "Call booking", name: "Sam", email: "sam@example.com", message: "Hi" }), e);
    expect(response.status).toBe(200);
    expect(e.EMAIL.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: "team@example.com", replyTo: "sam@example.com", subject: "Pixcellor call booking: Sam" }),
    );
  });

  it("only answers Pixcellor's own site", async () => {
    const e = env();
    expect((await worker.fetch(post({ name: "Sam" }, "https://example.com"), e)).status).toBe(403);
    expect(e.EMAIL.send).not.toHaveBeenCalled();
  });

  it("drops bots, empty enquiries and floods", async () => {
    const e = env();
    expect((await worker.fetch(post({ name: "Sam", hp: "x" }), e)).status).toBe(200);
    expect((await worker.fetch(post({ message: "no contact" }), e)).status).toBe(400);
    expect(e.EMAIL.send).not.toHaveBeenCalled();
    expect((await worker.fetch(post({ name: "Sam" }), env(vi.fn(), false))).status).toBe(429);
  });

  it("reports a failed send so the visitor can try again", async () => {
    const e = env(vi.fn().mockRejectedValue(new Error("down")));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await worker.fetch(post({ name: "Sam" }), e)).status).toBe(502);
  });

  it("keeps line breaks out of the subject and unsafe files out of the email", () => {
    const email = buildEmail({
      name: "Sam\r\nBcc: someone@example.com",
      files: [
        { name: "a.exe", type: "application/x-msdownload", data: "AAAA" },
        { name: "cv.pdf", type: "application/pdf", data: "AAAA" },
      ],
    });
    expect(email?.subject).not.toMatch(/[\r\n]/);
    expect(email?.attachments?.map((file: { filename: string }) => file.filename)).toEqual(["cv.pdf"]);
  });
});
