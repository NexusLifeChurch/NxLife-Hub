import type { ApiResponse } from '@nxlife/shared-core';

export interface GasClientConfig {
  baseUrl: string;
  getToken: () => string | null;
  version?: string;
}

/**
 * Sends JSON requests to Google Apps Script Web App using `text/plain`
 * to avoid browser CORS OPTIONS preflight (which GAS does not handle).
 */
export function createGasApiClient(config: GasClientConfig) {
  const version = config.version ?? 'v1';

  async function call<TResponse, TPayload = Record<string, unknown>>(
    action: string,
    payload?: TPayload,
  ): Promise<ApiResponse<TResponse>> {
    if (!config.baseUrl) {
      return {
        success: false,
        data: null,
        error: {
          code: 'API_URL_NOT_CONFIGURED',
          message: 'ยังไม่ได้ตั้งค่า VITE_GAS_API_URL สำหรับเชื่อมต่อ Backend',
        },
        meta: {
          requestId: 'local',
          timestamp: new Date().toISOString(),
        },
      };
    }

    const body = JSON.stringify({
      version,
      action,
      token: config.getToken(),
      payload: payload ?? {},
    });

    try {
      const response = await fetch(config.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body,
      });

      if (!response.ok) {
        return {
          success: false,
          data: null,
          error: {
            code: `HTTP_${response.status}`,
            message: 'ไม่สามารถติดต่อเซิร์ฟเวอร์ API ได้',
          },
          meta: {
            requestId: 'http_err',
            timestamp: new Date().toISOString(),
          },
        };
      }

      return (await response.json()) as ApiResponse<TResponse>;
    } catch (err) {
      return {
        success: false,
        data: null,
        error: {
          code: 'NETWORK_ERROR',
          message: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการเชื่อมต่อเครือข่าย',
        },
        meta: {
          requestId: 'net_err',
          timestamp: new Date().toISOString(),
        },
      };
    }
  }

  return { call };
}
