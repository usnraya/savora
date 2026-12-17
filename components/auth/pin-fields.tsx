import s from './signup.module.css';

// Six-box PIN pair (client) shared with the sign-up form.
export { PinFields } from './signup-form';

export function CompanionCheck({ text }: { text: string }) {
  return (
    <label className={s.consent}>
      <input type="checkbox" name="pendamping" value="ya" required />
      <span>{text}</span>
    </label>
  );
}
