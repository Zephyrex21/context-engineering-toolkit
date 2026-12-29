import { afterEach, describe, expect, it, vi } from 'vitest';
import { streamOptimization } from '../api/studio.js';

function stream(parts) {
  const encoder = new TextEncoder();
  const body = new ReadableStream({start(controller){for (const p of parts) controller.enqueue(encoder.encode(p));controller.close();}});
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ok:true,body}));
}
afterEach(()=>vi.unstubAllGlobals());
describe('Studio SSE client',()=>{
  it('handles fragmented events, heartbeats and result',async()=>{
    stream(['event: stage\nda','ta: {"stage":"rank","state":"done"}\n\n: heartbeat\n\nevent: result\ndata: {"result":{"context":"evidence"}}\n\n']);
    const onStage=vi.fn();
    await expect(streamOptimization({}, {onStage})).resolves.toEqual({context:'evidence'});
    expect(onStage).toHaveBeenCalledWith({stage:'rank',state:'done'});
  });
  it('rejects an interrupted stream without a result',async()=>{
    stream([': heartbeat\n\n']);
    await expect(streamOptimization({})).rejects.toThrow('before a result');
  });
});
