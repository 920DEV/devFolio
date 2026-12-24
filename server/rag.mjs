import { readFile } from "node:fs/promises";

const resumePath = new URL("../public/Dev_Choudhary_Resume.tex", import.meta.url);
export const MIN_RETRIEVAL_SCORE = 0.38;

function cleanLatex(value) {
  return value
    .replace(/\\href\{([^{}]*)\}\{([^{}]*)\}/g, "$2 ($1)")
    .replace(/\\(?:textbf|textit|texttt|emph)\{([^{}]*)\}/g, "$1")
    .replace(/\\begin\{itemize\}|\\end\{itemize\}/g, "")
    .replace(/\\item\s*/g, "- ")
    .replace(/\\vspace\*?\{[^{}]*\}/g, "")
    .replace(/\\(?:LARGE|large|bfseries|hfill|small|normalsize|sffamily|rmfamily)\b/g, "")
    .replace(/\\&/g, "and")
    .replace(/\\%/g, "%")
    .replace(/\\#/g, "#")
    .replace(/\\_/g, "_")
    .replace(/\\\s*/g, " ")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseResume(source) {
  const document = source
    .split("\\begin{document}")[1]
    ?.split("\\end{document}")[0] ?? source;
  const lines = document
    .split("\n")
    .map((line) => line.replace(/%.*/, "").trim())
    .filter(Boolean);
  const passages = [];
  let section = "Profile";
  let current = [];

  const flush = () => {
    const text = cleanLatex(current.join(" "));
    if (text.length > 24) passages.push({ section, text });
    current = [];
  };

  for (const line of lines) {
    const heading = line.match(/\\section\*?\{([^{}]+)\}/);
    if (heading) {
      flush();
      section = cleanLatex(heading[1]);
      continue;
    }
    if (/^\\(?:documentclass|usepackage|pagenumbering|setlength|setlist|linespread|definecolor|titleformat|titlespacing)/.test(line)) {
      continue;
    }
    current.push(line.replace(/\\\\/g, " "));
  }
  flush();

  const name = document.match(/\\bfseries\s+([^}]+)/)?.[1];
  const profile = passages.find((passage) => passage.section === "Profile");
  if (name && profile) {
      profile.text = `Name: ${cleanLatex(name)}. ${profile.text.replace(cleanLatex(name), "").trim()}`;
  }

  return passages.map((passage, index) => ({ ...passage, id: index }));
}

export async function loadResumePassages() {
  return parseResume(await readFile(resumePath, "utf8"));
}

export function cosineSimilarity(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length || left.length === 0) {
    return -1;
  }

  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    dotProduct += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }

  if (leftMagnitude === 0 || rightMagnitude === 0) return -1;
  return dotProduct / Math.sqrt(leftMagnitude * rightMagnitude);
}

export function retrieveEmbeddedPassages(queryEmbedding, passages, limit = 4, minScore = MIN_RETRIEVAL_SCORE) {
  return passages
    .map((passage) => ({
      ...passage,
      score: cosineSimilarity(queryEmbedding, passage.embedding),
    }))
    .filter((passage) => passage.score >= minScore)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}