Evident Engineering Handbook
Project: Evident
Document ID: EVD-HBK-001
Version: 1.0
Status: Living Document
Owner: Tanmaya Raghuwanshi
Created: July 2026
Last Updated: July 2026

---

Purpose
The Engineering Handbook defines the principles, standards, architectural philosophy, and engineering practices used throughout the Evident platform.
Unlike implementation documents, this handbook focuses on how engineering decisions are made rather than how individual features are implemented.
Every contributor should understand and follow this handbook before making architectural or implementation changes.

---

Vision
Evident is not a collection of AI features.
It is a modular platform for evidence-based claim verification.
Every architectural decision should prioritize maintainability, extensibility, transparency, and long-term sustainability over short-term convenience.

---

Engineering Philosophy
Build Platforms, Not Features
Features solve today’s problems.
Platforms solve tomorrow’s problems.
Every subsystem should be designed to support future expansion without requiring fundamental redesign.

---

Deterministic Before AI
If a problem can be solved reliably using conventional software engineering, prefer deterministic code over AI.
Artificial intelligence should only be used where reasoning, language understanding, or contextual interpretation is required.

---

AI Assists. Software Controls.
AI performs reasoning.
Software performs orchestration.
Business rules, validation, workflows, permissions, and persistence remain under deterministic application control.

---

Design for Replacement
Every major subsystem should be replaceable.
Examples:
• AI providers
• Verification engines
• Speech providers
• Storage providers
• Authentication providers
Replacing one subsystem should not require redesigning unrelated parts of the platform.

---

Core Architectural Principles
Single Responsibility
Every Engine owns exactly one business capability.
Examples:
• Session Engine
• Timeline Engine
• Verification Engine
• Report Engine
• Privacy Engine
Responsibilities must never overlap.

---

Modular by Design
Every Engine communicates through clearly defined interfaces.
Internal implementation details remain private.

---

Loose Coupling
Engines should know as little as possible about each other.
Communication should occur through well-defined contracts and events.

---

High Cohesion
Related logic belongs together.
Unrelated logic belongs elsewhere.

---

Event-Driven Where Appropriate
Long-running workflows should communicate using events instead of tightly coupled method chains.
Examples:
• TranscriptGenerated
• ClaimDetected
• ClaimVerified
• ReportGenerated

---

Asynchronous by Default
Any operation expected to exceed normal interactive response times should execute in the background.
Examples:
• Video processing
• Podcast analysis
• Report generation
Real-time communication is reserved for live verification.

---

AI Engineering Principles
AI Gateway Only
No Engine communicates directly with an AI provider.
All requests pass through the AI Gateway.

---

Structured Outputs
Every AI response must conform to a predefined schema.
Free-form text must never be parsed for application logic.

---

Prompt Versioning
Prompts are treated as application assets.
They are version controlled, reviewed, and documented.
Prompts never exist as hardcoded strings inside application logic.

---

Provider Independence
Business logic must remain independent of any AI vendor.
Supported providers may change without affecting application behavior.

---

Human Transparency
Users should always understand:
• Why a verdict was produced.
• What evidence supports it.
• How confident the system is.
• Which sources were considered.

---

Privacy Principles
Privacy is a core product feature.
Users remain in control of:
• Audio recordings
• Uploaded files
• Transcripts
• Verification history
• Data retention
The platform should collect only the information necessary to provide its services.

---

Security Principles
• Secrets never leave the backend.
• API keys are never exposed.
• Every external request is authenticated.
• Every sensitive action is authorized.
• All communication uses encrypted transport.

---

Engineering Standards
Type Safety
TypeScript should be used wherever possible.
Shared types should be centralized and reused across the platform.

---

Validation
Every external input must be validated.
Every AI response must be validated.
Every API request must be validated.

---

Error Handling
Failures should be expected.
Applications should fail gracefully.
Recoverable failures should trigger retries rather than application crashes.

---

Observability
Every important operation should be measurable.
Examples:
• API latency
• AI latency
• Token usage
• Cost
• Queue length
• Processing duration
• Failure rates

---

Repository Standards
Documentation is maintained alongside implementation.
Every feature should include:
• Requirements
• Architecture
• Tests
• Documentation
Code without documentation is considered incomplete.

---

Naming Conventions
The following terminology should remain consistent across documentation and implementation.
Preferred Term Avoid
Evident Core Engine Backend
AI Gateway AI Service
Verification Engine Fact Checker
Session Engine Session Manager
Timeline Engine Timeline Service
Report Engine Report Generator
Privacy Engine Privacy Module
Evident Verification Pipeline (EVP) AI Pipeline

---

Documentation Principles
Every document should answer one primary question.
Document Primary Question
PRD Why are we building this?
SRS What must the system do?
Architecture How is the system designed?
API Specification How do systems communicate?
Database Design How is information stored?
AI Architecture How does intelligent processing work?

---

Future Evolution
Evident should evolve incrementally.
Preferred evolution:

1. Stable architecture
2. Reliable implementation
3. Performance optimization
4. AI improvements
5. Hybrid RAG
6. Multi-platform clients
7. Enterprise capabilities
   The architecture should always evolve through extension rather than redesign whenever possible.

---

Guiding Principle
Build software that remains understandable, maintainable, and trustworthy years after its first release.
Every engineering decision should reinforce this principle.

---

Version History
Version Date Description
1.0 July 2026 Initial Engineering Handbook

Product Requirements Document (PRD)
Project: Evident
Version: 1.0 (Draft)
Status: Draft – Product Definition
Owner: Tanmaya Raghuwanshi
Last Updated: July 2026

---

Executive Summary
Overview
Evident is an AI-powered debate assistance platform designed to help users evaluate factual claims during live conversations and while analyzing recorded content. Instead of relying on users to manually search for evidence, Evident automatically detects factual claims, verifies them using Large Language Models (LLMs), presents evidence-backed explanations, assigns confidence scores, and classifies the reliability of each claim.
The platform supports four primary modes of analysis:
• 🎤 Live Conversation
• 🎥 Video Analysis
• 🎙 Audio / Podcast Analysis
• 📄 Transcript Analysis
By combining speech recognition, natural language understanding, structured AI reasoning, and transparent evidence presentation, Evident enables users to critically evaluate information without interrupting the natural flow of discussion.
The system is designed with a modular architecture that initially uses an LLM-based verification engine while remaining fully compatible with a future Hybrid Retrieval-Augmented Generation (RAG) implementation.

---

Vision
Vision Statement
To become the most trusted AI platform for evaluating factual claims by combining transparent reasoning, reliable evidence, and intelligent assistance across every form of conversation.
Evident aims to improve the quality of discussions by helping people verify factual information in real time while encouraging critical thinking rather than replacing human judgment.
The platform is intended to evolve beyond debate assistance into a general-purpose claim verification platform capable of supporting education, journalism, research, media analysis, and public discourse.

