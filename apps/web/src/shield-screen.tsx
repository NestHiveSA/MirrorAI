import { type FormEvent, useState } from "react";
import type { Lang } from "./i18n";
import { type Answer, type Checklist, type LinkCheck, checkLink, checklists, scoreChecklist } from "./shield";

const T = {
  ar: {
    heading: "الدرع: فحص الأمان",
    intro: "ثلاثة فحوصات سريعة تجري كلها داخل جهازك: لا نفتح الموقع، ولا نرسل أي شيء، ولا نحفظ إجاباتك.",
    linkTitle: "فحص رابط أو موقع",
    linkText: "الصق عنوان الموقع لنقرأ بنيته قبل أن تفتحه",
    linkLabel: "عنوان الموقع أو الرابط",
    linkPlaceholder: "https://example.ma",
    linkGo: "افحص الرابط",
    empty: "اكتب أو الصق رابطاً أولاً.",
    invalid: "هذا لا يبدو عنوان موقع. تأكّد من كتابته كاملاً، مثل example.ma",
    levels: {
      high: "خطر مرتفع: لا تفتحه ولا تُدخل فيه أي معلومة",
      medium: "انتبه: فيه علامات تستحق الحذر",
      low: "ملاحظات بسيطة",
      none: "لم نجد علامة خطر في بنية الرابط"
    },
    linkLimit:
      "هذا فحص لشكل العنوان فقط. لا نفتح الصفحة ولا نعرف محتواها، فرابط سليم الشكل قد يقود إلى صفحة احتيال. إن وصلك الرابط في رسالة، افحص الرسالة كلها في «تحقّق».",
    start: "ابدأ",
    yes: "نعم",
    no: "لا",
    unsure: "لا أعرف",
    of: "من",
    back: "رجوع",
    result: "نتيجة الفحص",
    scoreLevels: { strong: "حماية جيدة", fair: "حماية متوسطة", weak: "حماية ضعيفة" },
    toFix: "ما يجب إصلاحه، من الأهم إلى الأقل:",
    allGood: "أحسنت، كل النقاط محمية. أعِد الفحص كل 3 أشهر.",
    unsureNote: "أجبت «لا أعرف» على {n} سؤال، فاعتبرناها غير محمية حتى تتأكد.",
    selfNote: "هذه نتيجة إجاباتك أنت، لا فحصاً تقنياً للجهاز. درع القرار يساعدك على المراجعة، والقرار لك.",
    again: "أعِد الفحص",
    home: "فحوصات أخرى",
    privacy: "كل شيء يجري داخل جهازك، ولا يُحفظ ولا يُرسل.",
    soon: "قريباً: فحص تسريب كلمات السر، والفحص العميق لمواقع الشركات بعد إثبات الملكية."
  },
  fr: {
    heading: "Bouclier : contrôle de sécurité",
    intro: "Trois vérifications rapides, toutes sur votre appareil : nous n’ouvrons pas le site, n’envoyons rien et ne gardons pas vos réponses.",
    linkTitle: "Vérifier un lien ou un site",
    linkText: "Collez l’adresse pour lire sa structure avant de l’ouvrir",
    linkLabel: "Adresse du site ou lien",
    linkPlaceholder: "https://example.ma",
    linkGo: "Vérifier le lien",
    empty: "Saisissez ou collez d’abord un lien.",
    invalid: "Cela ne ressemble pas à une adresse de site. Écrivez-la en entier, par ex. example.ma",
    levels: {
      high: "Risque élevé : ne l’ouvrez pas et n’y saisissez rien",
      medium: "Attention : des signes appellent à la prudence",
      low: "Remarques mineures",
      none: "Aucun signe de risque dans la structure du lien"
    },
    linkLimit:
      "Ce contrôle porte sur la forme de l’adresse uniquement. Nous n’ouvrons pas la page : un lien d’apparence saine peut mener à une page frauduleuse. Si le lien vient d’un message, analysez tout le message dans « Vérifier ».",
    start: "Commencer",
    yes: "Oui",
    no: "Non",
    unsure: "Je ne sais pas",
    of: "sur",
    back: "Retour",
    result: "Résultat",
    scoreLevels: { strong: "Bonne protection", fair: "Protection moyenne", weak: "Protection faible" },
    toFix: "À corriger, du plus important au moins important :",
    allGood: "Bravo, tous les points sont protégés. Refaites le contrôle tous les 3 mois.",
    unsureNote: "Vous avez répondu « Je ne sais pas » {n} fois : ces points comptent comme non protégés jusqu’à vérification.",
    selfNote: "Ce résultat vient de vos réponses, pas d’une analyse technique de l’appareil. Bouclier Décision vous aide à vérifier ; la décision vous appartient.",
    again: "Refaire",
    home: "Autres contrôles",
    privacy: "Tout se passe sur votre appareil ; rien n’est gardé ni envoyé.",
    soon: "Bientôt : vérification des mots de passe divulgués et contrôle approfondi des sites d’entreprise après preuve de propriété."
  }
} as const;

type View = { kind: "menu" } | { kind: "link" } | { kind: "list"; list: Checklist; index: number; answers: Record<string, Answer> } | { kind: "done"; list: Checklist; answers: Record<string, Answer> };

