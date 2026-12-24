import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { after, before, test } from "node:test";

const originalFetch = globalThis.fetch;
const originalApiKey = process.env.GEMINI_API_KEY;
const dimensions = 3072;
const relevantVector = Array.from({ length: dimensions }, (_, index) => index === 0 ? 1 : 0);
const unrelatedVector = Array.from({ length: dimensions }, (_, index) => index === 2 ? 1 : 0);
let queryVector = relevantVector;
let handleApiRequest;
let embeddingBatchCount = 0;
let generationCount = 0;
let generationContext = "";
let requestTaskTypes = [];

before(async () => {
  process.env.GEMINI_API_KEY = "test-only-key";
  ({ handleApiRequest } = await import("./api.mjs"));
  globalThis.fetch = async (url, options) => {
    const endpoint = String(url);
    const body = JSON.parse(options.body);

    if (endpoint.includes(":batchEmbedContents")) {
      embeddingBatchCount += 1;
      requestTaskTypes.push(...body.requests.map(({ embedContentConfig }) => embedContentConfig.taskType));
      return new Response(JSON.stringify({
        embeddings: body.requests.map(({ content }) => ({
          values: content.parts[0].text.includes("800ms") ? relevantVector : relevantVector.map((_, index) => index === 1 ? 1 : 0),
        })),
      }), { status: 200 });
    }

    if (endpoint.includes(":embedContent")) {
      requestTaskTypes.push(body.embedContentConfig.taskType);
      return new Response(JSON.stringify({ embedding: { values: queryVector } }), { status: 200 });
    }

    if (endpoint.includes(":generateContent")) {
      generationCount += 1;
      generationContext = body.contents[0].parts[0].text;
      return new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: "Latency improved from 800ms to 300ms." }] } }],
      }), { status: 200 });
    }

    throw new Error(`Unexpected Gemini endpoint: ${endpoint}`);
  };
});

after(() => {
  globalThis.fetch = originalFetch;
  if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalApiKey;
});

async function ask(question, remoteAddress) {
  const request = Readable.from([JSON.stringify({ question })]);
  request.url = "/api/ask";
  request.method = "POST";
  request.socket = { remoteAddress };

  let status;
  let result;
  const response = {
    writeHead(code) {
      status = code;
    },
    end(body) {
      result = JSON.parse(body);
    },
  };

  await handleApiRequest(request, response);
  return { status, result };
}

test("API generates from semantically retrieved evidence and skips weak matches", async () => {
  const relevant = await ask("What performance improvement did he make to database writes?", "semantic-test-client");

  assert.equal(relevant.status, 200);
  assert.equal(relevant.result.sources[0]?.section, "EXPERIENCE");
  assert.match(generationContext, /800ms/);
  assert.doesNotMatch(generationContext, /Bachelor of Computer Applications/);
  assert.equal(requestTaskTypes.filter((taskType) => taskType === "RETRIEVAL_QUERY").length, 1);
  assert.ok(requestTaskTypes.filter((taskType) => taskType === "RETRIEVAL_DOCUMENT").length > 0);
  assert.equal(embeddingBatchCount, 1);
  assert.equal(generationCount, 1);

  queryVector = unrelatedVector;
  const unrelated = await ask("Tell me about ocean sailing", "semantic-test-client");

  assert.equal(unrelated.status, 200);
  assert.deepEqual(unrelated.result.sources, []);
  assert.match(unrelated.result.answer, /couldn't find/i);
  assert.equal(embeddingBatchCount, 1);
  assert.equal(generationCount, 1);
});