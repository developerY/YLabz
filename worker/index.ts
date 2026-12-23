/**
 * Cloudflare Worker entrypoint for Y? Lab Z
 * Handles POST /api/contact via Cloudflare Email Service (send_email binding)
 * and serves static prerendered Angular routes via env.ASSETS.
 */

interface EmailAddress {
  email: string;
  name?: string;
}

interface EmailMessageBuilder {
  from: string | EmailAddress;
  to: string | EmailAddress | (string | EmailAddress)[];
  replyTo?: string | EmailAddress;
  subject: string;
  text?: string;
  html?: string;
  headers?: Record<string, string>;
}

interface EmailSendResult {
  messageId?: string;
  [key: string]: unknown;
}

interface SendEmailBinding {
  send(message: EmailMessageBuilder): Promise<EmailSendResult>;
}

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  ASSETS: AssetsBinding;
  EMAIL: SendEmailBinding;
}

const FROM_ADDRESS: EmailAddress = {
  email: 'contact@ylabz.com',
  name: 'Y? Lab Z Contact',
};

const TO_ADDRESS = 'developer@ylabz.com';
const MAX_BODY_BYTES = 16 * 1024;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;

const ALLOWED_TOPICS: Record<string, string> = {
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

const EMAIL_PATTERN = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

// Lightweight per-isolate sliding-window rate limiter keyed by client IP.
const ipSubmissions = new Map<string, number[]>();

function isRateLimited(ip: string, now: number): boolean {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (ipSubmissions.get(ip) ?? []).filter((ts) => ts > cutoff);
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipSubmissions.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipSubmissions.set(ip, timestamps);

  // Prune map opportunistically to bound memory.
  if (ipSubmissions.size > 500) {
    for (const [key, list] of ipSubmissions.entries()) {
      const fresh = list.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        ipSubmissions.delete(key);
      } else {
        ipSubmissions.set(key, fresh);
      }
    }
  }
  return false;
}

function stripHeaderControls(value: string): string {
  let out = '';
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    out += code < 32 || code === 127 ? ' ' : ch;
  }
  return out.replace(/\s+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isAllowedOrigin(origin: string | null, requestUrl: URL): boolean {
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.origin === requestUrl.origin) return true;
    const host = parsed.hostname.toLowerCase();
    if (host === 'ylabz.com' || host.endsWith('.ylabz.com')) return true;
    if (host.endsWith('.workers.dev') || host.endsWith('.pages.dev')) return true;
    if (host === 'localhost' || host === '127.0.0.1') return true;
    return false;
  } catch {
    return false;
  }
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsOrigin: string | null,
): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  if (corsOrigin) {
    headers['Access-Control-Allow-Origin'] = corsOrigin;
    headers['Vary'] = 'Origin';
  }
  return new Response(JSON.stringify(body), {status, headers});
}

