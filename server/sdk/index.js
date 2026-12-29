/** Lightweight Node SDK; credentials are supplied per call, never persisted. */
export class ContextStudioClient {
 constructor({baseUrl='http://localhost:3001',fetchImpl=fetch}={}){this.baseUrl=baseUrl.replace(/\/$/,'');this.fetch=fetchImpl;}
 async request(path,input,{signal}={}){const res=await this.fetch(`${this.baseUrl}/api/v2/${path}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input),signal});const body=await res.json();if(!res.ok)throw new Error(body.error||`HTTP ${res.status}`);return body;}
 optimize(input,options){return this.request('optimize',input,options);}
 countTokens(text,model='gpt-4',options){return this.request('tokens',{text,model},options);}
}
