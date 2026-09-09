import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { VerificationVerdict } from '@evident/shared';

import { SessionService } from '../session/session.service';
import { DevUserGuard } from '../user/dev-user.guard';

import { ClaimController } from './claim.controller';
import { ClaimService } from './claim.service';
import { ClaimRepository } from './claim.repository';

describe('ClaimModule', () => {
  let controller: ClaimController;
  let service: ClaimService;

  const mockUser = { id: 'usr_test' };
  const mockClaim = {
    id: 'clm_123',
    sessionId: 'ses_123',
    transcriptId: 'tx_123',
    text: 'The earth orbits the sun.',
    position: 1,
    createdAt: new Date(),
    verification: {
      id: 'ver_123',
      claimId: 'clm_123',
      verdict: VerificationVerdict.TRUE,
      confidence: 95,
      explanation: 'Confirmed by astronomy.',
      createdAt: new Date(),
      evidence: [
        {
          id: 'ev_123',
          verificationId: 'ver_123',
          title: 'NASA Solar System',
          url: 'https://nasa.gov',
          publisher: 'NASA',
          snippet: 'Earth orbits Sun',
          createdAt: new Date(),
        },
      ],
    },
  };

  const mockClaimService = {
    getClaimsBySession: jest.fn().mockResolvedValue([mockClaim]),
    getClaimById: jest.fn().mockImplementation((id: string) => {
      if (id === 'clm_123') return Promise.resolve(mockClaim);
      throw new NotFoundException(`Claim ${id} not found.`);
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClaimController],
      providers: [
        { provide: ClaimService, useValue: mockClaimService },
        { provide: ClaimRepository, useValue: {} },
        { provide: SessionService, useValue: {} },
      ],
    })
      .overrideGuard(DevUserGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<ClaimController>(ClaimController);
    service = module.get<ClaimService>(ClaimService);
  });

  it('should return all claims for a session', async () => {
    const spy = jest.spyOn(service, 'getClaimsBySession');
    const result = await controller.getSessionClaims('ses_123', mockUser);
    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0]?.text).toBe('The earth orbits the sun.');
    expect(spy).toHaveBeenCalledWith('ses_123', mockUser.id);
  });

  it('should return a single claim by ID', async () => {
    const spy = jest.spyOn(service, 'getClaimById');
    const result = await controller.getClaim('clm_123', mockUser);
    expect(result.success).toBe(true);
    expect(result.data.id).toBe('clm_123');
    expect(spy).toHaveBeenCalledWith('clm_123', mockUser.id);
  });

  it('should throw NotFoundException for invalid claim ID', async () => {
    await expect(controller.getClaim('clm_invalid', mockUser)).rejects.toThrow(
      NotFoundException,
    );
  });
});
