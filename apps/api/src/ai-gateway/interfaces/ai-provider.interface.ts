import { VerificationVerdict } from '@evident/shared';

export interface ClaimResult {
  text: string;
  position: number;
}

export interface EvidenceItem {
  title: string;
  url: string;
  publisher: string;
  snippet: string;
}

export interface VerificationResult {
  verdict: VerificationVerdict;
  confidence: number;
  explanation: string;
  evidence: EvidenceItem[];
}

export interface AiProvider {
  /**
   * Detect factual claims from a text transcript.
   * Returns an array of detected claims with text and relative position index.
   */
  detectClaims(transcript: string): Promise<ClaimResult[]>;

  /**
   * Verify a single factual claim.
   * Returns a structured verdict, confidence score, explanation, and evidence sources.
   */
  verifyClaim(claim: string): Promise<VerificationResult>;
}
