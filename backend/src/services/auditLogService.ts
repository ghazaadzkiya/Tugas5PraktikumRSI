import type sql from 'mssql';
import type { AuditLogDto, AuditLogPageDto } from '../dtos/auditDto.ts';
import { NotFoundError } from '../errors/NotFoundError.ts';
import {
  AuditLogRepository,
  type AuditEntry,
} from '../repositories/auditLogRepository.ts';
import type { AuditLogQuery } from '../schemas/auditSchema.ts';
import type { AuthUser } from '../types/user.ts';

export class AuditLogService {
  private auditLogRepository: AuditLogRepository;

  constructor(auditLogRepository: AuditLogRepository = new AuditLogRepository()) {
    this.auditLogRepository = auditLogRepository;
  }

  /** Dipanggil di dalam transaksi mutasi bisnis supaya audit ikut atomik. */
  async record(input: AuditEntry, transaction?: sql.Transaction): Promise<void> {
    await this.auditLogRepository.create(input, transaction);
  }

  /** Best-effort audit login. Kegagalan audit tidak boleh membatalkan login pengguna. */
  async recordLogin(
    user: AuthUser,
    ipAddress?: string | null,
    userAgent?: string | null,
  ): Promise<void> {
    try {
      await this.record({
        userId: user.id,
        action: 'LOGIN',
        targetTable: 'USERS',
        targetId: user.id,
        metadata: {
          role: user.role,
          ip_address: ipAddress ?? '127.0.0.1',
          user_agent: userAgent ?? 'Unknown',
          result: 'SUCCESS',
        },
      });
    } catch (error) {
      console.error('Audit LOGIN gagal dicatat:', error);
    }
  }

  /** Best-effort audit logout. Kegagalan audit tidak boleh membatalkan logout pengguna. */
  async recordLogout(
    user: AuthUser,
    ipAddress?: string | null,
    userAgent?: string | null,
  ): Promise<void> {
    try {
      await this.record({
        userId: user.id,
        action: 'LOGOUT',
        targetTable: 'USERS',
        targetId: user.id,
        metadata: {
          role: user.role,
          ip_address: ipAddress ?? '127.0.0.1',
          user_agent: userAgent ?? 'Unknown',
          result: 'SUCCESS',
        },
      });
    } catch (error) {
      console.error('Audit LOGOUT gagal dicatat:', error);
    }
  }

  async list(query: AuditLogQuery): Promise<AuditLogPageDto> {
    const { items, total } = await this.auditLogRepository.findPage(query);
    const totalPages = total === 0 ? 0 : Math.ceil(total / query.pageSize);

    return {
      items,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages,
      },
    };
  }

  async get(id: number): Promise<AuditLogDto> {
    const item = await this.auditLogRepository.findById(id);
    if (!item) {
      throw new NotFoundError('Audit log tidak ditemukan');
    }
    return item;
  }
}
