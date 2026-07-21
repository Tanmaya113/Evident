# Evident

> **AI-powered real-time debate fact-checking and evidence verification
> platform.**

Evident helps users verify factual claims in real time by extracting
factual statements, retrieving evidence from trusted sources, and
classifying each claim with an explainable verdict.

------------------------------------------------------------------------

## ✨ Features

-   🎙️ Real-time speech transcription
-   🔍 Automatic factual claim extraction
-   🧠 AI-powered claim verification
-   📚 Evidence retrieval from trusted sources
-   ⚖️ Multi-level verdict classification
-   📄 Explainable evidence with citations
-   🚀 Modern monorepo architecture
-   🔌 Provider abstraction for AI, Speech, and Search
-   🧪 Comprehensive automated test suite

------------------------------------------------------------------------

## Verdict Categories

Every factual claim is classified as one of:

-   ✅ True
-   🟢 Mostly True
-   🟡 Partly True
-   🟠 Misleading
-   🔴 False
-   ⚫ Not Enough Evidence

------------------------------------------------------------------------

## Tech Stack

### Frontend

-   Next.js
-   React
-   TypeScript
-   Tailwind CSS

### Backend

-   Node.js
-   NestJS
-   PostgreSQL
-   Prisma ORM

### AI

-   OpenAI
-   Modular AI Provider Architecture
-   Retrieval-Augmented Generation (RAG)

### Infrastructure

-   Turborepo
-   pnpm Workspaces
-   Docker
-   GitHub Actions

------------------------------------------------------------------------

## Project Structure

``` text
apps/
├── api/            # Backend API
└── web/            # Next.js Frontend

packages/
├── ai/             # AI providers
├── speech/         # Speech providers
├── verification/   # Verification engine
├── database/       # Database models
└── shared/         # Shared types & utilities
```

------------------------------------------------------------------------

## Verification Pipeline

``` text
Speech
    │
    ▼
Speech-to-Text
    │
    ▼
Claim Extraction
    │
    ▼
Claim Classification
    │
    ▼
Claim Normalization
    │
    ▼
Evidence Retrieval
    │
    ▼
AI Verification
    │
    ▼
Verdict Aggregation
    │
    ▼
Evidence & Explanation
```

------------------------------------------------------------------------

## Getting Started

### Clone the repository

``` bash
git clone https://github.com/<your-username>/evident.git
cd evident
```

### Install dependencies

``` bash
pnpm install
```

### Configure environment

Create a `.env` file:

``` env
DATABASE_URL=postgresql://postgres:password@localhost:5432/evident
OPENAI_API_KEY=your_openai_api_key
```

### Run database migrations

``` bash
pnpm prisma migrate dev
```

### Start the development server

``` bash
pnpm dev
```

------------------------------------------------------------------------

## Development Commands

``` bash
pnpm test        # Run tests
pnpm lint        # Lint project
pnpm typecheck   # Type checking
pnpm format      # Format code
```

------------------------------------------------------------------------

## Architecture

Evident follows modern engineering principles:

-   Clean Architecture
-   Domain-Driven Design (DDD)
-   Dependency Injection
-   Provider-based abstractions
-   Modular Monorepo
-   Test-Driven Development

------------------------------------------------------------------------

## Current Capabilities

-   Real-time claim extraction
-   Conversational filtering
-   Pronoun resolution
-   Compound claim handling
-   AI-assisted verification
-   Evidence retrieval
-   Confidence scoring
-   Structured diagnostics
-   Automated regression testing

------------------------------------------------------------------------

## Roadmap

-   Live debate mode
-   Multi-language support
-   Streaming verification
-   Browser extension
-   Mobile application
-   Public API
-   Team collaboration

------------------------------------------------------------------------

## Contributing

Contributions are welcome!

1.  Fork the repository.
2.  Create a feature branch.
3.  Commit your changes.
4.  Open a Pull Request.

------------------------------------------------------------------------

## License

This project is licensed under the MIT License.
