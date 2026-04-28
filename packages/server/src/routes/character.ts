import type { FastifyInstance } from 'fastify';
import { characterSchema } from '@gng/shared';
import { composeCharacter, PARTS } from '@gng/character';
import { HttpError, requireUser } from '../auth/plugin.js';
import { findUserById, getCharacter, characterRowToPublic, upsertCharacter } from '../repos/users.js';

export async function characterRoutes(app: FastifyInstance): Promise<void> {
  app.get('/character', async (req) => {
    const user = requireUser(req);
    const c = getCharacter(user.id);
    return { character: c ? characterRowToPublic(c) : null };
  });

  app.put('/character', async (req) => {
    const user = requireUser(req);
    const body = characterSchema.parse(req.body);
    upsertCharacter(user.id, body);
    return { character: body };
  });

  app.get<{ Params: { userId: string } }>('/character/:userId/render.svg', async (req, reply) => {
    const target = findUserById(req.params.userId);
    if (!target) throw new HttpError(404, 'user not found', 'not_found');
    const c = getCharacter(target.id);
    if (!c) throw new HttpError(404, 'no character yet', 'no_character');
    const svg = composeCharacter(characterRowToPublic(c));
    reply
      .header('content-type', 'image/svg+xml; charset=utf-8')
      .header('cache-control', 'public, max-age=60');
    return svg;
  });

  app.get('/character/parts', async () => {
    // Strip raw SVG strings from the response — clients only need ids and labels.
    const stripSvg = (parts: { id: string; label: string }[]) =>
      parts.map(({ id, label }) => ({ id, label }));
    return {
      bodies: stripSvg(PARTS.bodies),
      heads: stripSvg(PARTS.heads),
      eyes: stripSvg(PARTS.eyes),
      noses: stripSvg(PARTS.noses),
      mouths: stripSvg(PARTS.mouths),
    };
  });
}