---

Mission
Mission Statement
Help people evaluate factual claims using transparent, evidence-based AI assistance.
Evident does not claim to determine absolute truth. Instead, it assists users by collecting evidence, explaining reasoning, and presenting confidence-based assessments that enable informed decision-making.

---

Problem Statement
Modern conversations are increasingly influenced by misinformation, incomplete information, and rapidly spreading factual inaccuracies. While professional fact-checking organizations exist, their workflows are primarily designed for post-publication verification rather than real-time assistance.
Current solutions present several limitations:
• Fact-checking requires manual searching.
• Users often interrupt discussions to verify information.
• Existing tools rarely support live conversations.
• Verification results are scattered across multiple sources.
• Most AI assistants provide answers without structured evidence.
• No unified platform supports live conversations, videos, podcasts, and transcripts within a single workflow.
As a result, users frequently rely on memory, assumptions, or unverified online content during important discussions.

---

Product Goals
Primary Goals
• Detect factual claims automatically.
• Verify claims using AI-assisted reasoning.
• Present transparent evidence and explanations.
• Classify claims using nuanced verdict categories.
• Operate across multiple input formats.
• Minimize interruptions during discussions.
• Maintain user privacy and control over recorded data.
Technical Goals
• Modular architecture.
• Provider-independent AI integration.
• Replaceable verification engine.
• Scalable backend services.
• Future compatibility with Hybrid RAG.
• High maintainability and extensibility.

---

Non-Goals
Evident is not intended to:
• Determine debate winners.
• Judge opinions or personal beliefs.
• Moderate conversations.
• Censor speech.
• Replace professional legal or medical advice.
• Guarantee absolute factual certainty.
• Replace human critical thinking.
The platform provides evidence-based assistance rather than authoritative final judgments.

---

Target Users
Primary Users
Students
Participating in classroom discussions, debates, presentations, and academic research.
Educators
Verifying factual information during lectures and discussions.
Journalists
Rapidly checking factual claims while interviewing or reviewing public statements.
Content Creators
Verifying information before publishing videos, podcasts, or articles.
Debate Participants
Receiving real-time assistance during formal or informal debates.
Researchers
Analyzing transcripts and discussions for factual accuracy.
Everyday Users
Verifying information during conversations with friends, family, or colleagues.
Secondary Users
• Debate clubs
• Universities
• Media organizations
• Podcast producers
• Political analysts
• Fact-checking organizations

---

User Stories
Live Conversation
As a user, I want to receive real-time verification of factual claims during a discussion so that I can make informed decisions without manually searching for information.
Video Analysis
As a user, I want to upload recorded debates or lectures and receive a timeline of verified claims.
Podcast Analysis
As a user, I want to analyze podcasts for factual accuracy after listening.
Transcript Analysis
As a user, I want to paste a transcript and receive a structured verification report.
Session History
As a user, I want to revisit previous analyses without repeating the verification process.
Privacy
As a user, I want full control over whether my recordings and transcripts are stored or deleted.

---

Product Scope
Included in Version 1
Input Modes
• Live Conversation
• Video Upload
• Audio Upload
• Transcript Analysis
AI Features
• Claim Detection
• Fact Verification
• Evidence-Based Explanation
• Verdict Classification
• Confidence Scoring
• Duplicate Claim Detection
• Speaker Identification (where supported)
Reports
• Session Timeline
• Final Summary
• Downloadable Reports
• Session History
Platform
• Responsive Web Application
• User Authentication
• Secure Storage
• Privacy Controls

---

Future Scope
• Hybrid RAG Verification
• Browser Extension
• Android Application
• iOS Application
• Debate Fallacy Detection
• Collaborative Sessions
• Organization Workspaces
• Team Accounts
• Public Verification Library
• API for Third-Party Integrations

---

Functional Requirements (High-Level)
The platform shall:
• Capture microphone input.
• Accept uploaded media files.
• Process transcripts.
• Detect factual claims.
• Ignore non-factual statements.
• Verify detected claims.
• Provide supporting evidence.
• Explain reasoning.
• Assign verdict categories.
• Display confidence scores.
• Maintain session timelines.
• Generate downloadable reports.
• Store session history according to user privacy settings.

---

Non-Functional Requirements
Performance
• Fast response for live conversations.
• Efficient handling of large media uploads.
Scalability
• Support increasing users and longer sessions without architectural redesign.
Reliability
• Gracefully handle AI or network failures.
Security
• Secure authentication.
• Encrypted communication.
• Protected API credentials.
Privacy
• User-controlled data retention.
• Clear recording consent.
• Configurable storage policies.
Accessibility
• Responsive interface.
• Keyboard navigation.
• Readable layouts.
• Mobile-friendly design.
Maintainability
• Modular services.
• Versioned prompts.
• Replaceable AI providers.
• Independent verification engine.

---

Success Metrics
Product Metrics
• Verification completion rate.
• Session completion rate.
• Report generation success rate.
AI Metrics
• Claim detection precision and recall.
• Average verification latency.
• Duplicate detection effectiveness.
• Confidence calibration.
User Metrics
• User satisfaction.
• Return usage.
• Adoption across all four analysis modes.

---

Risks
Technical Risks
• LLM hallucinations.
• Speech recognition inaccuracies.
• High inference costs.
• Long processing times for large media.
Product Risks
• Overreliance on AI-generated responses.
• Misinterpretation of confidence scores.
• Changes in source availability.
Legal & Ethical Risks
• Privacy concerns around recorded conversations.
• Copyright considerations for uploaded media.
• Responsible presentation of AI-generated assessments.

---

Long-Term Roadmap
Version 1
LLM-powered claim verification platform.
Version 2
Hybrid RAG verification engine with trusted knowledge retrieval.
Version 3
Advanced reasoning, logical fallacy detection, browser extension, native mobile applications, collaborative workspaces, and a public verification knowledge base.

---

Core Product Principles

1. Evidence Before Conclusions
   Every verdict should be backed by transparent reasoning and supporting evidence whenever possible.
2. Assist, Don’t Replace
   Evident helps users evaluate factual claims. It does not replace human judgment.
3. Privacy by Design
   Users remain in complete control of their recordings, transcripts, and session history.
4. Modular by Architecture
   Every major system component should be independently replaceable without affecting the rest of the platform.
5. Trust Through Transparency
   Confidence scores, explanations, and evidence should always be understandable and inspectable by users.

---

Version History
Version Date Description
1.0 July 2026 Initial Product Requirements Document

Software Requirements Specification (SRS)
Project: Evident
Document ID: EVD-SRS-001
Version: 1.0 (Draft)
Status: Draft
Owner: Tanmaya Raghuwanshi
Created: July 2026
Last Updated: July 2026

---

