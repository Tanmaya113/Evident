import { Injectable } from '@nestjs/common';
import { Evidence } from '@evident/database';

import { EvidenceRepository } from './evidence.repository';

@Injectable()
export class EvidenceService {
  constructor(private readonly evidenceRepository: EvidenceRepository) {}

  async getEvidenceForVerification(
    verificationId: string,
  ): Promise<Evidence[]> {
    return this.evidenceRepository.findByVerificationId(verificationId);
  }
}
