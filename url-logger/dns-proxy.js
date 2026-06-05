const dns2 = require('dns2');
const store = require('./store');

const { Packet } = dns2;

function startDNSProxy(port, upstreamDNS) {
  const client = new dns2.UDPClient({ dns: upstreamDNS });

  const server = dns2.createServer({
    udp: true,
    handle: async (request, send, rinfo) => {
      const response = Packet.createResponseFromRequest(request);
      const [question] = request.questions;

      if (!question) {
        send(response);
        return;
      }

      const { name, type } = question;
      const clientIP = rinfo.address;

      // Only log A/AAAA/CNAME queries (actual site visits, not infrastructure noise)
      const logTypes = [Packet.TYPE.A, Packet.TYPE.AAAA, Packet.TYPE.CNAME];
      if (logTypes.includes(type)) {
        store.logQuery(name, clientIP);
      }

      if (store.isBlocked(name)) {
        // NXDOMAIN — domain does not exist
        response.header.rcode = Packet.RCODE.NXDOMAIN;
        send(response);
        return;
      }

      try {
        const upstream = await client.resolve(request);
        send(upstream);
      } catch {
        response.header.rcode = Packet.RCODE.SERVFAIL;
        send(response);
      }
    },
  });

  server.on('error', (err) => {
    if (err.code === 'EACCES') {
      console.error('\nERROR: Port 53 requires administrator privileges.');
      console.error('→ Right-click start.bat → "Run as administrator"\n');
      process.exit(1);
    }
    if (err.code === 'EADDRINUSE') {
      console.error('\nERROR: Port 53 is already in use.');
      console.error('→ Disable Windows DNS Client service, or set DNS_PORT=5353 in .env\n');
      process.exit(1);
    }
    console.error('DNS error:', err.message);
  });

  server.listen({ udp: { port, address: '0.0.0.0' } });
  return server;
}

module.exports = { startDNSProxy };
