/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Vercel Serverless Function adapter for Vantage Express backend (/api/*).
 * Preserves raw request bytes (bodyParser: false) for Stripe webhook HMAC verification.
 */

import crypto from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';
import { createApp, validateStartupSecrets } from '../server';

export const config = {
  api: {
    bodyParser: false,
  },
};

type CachedApp = ReturnType<typeof createApp>['app'];

let cachedAppPromise: Promise<CachedApp> | null = null;

function getInitializedApp(): Promise<CachedApp> {
  if (!cachedAppPromise) {
    cachedAppPromise = (async () => {
      let sessionSecret: string;
      try {
        ({ sessionSecret } = validateStartupSecrets());
      } catch (err) {
        if (process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV === 'production') {
          throw err;
        }
        sessionSecret = crypto.randomBytes(32).toString('hex');
        console.warn(
          '[Vercel API Warning] SESSION_SECRET is missing; using ephemeral key for non-production preview.'
        );
      }

      const { app, storeManager } = createApp({ sessionSecret });
      await storeManager.init();
      return app;
    })().catch((err) => {
      cachedAppPromise = null;
      throw err;
    });
  }
  return cachedAppPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getInitializedApp();
  return app(req as any, res as any);
}
