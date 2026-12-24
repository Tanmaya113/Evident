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
  /** Longest stretch of text the provider takes at once, if below the default. */
  readonly chunkChars?: number;

  /**
   * Detect factual claims from a text transcript.
   * Returns an array of detected claims with text and relative position index.
   */
  detectClaims(transcript: string): Promise<ClaimResult[]>;

  /**
   * Verify a single factual claim.
   * `sources` are passages retrieved for the claim; evidence in the result
   * must be chosen from them, never invented by the provider.
   */
  verifyClaim(
    claim: string,
    sources?: EvidenceItem[],
  ): Promise<VerificationResult>;
}
