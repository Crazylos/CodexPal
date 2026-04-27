# AI Presentation Coach

A clean, minimal web app that records your speech, converts it to text, and provides instant presentation feedback on:

- Clarity
- Confidence
- Structure
- Pacing
- Filler word usage

## Features

- One-click record/stop flow
- Live speech transcription (Web Speech API)
- Transcript with highlighted filler words
- Score cards for each feedback category
- Actionable speaking suggestions

## Run locally

Because microphone permissions generally require a secure context, run this app on localhost:

```bash
python3 -m http.server 8080
```

Then open:

- http://localhost:8080

## Browser support

Speech recognition depends on `SpeechRecognition` / `webkitSpeechRecognition`, best supported in Chromium-based browsers.
