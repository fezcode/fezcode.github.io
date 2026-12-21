import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StudioSelect from './StudioSelect';

const options = ['All', 'C', 'Go', 'Lua', 'Rust'].map((label) => ({
  value: label.toLowerCase(),
  label,
}));
const Harness = () => {
  const [value, setValue] = useState('all');
  return (
    <StudioSelect
      ariaLabel="Technology"
      options={options}
      value={value}
      onChange={setValue}
    />
  );
};
const trigger = () => screen.getByRole('combobox', { name: 'Technology' });

describe('StudioSelect', () => {
  it('opens, picks an option by click and closes', () => {
    render(<Harness />);
    expect(screen.queryByRole('listbox')).toBeNull();
    userEvent.click(trigger());
    expect(screen.getAllByRole('option')).toHaveLength(5);
    userEvent.click(screen.getByRole('option', { name: 'Go' }));
    expect(trigger()).toHaveTextContent('Go');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('works from the keyboard, with arrows, typing and Escape', () => {
    render(<Harness />);
    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });
    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });
    fireEvent.keyDown(trigger(), { key: 'Enter' });
    expect(trigger()).toHaveTextContent('C');
    fireEvent.keyDown(trigger(), { key: 'r' });
    fireEvent.keyDown(trigger(), { key: 'Enter' });
    expect(trigger()).toHaveTextContent('Rust');
    fireEvent.keyDown(trigger(), { key: 'Home' });
    fireEvent.keyDown(trigger(), { key: 'Escape' });
    expect(trigger()).toHaveTextContent('Rust');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('closes on an outside press', () => {
    render(<Harness />);
    userEvent.click(trigger());
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
