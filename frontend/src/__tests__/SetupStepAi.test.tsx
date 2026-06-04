import { describe, it, expect, vi } from 'vitest'
import { useState } from 'react'
import { render, screen } from './utils/test-utils'
import userEvent from '@testing-library/user-event'
import SetupStepAi from '@/components/setup/SetupStepAi'
import type { PlanAi } from '@/lib/setup-plan'

function Harness({ onChange }: { onChange: (v: PlanAi) => void }) {
  const [val, setVal] = useState<PlanAi>({ model: 'qwen2.5:0.5b', temperature: 0.7, system_prompt: '', guardrails: {} })
  return <SetupStepAi value={val} onChange={(v) => { setVal(v); onChange(v) }} />
}

describe('SetupStepAi', () => {
  it('captures system prompt changes', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await userEvent.type(screen.getByLabelText(/system prompt/i), 'Be kind')
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ system_prompt: expect.stringContaining('Be') }))
  })
  it('shows the hardware note', () => {
    render(<SetupStepAi value={{ model: 'qwen2.5:0.5b', temperature: 0.7, system_prompt: '', guardrails: {} }} onChange={vi.fn()} />)
    expect(screen.getByText(/limited on current hardware|preferences are recorded/i)).toBeInTheDocument()
  })
})
