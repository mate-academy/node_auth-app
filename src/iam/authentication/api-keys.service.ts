import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { HashingService } from '../hashing/hashing.service';

export interface GeneratedApiKeyPayload {
  apiKey: string;
  hashedKey: string;
}

@Injectable()
export class ApiKeysService {
  constructor(private readonly hashingService: HashingService) {}

  async createAndHash(id: string): Promise<GeneratedApiKeyPayload> {
    const apiKey = this.generateApiKey(id);
    const hashedKey = await this.hashingService.hash(apiKey);

    return { apiKey, hashedKey };
  }

  async validate(apiKey: string, hashedKey: string): Promise<boolean> {
    return this.hashingService.compare(apiKey, hashedKey);
  }

  extractIdFromApiKey(apiKey: string): string {
    const [id] = Buffer.from(apiKey, 'base64').toString('utf8').split(' ');

    return id;
  }

  private generateApiKey(id: string): string {
    return Buffer.from(`${id} ${randomUUID()}`).toString('base64');
  }
}
