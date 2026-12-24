import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { VerificationVerdict } from '@evident/shared';

import { SessionService } from '../session/session.service';
import { ClaimRepository } from '../claim/claim.repository';

import { ReportService } from './report.service';
import { SessionShareRepository } from './session-share.repository';

const ownerId = 'usr_owner';

function makeSession(overrides: Record<string, unknown> = {}) {
  return {
    id: 'ses_1',
    userId: ownerId,
    title: 'Debate Night Fact-Check',
    description: null,
    sessionType: 'TRANSCRIPT',
    status: 'COMPLETED',
    createdAt: new Date('2026-09-01T10:00:00Z'),
    completedAt: new Date('2026-09-01T11:00:00Z'),
    ...overrides,
  };
}

function makeClaim(overrides: Record<string, unknown> = {}) {
  return {
    id: 'clm_1',
    sessionId: 'ses_1',
    transcriptId: 'trx_1',
    text: 'Global renewable capacity grew 50% last year.',
    position: 1,
    createdAt: new Date('2026-09-01T10:30:00Z'),
    verification: null,
    ...overrides,
  };
}

function makeVerification(overrides: Record<string, unknown> = {}) {
  return {
    id: 'ver_1',
    claimId: 'clm_1',
    verdict: 'TRUE',
    confidence: 88,
    explanation: 'Matches IEA 2026 annual report figures.',
    createdAt: new Date('2026-09-01T10:35:00Z'),
    evidence: [
      {
        id: 'ev_1',
        verificationId: 'ver_1',
        title: 'IEA Renewables 2026',
        url: 'https://www.iea.org/renewables2026',
        publisher: 'IEA',
        snippet: 'Capacity expanded by 50% year over year.',
        createdAt: new Date('2026-09-01T10:35:00Z'),
      },
    ],
    ...overrides,
  };
}

