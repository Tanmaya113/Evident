import { Injectable } from '@nestjs/common';
import { prisma, Evidence } from '@evident/database';

@Injectable()
export class EvidenceRepository {
  /**
   * Bulk insert evidence items for a verification.
   */
  async createEvidenceItems(
    items: {
      verificationId: string;
      title: string;
      url: string;
      publisher: string;
      snippet: string;
    }[],
  ): Promise<Evidence[]> {
    const created: Evidence[] = [];
    for (const item of items) {
      const record = await prisma.evidence.create({
        data: {
          verificationId: item.verificationId,
          title: item.title,
          url: item.url,
          publisher: item.publisher,
          snippet: item.snippet,
        },
      });
      created.push(record);
    }
    return created;
  }

  /**
   * Find evidence items for a verification ID.
   */
  async findByVerificationId(verificationId: string): Promise<Evidence[]> {
    return prisma.evidence.findMany({
      where: { verificationId },
      orderBy: { createdAt: 'asc' },
    });
  }
}
