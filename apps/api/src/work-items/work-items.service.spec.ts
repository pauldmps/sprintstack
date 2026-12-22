import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { WorkItemsService } from './work-items.service';

describe('WorkItemsService attachments', () => {
  it('waits for signed URLs and does not sign files for inaccessible work items', async () => {
    const findFirst = vi.fn().mockResolvedValue({ projectId: 'p1' });
    const getFileDownloadUrl = vi.fn().mockResolvedValue('https://files.test/a');
    const module = await Test.createTestingModule({
      providers: [
        WorkItemsService,
        {
          provide: PrismaService,
          useValue: {
            workItem: { findFirst },
            attachment: { findMany: vi.fn().mockResolvedValue([{ id: 'a', storageKey: 'key' }]) },
          },
        },
        { provide: StorageService, useValue: { getFileDownloadUrl } },
      ],
    }).compile();
    const service = module.get(WorkItemsService);
    await expect(service.getAllAttachmentsByWorkItemId('o1', 'u1', 'w1')).resolves.toEqual([
      { id: 'a', url: 'https://files.test/a' },
    ]);
    expect(getFileDownloadUrl).toHaveBeenCalledWith('key', true);
    findFirst.mockResolvedValue(null);
    await expect(service.getAllAttachmentsByWorkItemId('o1', 'u2', 'w1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(getFileDownloadUrl).toHaveBeenCalledTimes(1);
  });
});
