# Vocalize - Premium Text-to-Speech Web App

Vocalize is a high-quality, fully customizable Text-to-Speech (TTS) web application. It features a sleek, premium dark/light mode interface and utilizes Microsoft's Edge TTS neural engine to generate incredibly lifelike voice audio.

## ✨ Features

- **High-Quality Neural Voices:** Access hundreds of natural-sounding voices across various languages and locales.
- **Voice Avatars:** Visually distinguish between voices with custom character avatars.
- **Settings Tabs:** Easily navigate and manage configurations using an intuitive tabbed interface.
- **Two Editor Modes:**
  - **Single Mode:** Generate audio from a single block of text.
  - **Dialogue Mode:** Create multi-character conversations. Assign a unique voice to each character, and the backend will seamlessly stitch the dialogue together into a single audio file!
- **Karaoke Text Highlighting:** In Single mode, the text editor transforms into a playback view that highlights sentences and words in real-time as the audio plays.
- **Session History:** Automatically saves a history of your generated audio clips. Replay, download, or delete previous generations without losing your work.
- **Voice Presets:** Save your favorite combinations of Voice, Speed, Pitch, and Volume to your browser's local storage for instant access later.
- **Customization Sliders:** Fine-tune the speed, pitch, and volume of your generated speech.

## 🛠️ Technology Stack

- **Frontend:** React, Vite, Lucide React (for icons), Vanilla CSS.
- **Backend:** Python, FastAPI, Uvicorn, `edge-tts` (for generating speech and WordBoundary metadata).

## 🚀 How to Run Locally

To run this application, you will need to start both the Python backend server and the Vite frontend server.

### 1. Start the Backend

Open a terminal in the `backend` folder and run the following commands:

```bash
# Install the required Python dependencies
pip install fastapi uvicorn edge-tts pydantic

# Start the FastAPI server on port 8000
uvicorn main:app --reload
```
The backend API will be available at `http://localhost:8000`.

### 2. Start the Frontend

Open a second terminal in the `frontend` folder and run the following commands:

```bash
# Install Node modules
npm install

# Start the Vite development server
npm run dev
```
The frontend application will be available at `http://localhost:5173` (or the port specified by Vite).

## 📂 Project Structure
- `/backend/main.py`: The FastAPI server. Handles text-to-speech generation, metadata tracking, and dialogue stitching.
- `/frontend/src/App.jsx`: The main React application containing the UI, state management, and media player logic.
- `/frontend/src/index.css`: The styling engine, featuring a comprehensive design system with CSS variables for light/dark theming.

## 🤝 Contributing
Contributions, issues, and feature requests are welcome!

## 📜 License
This project is open-source and available under the [MIT License](LICENSE).
