import {render,screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {describe,it,expect} from 'vitest';
import Benchmarks from '../components/Benchmarks.jsx';
describe('Benchmark evidence',()=>{
 it('presents measured recall, not accuracy, and changes the token budget',async()=>{const user=userEvent.setup();render(<Benchmarks/>);expect(screen.getByText('82.5%')).toBeInTheDocument();await user.click(screen.getByRole('button',{name:'192 tokens'}));expect(screen.getAllByText('90.0%')).toHaveLength(2);expect(screen.getByText(/not LLM question-answering accuracy/)).toBeInTheDocument();});
 it('changes the advanced experiment budget and reports the paired comparison',async()=>{const user=userEvent.setup();render(<Benchmarks/>);expect(screen.getByText('93.6%')).toBeInTheDocument();await user.click(screen.getByRole('button',{name:'96 token study'}));expect(screen.getByText('89.1%')).toBeInTheDocument();expect(screen.getByText(/paired 95% bootstrap interval/)).toBeInTheDocument();});
 it('shows the small-sample pilot limitation',()=>{render(<Benchmarks/>);expect(screen.getByText(/4 of 4 paired questions completed/)).toBeInTheDocument();expect(screen.getByText('59.9%')).toBeInTheDocument();});
});
