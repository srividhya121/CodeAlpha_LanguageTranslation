# Lingua — Language Translation Tool

A React + Vite app that translates text across 10 languages using the
free MyMemory translation API (no API key required).

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

## How it works

1. You type text and pick a source + target language.
2. Clicking Translate sends the text to MyMemory's API.
3. The translated text comes back and is shown on screen.
4. Optional: copy the result, or have the browser read it aloud.

## Features

- 10 languages including Hindi, Telugu, Tamil
- Swap languages with one click
- Copy to clipboard
- Text-to-speech (uses the browser's built-in voice, no extra API)
- Loading and error states

## Upgrading to Google Translate later

The only thing you'd change is the `handleTranslate` function in
`src/App.jsx`. Swap the MyMemory URL for a call to your own backend
endpoint (Express), which then calls Google with a secret key kept on
the server — never in this frontend code.