Document Information
Purpose
This Software Requirements Specification (SRS) defines the functional and non-functional requirements for Evident, an AI-powered platform for evidence-based claim verification.
The purpose of this document is to serve as the primary technical reference for system architecture, implementation, testing, deployment, and future maintenance.

---

Scope
This document covers:
• Functional requirements
• Non-functional requirements
• User roles
• System behavior
• External interfaces
• Constraints
• Assumptions
• Acceptance criteria
• Requirement traceability

---

Intended Audience
• Product Owner
• Software Engineers
• UI/UX Designers
• AI Engineers
• QA Engineers
• Future Contributors

---

Related Documents
Document Version
Product Requirements Document 1.0

---

System Overview
Product Description
Evident is a web-based AI platform that detects factual claims from conversations and uploaded content, verifies them using AI reasoning, presents evidence-backed explanations, and generates structured reports.
The platform supports:
• Live Conversation Analysis
• Video Analysis
• Audio / Podcast Analysis
• Transcript Analysis

---

User Roles
Guest
Permissions:
• View landing page
• Explore product information
Restrictions:
• Cannot analyze content
• Cannot save history

---

Registered User
Permissions:
• Create verification sessions
• Upload files
• Analyze transcripts
• View history
• Export reports
• Configure privacy settings

---

Administrator
Permissions:
• Manage users
• Monitor system health
• View analytics
• Manage platform configuration

---

Functional Requirements

---

Authentication
FR-001
Title
User Registration
Description
The system shall allow new users to create an account.
Priority
Critical
Acceptance Criteria
• Registration succeeds with valid credentials.
• Duplicate accounts are rejected.
• Verification email is sent (if enabled).

---

FR-002
User Login
Priority: Critical
Acceptance Criteria
• Secure authentication
• Session creation
• Persistent login

---

FR-003
User Logout
Priority: Medium
Acceptance Criteria
• Session invalidated
• Tokens revoked
• Secure logout

---

Live Conversation
FR-101
Start Live Session
Priority: Critical
Acceptance Criteria
• User presses Start.
• Microphone permission requested.
• Session created.
• Timeline initialized.

---

FR-102
Capture Audio
The platform shall continuously capture microphone audio until the session ends.
Priority: Critical
Acceptance Criteria
• Audio stream established
• Audio buffering enabled
• Graceful recovery from interruptions

---

FR-103
Stop Live Session
Acceptance Criteria
• Audio capture stops.
• Session finalized.
• Timeline preserved.

---

Video Analysis
FR-201
Upload Video
Acceptance Criteria
• Supported formats accepted.
• Invalid formats rejected.
• Upload progress displayed.

---

FR-202
Analyze Uploaded Video
Acceptance Criteria
• Video processed.
• Transcript generated.
• Claims extracted.
• Timeline created.

---

Audio Analysis
FR-301
Upload Audio
Acceptance Criteria
• Supported formats accepted.
• Upload validated.

---

FR-302
Analyze Audio
Acceptance Criteria
• Audio transcribed.
• Claims detected.
• Timeline generated.

---

Transcript Analysis
FR-401
Paste Transcript
Acceptance Criteria
• Text editor available.
• Character limits enforced.
• Analysis initiated.

---

FR-402
Upload Transcript File
Acceptance Criteria
• TXT
• PDF
• DOCX
supported.

---

AI Pipeline
FR-501
Claim Detection
The system shall distinguish factual claims from non-factual statements.
Acceptance Criteria
• Opinions ignored
• Questions ignored
• Detect verifiable claims

---

FR-502
Context Buffer
Acceptance Criteria
• Adjacent sentences considered
• Context preserved

---

FR-503
Duplicate Claim Detection
Acceptance Criteria
• Previously verified claims identified
• Duplicate verification avoided

---

FR-504
Speaker Identification
Acceptance Criteria
• Speaker labels assigned when supported

---

FR-505
Claim Verification
Acceptance Criteria
• Claim verified using configured AI provider
• Structured response returned

---

FR-506
Evidence Collection
Acceptance Criteria
• Supporting evidence attached
• Sources listed
• Citations preserved

---

FR-507
Verdict Classification
Supported verdicts
• ✅ True
• 🟢 Mostly True
• 🟡 Partly True
• 🟠 Misleading
• 🔴 False
• ⚫ Not Enough Evidence

---

FR-508
Confidence Score
Acceptance Criteria
• Confidence percentage generated
• Confidence explanation included

---

Reports
FR-601
Generate Timeline
Acceptance Criteria
• Chronological ordering
• Speaker information
• Verdicts displayed

---

FR-602
Generate Report
Acceptance Criteria
• Summary
• Statistics
• Claims
• Evidence
• Verdicts

---

FR-603
Export Report
Supported formats
• PDF
• JSON

---

Session Management
FR-701
Session History
Acceptance Criteria
• Previous sessions listed
• Search supported
• Sorting supported

---

FR-702
Privacy Settings
Acceptance Criteria
User may choose
• Save audio
• Save transcript
• Save both
• Save neither

---

Future Requirements
Reserved
FR-801
Hybrid RAG Engine
FR-802
Logical Fallacy Detection
FR-803
Browser Extension
FR-804
Mobile Application

---

Non-Functional Requirements
Performance
NFR-001
Live verification should begin within an acceptable response time after a complete factual claim is detected.

---

NFR-002
Large media uploads should remain stable and resumable where supported.

---

Reliability
NFR-101
System should gracefully recover from temporary AI service failures.

---

NFR-102
No user session should be lost due to transient processing errors.

---

Security
NFR-201
All communication shall use HTTPS.

---

NFR-202
Authentication tokens shall be securely managed.

---

NFR-203
API keys shall never be exposed to clients.

---

Privacy
NFR-301
Users shall control recording retention.

---

NFR-302
Users may permanently delete stored sessions.

---

Scalability
NFR-401
The architecture shall support replacing the verification engine without affecting external APIs.

---

NFR-402
System components shall remain independently deployable.

---

Maintainability
NFR-501
AI prompts shall be version controlled.

---

NFR-502
Business logic shall remain independent of AI provider implementation.

---

Assumptions
• Users have internet connectivity.
• AI providers remain available.
• Supported browsers provide microphone access.
• Uploaded media is legally owned or permitted for analysis.

---

Constraints
• AI responses may vary.
• Speech recognition accuracy depends on audio quality.
• Processing time increases with media duration.
• External AI providers may impose rate limits.

---

Requirement Traceability
Requirement Related PRD Section
FR-101 Live Conversation
FR-201 Video Analysis
FR-301 Audio Analysis
FR-401 Transcript Analysis
FR-501 AI Features
FR-601 Reports
NFR-201 Security
NFR-301 Privacy

---

Version History
Version Date Description
1.0 July 2026 Initial Software Requirements Specification

System Architecture — View 1: System Context
Project: Evident
Document ID: EVD-ARCH-001
Architecture View: System Context (C4 Level 1)
Version: 1.0 (Draft)
Status: Draft
Owner: Tanmaya Raghuwanshi
Created: July 2026
Last Updated: July 2026

