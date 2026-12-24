import assert from "node:assert/strict";
import test from "node:test";
import { loadResumePassages, parseResume, retrieveEmbeddedPassages } from "./rag.mjs";

test("resume parser retains section names and useful factual passages", async () => {
  const passages = await loadResumePassages();
  assert.ok(passages.some(({ section }) => section === "EDUCATION"));
  assert.ok(passages.some(({ text }) => text.includes("FaceNet")));
  assert.ok(passages.some(({ text }) => text.includes("800ms")));
});

test("semantic retrieval ranks by vector similarity rather than exact keyword overlap", async () => {
  const passages = await loadResumePassages();
  const indexed = passages.map((passage, index) => ({
    ...passage,
    embedding: passage.section === "EXPERIENCE" ? [1, 0] : [0, 1],
  }));
  const results = retrieveEmbeddedPassages([1, 0], indexed);

  assert.equal(results[0]?.section, "EXPERIENCE");
  assert.equal(results.length, 1);
  assert.equal(results[0]?.score, 1);
});

test("semantic retrieval excludes passages below the relevance threshold", async () => {
  const passages = [
    { section: "Relevant", text: "Relevant evidence", embedding: [1, 0] },
    { section: "Unrelated", text: "Unrelated evidence", embedding: [0, 1] },
    { section: "Weak", text: "Weakly similar evidence", embedding: [0.2, Math.sqrt(0.96)] },
  ];
  const results = retrieveEmbeddedPassages([1, 0], passages);

  assert.deepEqual(results.map(({ section }) => section), ["Relevant"]);
});

test("resume parser removes comments and formatting commands", () => {
  const passages = parseResume(String.raw`\\begin{document}
\\section*{EXPERIENCE}
\\textbf{Engineer}\\
Worked on \textit{Spring Boot} APIs. % Ignore this note
\\end{document}`);

  assert.equal(passages[0]?.section, "EXPERIENCE");
  assert.ok(passages[0]?.text.includes("Spring Boot"));
  assert.ok(!passages[0]?.text.includes("Ignore this note"));
});

test("semantic retrieval returns no passages when no vector passes threshold", () => {
  const passages = [{ section: "Experience", text: "Backend work", embedding: [0, 1] }];

  assert.deepEqual(retrieveEmbeddedPassages([1, 0], passages), []);
});