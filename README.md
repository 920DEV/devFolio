# Dev's Portfolio

## Resume assistant

The avatar's assistant uses Gemini Embeddings to semantically retrieve relevant passages from `public/Dev_Choudhary_Resume.tex`, then gives only those passages to Gemini Flash to compose a concise answer. The résumé embeddings are created in one batch and cached in server memory for the lifetime of the process. Answers include the résumé sections used as evidence. Questions with no sufficiently relevant passages receive a fixed "not found" answer without calling the answer-generation model.

The embedding index is generated on first use; no vector database or manual training job is required for this small résumé corpus. Restart the server after updating the résumé so its cached index is rebuilt.

### Deployment with Gemini

Create a Gemini API key, then configure these variables in your hosting provider's server environment (Render Environment or Hostinger Node.js app variables):

```text
GEMINI_API_KEY=your-server-side-key
GEMINI_MODEL=gemini-flash-latest
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
```

The app reads the key only in the Node server. Never add it to frontend code, use a `VITE_` variable name for it, or commit a real key. `.env` is ignored by Git and is only a local-development convenience. For deployment, set secrets in the hosting dashboard. Build with `npm run build` and start with `npm start`. The Node server serves the built frontend and handles `/api/ask` on the same domain; it needs outbound HTTPS access to Google's Generative Language API. `PORT` is read from the hosting environment.

The assistant creates semantic vectors from `public/Dev_Choudhary_Resume.tex` with Gemini Embeddings, retrieves the closest passages for each question, and asks Gemini Flash to answer from those excerpts. It does not train or fine-tune Gemini. When no passage passes the relevance threshold, the server returns a fixed not-found response instead of asking the answer model to guess. Add verified information to the résumé source to cover more recruiter questions.

### Checks

Run `npm test` for the résumé parser and retrieval tests, and `npm run build` for the production build.