---

Purpose
This document provides a high-level overview of the Evident platform, its users, external systems, and the relationships between them.
This is the first architecture document and serves as the foundation for all subsequent architecture views.

---

Scope
This document covers:
• Overall system boundaries
• External actors
• External systems
• High-level platform capabilities
• System responsibilities
• Architectural principles
This document intentionally excludes:
• Internal components
• Database design
• API endpoints
• Deployment details
• Implementation details
Those are covered in later architecture documents.

---

Product Context
Evident is an AI-powered web platform that assists users in evaluating factual claims from conversations and uploaded content.
Unlike traditional fact-checking tools that require manual searching, Evident automatically detects factual claims, verifies them using AI, presents evidence-backed explanations, assigns confidence scores, and generates structured reports.
The platform currently supports four analysis modes:
• 🎤 Live Conversation
• 🎥 Video Analysis
• 🎙 Audio / Podcast Analysis
• 📄 Transcript Analysis

---

Vision
Evident aims to become a trusted platform for evidence-based claim verification by combining AI reasoning, transparent explanations, and modular architecture.
The platform is designed to evolve into a verification platform rather than remaining a single-purpose application.

---

System Boundary
The Evident Platform consists of:
• Web Application
• Core Processing Engine
• AI Gateway
• Verification Engine
• User Management
• Session Management
• Reporting System
• Data Storage
• Background Processing Pipeline
Everything outside these components is considered an external system.

---

External Actors
Guest Visitor
Responsibilities
• View landing page
• Learn about the platform
Cannot:
• Analyze content
• Save sessions

---

Registered User
Responsibilities
• Create verification sessions
• Upload media
• Start live conversations
• View reports
• Manage history
• Configure privacy settings

---

Administrator
Responsibilities
• Manage platform configuration
• Monitor system health
• Review operational metrics
• Manage users

---

External Systems
AI Providers
Purpose
Provide language reasoning and structured claim verification.
Examples
• OpenAI
• Google Gemini
• Anthropic Claude
• Future Local Models

---

Speech Recognition Provider
Purpose
Convert audio into text.
Future implementations may use:
• Cloud speech providers
• Self-hosted speech models

---

Email Provider
Purpose
• Account verification
• Password reset
• Notifications

---

File Storage Provider
Purpose
Store uploaded media files and generated reports.

---

Authentication Provider
Purpose
Secure user authentication and session management.

---

Core Responsibilities
The Evident Platform is responsible for:
• Accepting user input
• Processing conversations
• Detecting factual claims
• Coordinating AI verification
• Presenting structured evidence
• Maintaining user sessions
• Generating reports
• Enforcing privacy preferences
The platform is not responsible for determining absolute truth or replacing human judgment.

---

Supported Workflows
Live Conversation
User
↓
Start Session
↓
Conversation Processing
↓
Claim Detection
↓
Verification
↓
Timeline
↓
Report

---

Media Analysis
User
↓
Upload Media
↓
Background Processing
↓
Claim Verification
↓
Report Generation
↓
Notification

---

Transcript Analysis
User
↓
Paste Transcript
↓
Verification
↓
Report

---

High-Level Context Diagram
flowchart LR

    User["Registered User"]
    Admin["Administrator"]

    Evident["Evident Platform"]

    AI["AI Providers"]
    Speech["Speech Provider"]
    Storage["File Storage"]
    Auth["Authentication Provider"]
    Email["Email Provider"]

    User --> Evident
    Admin --> Evident

    Evident --> AI
    Evident --> Speech
    Evident --> Storage
    Evident --> Auth
    Evident --> Email

---

Architectural Principles
Separation of Concerns
Every subsystem has one clearly defined responsibility.

---

AI-Assisted, Not AI-Controlled
AI performs reasoning.
Business logic remains deterministic.

---

Modular Design
Every major subsystem should be replaceable without redesigning the entire platform.

---

Provider Independence
Business logic must never depend on a specific AI provider.

---

Privacy First
Users maintain control over recordings, transcripts, and stored data.

---

Asynchronous by Default
Long-running operations execute in background jobs.
Real-time communication is reserved for live conversations.

---

Observable Systems
Every AI interaction should be measurable through structured logging and monitoring.

---

Architecture Goals
The architecture should support:
• Scalability
• Reliability
• Security
• Extensibility
• Maintainability
• Provider independence
• Future Hybrid RAG integration
• Multi-platform clients

---

Out of Scope
The following are intentionally excluded from this document:
• Internal service design
• API contracts
• Database schema
• Prompt engineering
• Queue implementation
• Deployment topology
These topics are addressed in subsequent architecture documents.

---

Dependencies
This document depends on:
• Product Requirements Document (v1.0)
• Software Requirements Specification (v1.0)

---

Next Architecture View
The next document is:
02-Container-Architecture.md
It defines the major applications and services that compose the Evident platform, their responsibilities, communication patterns, and technology boundaries.

---

Version History
Version Date Description
1.0 July 2026 Initial System Context architecture document

System Architecture — View 2: Container Architecture
Project: Evident
Document ID: EVD-ARCH-002
Architecture View: Container View (C4 Level 2)
Version: 1.0 (Draft)
Status: Draft
Owner: Tanmaya Raghuwanshi
Created: July 2026
Last Updated: July 2026

---

Purpose
This document defines the major applications, services, and infrastructure components that compose the Evident platform.
Each container has a clearly defined responsibility and communicates with other containers through well-defined interfaces.

---

Objectives
The architecture should:
• Support modular development.
• Enable future RAG integration.
• Separate AI reasoning from business logic.
• Scale independently by workload.
• Allow multiple client applications.
• Maintain provider independence.

---

Container Overview
The Evident platform is composed of the following primary containers:
ID Container Responsibility
C1 Web Client User interface
C2 Core API Public backend
C3 Processing Engine Workflow orchestration
C4 AI Gateway AI provider abstraction
C5 Background Worker Long-running jobs
C6 Notification Service User notifications
C7 PostgreSQL Persistent data
C8 Object Storage Uploaded media
C9 Redis Cache & queues

---

High-Level Container Diagram
flowchart TD

User["User"]

Web["Web Client (Next.js)"]

API["Core API"]

Engine["Processing Engine"]

Worker["Background Workers"]

AI["AI Gateway"]

DB["PostgreSQL"]

Redis["Redis"]

Storage["Object Storage"]

Notify["Notification Service"]

LLM["LLM Providers"]

Speech["Speech Provider"]

User --> Web

Web --> API

API --> Engine

Engine --> AI

Engine --> Worker

Engine --> DB

Engine --> Redis

Worker --> AI

Worker --> Storage

Worker --> DB

Worker --> Notify

AI --> LLM

AI --> Speech

---

Container Details

