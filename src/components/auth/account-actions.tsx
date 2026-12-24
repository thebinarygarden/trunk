'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, Input } from '@binarygarden/flora/form';
import { Dialog } from '@binarygarden/flora/overlay';
import { authClient } from '@/lib/auth-client';
import { errorText, format } from '@/lib/format';
import type { Dict } from '@/lib/i18n';

export function NameForm({ name, t }: { name: string; t: Dict['auth'] }) {
  const router = useRouter();
  const [status, setStatus] = useState<'' | 'saving' | 'saved' | 'failed'>('');

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = String(new FormData(event.currentTarget).get('name')).trim();
    if (!next) return;
    setStatus('saving');
    const { error } = await authClient.updateUser({ name: next });
    setStatus(error ? 'failed' : 'saved');
    if (!error) router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="account-name">
      <Input
        label={t.name}
        name="name"
        autoComplete="name"
        defaultValue={name}
        required
        hint={status === 'saved' ? t.account.saved : undefined}
        error={status === 'failed' ? t.account.saveFailed : undefined}
        onChange={() => setStatus('')}
      />
      <Button type="submit" variant="secondary" loading={status === 'saving'}>
        {t.account.save}
      </Button>
    </form>
  );
}

export function Passkeys({ t }: { t: Dict['auth'] }) {
  const { data: passkeys, refetch } = authClient.useListPasskeys();
  const [error, setError] = useState('');

  async function add() {
    const result = await authClient.passkey.addPasskey();
    if (result?.error)
      setError(errorText(t.errors, result.error, t.account.addFailed));
    else refetch();
  }

  async function remove(id: string) {
    await authClient.passkey.deletePasskey({ id });
    refetch();
  }

  return (
    <>
      {passkeys?.length ? (
        <ul className="auth-list">
          {passkeys.map((key) => (
            <li key={key.id}>
              <span>
                {key.name ?? t.account.passkey} ·{' '}
                {new Date(key.createdAt).toLocaleDateString()}
              </span>
              <Button
                variant="danger"
                size="sm"
                onClick={() => remove(key.id)}
              >
                {t.account.remove}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="auth-note">{t.account.noPasskeys}</p>
      )}
      {error && <p className="auth-error">{error}</p>}
      <Button variant="secondary" onClick={add}>
        {t.account.addPasskey}
      </Button>
    </>
  );
}

export function SignOutButton({ t }: { t: Dict['auth'] }) {
  const router = useRouter();
  return (
    <Button
      variant="secondary"
      onClick={() =>
        authClient.signOut({
          fetchOptions: { onSuccess: () => router.push('/') },
        })
      }
    >
      {t.account.signOut}
    </Button>
  );
}

/** Asks first, then has auth email a link that deletes the account when opened. */
export function DeleteAccount({ email, t }: { email: string; t: Dict['auth'] }) {
  const d = t.account.delete;
  const [step, setStep] = useState<'' | 'asking' | 'sending' | 'sent'>('');
  const [error, setError] = useState('');

  async function send() {
    setStep('sending');
    const { error } = await authClient.deleteUser({ callbackURL: '/' });
    if (error) setError(errorText(t.errors, error, d.failed));
    setStep(error ? '' : 'sent');
  }

  if (step === 'sent') {
    return <p className="auth-note">{format(d.sent, { email })}</p>;
  }

  return (
    <>
      {error && <p className="auth-error">{error}</p>}
      <Button variant="danger" onClick={() => setStep('asking')}>
        {d.button}
      </Button>
      <Dialog
        open={step !== ''}
        title={d.confirmTitle}
        description={format(d.confirmNote, { email })}
        onClose={() => setStep('')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setStep('')}>
              {d.cancel}
            </Button>
            <Button
              variant="danger"
              loading={step === 'sending'}
              onClick={send}
            >
              {d.send}
            </Button>
          </>
        }
      />
    </>
  );
}
