'use client';
// A submit button that asks "Are you sure?" first.
export default function ConfirmButton({ message, children, ...rest }) {
  return <button {...rest} onClick={e => { if (!window.confirm(message)) e.preventDefault(); }}>{children}</button>;
}