---

C1 — Web Client
Responsibilities
• Authentication
• Dashboard
• Live Conversation UI
• File Upload
• Transcript Editor
• Timeline
• Reports
• User Settings
Does NOT
• Perform verification
• Call AI providers
• Store secrets
• Execute business logic

---

C2 — Core API
Responsibilities
• Authentication
• Authorization
• Validation
• Session creation
• Request routing
• Rate limiting
• WebSocket management
The Core API acts as the single entry point for every client.

---

C3 — Processing Engine
The heart of Evident.
Responsibilities:
• Create workflows
• Coordinate services
• Maintain processing state
• Manage timelines
• Dispatch jobs
• Handle retries
• Publish events
The Processing Engine never performs AI reasoning directly.

---

C4 — AI Gateway
The AI Gateway abstracts every external AI provider.
Responsibilities
• Prompt loading
• Provider selection
• Model routing
• Retry logic
• Timeout handling
• Structured output validation
• Cost tracking
• Token tracking
• Prompt versioning
Business services never communicate directly with OpenAI, Gemini, or other providers.

---

C5 — Background Workers
Background Workers execute long-running tasks.
Examples
• Video processing
• Audio transcription
• Report generation
• Large transcript analysis
• Future embedding generation
Workers consume jobs from Redis queues.

---

C6 — Notification Service
Responsible for notifying users when asynchronous jobs complete.
Possible channels
• In-app notifications
• Email
• Push notifications (future)

---

C7 — PostgreSQL
Stores structured application data.
Examples
• Users
• Sessions
• Claims
• Reports
• Settings
• Audit logs
Does not store uploaded media.

---

C8 — Object Storage
Stores:
• Videos
• Audio
• Reports
• Exported files
Media is referenced by metadata stored in PostgreSQL.

---

C9 — Redis
Redis has three primary responsibilities.
Cache
Frequently accessed data.
Queue
Background jobs.
Pub/Sub
Real-time progress updates.

---

Communication Model
Synchronous
• Authentication
• User settings
• Session creation
• Live verification
• Dashboard requests

---

Asynchronous
• Video analysis
• Audio analysis
• Report generation
• Notifications

---

Processing Modes
Live Processing
Browser
↓
Core API
↓
Processing Engine
↓
AI Gateway
↓
Timeline Update
↓
Browser
Uses WebSockets.

---

Background Processing
Upload
↓
Core API
↓
Redis Queue
↓
Background Worker
↓
Processing Engine
↓
AI Gateway
↓
Database
↓
Notification

---

Security Boundaries
Only the AI Gateway communicates with external AI providers.
Only the Core API communicates with clients.
Only Background Workers access long-running queues.
Database access is restricted to trusted backend services.

---

Scalability Strategy
Each container may scale independently.
Examples
High traffic
↓
Scale Web Client
Large uploads
↓
Scale Workers
AI-heavy workloads
↓
Scale AI Gateway
Large user base
↓
Scale Core API
This architecture avoids scaling the entire platform when only one subsystem experiences load.

---

Failure Isolation
If the AI Gateway becomes unavailable:
• Existing sessions remain valid.
• User authentication continues.
• Reports remain accessible.
• Uploads remain stored.
• Failed jobs enter retry queues.
The system degrades gracefully rather than failing completely.

---

Future Extensions
The following containers can be added without redesigning the architecture:
• Hybrid RAG Engine
• Browser Extension API
• Mobile API
• Analytics Service
• Knowledge Graph
• Public Verification API

---

Dependencies
Depends on:
• EVD-PRD-001
• EVD-SRS-001
• EVD-ARCH-001

---

Next Architecture View
03-Component-Architecture.md
This document decomposes each container into internal services and modules.

---

Version History
Version Date Description
1.0 July 2026 Initial Container Architecture

System Architecture — View 3: Component Architecture
Project: Evident
Document ID: EVD-ARCH-003
Architecture View: Component View (C4 Level 3)
Version: 1.0 (Draft)
Status: Draft
Owner: Tanmaya Raghuwanshi
Created: July 2026
Last Updated: July 2026

---

Purpose
This document defines the internal structure of the Evident platform.
Unlike previous architecture views, this document focuses on the internal business components, their responsibilities, communication patterns, and dependency boundaries.
This architecture follows:
• Clean Architecture
• Hexagonal Architecture (Ports & Adapters)
• Event-Driven Design
• Workflow-Oriented Processing

---

Design Philosophy
Evident is built around three core concepts:

1. Business Engines own business capabilities.
2. Workflow Engine composes business capabilities into product workflows.
3. AI Gateway provides intelligent reasoning without owning business logic.

---

Component Hierarchy
graph TD

A[Core API]

A --> B[Evident Core Engine]

B --> C[Workflow Engine]

C --> D[Business Engines]

D --> E[Session Engine]
D --> F[Verification Engine]
D --> G[Timeline Engine]
D --> H[Report Engine]
D --> I[History Engine]
D --> J[Privacy Engine]

B --> K[AI Gateway]

---

Evident Core Engine
The Evident Core Engine is the business heart of the platform.
It does not contain implementation details.
Its responsibilities are:
• Coordinate workflows
• Publish domain events
• Manage engine communication
• Enforce business rules
• Maintain processing state
The Core Engine never communicates directly with AI providers or databases.

---

Workflow Engine
Purpose
The Workflow Engine defines how Evident behaves.
Business Engines provide reusable capabilities.
The Workflow Engine decides:
• which capability runs,
• in what order,
• under what conditions.

---

Responsibilities
• Execute workflows
• Manage execution state
• Retry failed steps
• Handle branching
• Publish workflow events
• Resume interrupted workflows

---

Workflow Definition
Every workflow consists of ordered business steps.
Example:
workflow: LiveConversation

steps:

- StartSession
- CaptureAudio
- SpeechRecognition
- ClaimDetection
- Verification
- UpdateTimeline
- SaveSession
  Workflows should be configurable and versionable.

---

Business Engines
Each Business Engine owns exactly one business capability.
Business Engines are reusable.
Business Engines never know which workflow invoked them.

---

Session Engine
Responsibility
Manage the lifecycle of verification sessions.
Owns:
• Session creation
• Session state
• Pause
• Resume
• Stop
• Metadata
Does not perform verification.

---

Verification Engine
Responsibility
Verify factual claims.
Owns:
• Claim verification
• Confidence calculation
• Verdict classification
• Evidence aggregation
Uses the AI Gateway through interfaces.
Does not communicate directly with AI providers.

---

Timeline Engine
Responsibility
Maintain chronological claim history.
Owns:
• Claim ordering
• Duplicate detection
• Speaker association
• Timeline updates

---

Report Engine
Responsibility
Generate structured outputs.
Owns:
• Session summaries
• Statistics
• PDF generation
• JSON exports

---

