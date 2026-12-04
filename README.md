<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your Asteria app

This app uses a Node.js server for Gemini requests. Deploy it to a Node.js-capable host; a static-only deployment cannot keep the Gemini API key private.

View your app in AI Studio: https://ai.studio/apps/5899446f-10c0-4dab-b773-603cb566dc11

## Run Locally

**Prerequisites:** Node.js


1. Install dependencies:
   `npm install`
2. Set `GEMINI_API_KEY` in an untracked `.env.local` file (see [.env.example](.env.example)). The key is read only by the server; do not add it to Vite client configuration or `VITE_*` variables.
3. Run the app and server together:
   `npm run dev`

For production, build the frontend with `npm run build`, then run `npm start` with `GEMINI_API_KEY` configured in the hosting provider's server-side environment. The Node.js server serves the frontend and handles `/api/gemini/*` requests.
