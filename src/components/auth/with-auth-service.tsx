import { AuthCard } from '@/components/auth/auth-card';
import { AuthServiceDown } from '@/lib/auth-service';
import { getI18n } from '@/lib/i18n';

/**
 * Wraps a page that needs the auth service. When it cannot be reached, shows
 * the error in development and a plain notice in production.
 */
export function withAuthService<Props>(
  Page: (props: Props) => Promise<React.ReactNode>
) {
  return async function AuthServicePage(props: Props) {
    try {
      return await Page(props);
    } catch (error) {
      if (!(error instanceof AuthServiceDown)) throw error;
      const { t } = await getI18n();
      const title =
        process.env.NODE_ENV === 'development'
          ? error.message
          : t.auth.unavailable;
      return <AuthCard title={title}>{null}</AuthCard>;
    }
  };
}