History Engine
Responsibility
Provide historical access.
Owns:
• Search
• Filtering
• Session retrieval
• Report retrieval

---

Privacy Engine
Responsibility
Enforce privacy policies.
Owns:
• Retention rules
• Deletion
• Consent
• Storage preferences
No other Engine manages privacy decisions.

---

AI Gateway
The AI Gateway provides access to intelligent services.
Responsibilities:
• Provider routing
• Prompt loading
• Prompt versioning
• Retry logic
• Rate limiting
• Cost tracking
• Structured response validation
Supported providers are interchangeable.
The AI Gateway contains no business rules.

---

Evident Verification Pipeline (EVP)
The EVP is the standard verification workflow executed by the Workflow Engine.
flowchart LR

A[Input]

B[Context Builder]

C[Claim Detection]

D[Duplicate Check]

E[Verification]

F[Evidence Collection]

G[Confidence]

H[Timeline]

I[Report]

A --> B
B --> C
C --> D
D --> E
E --> F
F --> G
G --> H
H --> I
Every supported input eventually enters the EVP.

---

Engine Communication
Business Engines never communicate directly.
Communication occurs through:
• Workflow Engine
• Domain Events
Example:
VerificationCompleted

↓

TimelineUpdated

↓

ReportGenerated
This minimizes coupling.

---

Ports and Adapters
Each Business Engine communicates with external systems using interfaces.
Example:
Verification Engine

↓

IVerificationProvider

↓

AI Gateway

↓

OpenAI Adapter
Gemini Adapter
Future RAG Adapter
Business logic remains independent of implementation.

---

Dependency Rules
Business Engines may depend only on:
• Domain models
• Shared contracts
• Ports (interfaces)
Business Engines must never depend directly on:
• PostgreSQL
• Redis
• OpenAI
• Gemini
• File storage
• HTTP clients
Infrastructure implements interfaces rather than defining business behavior.

---

Event Model
Important events include:
• SessionStarted
• AudioCaptured
• TranscriptGenerated
• ClaimDetected
• ClaimVerified
• TimelineUpdated
• ReportGenerated
• SessionCompleted
Events are immutable and represent completed business actions.

---

Error Handling
The Workflow Engine handles recoverable failures.
Examples:
• Retry AI request
• Retry speech transcription
• Resume interrupted workflow
• Mark workflow as failed
• Notify user
Business Engines remain stateless where practical.

---

Extension Strategy
New capabilities should be added by introducing:

1. A new Business Engine, or
2. A new Workflow.
   Existing Engines should not require modification unless business behavior changes.
   This follows the Open/Closed Principle.

---

Component Responsibilities Summary
Component Responsibility
Core Engine Coordinates business platform
Workflow Engine Executes workflows
Session Engine Session lifecycle
Verification Engine Claim verification
Timeline Engine Timeline management
Report Engine Report generation
History Engine Historical retrieval
Privacy Engine Privacy enforcement
AI Gateway AI provider abstraction

---

Dependencies
Depends on:
• EVD-PRD-001
• EVD-SRS-001
• EVD-ARCH-001
• EVD-ARCH-002
• Engineering Handbook

---

Next Architecture View
04-Data-Flow-and-Runtime-Architecture.md
This document explains:
• Runtime request lifecycles
• Live conversation processing
• Background processing
• Event flow
• WebSocket communication
• Queue processing
• State transitions

---

Version History
Version Date Description
1.0 July 2026 Initial Component Architecture

System Architecture — View 4: Runtime Architecture
Project: Evident
Document ID: EVD-ARCH-004
Architecture View: Runtime Architecture
Version: 1.0 (Draft)
Status: Draft
Owner: Tanmaya Raghuwanshi
Created: July 2026
Last Updated: July 2026

---

Purpose
This document describes how Evident behaves while running.
Unlike previous architecture documents that describe static structure, this document explains the runtime lifecycle of requests, workflows, background jobs, and communication between engines.

---

Runtime Principles
The runtime architecture follows these principles:
• Every request starts at the Core API.
• Every business workflow is coordinated by the Workflow Engine.
• Business Engines never call each other directly.
• Long-running tasks execute asynchronously.
• AI reasoning always passes through the AI Gateway.
• Every workflow operates on a single immutable WorkflowContext.

---

Runtime Overview
sequenceDiagram

participant U as User
participant W as Web Client
participant A as Core API
participant WF as Workflow Engine
participant VE as Verification Engine
participant AI as AI Gateway

U->>W: Start Verification
W->>A: HTTP/WebSocket Request
A->>WF: Create Workflow
WF->>VE: Execute Step
VE->>AI: Verify Claim
AI-->>VE: Structured Result
VE-->>WF: Verification Complete
WF-->>A: Workflow Updated
A-->>W: Live Update

---

Workflow Lifecycle
Every workflow progresses through a defined lifecycle.
stateDiagram-v2

[*] --> Created

Created --> Running

Running --> Waiting

Waiting --> Running

Running --> Completed

Running --> Failed

Failed --> Retrying

Retrying --> Running

Retrying --> Failed

Completed --> Archived

---

WorkflowContext
Every workflow execution receives a single immutable context object.
Example:
interface WorkflowContext {

workflowId: string;

sessionId: string;

userId: string;

workflowType: string;

currentStep: string;

timeline: TimelineEntry[];

claims: Claim[];

metadata: object;

retryCount: number;

privacySettings: PrivacySettings;

}
Business Engines receive a context and return a new context.
They never mutate shared state directly.

---

Runtime Flow — Live Conversation
flowchart TD

A[User Starts Session]

B[Session Engine]

C[Capture Audio]

D[Speech Recognition]

E[Workflow Engine]

F[Verification Engine]

G[AI Gateway]

H[Timeline Engine]

I[Report Engine]

A --> B

B --> C

C --> D

D --> E

E --> F

F --> G

G --> F

F --> H

H --> I

---

Runtime Flow — Video Analysis
flowchart TD

Upload --> CoreAPI

CoreAPI --> Queue

Queue --> Worker

Worker --> Speech

Speech --> WorkflowEngine

WorkflowEngine --> VerificationEngine

VerificationEngine --> AIGateway

VerificationEngine --> TimelineEngine

TimelineEngine --> ReportEngine

ReportEngine --> Database

Database --> Notification

---

Runtime Flow — Transcript Analysis
flowchart TD

Transcript --> CoreAPI

CoreAPI --> WorkflowEngine

WorkflowEngine --> VerificationEngine

VerificationEngine --> TimelineEngine

TimelineEngine --> ReportEngine

---

Runtime Events
Business Engines communicate through events.
Examples:
• SessionStarted
• AudioCaptured
• TranscriptGenerated
• ClaimDetected
• ClaimVerified
• TimelineUpdated
• ReportGenerated
• SessionCompleted
Events are immutable records of completed business actions.

---

Verification Workflow (EVP)
The Evident Verification Pipeline consists of the following ordered steps:

