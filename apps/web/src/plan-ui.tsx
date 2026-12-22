import { type Lang } from "./i18n";
import { type PlanState, TRIAL_DAYS, checksLeft, isPro, planText, trialDaysLeft } from "./plan";

export function PlanBar({ lang, plan, onOpen }: { lang: Lang; plan: PlanState; onOpen: () => void }) {
  const p = planText[lang];
  if (isPro(plan)) {
    return (
      <section className="plan-bar pro" aria-live="polite">
        <strong>⭐ {plan.plan === "paid" ? p.paid : p.trial(trialDaysLeft(plan))}</strong>
      </section>
    );
  }
  return (
    <section className="plan-bar" aria-live="polite">
      <span>
        <strong>{p.free}</strong>
        <small>{p.left(checksLeft(plan))}</small>
      </span>
      <button type="button" className="primary-button small" onClick={onOpen}>
        {p.seePro}
      </button>
    </section>
  );
}

export function LimitCard({ lang, onPlans, onShield }: { lang: Lang; onPlans: () => void; onShield: () => void }) {
  const p = planText[lang];
  return (
    <section className="input-card limit-card" role="status">
      <h2>{p.limitTitle}</h2>
      <p>{p.limitText}</p>
      <ol>
        {p.limitTips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ol>
      <div className="limit-actions">
        <button type="button" className="ghost-button" onClick={onShield}>
          🌐 {lang === "ar" ? "فحص الرابط" : "Vérifier le lien"}
        </button>
        <button type="button" className="primary-button" onClick={onPlans}>
          {p.seePro} ⭐
        </button>
      </div>
    </section>
  );
}

export function PlanSheet({ lang, plan, onTrial, onClose }: { lang: Lang; plan: PlanState; onTrial: () => void; onClose: () => void }) {
  const p = planText[lang];
  const pro = isPro(plan);
  return (
    <div className="plan-backdrop" role="dialog" aria-modal="true" aria-label={p.title} onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}>
      <div className="plan-sheet">
        <h2>{p.title} ⭐</h2>
        <div className="plan-cols">
          <div>
            <strong>{p.free}</strong>
            <ul>
              {p.freeList.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div className="pro">
            <strong>Pro</strong>
            <ul>
              {p.proList.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
        {!pro && !plan.trialUsed ? (
          <button type="button" className="primary-button plan-wide" onClick={onTrial}>
            {p.start(TRIAL_DAYS)}
          </button>
        ) : null}
        <button type="button" className="ghost-button plan-wide" disabled>
          {p.soon}
        </button>
        <p className="field-note">
          {!pro && plan.trialUsed ? p.used : ""}
          {p.note}
        </p>
        <button type="button" className="ghost-button plan-wide" onClick={onClose}>
          {p.close}
        </button>
      </div>
    </div>
  );
}