describe('ReportService', () => {
  let service: ReportService;
  const mockSessionService = {
    getSession: jest.fn(),
    getSessionById: jest.fn(),
  };
  const mockClaimRepository = {
    findAllBySessionId: jest.fn(),
  };
  const mockShareRepository = {
    findBySessionId: jest.fn(),
    findByToken: jest.fn(),
    create: jest.fn(),
    deleteBySessionId: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportService,
        { provide: SessionService, useValue: mockSessionService },
        { provide: ClaimRepository, useValue: mockClaimRepository },
        { provide: SessionShareRepository, useValue: mockShareRepository },
      ],
    }).compile();

    service = module.get<ReportService>(ReportService);

    mockSessionService.getSession.mockResolvedValue(makeSession());
    mockSessionService.getSessionById.mockResolvedValue(makeSession());
    mockClaimRepository.findAllBySessionId.mockResolvedValue([]);
  });

  describe('getReport', () => {
    it('enforces ownership through SessionService', async () => {
      mockSessionService.getSession.mockRejectedValueOnce(
        new NotFoundException('Session ses_1 not found.'),
      );
      await expect(service.getReport('ses_1', 'usr_other')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('builds an empty report with no claims', async () => {
      const report = await service.getReport('ses_1', ownerId);

      expect(report.summary.totalClaims).toBe(0);
      expect(report.summary.verifiedClaims).toBe(0);
      expect(report.summary.overallVerdict).toBeNull();
      expect(report.summary.averageConfidence).toBeNull();
      expect(report.session.title).toBe('Debate Night Fact-Check');
    });

    it('tallies verdicts and computes average confidence', async () => {
      mockClaimRepository.findAllBySessionId.mockResolvedValue([
        makeClaim({
          id: 'clm_1',
          position: 1,
          verification: makeVerification(),
        }),
        makeClaim({
          id: 'clm_2',
          position: 2,
          verification: makeVerification({
            id: 'ver_2',
            claimId: 'clm_2',
            verdict: 'FALSE',
            confidence: 72,
          }),
        }),
        makeClaim({
          id: 'clm_3',
          position: 3,
          verification: makeVerification({
            id: 'ver_3',
            claimId: 'clm_3',
            verdict: 'TRUE',
            confidence: 95,
          }),
        }),
        makeClaim({ id: 'clm_4', position: 4, verification: null }),
      ]);

      const report = await service.getReport('ses_1', ownerId);

      expect(report.summary.totalClaims).toBe(4);
      expect(report.summary.verifiedClaims).toBe(3);
      expect(report.summary.verdictCounts[VerificationVerdict.TRUE]).toBe(2);
      expect(report.summary.verdictCounts[VerificationVerdict.FALSE]).toBe(1);
      expect(report.summary.averageConfidence).toBe(85); // (88 + 72 + 95) / 3
      expect(report.summary.overallVerdict).toBe(
        VerificationVerdict.MOSTLY_TRUE,
      );
    });

    it.each([
      [['TRUE', 'TRUE'], 'TRUE'],
      [['TRUE', 'FALSE'], 'PARTLY_TRUE'],
      [['MISLEADING', 'MISLEADING'], 'MISLEADING'],
      [['FALSE', 'FALSE'], 'FALSE'],
      [['FALSE', 'FALSE', 'FALSE', 'TRUE'], 'MISLEADING'],
      [['TRUE', 'NOT_ENOUGH_EVIDENCE'], 'TRUE'],
      [
        ['TRUE', 'NOT_ENOUGH_EVIDENCE', 'NOT_ENOUGH_EVIDENCE'],
        'NOT_ENOUGH_EVIDENCE',
      ],
    ])('summarises %j as %s', async (verdicts, expected) => {
      mockClaimRepository.findAllBySessionId.mockResolvedValue(
        verdicts.map((verdict, i) =>
          makeClaim({
            id: `clm_${i}`,
            verification: makeVerification({ verdict }),
          }),
        ),
      );
      const report = await service.getReport('ses_1', ownerId);
      expect(report.summary.overallVerdict).toBe(expected);
    });

    it('flags demo verdicts', async () => {
      mockClaimRepository.findAllBySessionId.mockResolvedValue([
        makeClaim({
          verification: makeVerification({ explanation: 'Demo answer: yes.' }),
        }),
      ]);
      const report = await service.getReport('ses_1', ownerId);
      expect(report.demo).toBe(true);
    });

    it('maps evidence into verification results', async () => {
      mockClaimRepository.findAllBySessionId.mockResolvedValue([
        makeClaim({ verification: makeVerification() }),
      ]);

      const report = await service.getReport('ses_1', ownerId);
      const evidence = report.claims[0]?.verification?.evidence ?? [];

      expect(evidence).toHaveLength(1);
      expect(evidence[0]?.publisher).toBe('IEA');
      expect(evidence[0]?.url).toBe('https://www.iea.org/renewables2026');
    });
  });

  describe('share lifecycle', () => {
    it('creates a share link with the public web origin', async () => {
      mockShareRepository.findBySessionId.mockResolvedValue(null);
      mockShareRepository.create.mockResolvedValue({
        id: 'shr_1',
        sessionId: 'ses_1',
        token: 'tok_abc',
        visibility: 'ANYONE',
        createdAt: new Date('2026-09-01T12:00:00Z'),
      });

      const share = await service.createShare('ses_1', ownerId);

      expect(share.url).toContain('/reports/tok_abc');
      expect(share.visibility).toBe('ANYONE');
    });

    it('returns the existing share instead of creating a new one', async () => {
      mockShareRepository.findBySessionId.mockResolvedValue({
        id: 'shr_1',
        sessionId: 'ses_1',
        token: 'tok_existing',
        visibility: 'ANYONE',
        createdAt: new Date('2026-09-01T12:00:00Z'),
      });

      const share = await service.createShare('ses_1', ownerId);

      expect(mockShareRepository.create).not.toHaveBeenCalled();
      expect(share.url).toContain('tok_existing');
    });

    it('revokes the share via the repository', async () => {
      await service.revokeShare('ses_1', ownerId);
      expect(mockShareRepository.deleteBySessionId).toHaveBeenCalledWith(
        'ses_1',
      );
    });
  });

  describe('getSharedReport (public token access)', () => {
    it('resolves an ANYONE token to the report without user context', async () => {
      mockShareRepository.findByToken.mockResolvedValue({
        id: 'shr_1',
        sessionId: 'ses_1',
        token: 'tok_abc',
        visibility: 'ANYONE',
        createdAt: new Date(),
      });
      mockClaimRepository.findAllBySessionId.mockResolvedValue([
        makeClaim({ verification: makeVerification() }),
      ]);

      const report = await service.getSharedReport('tok_abc');

      expect(report.session.id).toBe('ses_1');
      expect(report.summary.verifiedClaims).toBe(1);
    });

    it('rejects an unknown token with 404', async () => {
      mockShareRepository.findByToken.mockResolvedValue(null);
      await expect(service.getSharedReport('tok_missing')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('rejects an OWNER-visibility token with 404', async () => {
      mockShareRepository.findByToken.mockResolvedValue({
        id: 'shr_2',
        sessionId: 'ses_1',
        token: 'tok_owner',
        visibility: 'OWNER',
        createdAt: new Date(),
      });
      await expect(service.getSharedReport('tok_owner')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('rejects a token pointing at a deleted session with 404', async () => {
      mockShareRepository.findByToken.mockResolvedValue({
        id: 'shr_3',
        sessionId: 'ses_gone',
        token: 'tok_gone',
        visibility: 'ANYONE',
        createdAt: new Date(),
      });
      mockSessionService.getSessionById.mockResolvedValue(null);
      await expect(service.getSharedReport('tok_gone')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
