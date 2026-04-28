import { buildApp } from './app.js';
import { CONFIG } from './config.js';

async function main(): Promise<void> {
  const app = await buildApp();
  try {
    await app.listen({ port: CONFIG.port, host: CONFIG.host });
    app.log.info(`✨ Glowing Neon Glitter listening on :${CONFIG.port}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

void main();