async function handleContactPost(request: Request, env: Env, url: URL): Promise<Response> {
  const origin = request.headers.get('Origin');
  if (!isAllowedOrigin(origin, url)) {
    return jsonResponse({ok: false, error: 'Origin not allowed.'}, 403, null);
  }
  const corsOrigin = origin && isAllowedOrigin(origin, url) ? origin : null;

  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(
      {ok: false, error: 'Content-Type must be application/json.'},
      415,
      corsOrigin,
    );
  }

  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader && Number(contentLengthHeader) > MAX_BODY_BYTES) {
    return jsonResponse({ok: false, error: 'Request payload is too large.'}, 413, corsOrigin);
  }

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
    return jsonResponse({ok: false, error: 'Request payload is too large.'}, 413, corsOrigin);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ok: false, error: 'Invalid JSON payload.'}, 400, corsOrigin);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return jsonResponse({ok: false, error: 'Invalid request body.'}, 400, corsOrigin);
  }

  const data = parsed as Record<string, unknown>;

  // Honeypot anti-spam trap: silently accept without sending email.
  if (typeof data['website'] === 'string' && data['website'].trim().length > 0) {
    return jsonResponse(
      {
        ok: true,
        mode: 'cloudflare-email-service',
        message: 'Thank you. Your inquiry has been received.',
      },
      200,
      corsOrigin,
    );
  }

  const clientIp =
    request.headers.get('CF-Connecting-IP') ??
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ??
    'unknown';
  if (isRateLimited(clientIp, Date.now())) {
    return jsonResponse(
      {
        ok: false,
        error: 'Too many contact requests. Please wait a few minutes and try again.',
      },
      429,
      corsOrigin,
    );
  }

  const rawName = typeof data['name'] === 'string' ? stripHeaderControls(data['name']) : '';
  const rawEmail = typeof data['email'] === 'string' ? stripHeaderControls(data['email']) : '';
  const rawDomain = typeof data['domain'] === 'string' ? stripHeaderControls(data['domain']) : 'general';
  const rawSubject = typeof data['subject'] === 'string' ? stripHeaderControls(data['subject']) : '';
  const rawMessage = typeof data['message'] === 'string' ? data['message'].trim() : '';

  if (rawName.length < 2 || rawName.length > 120) {
    return jsonResponse(
      {ok: false, error: 'Please provide your name or organization (2–120 characters).'},
      400,
      corsOrigin,
    );
  }

  if (rawEmail.length < 5 || rawEmail.length > 254 || !EMAIL_PATTERN.test(rawEmail)) {
    return jsonResponse(
      {ok: false, error: 'Please provide a valid reply-to email address.'},
      400,
      corsOrigin,
    );
  }

  if (rawMessage.length < 10 || rawMessage.length > 4000) {
    return jsonResponse(
      {ok: false, error: 'Please enter a message between 10 and 4,000 characters.'},
      400,
      corsOrigin,
    );
  }

  if (rawSubject.length > 140) {
    return jsonResponse(
      {ok: false, error: 'Subject must be 140 characters or fewer.'},
      400,
      corsOrigin,
    );
  }

  const topicKey = Object.prototype.hasOwnProperty.call(ALLOWED_TOPICS, rawDomain)
    ? rawDomain
    : 'general';
  const topicLabel = ALLOWED_TOPICS[topicKey];
  const emailSubject = rawSubject
    ? `[Y? Lab Z] ${topicLabel} — ${rawSubject}`
    : `[Y? Lab Z] ${topicLabel} from ${rawName}`;
  const submittedAt = new Date().toISOString();

  const textBody = [
    'New inquiry submitted via Y? Lab Z website (ylabz.com)',
    '------------------------------------------------------',
    `From: ${rawName} <${rawEmail}>`,
    `Topic: ${topicLabel}`,
    rawSubject ? `Subject: ${rawSubject}` : null,
    `Submitted: ${submittedAt}`,
    '',
    'Message:',
    rawMessage,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const safeName = escapeHtml(rawName);
  const safeEmail = escapeHtml(rawEmail);
  const safeTopic = escapeHtml(topicLabel);
  const safeSubject = rawSubject ? escapeHtml(rawSubject) : '';
  const safeMessageHtml = escapeHtml(rawMessage).replace(/\r?\n/g, '<br />');

  const htmlBody = `<!DOCTYPE html>
<html lang="en">
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #f8fafc; padding: 24px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
      <p style="font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #0369a1; margin: 0 0 8px;">Y? Lab Z Website Inquiry</p>
      <h2 style="font-size: 20px; margin: 0 0 16px; color: #0f172a;">${safeTopic}</h2>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 20px;">
        <tr>
          <td style="padding: 6px 0; color: #475569; width: 110px;"><strong>Sender:</strong></td>
          <td style="padding: 6px 0; color: #0f172a;">${safeName}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; color: #475569;"><strong>Reply-To:</strong></td>
          <td style="padding: 6px 0; color: #0369a1;">${safeEmail}</td>
        </tr>
        ${
          safeSubject
            ? `<tr><td style="padding: 6px 0; color: #475569;"><strong>Subject:</strong></td><td style="padding: 6px 0; color: #0f172a;">${safeSubject}</td></tr>`
            : ''
        }
        <tr>
          <td style="padding: 6px 0; color: #475569;"><strong>Submitted:</strong></td>
          <td style="padding: 6px 0; color: #475569;">${escapeHtml(submittedAt)}</td>
        </tr>
      </table>
      <div style="padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 14px; line-height: 1.6; color: #0f172a;">
        ${safeMessageHtml}
      </div>
      <p style="font-size: 12px; color: #64748b; margin: 16px 0 0;">Sent via Cloudflare Email Service from contact@ylabz.com to developer@ylabz.com.</p>
    </div>
  </body>
</html>`;

  if (!env.EMAIL || typeof env.EMAIL.send !== 'function') {
    return jsonResponse(
      {
        ok: false,
        error: 'Cloudflare Email Service binding (EMAIL) is not configured on this Worker.',
      },
      503,
      corsOrigin,
    );
  }

  try {
    const result = await env.EMAIL.send({
      from: FROM_ADDRESS,
      to: TO_ADDRESS,
      replyTo: {email: rawEmail, name: rawName},
      subject: emailSubject,
      text: textBody,
      html: htmlBody,
    });

    return jsonResponse(
      {
        ok: true,
        mode: 'cloudflare-email-service',
        from: FROM_ADDRESS.email,
        to: TO_ADDRESS,
        messageId: typeof result?.messageId === 'string' ? result.messageId : undefined,
        message: 'Your inquiry has been delivered to developer@ylabz.com.',
      },
      200,
      corsOrigin,
    );
  } catch (error: unknown) {
    const errCode =
      error instanceof Error && 'code' in error && typeof (error as {code?: unknown}).code === 'string'
        ? (error as {code: string}).code
        : undefined;

    if (errCode === 'E_RECIPIENT_PLAN_RESTRICTED') {
      return jsonResponse(
        {
          ok: false,
          code: errCode,
          error:
            'Recipient developer@ylabz.com must be added as a verified destination address in Cloudflare Email Routing on the Workers Free plan.',
        },
        403,
        corsOrigin,
      );
    }

    if (errCode === 'E_SENDER_NOT_VERIFIED') {
      return jsonResponse(
        {
          ok: false,
          code: errCode,
          error:
            'Sender domain ylabz.com must be onboarded under Cloudflare Dashboard > Compute > Email Service > Email Sending.',
        },
        503,
        corsOrigin,
      );
    }

    if (errCode === 'E_RECIPIENT_NOT_ALLOWED') {
      return jsonResponse(
        {
          ok: false,
          code: errCode,
          error: 'Recipient address is not permitted by the Worker email binding.',
        },
        403,
        corsOrigin,
      );
    }

    console.error('[Contact Worker] Failed to send email via Cloudflare Email Service:', error);
    return jsonResponse(
      {
        ok: false,
        error: 'Unable to deliver your message right now. Please try again shortly or email developer@ylabz.com directly.',
      },
      502,
      corsOrigin,
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/contact') {
      const origin = request.headers.get('Origin');
      if (request.method === 'OPTIONS') {
        if (!isAllowedOrigin(origin, url)) {
          return new Response(null, {status: 403});
        }
        return new Response(null, {
          status: 204,
          headers: {
            ...(origin ? {'Access-Control-Allow-Origin': origin, Vary: 'Origin'} : {}),
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Max-Age': '86400',
          },
        });
      }

      if (request.method !== 'POST') {
        return jsonResponse(
          {ok: false, error: 'Method not allowed. Use POST.'},
          405,
          origin && isAllowedOrigin(origin, url) ? origin : null,
        );
      }

      return handleContactPost(request, env, url);
    }

    return env.ASSETS.fetch(request);
  },
};
