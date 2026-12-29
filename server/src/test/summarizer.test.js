import {describe, it, expect, vi} from 'vitest';
vi.mock('../services/llmClient.js',()=>({callLLM:vi.fn(async()=>({text:'Aurora is a PostgreSQL API with many extra words and detailed reporting requirements.',provider:'groq',model:'test'}))}));
import {enforceSummaryBudget,summarizeDocument,compressChatHistory} from '../services/summarizer.js';
import {countTokens} from '../services/tokenizer.js';
describe('legacy summary budgets',()=>{
 it('bounds provider overshoot and does not split surrogate pairs',()=>{const r=enforceSummaryBudget('🙂 PostgreSQL API. lots of extra words.',3);expect(r.budgetTrimmed).toBe(true);expect(countTokens(r.text).count).toBeLessThanOrEqual(3);expect(r.text).not.toContain('�');});
 it('enforces final document summary budget',async()=>{const r=await summarizeDocument({text:'Aurora is an API. It uses PostgreSQL for data and has a release deadline.',budget:5});expect(r.summaryTokens).toBeLessThanOrEqual(5);expect(r.budgetTrimmed).toBe(true);});
 it('supports zero verbatim recent turns and bounds summary',async()=>{const r=await compressChatHistory({messages:[{role:'user',content:'Aurora is an API.'}],keepRecent:0,targetSummaryTokens:5});expect(r.compressedMessages).toHaveLength(1);expect(countTokens(r.summary).count).toBeLessThanOrEqual(5);});
});
