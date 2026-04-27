# PresentPal — AI Presentation Coach

PresentPal is a clean, multi-page web app for practicing presentations.

## Pages

- **Homepage (`index.html`)**: landing page with quick actions
- **Coach (`coach.html`)**: record, transcribe, and analyze a session
- **Dashboard (`dashboard.html`)**: view and manage saved recordings

## Core Features

- Microphone recording/transcription via Web Speech API
- Feedback scores for clarity, confidence, structure, and pacing
- Filler-word highlighting in transcript
- Actionable suggestions for improvement
- Local dashboard that stores recent sessions in browser localStorage

## Run locally

```bash
python3 -m http.server 8080
```

Open:

- http://localhost:8080

## Browser note

For the best microphone and speech recognition support, use Chrome or Edge.
