import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import {join} from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

const CONTACT_FROM_EMAIL = 'contact@ylabz.com';
const CONTACT_TO_EMAIL = 'developer@ylabz.com';
const CONTACT_RATE_WINDOW_MS = 10 * 60 * 1000;
const CONTACT_RATE_MAX = 5;
const CONTACT_EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const CF_ACCOUNT_ID_REGEX = /^[a-f0-9]{32}$/i;

const CONTACT_TOPICS: Record<string, string> = {
  general: 'General Inquiry',
  mobility: 'AshBike Electric Mobility & AI Torque Curves',
  apparel: 'ZoeWear Physiological Intelligent Clothing (PIC)',
  'ai-apps': 'PhotoDo AI Visual Task Engine',
  robotics: 'ZoeRobo & Autonomous Micro-Drones',
  health: 'Hummingbird Fuel Rx & RxDigita Therapeutics',
  'mobile-stack': 'Android & iOS Modern Architecture (MAD / Swift 6)',
  'mojo-max': 'Mojo SIMD & Modular MAX Engine',
  chess: 'Dice-Battle Chess',
  partnership: 'Research Partnership & Press',
};

const expressIpHits = new Map<string, number[]>();

function isExpressRateLimited(ip: string, now: number): boolean {
  const cutoff = now - CONTACT_RATE_WINDOW_MS;
  const fresh = (expressIpHits.get(ip) ?? []).filter((ts) => ts > cutoff);
  if (fresh.length >= CONTACT_RATE_MAX) {
    expressIpHits.set(ip, fresh);
    return true;
  }
  fresh.push(now);
  expressIpHits.set(ip, fresh);
  if (expressIpHits.size > 500) {
    for (const [key, list] of expressIpHits.entries()) {
      const kept = list.filter((ts) => ts > cutoff);
      if (kept.length === 0) expressIpHits.delete(key);
      else expressIpHits.set(key, kept);
    }
  }
  return false;
}

function sanitizeHeaderLine(value: string): string {
  let out = '';
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    out += code < 32 || code === 127 ? ' ' : ch;
  }
  return out.replace(/\s+/g, ' ').trim();
}

function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

app.use('/api', express.json({limit: '16kb'}));

