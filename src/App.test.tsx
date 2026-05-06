import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { useCanvasStore } from './state/canvasStore';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    useCanvasStore.setState({ document: null, error: null });
  });

  it('starts from a preset and shows the editor', async () => {
    render(<App />);

    await userEvent.click(screen.getByRole('button', { name: /1:1/i }));

    expect(screen.getByLabelText('Canvas workspace')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /PNG/i })).toBeInTheDocument();
  });
});
