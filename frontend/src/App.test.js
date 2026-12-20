import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

test('renders the Coffee Shot app', () => {
  render(<App />);
  expect(screen.getByText('COFFEE SHOT', { exact: true })).toBeInTheDocument();
});

test('navbar opens sign-up directly without exposing menu management', () => {
  localStorage.setItem('user', JSON.stringify({ role: 'admin' }));
  try {
    render(<App />);
    expect(screen.queryByRole('button', { name: /manage menu/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /sign up/i }));
    expect(screen.getByRole('heading', { name: 'Join the table.' })).toBeInTheDocument();
  } finally {
    localStorage.removeItem('user');
  }
});
