import { useState } from "react";
import type { Lang } from "./i18n";
import { type AssessForm, forms, logicScore, scoreDims } from "./assess";

/** True inside the Android build (Capacitor injects window.Capacitor). */
export function isNativeApp(): boolean {
  const cap = (globalThis as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

const S = {
  ar: {
    heroKicker: "رفيقك الرقمي",
    heroTitle: "قبل أن تصدّق… تحقّق.",
    heroText:
      "MirrorAI يقرأ معك الرسالة أو المنشور أو الرابط، ويشرح لك بلغة بسيطة مؤشرات الاحتيال والتضليل قبل أن تتخذ قرارك.",
    ctaCheck: "افحص رسالة الآن",
    ctaAssess: "قيّم مهاراتك",
    facts: ["مجاني", "بالعربية والفرنسية", "رسالتك لا تغادر جهازك"],
    madeBy: "منتج من",
    tilesTitle: "ماذا تريد أن تفعل اليوم؟",
    fieldKicker: "من الميدان إلى الشاشة",
    fieldTitle: "ثلاث استمارات جُرّبت مع 16 طفلاً",
    fieldText:
      "قبل أن تصبح رقمية، طُبّقت هذه الاستمارات على الورق مع 16 طفلاً في ورشة ميدانية بآيت أورير، لفهم علاقتهم بالتكنولوجيا وقدرتهم على التفكير والإبداع. اليوم صارت متاحة مجاناً لكل طفل وأسرة ومربٍّ.",
    stats: [
      { n: "16", l: "طفلاً شاركوا في التجربة" },
      { n: "3", l: "استمارات للتقييم" },
      { n: "6", l: "مراحل في كل نشاط" }
    ],
    method: ["نفهم", "نحلل", "نتحقق", "نقيّم", "نختار", "ننتج"],
    fieldCta: "جرّب الاستمارات",
    appBadge: "قيد الإنجاز",
    appTitle: "تطبيق MirrorAI للهاتف",
    appText:
      "نطوّر الآن نسخة MirrorAI للهاتف، بدءاً بأندرويد، بالأدوات نفسها: الفحص والتعلّم والتقييم، ويجري الفحص داخل الهاتف نفسه. سيكون قريباً على Google Play.",
    appPoints: ["فحص الرسائل داخل الهاتف", "دروس واختبارات قصيرة", "استمارات التقييم الثلاث"],
    appButton: "Google Play · قريباً",
    assessIntro:
      "ثلاث استمارات قصيرة تساعدك على التعرّف على نفسك: كيف تستعمل التكنولوجيا، وكيف تفكّر وتبدع. لا توجد إجابة «خاطئة» في الاستمارتين الأولى والثانية.",
    privacyNote: "لا نحفظ أي جواب ولا نرسله: كل شيء يُحسب على جهازك ويختفي عند الخروج.",
    minutes: "دقائق",
    questions: "سؤالاً",
    challenges: "تحدّيات",
    start: "ابدأ",
    back: "رجوع",
    next: "التالي",
    finish: "النتيجة",
    skip: "تخطَّ",
    openHint: "اكتب جوابك هنا (لن يُحفظ)",
    question: "السؤال",
    of: "من",
    correct: "إجابة صحيحة",
    wrong: "ليس تماماً",
    resultTitle: "نتيجتك",
    resultNote: "هذه النتيجة مؤشر يساعدك على التعلّم، وليست حكماً عليك.",
    strongest: "نقطة قوتك",
    grow: "اقتراح لتنمو",
    tastes: "ميولك",
    logicLevels: { high: "تفكير منطقي ممتاز! جرّب الآن أن تشرح طريقتك لصديق.", mid: "بداية جيدة. أعد التحديات التي أخطأت فيها واقرأ الشرح.", low: "لا بأس، المنطق يُتعلّم بالتدريب. أعد المحاولة بهدوء." },
    again: "أعد الاستمارة",
    other: "استمارة أخرى",
    assessTile: { title: "قيّم", text: "ثلاث استمارات: ملفي الرقمي، الإبداع، المنطق" }
  },
  fr: {
    heroKicker: "Votre compagnon numérique",
    heroTitle: "Avant de croire… vérifie.",
    heroText:
      "MirrorAI lit avec vous un message, une publication ou un lien, et explique simplement les signes d’arnaque ou de désinformation avant que vous décidiez.",
    ctaCheck: "Vérifier un message",
    ctaAssess: "Évaluer mes compétences",
    facts: ["Gratuit", "Arabe et français", "Votre message reste sur votre appareil"],
    madeBy: "Un produit",
    tilesTitle: "Que voulez-vous faire aujourd’hui ?",
    fieldKicker: "Du terrain à l’écran",
    fieldTitle: "Trois questionnaires testés avec 16 enfants",
    fieldText:
      "Avant d’être numériques, ces questionnaires ont été remplis sur papier par 16 enfants lors d’un atelier à Aït Ourir, pour comprendre leur rapport à la technologie, leur logique et leur créativité. Ils sont désormais gratuits pour chaque enfant, famille et éducateur.",
    stats: [
      { n: "16", l: "enfants ont participé" },
      { n: "3", l: "questionnaires" },
      { n: "6", l: "étapes par activité" }
    ],
    method: ["Comprendre", "Analyser", "Vérifier", "Évaluer", "Choisir", "Créer"],
    fieldCta: "Essayer les questionnaires",
    appBadge: "En cours",
    appTitle: "L’application MirrorAI",
    appText:
      "Nous développons la version mobile de MirrorAI, d’abord sur Android, avec les mêmes outils : vérification, apprentissage et évaluation, la vérification se faisant sur le téléphone. Bientôt sur Google Play.",
    appPoints: ["Vérification sur le téléphone", "Leçons et quiz courts", "Les trois questionnaires"],
    appButton: "Google Play · bientôt",
    assessIntro:
      "Trois questionnaires courts pour mieux te connaître : ton usage de la technologie, ta logique et ta créativité. Il n’y a pas de « mauvaise » réponse dans les deux premiers.",
    privacyNote: "Nous n’enregistrons ni n’envoyons aucune réponse : tout est calculé sur votre appareil.",
    minutes: "min",
    questions: "questions",
    challenges: "défis",
    start: "Commencer",
    back: "Retour",
    next: "Suivant",
    finish: "Résultat",
    skip: "Passer",
    openHint: "Écris ta réponse ici (non enregistrée)",
    question: "Question",
    of: "sur",
    correct: "Bonne réponse",
    wrong: "Pas tout à fait",
    resultTitle: "Ton résultat",
    resultNote: "Ce résultat est un repère pour apprendre, pas un jugement.",
    strongest: "Ton point fort",
    grow: "Pour progresser",
    tastes: "Tes préférences",
    logicLevels: { high: "Excellente logique ! Explique maintenant ta méthode à un ami.", mid: "Bon début. Refais les défis manqués et lis les explications.", low: "Pas de souci, la logique s’entraîne. Réessaie calmement." },
    again: "Recommencer",
    other: "Autre questionnaire",
    assessTile: { title: "Évaluer", text: "Profil numérique, créativité, logique" }
  }
};

export const siteText = S;

type Go = (tab: "check" | "assess") => void;

export function Hero({ lang, onGo }: { lang: Lang; onGo: Go }) {
  const s = S[lang];
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="hero-kicker">{s.heroKicker}</p>
        <h2 className="hero-title">{s.heroTitle}</h2>
        <p className="hero-text">{s.heroText}</p>
        <div className="hero-ctas">
          <button type="button" className="primary-button hero-btn" onClick={() => onGo("check")}>
            🔍 {s.ctaCheck}
          </button>
          <button type="button" className="ghost-button hero-btn alt" onClick={() => onGo("assess")}>
            🧭 {s.ctaAssess}
          </button>
        </div>
        <ul className="hero-facts">
          {s.facts.map((f) => (
            <li key={f}>✓ {f}</li>
          ))}
        </ul>
      </div>
      <div className="hero-visual" aria-hidden="true">
        <div className="hero-glow" />
        <img className="hero-shield" src="/brand/mirrorai-logo.png" alt="" />
        <div className="hero-maker">
          <img src="/brand/nesthive-nest.png" alt="" />
          <span>
            {s.madeBy} <b>NestHive</b>
          </span>
        </div>
      </div>
    </section>
  );
}

export function FieldStory({ lang, onGo }: { lang: Lang; onGo: Go }) {
  const s = S[lang];
  return (
    <section className="field">
      <p className="section-kicker">{s.fieldKicker}</p>
      <h2 className="section-heading">{s.fieldTitle}</h2>
      <p className="field-text">{s.fieldText}</p>
      <div className="stat-row">
        {s.stats.map((st) => (
          <div key={st.l} className="stat">
            <strong>{st.n}</strong>
            <span>{st.l}</span>
          </div>
        ))}
      </div>
      <ol className="method-row">
        {s.method.map((m, i) => (
          <li key={m}>
            <span>{i + 1}</span>
            {m}
          </li>
        ))}
      </ol>
      <div className="form-chips">
        {forms.map((f) => (
          <button key={f.id} type="button" className={`form-chip ${f.tone}`} onClick={() => onGo("assess")}>
            <span aria-hidden="true">{f.icon}</span>
            {f.title[lang]}
          </button>
        ))}
      </div>
      <button type="button" className="primary-button field-cta" onClick={() => onGo("assess")}>
        {s.fieldCta}
      </button>
    </section>
  );
}

export function AppSoon({ lang }: { lang: Lang }) {
  const s = S[lang];
  return (
    <section className="app-soon">
      <div className="phone" aria-hidden="true">
        <div className="phone-notch" />
        <div className="phone-screen">
          <div className="phone-head">
            <img src="/brand/mirrorai-logo.png" alt="" />
            <b>MirrorAI</b>
          </div>
          <div className="phone-tiles">
            <span className="tone-teal">🔍</span>
            <span className="tone-violet">✅</span>
            <span className="tone-orange">🎨</span>
            <span className="tone-green">🎓</span>
          </div>
          <div className="phone-bar" />
        </div>
      </div>
      <div className="app-copy">
        <span className="soon-pill">⏳ {s.appBadge}</span>
        <h2 className="section-heading">{s.appTitle}</h2>
        <p>{s.appText}</p>
        <ul className="app-points">
          {s.appPoints.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <span className="store-btn" aria-disabled="true">
          ▶ {s.appButton}
        </span>
      </div>
    </section>
  );
}

type Run =
  | { phase: "list" }
  | { phase: "q"; form: AssessForm; index: number; picks: (number | null)[] }
  | { phase: "done"; form: AssessForm; picks: (number | null)[] };

export function AssessScreen({ lang }: { lang: Lang }) {
  const s = S[lang];
  const [run, setRun] = useState<Run>({ phase: "list" });
  const [draft, setDraft] = useState("");

  const begin = (form: AssessForm) => {
    setDraft("");
    setRun({ phase: "q", form, index: 0, picks: form.questions.map(() => null) });
    window.scrollTo({ top: 0 });
  };

  if (run.phase === "list") {
    return (
      <>
        <section className="intro-card">
          <p>{s.assessIntro}</p>
        </section>
        <div className="assess-list">
          {forms.map((f) => (
            <article key={f.id} className={`assess-card ${f.tone}`}>
              <span className="assess-icon" aria-hidden="true">
                {f.icon}
              </span>
              <h3>{f.title[lang]}</h3>
              <p>{f.text[lang]}</p>
              <p className="assess-meta">
                {f.questions.length} {f.id === "logic" ? s.challenges : s.questions} · {f.minutes} {s.minutes}
              </p>
              <button type="button" className="primary-button small" onClick={() => begin(f)}>
                {s.start}
              </button>
            </article>
          ))}
        </div>
        <p className="privacy-note">🔒 {s.privacyNote}</p>
      </>
    );
  }

  const { form } = run;

  if (run.phase === "done") {
    const isLogic = form.id === "logic";
    const dims = scoreDims(form, run.picks);
    const sorted = [...dims].sort((a, b) => b.percent - a.percent);
    const best = sorted[0];
    const weakest = sorted[sorted.length - 1];
    const total = form.questions.length;
    const score = isLogic ? logicScore(form, run.picks) : 0;
    const tastes = form.questions
      .map((q, i) => ({ q, pick: run.picks[i] }))
      .filter(({ q, pick }) => q.taste && pick !== null && pick !== undefined && q.options)
      .map(({ q, pick }) => `${q.prompt[lang]} ${q.options?.[pick ?? 0]?.label[lang] ?? ""}`);

    return (
      <section className="input-card result-sheet" aria-live="polite">
        <p className="card-label">
          {form.icon} {form.title[lang]}
        </p>
        <h2>{s.resultTitle}</h2>
        {isLogic ? (
          <>
            <strong className="quiz-score">
              {score} / {total}
            </strong>
            <p>{s.logicLevels[score >= 8 ? "high" : score >= 5 ? "mid" : "low"]}</p>
          </>
        ) : (
          <>
            <div className="dim-bars">
              {dims.map((d) => (
                <div key={d.dim.id} className="dim-bar">
                  <div className="dim-head">
                    <span>{d.dim.label[lang]}</span>
                    <b>{d.percent}%</b>
                  </div>
                  <div className="dim-track">
                    <div className={`dim-fill ${form.tone}`} style={{ width: `${Math.max(4, d.percent)}%` }} />
                  </div>
                </div>
              ))}
            </div>
            {best ? (
              <div className="result-tip good">
                <b>⭐ {s.strongest}:</b> {best.dim.label[lang]}
              </div>
            ) : null}
            {weakest && weakest !== best ? (
              <div className="result-tip">
                <b>🌱 {s.grow}:</b> {weakest.dim.tip[lang]}
              </div>
            ) : null}
            {tastes.length ? (
              <div className="result-tip">
                <b>💡 {s.tastes}:</b>
                <ul>
                  {tastes.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
        <p className="field-note">{s.resultNote}</p>
        <div className="helper-row">
          <button type="button" className="primary-button small" onClick={() => begin(form)}>
            {s.again}
          </button>
          <button type="button" className="ghost-button" onClick={() => setRun({ phase: "list" })}>
            {s.other}
          </button>
        </div>
        <p className="privacy-note">🔒 {s.privacyNote}</p>
      </section>
    );
  }

  const q = form.questions[run.index]!;
  const pick = run.picks[run.index] ?? null;
  const isLogic = form.id === "logic";
  const answered = pick !== null;
  const last = run.index === form.questions.length - 1;
  const progress = Math.round(((run.index + (answered || q.open ? 1 : 0)) / form.questions.length) * 100);

  const choose = (i: number) => {
    if (isLogic && answered) return;
    const picks = [...run.picks];
    picks[run.index] = i;
    setRun({ ...run, picks });
  };
  const go = (delta: number) => {
    setDraft("");
    if (delta > 0 && last) {
      setRun({ phase: "done", form, picks: run.picks });
      window.scrollTo({ top: 0 });
      return;
    }
    if (delta < 0 && run.index === 0) {
      setRun({ phase: "list" });
      return;
    }
    setRun({ ...run, index: run.index + delta });
  };

  return (
    <section className="input-card runner" aria-live="polite">
      <div className="runner-top">
        <span className="card-label">
          {form.icon} {form.title[lang]}
        </span>
        <span className="quiz-progress">
          {s.question} {run.index + 1} {s.of} {form.questions.length}
        </span>
      </div>
      <div className="runner-track">
        <div className={`runner-fill ${form.tone}`} style={{ width: `${progress}%` }} />
      </div>
      <p className="quiz-text">{q.prompt[lang]}</p>

      {q.open ? (
        <textarea rows={4} value={draft} placeholder={s.openHint} onChange={(e) => setDraft(e.target.value)} autoComplete="off" />
      ) : (
        <div className="quiz-options">
          {q.options!.map((opt, i) => {
            let cls = "quiz-option";
            if (isLogic && answered) {
              if (i === q.answer) cls += " correct";
              else if (i === pick) cls += " wrong";
            } else if (i === pick) cls += " picked";
            return (
              <button key={opt.label.ar} type="button" className={cls} disabled={isLogic && answered} onClick={() => choose(i)}>
                {opt.label[lang]}
              </button>
            );
          })}
        </div>
      )}

      {isLogic && answered ? (
        <div className={pick === q.answer ? "quiz-feedback good" : "quiz-feedback bad"}>
          <strong>{pick === q.answer ? `✓ ${s.correct}` : `✗ ${s.wrong}`}</strong>
          <p>{q.why?.[lang]}</p>
        </div>
      ) : null}

      <div className="runner-nav">
        <button type="button" className="ghost-button" onClick={() => go(-1)}>
          {s.back}
        </button>
        <button type="button" className="primary-button small" disabled={!q.open && !answered} onClick={() => go(1)}>
          {last ? s.finish : q.open && !draft ? s.skip : s.next}
        </button>
      </div>
    </section>
  );
}
