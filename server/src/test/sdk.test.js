import {describe,it,expect} from 'vitest';
import {ContextStudioClient,ContextStudioError} from '../../sdk/index.js';
describe('SDK',()=>{
 it('uses explicit HTTPS and does not follow redirects',async()=>{let req;const client=new ContextStudioClient({baseUrl:'https://example.test',fetchImpl:async(url,opts)=>{req={url,opts};return new Response(JSON.stringify({context:'ok'}));}});expect(await client.optimize({query:'test'})).toEqual({context:'ok'});expect(req.url).toBe('https://example.test/api/v2/optimize');expect(req.opts.redirect).toBe('error');expect(()=>new ContextStudioClient({baseUrl:'http://example.test'})).toThrow();});
 it('surfaces HTTP status and supports status GET',async()=>{const api=new ContextStudioClient({fetchImpl:async(_,opts)=>{expect(opts.method).toBe('GET');return new Response('busy',{status:503});}});await expect(api.status()).rejects.toMatchObject({name:'ContextStudioError',status:503});});
});
