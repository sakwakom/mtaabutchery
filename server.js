import http from 'node:http';
import { handleRequest, ADMIN_PATH } from './lib/router.js';

const PORT = Number(process.env.PORT || 3000);
const server = http.createServer((req, res) => handleRequest(req, res));

server.requestTimeout = 15_000;
server.headersTimeout = 20_000;
server.listen(PORT, '0.0.0.0', () => console.log(`MtaaButchery listening on http://0.0.0.0:${PORT} (studio: ${ADMIN_PATH})`));
