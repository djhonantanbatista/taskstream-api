import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

/**
 * Cache layer with Redis when available, in-memory Map otherwise.
 * Enables forever-free deploys without Upstash/Redis (CACHE_ENABLED=false).
 */
@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis | null = null;
  private readonly memory = new Map<
    string,
    { value: string; expiresAt?: number }
  >();
  private readonly enabled: boolean;

  constructor(private readonly configService: ConfigService) {
    const explicit = this.configService.get<string>('CACHE_ENABLED');
    this.enabled = explicit !== 'false' && explicit !== '0';

    if (!this.enabled) {
      this.logger.warn(
        'Cache disabled — using in-memory store (single-instance only)',
      );
      return;
    }

    const redisUrl = this.configService.get<string>('REDIS_URL');

    try {
      if (redisUrl) {
        this.client = new Redis(redisUrl, {
          maxRetriesPerRequest: 1,
          lazyConnect: true,
          enableOfflineQueue: false,
        });
      } else {
        const password = this.configService.get<string>('REDIS_PASSWORD');
        this.client = new Redis({
          host: this.configService.get<string>('REDIS_HOST', 'localhost'),
          port: this.configService.get<number>('REDIS_PORT', 6379),
          password: password || undefined,
          maxRetriesPerRequest: 1,
          lazyConnect: true,
          enableOfflineQueue: false,
        });
      }

      this.client.on('error', (err) => {
        this.logger.warn(
          `Redis error (falling back to memory): ${err.message}`,
        );
      });

      void this.client.connect().catch((err: Error) => {
        this.logger.warn(
          `Redis unavailable (${err.message}) — using in-memory store`,
        );
      });
    } catch (err) {
      this.logger.warn(
        `Redis init failed (${(err as Error).message}) — using in-memory store`,
      );
      this.client = null;
    }
  }

  private get defaultTtl(): number {
    return this.configService.get<number>('REDIS_TTL', 30);
  }

  private isRedisReady(): boolean {
    return this.client?.status === 'ready';
  }

  private memoryGet(key: string): string | null {
    const entry = this.memory.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.memory.delete(key);
      return null;
    }
    return entry.value;
  }

  private memorySet(key: string, value: string, ttlSeconds?: number): void {
    this.memory.set(key, {
      value,
      expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined,
    });
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      if (this.isRedisReady()) {
        const data = await this.client.get(key);
        return data ? (JSON.parse(data) as T) : null;
      }
    } catch {
      // fall through to memory
    }

    const data = this.memoryGet(key);
    return data ? (JSON.parse(data) as T) : null;
  }

  async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    const ttl = ttlSeconds ?? this.defaultTtl;
    const serialized = JSON.stringify(value);

    try {
      if (this.isRedisReady()) {
        await this.client.set(key, serialized, 'EX', ttl);
        return;
      }
    } catch {
      // fall through to memory
    }

    this.memorySet(key, serialized, ttl);
  }

  async del(...keys: string[]): Promise<void> {
    if (keys.length === 0) return;

    try {
      if (this.isRedisReady()) {
        await this.client.del(...keys);
      }
    } catch {
      // ignore
    }

    for (const key of keys) {
      this.memory.delete(key);
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      try {
        await this.client.quit();
      } catch {
        this.client.disconnect();
      }
    }
  }
}
