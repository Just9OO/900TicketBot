// Pure HTML renderer for ticket transcripts. No Discord imports, so it is easy to test.
// Input messages are plain objects produced by transcript.js:
//   { id, authorId, authorName, avatar, bot, ts, content, attachments[], embeds[], stickers[] }

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Inline markdown on already-escaped text. */
function inline(escaped) {
  // Links are cut out first so markdown characters inside a URL (like __ or *) stay untouched.
  return escaped
    .split(/(https?:\/\/[^\s<]+)/g)
    .map((part, index) =>
      index % 2
        ? `<a href="${part}" target="_blank" rel="noopener noreferrer">${part}</a>`
        : markdown(part),
    )
    .join('')
    .replace(/\n/g, '<br>');
}

function markdown(escaped) {
  return escaped
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<i>$2</i>')
    .replace(/__([^_\n]+)__/g, '<u>$1</u>')
    .replace(/~~([^~\n]+)~~/g, '<s>$1</s>');
}

/** Code blocks and inline code are split out first so markdown inside them stays literal. */
function formatContent(raw) {
  return String(raw ?? '')
    .split(/(```[\s\S]*?```|`[^`\n]+`)/g)
    .map((part) => {
      if (part.length >= 6 && part.startsWith('```') && part.endsWith('```')) {
        const body = part.slice(3, -3).replace(/^[a-z0-9+#-]*\n/i, '');
        return `<pre>${esc(body)}</pre>`;
      }
      if (part.length >= 2 && part.startsWith('`') && part.endsWith('`')) {
        return `<code>${esc(part.slice(1, -1))}</code>`;
      }
      return inline(esc(part));
    })
    .join('');
}

const formatTime = (ms) => `${new Date(ms).toISOString().replace('T', ' ').slice(0, 19)} UTC`;
const formatSeconds = (s) => (s ? formatTime(s * 1000) : '—');

function renderEmbed(e) {
  const parts = [];
  if (e.title) parts.push(`<div class="et">${esc(e.title)}</div>`);
  if (e.description) parts.push(`<div>${formatContent(e.description)}</div>`);
  for (const f of e.fields ?? []) {
    parts.push(`<div class="ef"><b>${esc(f.name)}</b><br>${formatContent(f.value)}</div>`);
  }
  if (!parts.length) return '';
  const color = /^#[0-9a-f]{6}$/i.test(e.color ?? '') ? e.color : '#4f545c';
  return `<div class="embed" style="border-left-color:${color}">${parts.join('')}</div>`;
}

function renderAttachment(a) {
  const name = esc(a.name);
  const url = esc(a.url);
  if (a.image) {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer"><img class="att" src="${url}" alt="${name}" loading="lazy"></a>`;
  }
  return `<div class="file"><a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a></div>`;
}

const GROUP_WINDOW_MS = 7 * 60 * 1000;

function renderMessages(messages) {
  const html = [];
  let prev = null;

  for (const m of messages) {
    const grouped = prev && prev.authorId === m.authorId && m.ts - prev.ts < GROUP_WINDOW_MS;
    prev = m;

    const body = [];
    if (m.content) body.push(`<div class="txt">${formatContent(m.content)}</div>`);
    for (const a of m.attachments ?? []) body.push(renderAttachment(a));
    for (const e of m.embeds ?? []) body.push(renderEmbed(e));
    for (const s of m.stickers ?? []) body.push(`<div class="file">Sticker: ${esc(s)}</div>`);
    if (!body.length) continue;

    if (grouped) {
      html.push(
        `<div class="msg cont" id="m${esc(m.id)}"><div class="gutter" title="${formatTime(m.ts)}"></div><div class="body">${body.join('')}</div></div>`,
      );
    } else {
      const badge = m.bot ? '<span class="bot">BOT</span>' : '';
      html.push(
        `<div class="msg" id="m${esc(m.id)}">` +
          `<img class="av" src="${esc(m.avatar)}" alt="" loading="lazy">` +
          `<div class="body"><div class="head"><span class="name">${esc(m.authorName)}</span>${badge}` +
          `<span class="time">${formatTime(m.ts)}</span></div>${body.join('')}</div></div>`,
      );
    }
  }
  return html.join('\n');
}

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#0e0e12;color:#dcdde1;font:15px/1.5 "gg sans","Segoe UI",system-ui,sans-serif}
header{max-width:980px;margin:24px auto 0;padding:22px 26px;background:#17171d;border:1px solid #26262e;border-top:3px solid #e8381f;border-radius:14px}
header h1{margin:0 0 14px;font-size:22px;color:#fff;letter-spacing:.3px}
header dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin:0}
header dl div{background:#101015;border:1px solid #23232b;border-radius:9px;padding:8px 12px;min-width:0}
header dt{font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#8b8d98}
header dd{margin:2px 0 0;font-size:14px;overflow-wrap:anywhere}
main{padding:12px 26px 30px;max-width:980px;margin:0 auto}
.msg{display:flex;gap:14px;padding:3px 8px;margin-top:14px;border-radius:8px}
.msg:hover{background:#15151b}
.msg.cont{margin-top:0}
.av{width:40px;height:40px;border-radius:50%;flex:none}
.gutter{width:40px;flex:none}
.body{min-width:0;flex:1}
.head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.name{font-weight:600;color:#fff}
.time{font-size:11px;color:#8b8d98}
.bot{background:#e8381f;color:#fff;font-size:10px;font-weight:700;border-radius:4px;padding:0 5px}
.txt{word-wrap:break-word;overflow-wrap:anywhere}
a{color:#ff8a5c}
code{background:#1c1c23;border-radius:4px;padding:1px 5px;font-size:13px}
pre{background:#15151b;border:1px solid #26262e;border-radius:8px;padding:10px;overflow:auto;margin:4px 0;white-space:pre-wrap}
.att{max-width:min(420px,100%);max-height:320px;border-radius:8px;margin-top:4px;display:block}
.file{margin-top:4px;font-size:13px}
.embed{border-left:4px solid #4f545c;background:#17171d;border-radius:8px;padding:10px 14px;margin-top:6px;max-width:520px}
.et{font-weight:600;color:#fff;margin-bottom:4px}
.ef{margin-top:8px;font-size:13px}
.note{margin:14px 0;padding:10px 14px;background:#3a2f10;border-radius:8px;color:#fee75c;font-size:13px}
footer{text-align:center;color:#6b6d77;font-size:12px;padding:20px}
@media(max-width:1030px){header{margin:12px 12px 0}main{padding:12px 8px 30px}}
`;

function renderTranscript({ guildName, ticket, ownerName, messages, truncated = false, generatedAt = Date.now() }) {
  const number = String(ticket.number).padStart(4, '0');
  const rows = [
    ['Server', guildName],
    ['Opened by', ownerName || ticket.owner_id],
    ['Opened', formatSeconds(ticket.created_at)],
    ['Closed', formatSeconds(ticket.closed_at)],
    ['Messages', String(messages.length)],
  ];
  if (ticket.subject) rows.splice(2, 0, ['Subject', ticket.subject]);
  if (ticket.close_reason) rows.push(['Close reason', ticket.close_reason]);

  const note = truncated
    ? '<div class="note">This ticket is very long, so only the most recent messages are included.</div>'
    : '';

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ticket #${number} transcript</title>
<style>${CSS}</style></head>
<body>
<header><h1>Ticket #${number} transcript</h1><dl>
${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('\n')}
</dl></header>
<main>${note}
${renderMessages(messages)}
</main>
<footer>Generated ${formatTime(generatedAt)}</footer>
</body></html>`;
}

module.exports = { renderTranscript, formatContent, esc };
