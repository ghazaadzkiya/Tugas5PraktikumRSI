import type { Request, Response } from 'express';
import { getValidated } from '../middlewares/validate.ts';
import { getUser, tryGetCurrentUser } from '../middlewares/auth.ts';
import type { LoginInput, RegisterInput } from '../schemas/authSchema.ts';
import { AuthService } from '../services/authService.ts';
import { AuditLogService } from '../services/auditLogService.ts';
import { clearAuthCookie, setAuthCookie } from '../utils/cookie.ts';
import { getClientInfo } from '../utils/clientInfo.ts';

export class AuthController {
  private authService: AuthService;
  private auditLogService: AuditLogService;

  constructor(
    authService: AuthService = new AuthService(),
    auditLogService: AuditLogService = new AuditLogService(),
  ) {
    this.authService = authService;
    this.auditLogService = auditLogService;
  }

  register = async (_req: Request, res: Response): Promise<void> => {
    const input = getValidated<RegisterInput>(res, 'body');
    const user = await this.authService.register(input);

    res.status(201).json({ status: 'success', data: user });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const input = getValidated<LoginInput>(res, 'body');
    const result = await this.authService.login(input);

    setAuthCookie(res, result.token);

    const clientInfo = getClientInfo(req);
    await this.auditLogService.recordLogin(
      result.user,
      clientInfo.ipAddress,
      clientInfo.userAgent,
    );

    res.status(200).json({ status: 'success', data: result.user });
  };

  me = async (req: Request, res: Response): Promise<void> => {
    const user = getUser(req);
    const data = await this.authService.me(user.id);

    res.status(200).json({ status: 'success', data });
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    const currentUser = await tryGetCurrentUser(req);
    if (currentUser) {
      const clientInfo = getClientInfo(req);
      await this.auditLogService.recordLogout(
        currentUser,
        clientInfo.ipAddress,
        clientInfo.userAgent,
      );
    }

    clearAuthCookie(res);
    res.status(204).send();
  };
}
