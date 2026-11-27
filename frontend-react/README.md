# Fishy AI — Frontend (React + Vite + TypeScript)

Clean, minimal, ChatGPT-inspired conversational AI interface for **Fishy AI — Your intelligent AI companion**.

## Design Philosophy

- **Clean & Minimal**: Whitespace-driven, distraction-free conversational canvas centered around the chat experience.
- **Ocean-Teal Accents**: Soft ocean-teal accents (`#0D9488`) combined with high-contrast, eye-friendly light (`#FFFFFF`, `#F9F9F9`) and dark (`#212121`, `#171717`) themes.
- **On-Demand Intelligence**: Enterprise firewall inspection details are accessible on-demand in a smooth slide-over sheet rather than cluttering the screen.
- **Responsive & Accessible**: Collapsible sidebar on desktop, slide-out drawer on mobile, and full keyboard navigation support.

## Features

- **ChatGPT-Inspired Conversational UI**: Centered chat stream with auto-expanding composer, smooth markdown rendering, syntax-highlighted code blocks with one-click copy, and regeneration/stop controls.
- **Curated Welcome Screen**: Centered hero with abstract geometric fish logo, friendly tagline, and 6 quick-action suggestion chips.
- **Conversation Organization**: Chats grouped by *Today*, *Yesterday*, *Previous 7 Days*, and *Older*; contextual menus for Rename, Archive, and Permanent Deletion.
- **OpenRouter Model Selector**: Switch between configured AI models dynamically from the top bar or message composer.
- **Incognito Privacy Mode**: Private sessions with zero database persistence, highlighted by an amber privacy shield.
- **Settings Modal**: Comprehensive dialog with General, Personalization, Advanced, and About tabs.
- **Full-Text Search & Archive Management**: Search conversations by title or manage archived conversations with one click.

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Base URL of the backend API | `http://localhost:8000` |

## Local Development

```bash
npm install
npm run dev
```

The application will be available at `http://localhost:5173`.

## Production Build

```bash
npm run build
```
Generates production assets in `dist/`.