export function ShieldScreen({ lang }: { lang: Lang }) {
  const s = T[lang];
  const [view, setView] = useState<View>({ kind: "menu" });

  const openList = (list: Checklist) => {
    setView({ kind: "list", list, index: 0, answers: {} });
    window.scrollTo({ top: 0 });
  };

  if (view.kind === "link") return <LinkCheckView lang={lang} onBack={() => setView({ kind: "menu" })} />;

  if (view.kind === "list") {
    const { list, index, answers } = view;
    const item = list.items[index]!;
    const answer = (value: Answer) => {
      const next = { ...answers, [item.id]: value };
      if (index === list.items.length - 1) {
        setView({ kind: "done", list, answers: next });
        window.scrollTo({ top: 0 });
      } else {
        setView({ kind: "list", list, index: index + 1, answers: next });
      }
    };
    const progress = Math.round((index / list.items.length) * 100);
    return (
      <section className="input-card runner" aria-live="polite">
        <div className="runner-top">
          <span className="card-label">
            {list.icon} {list.title[lang]}
          </span>
          <span className="quiz-progress">
            {index + 1} {s.of} {list.items.length}
          </span>
        </div>
        <div className="runner-track">
          <div className={`runner-fill ${list.tone}`} style={{ width: `${Math.max(4, progress)}%` }} />
        </div>
        <p className="quiz-text">{item.q[lang]}</p>
        <div className="quiz-options shield-answers">
          {(["yes", "no", "unsure"] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={answers[item.id] === value ? "quiz-option picked" : "quiz-option"}
              onClick={() => answer(value)}
            >
              {s[value]}
            </button>
          ))}
        </div>
        <div className="runner-nav">
          <button
            type="button"
            className="ghost-button"
            onClick={() => (index === 0 ? setView({ kind: "menu" }) : setView({ kind: "list", list, index: index - 1, answers }))}
          >
            {s.back}
          </button>
        </div>
      </section>
    );
  }

  if (view.kind === "done") {
    const { list, answers } = view;
    const score = scoreChecklist(list, answers);
    return (
      <section className="input-card result-sheet" aria-live="polite">
        <p className="card-label">
          {list.icon} {list.title[lang]}
        </p>
        <h2>{s.result}</h2>
        <strong className={`shield-score level-${score.level}`}>{score.percent}%</strong>
        <p className="shield-level">{s.scoreLevels[score.level]}</p>
        {score.toFix.length ? (
          <>
            <p className="field-note">{s.toFix}</p>
            <ol className="shield-fixes">
              {score.toFix.map((item) => (
                <li key={item.id}>
                  <b>{item.q[lang]}</b>
                  <span>{item.fix[lang]}</span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <div className="result-tip good">{s.allGood}</div>
        )}
        {score.unsure ? <p className="field-note">{s.unsureNote.replace("{n}", String(score.unsure))}</p> : null}
        <p className="field-note">{s.selfNote}</p>
        <div className="helper-row">
          <button type="button" className="primary-button small" onClick={() => openList(list)}>
            {s.again}
          </button>
          <button type="button" className="ghost-button" onClick={() => setView({ kind: "menu" })}>
            {s.home}
          </button>
        </div>
        <p className="privacy-note">🔒 {s.privacy}</p>
      </section>
    );
  }

  return (
    <>
      <section className="intro-card">
        <h2>{s.heading}</h2>
        <p>{s.intro}</p>
      </section>
      <div className="assess-list">
        <article className="assess-card tone-orange">
          <span className="assess-icon" aria-hidden="true">
            🌐
          </span>
          <h3>{s.linkTitle}</h3>
          <p>{s.linkText}</p>
          <button type="button" className="primary-button small" onClick={() => setView({ kind: "link" })}>
            {s.start}
          </button>
        </article>
        {checklists.map((list) => (
          <article key={list.id} className={`assess-card ${list.tone}`}>
            <span className="assess-icon" aria-hidden="true">
              {list.icon}
            </span>
            <h3>{list.title[lang]}</h3>
            <p>{list.text[lang]}</p>
            <button type="button" className="primary-button small" onClick={() => openList(list)}>
              {s.start}
            </button>
          </article>
        ))}
      </div>
      <p className="privacy-note">🔒 {s.privacy}</p>
      <p className="field-note">{s.soon}</p>
    </>
  );
}

function LinkCheckView({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const s = T[lang];
  const [value, setValue] = useState("");
  const [result, setResult] = useState<LinkCheck | null>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResult(checkLink(value));
  };

  return (
    <section className="input-card" aria-live="polite">
      <p className="card-label">🌐 {s.linkTitle}</p>
      <form className="analysis-form" onSubmit={submit}>
        <label htmlFor="shield-url">{s.linkLabel}</label>
        <input
          id="shield-url"
          type="text"
          inputMode="url"
          dir="ltr"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={s.linkPlaceholder}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setResult(null);
          }}
        />
        <div className="helper-row">
          <button type="submit" className="primary-button small">
            {s.linkGo}
          </button>
          <button type="button" className="ghost-button" onClick={onBack}>
            {s.back}
          </button>
        </div>
      </form>

      {result && !result.ok ? <p className="error-banner">{s[result.reason]}</p> : null}

      {result && result.ok ? (
        <div className={`shield-link level-${result.level}`}>
          <p className="shield-host" dir="ltr">
            {result.host}
          </p>
          <strong>{s.levels[result.level]}</strong>
          <ul className="shield-findings">
            {result.findings.map((f) => (
              <li key={f.id} className={`sev-${f.severity}`}>
                <b>{f.title[lang]}</b>
                <span>{f.why[lang]}</span>
              </li>
            ))}
          </ul>
          <p className="field-note">{s.linkLimit}</p>
        </div>
      ) : null}
    </section>
  );
}
