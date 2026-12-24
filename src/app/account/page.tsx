import Link from 'next/link';
import { redirect } from 'next/navigation';
import { IconArrow } from '@binarygarden/flora/icons';
import { Card, CopyableText } from '@binarygarden/flora/ui';
import {
  DeleteAccount,
  NameForm,
  Passkeys,
  SignOutButton,
} from '@/components/auth/account-actions';
import { withAuthService } from '@/components/auth/with-auth-service';
import { LocaleToggle } from '@/components/locale-toggle';
import { getSession } from '@/lib/auth-service';
import { format } from '@/lib/format';
import { getI18n } from '@/lib/i18n';

export default withAuthService(async function AccountPage() {
  const session = await getSession();
  if (!session) redirect('/sign-in');
  const { user } = session;
  const { t } = await getI18n();
  const a = t.auth.account;

  return (
    <main className="account">
      <div className="auth-top">
        <Link href="/" className="auth-back">
          <IconArrow orientation="left" size={14} />
          {t.auth.back}
        </Link>
        <LocaleToggle size="sm" />
      </div>
      <h1>{format(a.hi, { name: user.name })}</h1>
      <div className="account-sections">
        <Card title={a.profile} description={user.email} padding="lg">
          <div className="account-body">
            <NameForm name={user.name} t={t.auth} />
            <CopyableText
              label={a.userId}
              value={user.id}
              labels={t.flora.copy}
            />
          </div>
        </Card>
        <Card title={a.passkeys} description={a.passkeysNote} padding="lg">
          <div className="account-body">
            <Passkeys t={t.auth} />
          </div>
        </Card>
        {session.isAdmin && (
          <Card title={a.admin} description={a.adminNote} padding="lg">
            <div className="account-body">
              <Link href="/admin/clients" className="auth-note">
                {a.manageClients}
              </Link>
            </div>
          </Card>
        )}
        <Card
          title={a.session}
          description={format(a.signedInAs, { email: user.email })}
          padding="lg"
        >
          <div className="account-body">
            <SignOutButton t={t.auth} />
          </div>
        </Card>
        <Card title={a.delete.title} description={a.delete.note} padding="lg">
          <div className="account-body">
            <DeleteAccount email={user.email} t={t.auth} />
          </div>
        </Card>
      </div>
    </main>
  );
});
