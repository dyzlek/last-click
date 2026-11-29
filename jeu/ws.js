// WebSocket minimal, sans dépendance : texte et binaire, morceaux, ping.
const { createHash } = require('crypto');
const MAX = 300 * 1024; // plus gros qu'une image de webcam : on coupe

function accept(req, socket, { message, close }) {
  const key = req.headers['sec-websocket-key'];
  if (!key || String(req.headers.upgrade).toLowerCase() !== 'websocket') { socket.destroy(); return null; }
  const answer = createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${answer}\r\n\r\n`);
  socket.setNoDelay(true);

  const frame = (opcode, payload) => {
    const n = payload.length;
    const head = n < 126 ? Buffer.from([0x80 | opcode, n]) : n < 65536 ? Buffer.from([0x80 | opcode, 126, n >> 8, n & 255]) : Buffer.alloc(10);
    if (n >= 65536) { head[0] = 0x80 | opcode; head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
    if (!socket.destroyed) socket.write(Buffer.concat([head, payload]));
  };
  let buf = Buffer.alloc(0), parts = [], partType = 0, size = 0, seen = Date.now(), done = false;
  const end = () => { if (done) return; done = true; clearInterval(ping); socket.destroy(); close(); };
  const ping = setInterval(() => { if (Date.now() - seen > 45000) return end(); frame(9, Buffer.alloc(0)); }, 15000);

  socket.on('data', d => {
    seen = Date.now(); buf = Buffer.concat([buf, d]);
    while (buf.length >= 2 && !done) {
      const fin = buf[0] & 0x80, op = buf[0] & 15, masked = buf[1] & 0x80;
      let len = buf[1] & 127, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      if (!masked || len > MAX || size + len > MAX) return end();
      if (buf.length < off + 4 + len) return;
      const mask = buf.subarray(off, off + 4), data = Buffer.from(buf.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
      buf = buf.subarray(off + 4 + len);
      if (op === 8) { frame(8, Buffer.alloc(0)); return end(); }
      if (op === 9) { frame(10, data); continue; }
      if (op === 10) continue;
      if (op) { partType = op; parts = []; size = 0; }
      parts.push(data); size += data.length;
      if (fin) { const whole = Buffer.concat(parts); parts = []; size = 0;
        try { message(partType === 2 ? whole : whole.toString('utf8'), partType === 2); } catch (e) { console.error(e.message); } }
    }
  });
  socket.on('error', end); socket.on('close', end); socket.on('end', end);
  return {
    text: s => frame(1, Buffer.from(s)),
    binary: b => frame(2, b),
    pending: () => socket.writableLength,
    close: () => { frame(8, Buffer.alloc(0)); end(); },
  };
}
module.exports = { accept };
