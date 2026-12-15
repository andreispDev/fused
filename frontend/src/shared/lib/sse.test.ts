import { describe, expect, it } from "vitest";
import { readSseMessages, type SseMessage } from "./sse";

function streamOf(...chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

async function collect(stream: ReadableStream<Uint8Array>): Promise<SseMessage[]> {
  const messages: SseMessage[] = [];
  for await (const message of readSseMessages(stream)) messages.push(message);
  return messages;
}

describe("readSseMessages", () => {
  it("reads several events from one chunk", async () => {
    const stream = streamOf('event: token\ndata: {"text":"Hi"}\n\nevent: done\ndata: {}\n\n');

    expect(await collect(stream)).toEqual([
      { event: "token", data: '{"text":"Hi"}' },
      { event: "done", data: "{}" },
    ]);
  });

  it("joins an event that is split across chunks", async () => {
    const stream = streamOf("event: tok", 'en\ndata: {"text":', '"Hello"}\n', "\n");

    expect(await collect(stream)).toEqual([{ event: "token", data: '{"text":"Hello"}' }]);
  });

  it("handles Windows line endings and multi-byte characters split across chunks", async () => {
    const bytes = new TextEncoder().encode('event: token\r\ndata: {"text":"🧭"}\r\n\r\n');
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, 30));
        controller.enqueue(bytes.slice(30));
        controller.close();
      },
    });

    expect(await collect(stream)).toEqual([{ event: "token", data: '{"text":"🧭"}' }]);
  });

  it("ignores an unfinished event at the end", async () => {
    expect(await collect(streamOf("event: token\ndata: {}"))).toEqual([]);
  });
});
