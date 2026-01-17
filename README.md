# StepAnonymizer v1.0.0

**StepAnonymizer** is a modern, browser-based tool for anonymizing STEP (Standard for the Exchange of Product model data) files, commonly used in CAD/CAM software. It allows you to protect intellectual property by removing or obfuscating sensitive metadata, product names, and property values while maintaining the geometric integrity of the file.

![StepAnonymizer Icon](https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/zap.svg)

## Features

- **🛡️ Secure Processing**: All processing happens locally in your browser. Your files are never uploaded to any server.
- **⚡ Atomic Anonymization**: Smartly detects and replaces sensitive strings throughout the file structure, handling complex relationships between entities.
- **🌳 Structure Viewer**: Visualize the assembly and part structure of your STEP file in an interactive tree view.
- **✏️ Interactive Editing**:
  - Rename parts and assemblies manually.
  - Edit metadata fields (Author, Organization, Description, etc.).
  - Bulk anonymization with generated aliases (e.g., `PART_1`, `ASSEMBLY_2`).
- **📊 Stats & Insights**: Get detailed statistics about the number of parts, assemblies, and properties processed.
- **💾 Export**: Download the fully compliant, anonymized STEP file ready for sharing.

## Tech Stack

- **Framework**: React 18 + Vite
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React

## Getting Started

1.  **Installation**:
    ```bash
    npm install
    ```

2.  **Run Development Server**:
    ```bash
    npm run dev
    ```

3.  **Build for Production**:
    ```bash
    npm run build
    ```

## Usage

1.  **Upload**: Drag & drop your `.stp` or `.step` file into the application.
2.  **Analyze**: Click "Rozpocznij Analizę" (Start Analysis) to parse the file structure.
3.  **Edit**:
    - Use the **Eksport** tab to see stats and download.
    - Use the **Struktura** tab to rename specific parts.
    - Use the **Metadane** tab to clean up header information.
4.  **Download**: Click "Pobierz Plik STEP" to save your anonymized file.

## License

MIT
