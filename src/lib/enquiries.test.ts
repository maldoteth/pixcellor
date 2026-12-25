import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ENQUIRY_FAILED, sendEnquiry } from "./enquiries";

const respond = (status: number) => new Response("{}", { status });

describe("sendEnquiry", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("sends the contact details, answers and files", async () => {
    vi.useRealTimers();
    fetchMock.mockResolvedValue(respond(200));
    await sendEnquiry({
      kind: "Job application",
      name: "Sam",
      email: "sam@example.com",
      details: { Skills: "React" },
      files: [new File(["hello"], "cv.pdf", { type: "application/pdf" })],
    });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toMatchObject({ kind: "Job application", name: "Sam", email: "sam@example.com" });
    expect(body.details.Skills).toBe("React");
    expect(body.files).toEqual([{ name: "cv.pdf", type: "application/pdf", data: btoa("hello") }]);
  });

  it("tries again after a server error", async () => {
    fetchMock.mockResolvedValueOnce(respond(502)).mockResolvedValueOnce(respond(200));
    const sending = sendEnquiry({ kind: "Enquiry", name: "Sam" });
    await vi.runAllTimersAsync();
    await sending;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("tells the visitor when it could not be sent", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockRejectedValue(new TypeError("offline"));
    const sending = expect(sendEnquiry({ kind: "Enquiry", name: "Sam" })).rejects.toThrow(ENQUIRY_FAILED);
    await vi.runAllTimersAsync();
    await sending;
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not retry a rejected enquiry", async () => {
    fetchMock.mockResolvedValue(respond(400));
    await expect(sendEnquiry({ kind: "Enquiry" })).rejects.toThrow(ENQUIRY_FAILED);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuses files that are too big to email", async () => {
    const big = new File([new Uint8Array(6_100_000)], "cv.pdf", { type: "application/pdf" });
    await expect(sendEnquiry({ kind: "Enquiry", name: "Sam", files: [big] })).rejects.toThrow(/too big/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
