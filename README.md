Evident

AI-powered real-time debate fact-checking and evidence verification platform.

Evident helps users verify factual claims in real time by extracting factual statements, retrieving evidence from trusted sources, and classifying each claim with an explainable verdict.

✨ Features
🎙️ Real-time speech transcription
🔍 Automatic factual claim extraction
🧠 AI-powered claim verification
📚 Evidence retrieval from trusted sources
⚖️ Multi-level verdict classification
📄 Explainable evidence with citations
🚀 Modern monorepo architecture
🔌 Provider abstraction for AI, Speech, and Search
🧪 Comprehensive automated test suite
Verdict Categories

Every factual claim is classified as one of:

✅ True
🟢 Mostly True
🟡 Partly True
🟠 Misleading
🔴 False
⚫ Not Enough Evidence
Tech Stack
Frontend
Next.js
React
TypeScript
Tailwind CSS
Backend
Node.js
NestJS
PostgreSQL
Prisma ORM
AI
OpenAI
Modular AI Provider Architecture
Retrieval-Augmented Verification (RAG)
Infrastructure
Turborepo
pnpm Workspaces
Docker
GitHub Actions
Project Structure
apps/
  api/            # Backend API
  web/            # Next.js Frontend

packages/
  ai/             # AI providers
  speech/         # Speech providers
  shared/         # Shared types/utilities
  verification/   # Verification engine
  database/       # Database models
  ...
Verification Pipeline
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
Development
Clone the repository
git clone https://github.com/<your-username>/evident.git

cd evident
Install dependencies
pnpm install
Configure environment

Create a .env file:

DATABASE_URL=postgresql://postgres:password@localhost:5432/evident

OPENAI_API_KEY=your_key_here
Run database migrations
pnpm prisma migrate dev
Start development
pnpm dev
Running Tests
pnpm test

Type checking

pnpm typecheck

Lint

pnpm lint

Format

pnpm format
Architecture

Evident follows modern software engineering principles including:

Clean Architecture
Domain-Driven Design (DDD)
Dependency Injection
Provider-based abstractions
Modular monorepo design
Test-driven development
Current Capabilities
Real-time claim extraction
Conversational filtering
Pronoun resolution
Compound claim handling
AI-assisted verification
Evidence retrieval
Confidence scoring
Structured diagnostics
Automated regression testing
Roadmap
Live debate mode
Multi-language support
Streaming verification
Browser extension
Mobile application
Public API
Team collaboration
User feedback & claim correction
Contributing

Contributions, feature requests, and bug reports are welcome.

Fork the repository
Create a feature branch
Commit your changes
Open a Pull Request
License

This project is licensed under the MIT License.

Acknowledgements

Evident builds upon advancements in modern AI, retrieval-augmented generation (RAG), natural language processing, and open-source software. Thanks to the communities and organizations that maintain the tools and research that make projects like this possible.
