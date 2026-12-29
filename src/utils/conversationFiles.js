import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export const conversationUploadDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../data/uploads/conversations',
);

export function validConversationFileSignature(file) {
  const fd = fs.openSync(file.path, 'r');
  try {
    const head = Buffer.alloc(8);
    const read = fs.readSync(fd, head, 0, head.length, 0);
    if (file.mimetype === 'application/pdf') return head.subarray(0, 5).toString() === '%PDF-';
    if (file.mimetype === 'image/jpeg') return read >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (file.mimetype === 'image/png') return head.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    return false;
  } finally {
    fs.closeSync(fd);
  }
}

export function discardConversationFile(file) {
  if (!file?.path) return;
  fs.promises.unlink(file.path).catch((error) => {
    if (error.code !== 'ENOENT') console.error('Erro ao remover anexo incompleto:', error);
  });
}
