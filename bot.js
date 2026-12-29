'use strict';

// Require a direct invocation at the beginning of the message.
// A normal conversation mentioning Chamod AI in the middle is ignored.
function extractPrompt(body) {
  if (typeof body !== 'string') return null;
  const match = body.trim().match(/^@?(?:chamod\s+ai|චමෝද්\s+ai|චමෝඩ්\s+ai)(?=$|[\s:,.!?–—-])\s*[:,.!?–—-]*\s*([\s\S]*)$/iu);
  return match ? match[1].trim() : null;
}

function ownerCommand(body) {
  if (typeof body !== 'string') return null;
  const m = body.trim().match(/^!chamod\s+(enable|disable|status)$/i);
  return m ? m[1].toLowerCase() : null;
}

function eligible(message, enabledGroups) {
  return message && !message.fromMe && message.type === 'chat' &&
    typeof message.from === 'string' && message.from.endsWith('@g.us') &&
    enabledGroups.has(message.from) && extractPrompt(message.body) !== null;
}

function createLimiter({ cooldownMs = 12000, dailyLimit = 100, now = Date.now } = {}) {
  const last = new Map();
  let day = '';
  let count = 0;
  let active = false;
  return {
    acquire(group, usesAI) {
      const time = now();
      const currentDay = new Date(time).toISOString().slice(0, 10);
      if (currentDay !== day) { day = currentDay; count = 0; }
      if (active || (last.has(group) && time - last.get(group) < cooldownMs)) return false;
      if (usesAI && count >= dailyLimit) return false;
      last.set(group, time);
      if (usesAI) count++;
      active = true;
      return true;
    },
    release() { active = false; }
  };
}

module.exports = { extractPrompt, ownerCommand, eligible, createLimiter };
