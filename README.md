# Last Mile Guardian

A healthcare web app designed for elderly users to manage medicine schedules safely.

## Features

- **Prescription Upload**: Upload prescription images and extract medicine information
- **Medicine Cards**: View medicines with timing icons (morning/afternoon/night) and food instructions
- **Safety Alerts**: Drug interaction detection with visual warnings
- **Voice Instructions**: Read medicine instructions aloud (English/Telugu)
- **Caregiver Mode**: Notify caregivers of missed doses
- **Health Score**: Track adherence and safety metrics
- **Weekly Adherence Tracker**: Visual calendar showing completion status

## Getting Started

### Prerequisites

- Node.js 18+ 
- pnpm (recommended) or npm

### Installation

1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/last-mile-guardian.git
cd last-mile-guardian
```

2. Install dependencies:
```bash
pnpm install
```

3. Create a `.env.local` file (optional - for AI features):
```env
OPENAI_API_KEY=your_openai_api_key_here
```

4. Run the development server:
```bash
pnpm dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui
- **Icons**: Lucide React
- **AI**: OpenAI GPT-4o-mini (optional, has fallback)

## Project Structure

```
├── app/
│   ├── api/analyze/     # Prescription analysis API
│   ├── dashboard/       # Medicine dashboard page
│   ├── globals.css      # Global styles & theme
│   ├── layout.tsx       # Root layout
│   └── page.tsx         # Upload page
├── components/
│   ├── ui/              # shadcn/ui components
│   ├── adherence-tracker.tsx
│   ├── alert-box.tsx
│   ├── confidence-indicator.tsx
│   ├── health-score.tsx
│   ├── medicine-card.tsx
│   ├── risk-explanation.tsx
│   ├── step-flow.tsx
│   ├── upload-card.tsx
│   └── voice-button.tsx
└── lib/
    ├── types.ts         # TypeScript types
    └── utils.ts         # Utility functions
```

## Demo Flow

1. Upload a prescription image
2. Click "Extract Text" to simulate OCR
3. Click "Analyze Prescription" to view medicine plan
4. Click "Simulate Wrong Combination" to see safety alerts
5. Enable Caregiver Mode and click "Simulate Missed Dose"
6. Use voice button to read instructions aloud

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | No | OpenAI API key for AI analysis (has fallback) |

## Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/last-mile-guardian)

## License

MIT
