# Context Studio SDK
Install this directory: `npm install ./server/sdk`. Requires Node 20+. No provider key is needed for lexical retrieval. Use a trusted server; source text is transmitted to that server.
```js
import {ContextStudioClient} from '@zephyrex21/context-studio';
const api = new ContextStudioClient({baseUrl:'https://context-toolkit-server.onrender.com'});
console.log(await api.optimize({sources:[{text:'The service uses PostgreSQL.'}],query:'Which database?',budget:64,strategy:'fusion'}));
```
`context-studio --help` prints CLI options. The npm package is locally installable, not yet published to a registry.

Version 2.2 accepts adaptive, graph and semantic retrieval strategies; stable fusion remains default. For semantic use balanced/fidelity mode and an operator-configured local server; inspect retrievalDiagnostics for the actual model/fallback.

Version 2.3 adds experimental `learned` strategy and `compression: "extractive"` or `"llmlingua"` (optional operator runtime with fallback). See verification and compressionDiagnostics in the result.
