(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HanLanternTransport = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function normalizeBase(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
      const url = new URL(value.trim());
      const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
      if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return '';
      if (url.username || url.password || url.search || url.hash) return '';
      return url.href.replace(/\/+$/, '');
    } catch (_) {
      return '';
    }
  }

  function endpoint(base, path) {
    const clean = normalizeBase(base);
    return clean ? clean + path : '';
  }

  function createClient(options) {
    const base = normalizeBase(options && options.baseUrl);
    const request = options && options.fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    return Object.freeze({
      configured: !!base,
      async status(session, signal) {
        if (!base || !request) return { configured: false, ready: false, token: '' };
        const url = endpoint(base, '/api/status') + '?version=V3.2&session=' + encodeURIComponent(session);
        const response = await request(url, { cache: 'no-store', credentials: 'omit', signal });
        const data = await response.json();
        const token = typeof data.token === 'string' ? data.token : '';
        const ready = response.ok && data.ok === true && data.version === 'V3.2' &&
          data.question_set === 'digital-culture7-v2' && !!token;
        return { configured: true, ready: !!ready, token: ready ? token : '' };
      },
      async submit(record, token, signal) {
        if (!base || !request) return { ok: false, saved: false, reason: 'not-configured' };
        if (!record || typeof record.session !== 'string' || !token) {
          return { ok: false, saved: false, reason: 'invalid-request' };
        }
        const response = await request(endpoint(base, '/api/feedback'), {
          method: 'POST', credentials: 'omit',
          headers: { 'Content-Type': 'application/json', 'X-Study-Token': token },
          body: JSON.stringify(record), signal
        });
        const data = await response.json();
        if (!response.ok || data.ok !== true || data.saved !== true || data.receipt_id !== record.session) {
          return { ok: false, saved: false, reason: data.error === 'session_conflict' ? 'session-conflict' : 'no-matching-receipt' };
        }
        return { ok: true, saved: true, receipt_id: data.receipt_id };
      }
    });
  }

  function freezeDeep(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.values(value).forEach(freezeDeep);
      Object.freeze(value);
    }
    return value;
  }

  function createSubmissionState() {
    let phase = 'editing';
    let payload = null;
    let receipt = '';
    let attempts = 0;
    return Object.freeze({
      get phase() { return phase; },
      get payload() { return payload; },
      get receipt() { return receipt; },
      get attempted() { return attempts > 0; },
      beginCheck() {
        if (['checking', 'sending', 'saved', 'conflict'].includes(phase)) return false;
        phase = 'checking';
        return true;
      },
      beginPost(candidate) {
        if (phase !== 'checking') throw new Error('Submission must check its connection first');
        if (!payload) {
          if (!candidate || typeof candidate.session !== 'string') throw new Error('Missing submission record');
          payload = freezeDeep(JSON.parse(JSON.stringify(candidate)));
        }
        attempts++;
        phase = 'sending';
        return payload;
      },
      fail(reason) {
        if (phase === 'saved') return;
        phase = reason === 'session-conflict' && payload ? 'conflict' : payload ? 'uncertain' : 'editing';
      },
      accept(result) {
        if (!payload || !result || result.ok !== true || result.saved !== true || result.receipt_id !== payload.session) {
          if (phase !== 'saved') phase = payload ? 'uncertain' : 'editing';
          return false;
        }
        receipt = result.receipt_id;
        phase = 'saved';
        return true;
      },
      endState() {
        return receipt ? 'saved' : payload ? 'uncertain' : 'not-submitted';
      }
    });
  }

  return Object.freeze({ normalizeBase, endpoint, createClient, createSubmissionState });
});
