/** Credentials are supplied per call and never persisted. */
export class ContextStudioError extends Error {
 constructor(message,status){super(message);this.name='ContextStudioError';this.status=status;}
}
export class ContextStudioClient {
 constructor({baseUrl='http://localhost:3001',fetchImpl=fetch}={}){
  const url=new URL(baseUrl);if(url.username||url.password||url.search||url.hash||!(url.protocol==='https:'||(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname))))throw new Error('Use an HTTPS or local HTTP base URL.');
  this.baseUrl=url.href.replace(/\/$/,'');this.fetch=fetchImpl;
 }
 async request(path,input,{signal}={}){const res=await this.fetch(`${this.baseUrl}/api/v2/${path}`,{method:input===undefined?'GET':'POST',...(input===undefined?{}:{headers:{'content-type':'application/json'},body:JSON.stringify(input)}),signal,redirect:'error'});const body=await res.json().catch(()=>null);if(!res.ok)throw new ContextStudioError(body?.error||`HTTP ${res.status}`,res.status);if(!body)throw new ContextStudioError('Invalid JSON response',res.status);return body;}
 optimize(input,options){return this.request('optimize',input,options);}
 countTokens(text,model='gpt-4',options){return this.request('tokens',{text,model},options);}
 status(options){return this.request('status',undefined,options);}
}
