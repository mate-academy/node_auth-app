import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { validateEnvironment } from '../src/config/env.validation';
import { TfaSecretEncryptionService } from '../src/iam/authentication/tfa-secret-encryption.service';
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';

const BATCH_SIZE = 100;

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),
    PrismaModule,
  ],
  providers: [TfaSecretEncryptionService],
})
class TfaMigrationModule {}

async function migrate(): Promise<void> {
  const app = await NestFactory.createApplicationContext(TfaMigrationModule);

  try {
    const prisma = app.get(PrismaService);
    const encryption = app.get(TfaSecretEncryptionService);

    let cursor: string | undefined;
    let migrated = 0;
    let alreadyEncrypted = 0;

    while (true) {
      const users = await prisma.user.findMany({
        where: {
          tfaSecret: { not: null },
        },
        select: {
          id: true,
          tfaSecret: true,
        },
        orderBy: {
          id: 'asc',
        },
        take: BATCH_SIZE,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      });

      if (users.length === 0) {
        break;
      }

      for (const user of users) {
        const secret = user.tfaSecret;

        if (!secret) {
          continue;
        }

        if (secret.startsWith('v1:')) {
          encryption.decrypt(secret, user.id);
          alreadyEncrypted += 1;
          continue;
        }

        if (!/^[A-Z2-7]+$/.test(secret)) {
          throw new Error(`Unexpected legacy TFA secret format for user ${user.id}`);
        }

        const updated = await prisma.user.updateMany({
          where: {
            id: user.id,
            tfaSecret: secret,
          },
          data: {
            tfaSecret: encryption.encrypt(secret, user.id),
          },
        });

        if (updated.count !== 1) {
          throw new Error(`TFA settings changed for user ${user.id}. Run the migration again`);
        }

        migrated += 1;
      }

      cursor = users[users.length - 1].id;
    }

    console.log(`TFA migration completed. Migrated: ${migrated}. Already encrypted: ${alreadyEncrypted}.`);
  } finally {
    await app.close();
  }
}

void migrate().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'TFA migration failed');
  process.exitCode = 1;
});
