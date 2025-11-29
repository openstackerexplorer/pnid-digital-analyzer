
# P&ID Digitizer AI

A professional Digital Twin editor for Piping and Instrumentation Diagrams (P&IDs). This application uses Google's Gemini 2.5 Flash and Gemini 3 Pro models to extract components, trace flow lines, and validate engineering designs against safety standards.

![App Screenshot](https://via.placeholder.com/800x450?text=P%26ID+Digitizer+Preview)

## Features

-   **AI Digitization**: Upload a PDF P&ID and instantly convert it into a structured, editable digital model.
-   **Smart Extraction**: Identifies Valves, Pumps, Tanks, Instruments, and Extracts Line Numbers (Tags).
-   **Interactive Editor**:
    -   Drag and drop components to correct layout.
    -   Draw, connect, and reroute piping lines.
    -   Edit metadata (Tags, Types, Descriptions).
-   **Validation Agent**: An autonomous AI agent (Gemini 3 Pro) reviews your design for safety violations (e.g., missing relief valves) based on customizable rules.
-   **Export**: Download the digital twin as a structured JSON file.

## Prerequisites

-   Node.js (v18 or higher)
-   A Google Gemini API Key (Paid tier required for Veo/Imagen features, free tier works for Text/Vision).

## Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/yourusername/pid-digitizer-ai.git
    cd pid-digitizer-ai
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Set up your environment variables:
    ```bash
    cp .env.example .env
    ```
    Open `.env` and paste your Gemini API Key. You can name the variable `API_KEY` or `VITE_API_KEY`:
    ```env
    API_KEY=AIzaSy...
    ```

4.  Start the development server:
    ```bash
    npm run dev
    ```

5.  Open your browser at `http://localhost:5173`.

## Tech Stack

-   **Frontend**: React, TypeScript, Tailwind CSS, D3.js
-   **AI**: Google GenAI SDK (`gemini-2.5-flash` for vision, `gemini-3-pro` for reasoning)
-   **Build**: Vite

## Usage

1.  **Upload**: Drag and drop a P&ID PDF file onto the landing page.
2.  **Edit**:
    -   Use the **Move Tool** to adjust component positions.
    -   Use the **Connect Tool** to draw missing lines.
    -   Click any element to edit its Label or Type in the right-hand panel.
3.  **Validate**: Click "Safety Check" to run the AI auditor against your custom rules (configured in the Config menu).
4.  **Export**: Click "Export" to save the JSON data.

## License

MIT
