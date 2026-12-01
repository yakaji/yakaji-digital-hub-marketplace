/**
 * Local stand-in for the private `@appdeploy/client` package.
 *
 * That package only exists on the AppDeploy platform and isn't published to npm,
 * so it can't be installed in a Netlify build. This module has the same small
 * surface the app uses (`api`, `auth`, `notifications`, `ws`), which lets the
 * frontend build and render on Netlify.
 *
 * - `api` makes plain JSON `fetch` calls to same-origin `/api/*` routes and
 *   returns `{ data }`. Failures throw an error shaped like `{ response: { status, data } }`
 *   so the app's existing error handling still works.
 * - `auth`, `notifications` and `ws` are inert until a backend that provides
 *   them is hosted on Netlify.
 */

export type ApiResponse<T = any> = { data: T; status: number };

export class ApiError extends Error {
  response: { status: number; data: any };
  constructor(status: number, data: any, message?: string) {
    super(message || data?.error || data?.message || `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.response = { status, data };
  }
}

async function request<T = any>(method: string, url: string, body?: unknown): Promise<ApiResponse<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, null, 'Unable to reach the server. Please try again.');
  }
  const text = await res.text();
  let data: any = null;
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  if (text && isJson) {
    try { data = JSON.parse(text); } catch { data = null; }
  }
  if (!res.ok) throw new ApiError(res.status, data);
  if (!isJson) throw new ApiError(res.status, null, 'This feature is not available yet.');
  return { data: data as T, status: res.status };
}

export const api = {
  get: <T = any>(url: string) => request<T>('GET', url),
  delete: <T = any>(url: string) => request<T>('DELETE', url),
  post: <T = any>(url: string, body: unknown = {}) => request<T>('POST', url, body),
  put: <T = any>(url: string, body: unknown = {}) => request<T>('PUT', url, body),
  patch: <T = any>(url: string, body: unknown = {}) => request<T>('PATCH', url, body),
};

export type AuthUser = { id: string; email?: string; name?: string; [key: string]: any };

export const auth = {
  async getUser(): Promise<any> {
    return null;
  },
  async signInWithRedirect(): Promise<void> {
    throw new Error('Sign-in is not available yet on this deployment.');
  },
  async signOut(): Promise<void> {
    /* no session to clear */
  },
};

export const notifications = {
  async subscribe(): Promise<void> {
    throw new Error('Device notifications are not available yet on this deployment.');
  },
  onMessage(_handler: (message: unknown) => void): () => void {
    return () => {};
  },
};

export type SocketConnection = {
  connectionId: string | null;
  ready: Promise<void>;
  onMessage: (handler: (message: any) => void) => void;
  send: (message: unknown) => void;
  disconnect: () => void;
};

export const ws = {
  connect(): SocketConnection {
    return {
      connectionId: null,
      // Never resolves: there is no realtime server to connect to.
      ready: new Promise<void>(() => {}),
      onMessage: () => {},
      send: () => {},
      disconnect: () => {},
    };
  },
};
