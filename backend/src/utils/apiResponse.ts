import { Response } from 'express';

export class AppError extends Error {
  public statusCode: number;
  public errorCode?: string;
  public details?: any;

  constructor(message: string, statusCode: number = 500, errorCode?: string, details?: any) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string | string[] | any;
  details?: any;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const sendSuccess = <T>(
  res: Response,
  data?: T,
  message: string = 'Success',
  statusCode: number = 200
): Response => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const sendError = (
  res: Response,
  message: string = 'Internal Server Error',
  statusCode: number = 500,
  error?: any,
  details?: any
): Response => {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(error !== undefined ? { error } : {}),
    ...(details !== undefined ? { details } : {}),
  });
};

export const sendPaginated = <T>(
  res: Response,
  data: T[],
  pagination: { page: number; limit: number; total: number; totalPages?: number },
  message: string = 'Success',
  statusCode: number = 200
): Response => {
  const totalPages = pagination.totalPages ?? Math.ceil(pagination.total / (pagination.limit || 10));
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    pagination: {
      ...pagination,
      totalPages,
    },
  });
};

// Aliases for compatibility
export const success = (res: Response, data?: any, message: string = 'Success', statusCode: number = 200) =>
  sendSuccess(res, data, message, statusCode);

export const error = (res: Response, message: string = 'Error', statusCode: number = 400, errDetails?: any) =>
  sendError(res, message, statusCode, errDetails);

export const paginated = (res: Response, data: any[], total: number, page: number, limit: number) =>
  sendPaginated(res, data, { page, limit, total }, 'Success', 200);
