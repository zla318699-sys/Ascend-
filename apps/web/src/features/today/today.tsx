import { useAccount } from '@/app/guard';
import { useI18n } from '@/i18n';
import { PlantWindow } from '@/plant/plant';
import { LinkButton } from '@/ui/button';

export function Today() {
  const { t } = useI18n();
  const me = useAccount();
  const name = me.user.display_name.split(' ')[0] ?? '';
  return (
    <div className="grid gap-7">
      <h1 className="text-title">{t(new Date().getHours() < 12 ? 'today.morning' : 'today.evening', { name })}</h1>
      <section className="grid items-end gap-6 overflow-hidden rounded-panel bg-linear-160 from-feature to-feature-deep px-6 pt-6 text-on-feature sm:grid-cols-[1fr_auto] sm:px-10">
        <div className="grid justify-items-start gap-2 self-center pb-4 sm:pb-8">
          <h2 className="text-title">{t('today.emptyTitle')}</h2>
          <p className="measure text-on-feature-muted">{t('today.emptyHint')}</p>
          <LinkButton to="/library" look="feature" className="mt-3">{t('today.emptyAction')}</LinkButton>
        </div>
        <PlantWindow subject="" concepts={[]} className="mx-auto w-56" />
      </section>
    </div>
  );
}