app.post('/api/contact', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (!req.is('application/json')) {
    res.status(415).json({ok: false, error: 'Content-Type must be application/json.'});
    return;
  }

  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({ok: false, error: 'Invalid request body.'});
    return;
  }

  const payload = body as Record<string, unknown>;

  // Honeypot field for bots
  if (typeof payload['website'] === 'string' && payload['website'].trim().length > 0) {
    res.status(200).json({
      ok: true,
      mode: 'cloudflare-email-service',
      message: 'Thank you. Your inquiry has been received.',
    });
    return;
  }

  const forwarded = req.headers['x-forwarded-for'];
  const clientIp =
    (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined) ||
    req.socket.remoteAddress ||
    'unknown';

  if (isExpressRateLimited(clientIp, Date.now())) {
    res.status(429).json({
      ok: false,
      error: 'Too many contact requests. Please wait a few minutes and try again.',
    });
    return;
  }

  const name = typeof payload['name'] === 'string' ? sanitizeHeaderLine(payload['name']) : '';
  const email = typeof payload['email'] === 'string' ? sanitizeHeaderLine(payload['email']) : '';
  const rawDomain =
    typeof payload['domain'] === 'string' ? sanitizeHeaderLine(payload['domain']) : 'general';
  const subject =
    typeof payload['subject'] === 'string' ? sanitizeHeaderLine(payload['subject']) : '';
  const message = typeof payload['message'] === 'string' ? payload['message'].trim() : '';

  if (name.length < 2 || name.length > 120) {
    res.status(400).json({
      ok: false,
      error: 'Please provide your name or organization (2–120 characters).',
    });
    return;
  }

  if (email.length < 5 || email.length > 254 || !CONTACT_EMAIL_REGEX.test(email)) {
    res.status(400).json({
      ok: false,
      error: 'Please provide a valid reply-to email address.',
    });
    return;
  }

  if (message.length < 10 || message.length > 4000) {
    res.status(400).json({
      ok: false,
      error: 'Please enter a message between 10 and 4,000 characters.',
    });
    return;
  }

  if (subject.length > 140) {
    res.status(400).json({
      ok: false,
      error: 'Subject must be 140 characters or fewer.',
    });
    return;
  }

  const topicKey = Object.prototype.hasOwnProperty.call(CONTACT_TOPICS, rawDomain)
    ? rawDomain
    : 'general';
  const topicLabel = CONTACT_TOPICS[topicKey];
  const emailSubject = subject
    ? `[Y? Lab Z] ${topicLabel} — ${subject}`
    : `[Y? Lab Z] ${topicLabel} from ${name}`;
  const submittedAt = new Date().toISOString();

  const textBody = [
    'New inquiry submitted via Y? Lab Z website (ylabz.com)',
    '------------------------------------------------------',
    `From: ${name} <${email}>`,
    `Topic: ${topicLabel}`,
    subject ? `Subject: ${subject}` : null,
    `Submitted: ${submittedAt}`,
    '',
    'Message:',
    message,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const htmlBody = `<div style="font-family:sans-serif;color:#0f172a;padding:16px;"><p><strong>Topic:</strong> ${escapeEmailHtml(topicLabel)}</p><p><strong>Sender:</strong> ${escapeEmailHtml(name)} (${escapeEmailHtml(email)})</p>${subject ? `<p><strong>Subject:</strong> ${escapeEmailHtml(subject)}</p>` : ''}<p><strong>Message:</strong></p><p>${escapeEmailHtml(message).replace(/\r?\n/g, '<br />')}</p></div>`;

  const cfAccountId = (process.env['CLOUDFLARE_ACCOUNT_ID'] ?? '').trim();
  const cfApiToken = (process.env['CLOUDFLARE_EMAIL_API_TOKEN'] ?? '').trim();

  if (cfAccountId && cfApiToken) {
    if (!CF_ACCOUNT_ID_REGEX.test(cfAccountId)) {
      res.status(500).json({
        ok: false,
        error: 'Server Cloudflare Account ID configuration is invalid.',
      });
      return;
    }

    try {
      const cfResponse = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/email/sending/send`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cfApiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: {email: CONTACT_FROM_EMAIL, name: 'Y? Lab Z Contact'},
            to: CONTACT_TO_EMAIL,
            reply_to: {email, name},
            subject: emailSubject,
            text: textBody,
            html: htmlBody,
          }),
        },
      );

      if (!cfResponse.ok) {
        const cfError = (await cfResponse.json().catch(() => null)) as {
          errors?: {message?: string}[];
        } | null;
        const detail = cfError?.errors?.[0]?.message || 'Cloudflare Email Service rejected the request.';
        res.status(cfResponse.status >= 400 && cfResponse.status < 500 ? cfResponse.status : 502).json({
          ok: false,
          error: detail,
        });
        return;
      }

      const cfResult = (await cfResponse.json().catch(() => null)) as {
        result?: {messageId?: string};
      } | null;
      res.status(200).json({
        ok: true,
        mode: 'cloudflare-email-service',
        from: CONTACT_FROM_EMAIL,
        to: CONTACT_TO_EMAIL,
        messageId: cfResult?.result?.messageId,
        message: 'Your inquiry has been delivered to developer@ylabz.com.',
      });
      return;
    } catch (error) {
      console.error('[Contact API] Cloudflare Email Service REST error:', error);
      res.status(502).json({
        ok: false,
        error: 'Unable to reach Cloudflare Email Service right now. Please try again shortly.',
      });
      return;
    }
  }

  // Local/AI Studio Express preview fallback (live Workers EMAIL binding runs on Cloudflare)
  res.status(200).json({
    ok: true,
    mode: 'preview',
    from: CONTACT_FROM_EMAIL,
    to: CONTACT_TO_EMAIL,
    message:
      'Validated in preview mode. Deploy to Cloudflare Workers to deliver live emails from contact@ylabz.com to developer@ylabz.com via Cloudflare Email Service.',
  });
});

app.use('/api', (_req, res) => {
  res.status(404).json({ok: false, error: 'API endpoint not found.'});
});

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
