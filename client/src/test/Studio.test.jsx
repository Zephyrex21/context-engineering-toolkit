import {render,screen,fireEvent} from '@testing-library/react';
import {describe,it,expect,vi} from 'vitest';
import Studio from '../components/Studio.jsx';
import {ApiKeyProvider} from '../context/ApiKeyContext.jsx';
import {streamOptimization} from '../api/studio.js';
vi.mock('../api/studio.js',()=>({streamOptimization:vi.fn()}));
describe('Advanced Studio routes',()=>{
 it('passes selected strategy and presents the actual returned graph diagnostics',async()=>{
  streamOptimization.mockResolvedValue({context:'Evidence',originalTokens:20,finalTokens:5,reductionPercent:75,factRetention:1,model:'gpt-4',tokenizerExact:true,embeddingMode:'lexical-graph',latencyMs:5,provenance:[],rejected:[],segments:2,evidence:[],evaluation:{status:'not_requested'},retrievalDiagnostics:{route:'graph',reason:'multi-source relational query',embedding:'not_requested',reranker:'not_requested',fallback:null,graph:{nodes:2,edges:2,expanded:1,hops:1}}});
  render(<ApiKeyProvider><Studio/></ApiKeyProvider>);
  fireEvent.change(screen.getByLabelText(/Retrieval method/),{target:{value:'graph'}});
  fireEvent.click(screen.getByRole('button',{name:'Optimize context'}));
  expect(await screen.findByRole('heading',{name:'Retrieval route'})).toBeInTheDocument();
  expect(screen.getByText(/2 nodes · 2 directed links/)).toBeInTheDocument();
  expect(streamOptimization).toHaveBeenCalledWith(expect.objectContaining({strategy:'graph'}),expect.any(Object));
 });
});