1. Context Initialization
2. Claim Detection
3. Duplicate Detection
4. Context Enrichment
5. Verification
6. Evidence Collection
7. Verdict Classification
8. Confidence Calculation
9. Timeline Update
10. Report Update
    Every supported input mode eventually enters this pipeline.

---

Background Processing
The following operations execute asynchronously:
• Video processing
• Podcast processing
• Large transcript analysis
• Report generation
• Future embedding generation
Background jobs are queued and executed independently from user requests.

---

Live Processing
Live Conversation differs from other workflows.
Characteristics:
• WebSocket communication
• Near real-time updates
• Incremental timeline generation
• Immediate verification results

---

Error Recovery
Recoverable failures include:
• AI timeout
• Temporary provider failure
• Speech recognition retry
• Queue retry
The Workflow Engine coordinates retries.
Business Engines remain unaware of retry logic.

---

Observability
Every workflow execution records:
• Workflow ID
• Session ID
• Start Time
• Completion Time
• Current Step
• AI Provider
• Model
• Prompt Version
• Token Usage
• Estimated Cost
• Processing Duration
• Retry Count
• Final Status

---

Runtime Boundaries
Business Engines:
• Never communicate directly.
• Never access external providers directly.
• Never mutate shared state.
The Workflow Engine coordinates all execution.
The AI Gateway is the only component permitted to communicate with external AI providers.

---

Dependencies
Depends on:
• EVD-HBK-001
• EVD-ARCH-001
• EVD-ARCH-002
• EVD-ARCH-003

---

Next Document
05-Database-Design.md
This document defines the persistent data model, entities, relationships, indexing strategy, and storage architecture for Evident.

---

Version History
Version Date Description
1.0 July 2026 Initial Runtime Architecture

Domain Model
Project: Evident
Document ID: EVD-DOM-001
Version: 1.0 (Draft)
Status: Draft
Owner: Tanmaya Raghuwanshi
Created: July 2026
Last Updated: July 2026

---

Purpose
The Domain Model defines the business concepts that make up Evident.
Unlike a database schema, this document focuses on the meaning, relationships, ownership, and lifecycle of business objects.
This document serves as the bridge between the architecture and the database design.

---

Domain Vision
Evident is a workflow-driven platform for evidence-based claim verification.
The domain is centered around verification sessions.
Every analysis—whether live, video, podcast, or transcript—is represented as a Session that contains claims, evidence, reports, and timeline events.

---

Design Principles
The domain follows these principles:
• Business-first design
• Domain-Driven Design (DDD)
• Clean Architecture
• Single Responsibility
• Aggregate ownership
• Immutable value objects where appropriate

---

Bounded Contexts
Authentication Context
Responsible for:
• Users
• Authentication
• Privacy
• Settings
Aggregate Roots:
• User

---

Session Context
Responsible for:
• Sessions
• Media
• Timeline
• Timeline Entries
Aggregate Roots:
• Session

---

Verification Context
Responsible for:
• Claims
• Verifications
• Evidence
• Sources
Aggregate Roots:
• Claim

---

Reporting Context
Responsible for:
• Reports
• Exports
• Statistics
Aggregate Roots:
• Report

---

Workflow Context
Responsible for runtime execution.
This context is not persisted as business data.
It coordinates processing only.

---

Domain Overview
classDiagram

User "1" --> "*" Session

User "1" --> "1" PrivacyProfile

User "1" --> "1" UserSettings

Session "1" --> "*" TimelineEntry

Session "1" --> "*" Claim

Session "1" --> "*" Report

Session "1" --> "*" MediaFile

Claim "1" --> "1" Verification

Verification "1" --> "*" Evidence

Evidence "1" --> "*" Source

---

Aggregate Roots
User
Represents an authenticated platform user.
Owns:
• Privacy Profile
• User Settings
• Sessions
Lifecycle:
Created → Active → Suspended → Deleted

---

Session
Represents one verification session.
Types:
• Live Conversation
• Video
• Podcast
• Transcript
Owns:
• Timeline
• Claims
• Reports
• Media
Lifecycle:
Created → Running → Completed → Archived

---

Claim
Represents one factual statement detected during a session.
Owns:
• Verification
Business Rule:
A claim may exist before it is verified.
Lifecycle:
Detected → Verifying → Verified

---

Report
Represents a generated summary of a completed session.
Contains:
• Statistics
• Timeline
• Verified Claims
• Exports
Lifecycle:
Generating → Completed → Archived

---

Entities
Timeline Entry
Represents a timestamped event within a session.
Examples:
• Claim detected
• Claim verified
• Speaker changed
• Evidence added

---

Verification
Represents the evaluation of a claim.
Contains:
• Verdict
• Confidence
• Explanation
• Provider Metadata

---

Evidence
Represents supporting material for a verification.
Contains:
• Summary
• Supporting Sources

---

Source
Represents one citation supporting a verification.
Examples:
• Government publication
• Research paper
• Encyclopedia
• News organization

---

Media File
Represents uploaded or recorded media.
Examples:
• Video
• Audio
• Transcript file

---

Value Objects
Value Objects have no independent identity.
Verdict
Allowed values:
• True
• Mostly True
• Partly True
• Misleading
• False
• Not Enough Evidence

---

Confidence Score
Represents confidence between:
0–100%
Immutable.

---

Session Type
Allowed values:
• Live
• Video
• Audio
• Transcript

---

Language
Represents the detected or selected language for a session.

---

Time Range
Represents the duration of media or a segment within a timeline.

---

Domain Events
The following business events may occur:
• SessionStarted
• SessionCompleted
• MediaUploaded
• TranscriptGenerated
• ClaimDetected
• ClaimVerified
• TimelineUpdated
• ReportGenerated
• SessionArchived
Events are immutable records of completed business actions.

---

Business Invariants
User
• Every Session belongs to exactly one User.

---

Session
• A Session cannot exist without an owner.
• Every Claim belongs to one Session.
• Reports belong to one Session.

---

Claim
• Every Claim belongs to one Session.
• A Verification cannot exist without a Claim.

---

Verification
• A Verification always produces exactly one Verdict.
• Confidence must be between 0 and 100.

---

Evidence
• Evidence may contain zero or more Sources.

---

Ownership Rules
User

└── Session

    ├── Timeline Entries

    ├── Claims

    │      └── Verification

    │              └── Evidence

    │                      └── Sources

    └── Reports

Ownership implies lifecycle management.
Deleting a parent should follow the platform’s retention and privacy policies.

---

Domain Lifecycle
stateDiagram-v2

[*] --> SessionCreated

SessionCreated --> CollectingInput

CollectingInput --> ClaimDetected

ClaimDetected --> VerificationRunning

VerificationRunning --> Verified

Verified --> TimelineUpdated

TimelineUpdated --> ReportGenerated

ReportGenerated --> SessionCompleted

SessionCompleted --> Archived

---

Future Extensions
The domain is intentionally designed to support future additions without changing existing aggregates.
Examples:
• Hybrid RAG
• Browser Extension
• Mobile Applications
• Team Workspaces
• Public Verification Library
• Organization Accounts
• Collaboration
• Knowledge Graph

---

Dependencies
Depends on:
• Engineering Handbook
• PRD
• SRS
• System Architecture

---

Next Document
06-Database-Design.md
This document translates the domain model into a PostgreSQL schema using Prisma ORM, including tables, relationships, constraints, indexes, and migration strategy.

---

Version History
Version Date Description
1.0 July 2026 Initial Domain Model

Database Design
Project: Evident
Document ID: EVD-DB-001
Version: 1.0 (Draft)
Status: Draft
Owner: Tanmaya Raghuwanshi
Created: July 2026
Last Updated: July 2026

---

Purpose
This document defines the persistence strategy, logical data model, and relational database design for Evident.
The database is derived from the Domain Model and is designed to support scalability, maintainability, and future expansion without requiring major schema redesign.

---

Design Principles
The database follows these principles:
• Domain-first design
• PostgreSQL as the primary relational database
• Prisma ORM for schema management
• Immutable audit history where appropriate
• Soft deletes for recoverable business entities
• UUID/CUID identifiers
• Strong referential integrity
• Optimized indexing strategy

---

Persistence Strategy
Different types of data are stored in different systems based on their characteristics.
Data Storage
Users PostgreSQL
Sessions PostgreSQL
Claims PostgreSQL
Verifications PostgreSQL
Evidence PostgreSQL
Sources PostgreSQL
Reports PostgreSQL
User Settings PostgreSQL
Privacy Profiles PostgreSQL
Uploaded Media Object Storage
Report Files Object Storage
Background Jobs Redis
Workflow State Redis
Cache Redis
Prompt Templates Git Repository
Temporary AI Responses Memory / Redis

---

Database Technology
Primary Database
PostgreSQL
Reasons:
• ACID compliance
• Excellent relational support
• Strong indexing
• JSON support
• Mature ecosystem
• Future analytics capability

---

ORM
Prisma
Reasons:
• Type safety
• Excellent TypeScript support
• Migration management
• Clean schema definitions
• Strong developer experience

---

Entity Relationship Overview
erDiagram

USER ||--o{ SESSION : owns

USER ||--|| USER_SETTINGS : has

USER ||--|| PRIVACY_PROFILE : has

SESSION ||--o{ CLAIM : contains

SESSION ||--o{ TIMELINE_ENTRY : contains

SESSION ||--o{ REPORT : generates

SESSION ||--o{ MEDIA_FILE : references

CLAIM ||--|| VERIFICATION : has

VERIFICATION ||--o{ EVIDENCE : contains

EVIDENCE ||--o{ SOURCE : references

---

Core Tables
user
Represents a registered platform user.
Columns
• id
• email
• displayName
• avatarUrl
• createdAt
• updatedAt
• deletedAt
Indexes
• email (unique)

---

user_settings
Stores user preferences.
Examples
• Language
• Theme
• Default AI Provider
• Notification Preferences
Relationship
1:1 with User

---

privacy_profile
Stores privacy preferences.
Examples
• Save recordings
• Save transcripts
• Retention policy
• Export permissions
Relationship
1:1 with User

---

session
Represents a verification session.
Fields
• id
• userId
• type
• title
• status
• startedAt
• completedAt
• createdAt
• updatedAt
Indexes
• userId
• status
• createdAt

---

media_file
Represents uploaded or recorded media.
Fields
• id
• sessionId
• storageKey
• mediaType
• duration
• size
• mimeType
Storage
Object Storage
Database stores metadata only.

---

timeline_entry
Chronological events.
Fields
• id
• sessionId
• timestamp
• eventType
• speakerId
• claimId
Indexes
• sessionId
• timestamp

---

claim
One factual claim.
Fields
• id
• sessionId
• speakerId
• originalText
• normalizedText
• timestamp
• language
Indexes
• sessionId
• normalizedText
• timestamp

---

verification
AI evaluation.
Fields
• id
• claimId
• verdict
• confidence
• explanation
• provider
• model
• latencyMs
• tokenUsage
• estimatedCost
• promptVersion
• verifiedAt
Relationship
1:1 with Claim

---

evidence
Supporting evidence.
Fields
• id
• verificationId
• summary
Relationship
Many evidence items may support one verification.

---

source
Citation metadata.
Fields
• id
• evidenceId
• title
• publisher
• url
• publishedDate
• reliabilityScore
Indexes
• publisher

---

report
Generated report.
Fields
• id
• sessionId
• reportType
• summary
• statistics
• generatedAt
• exportPath
Relationship
Many reports may exist for one session.

---

Common Columns
Every business table should include:
• id
• createdAt
• updatedAt
Optional:
• deletedAt
• version

---

Primary Keys
All primary keys use CUID2 generated by Prisma.
Reasons:
• Globally unique
• URL friendly
• Distributed-safe
• Better developer experience than auto-increment IDs

---

Foreign Key Rules
• Every Session belongs to one User.
• Every Claim belongs to one Session.
• Every Verification belongs to one Claim.
• Every Evidence belongs to one Verification.
• Every Source belongs to one Evidence.
• Every Report belongs to one Session.
Referential integrity is enforced at the database level.

---

Soft Delete Strategy
Business entities use:
deletedAt TIMESTAMP NULL
Deletion marks data as inactive rather than removing it immediately.
Permanent deletion is handled by the Privacy Engine according to retention policies.

---

Index Strategy
Indexes should exist for:
• Foreign keys
• Email
• Session creation time
• Claim timestamps
• Normalized claim text
• Report generation time
Composite indexes should be introduced only after query analysis.

---

Audit Strategy
Initially:
Audit information is stored using timestamps and ownership fields.
Future versions may introduce a dedicated audit_log table.

---

Migration Strategy
• Schema managed exclusively by Prisma Migrations.
• Direct production schema edits are prohibited.
• Every schema change requires a migration.

---

Backup Strategy
• Daily automated backups.
• Point-in-time recovery enabled where supported.
• Restore procedures tested regularly.

---

Scaling Strategy
Future enhancements:
• Read replicas
• Database partitioning
• Full-text search
• Materialized views
• Dedicated analytics database
These improvements should not require changes to the application domain model.

---

Dependencies
Depends on:
• EVD-DOM-001 (Domain Model)
• EVD-ARCH-003 (Component Architecture)
• EVD-ARCH-004 (Runtime Architecture)

---

Next Document
07-API-Specification.md
This document defines REST APIs, WebSocket events, request/response contracts, validation rules, authentication requirements, and error responses.

---

Version History
Version Date Description
1.0 July 2026 Initial Database Design
