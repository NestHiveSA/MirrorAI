// The three self-assessment forms first used on paper with 16 children in a
// field workshop in Aït Ourir. Everything is scored on the device: answers are
// never sent or stored.
import type { Lang } from "./i18n";

type T = Record<Lang, string>;
const L = (ar: string, fr: string): T => ({ ar, fr });

export type FormId = "profile" | "creative" | "logic";

export type Option = { label: T; points: number };

export type Question = {
  prompt: T;
  options?: Option[];
  /** Dimension this question counts toward (profile and creative forms). */
  dim?: string;
  /** Free answer kept only on screen. */
  open?: boolean;
  /** Logic form: index of the right option and the explanation. */
  answer?: number;
  why?: T;
  /** Not scored; shown as a preference in the result. */
  taste?: boolean;
};

export type Dimension = { id: string; label: T; tip: T };

export type AssessForm = {
  id: FormId;
  icon: string;
  tone: string;
  title: T;
  text: T;
  minutes: number;
  dims: Dimension[];
  questions: Question[];
};

const o = (...pairs: [string, string, number][]): Option[] => pairs.map(([ar, fr, points]) => ({ label: L(ar, fr), points }));
const scale4 = (a: [string, string], b: [string, string], c: [string, string], d: [string, string]) =>
  o([a[0], a[1], 0], [b[0], b[1], 1], [c[0], c[1], 2], [d[0], d[1], 3]);
const NO_LITTLE_YES_LOTS = scale4(["لا", "Non"], ["قليلاً", "Un peu"], ["نعم", "Oui"], ["كثيراً", "Beaucoup"]);
const NO_LITTLE_SOMETIMES_LOTS = scale4(["لا", "Non"], ["قليلاً", "Un peu"], ["أحياناً", "Parfois"], ["كثيراً", "Souvent"]);

const profile: AssessForm = {
  id: "profile",
  icon: "🧭",
  tone: "tone-teal",
  title: L("ملفي الرقمي", "Mon profil numérique"),
  text: L("كيف تستعمل التكنولوجيا؟ وكيف تتعامل مع المشاكل والفريق؟", "Comment utilises-tu la technologie, les problèmes, l’équipe ?"),
  minutes: 6,
  dims: [
    { id: "use", label: L("من الاستهلاك إلى الإنتاج", "De consommateur à créateur"), tip: L("جرّب أن تصنع شيئاً صغيراً كل أسبوع: ملصقاً، فيديو قصيراً، أو لعبة بسيطة.", "Crée une petite chose chaque semaine : une affiche, une courte vidéo, un mini-jeu.") },
    { id: "solve", label: L("حل المشكلات والمثابرة", "Résolution et persévérance"), tip: L("حين تفشل، اسأل نفسك: ماذا تعلمت؟ ثم أعد المحاولة بطريقة أخرى.", "Quand tu échoues, demande-toi : qu’ai-je appris ? Puis réessaie autrement.") },
    { id: "create", label: L("الخيال والإبداع", "Imagination et créativité"), tip: L("دوّن أفكارك في دفتر صغير، حتى الغريبة منها؛ فالفكرة الكبيرة تبدأ صغيرة.", "Note tes idées dans un carnet, même les plus étranges.") },
    { id: "team", label: L("التعاون والعمل الجماعي", "Coopération et travail d’équipe"), tip: L("في الخلاف، استمع أولاً ثم اقترح حلاً يرضي الجميع.", "En cas de désaccord, écoute d’abord puis propose une solution.") },
    { id: "self", label: L("الثقة والطموح", "Confiance et ambition"), tip: L("اكتب حلمك في جملة واحدة، وحدد خطوة صغيرة تقربك منه هذا الشهر.", "Écris ton rêve en une phrase et choisis un petit pas pour ce mois-ci.") }
  ],
  questions: [
    { dim: "use", prompt: L("أستعمل الهاتف أساساً…", "J’utilise surtout le téléphone…"), options: scale4(["للعب فقط", "Pour jouer"], ["لمشاهدة الفيديوهات", "Pour regarder des vidéos"], ["للتعلّم", "Pour apprendre"], ["لصنع أشياء", "Pour créer des choses"]) },
    { dim: "use", prompt: L("لو قُدّم لك حاسوب، ماذا ستفعل به؟", "Si on te donnait un ordinateur, tu ferais quoi ?"), options: scale4(["ألعب", "Jouer"], ["أشاهد فيديوهات", "Regarder des vidéos"], ["أجرّب وأكتشف", "Essayer et découvrir"], ["أصنع شيئاً", "Créer quelque chose"]) },
    { dim: "use", prompt: L("هل سبق أن تعلّمت شيئاً من الإنترنت؟", "As-tu déjà appris quelque chose sur Internet ?"), options: NO_LITTLE_SOMETIMES_LOTS },
    { dim: "use", prompt: L("الهاتف بالنسبة لك وسيلة…", "Pour toi, le téléphone sert…"), options: scale4(["للعب", "À jouer"], ["للترفيه", "À se divertir"], ["للتعلّم", "À apprendre"], ["لصنع الأشياء", "À créer"]) },
    { dim: "solve", prompt: L("إذا واجهتك مشكلة…", "Face à un problème…"), options: scale4(["أتركها", "Je laisse tomber"], ["أطلب المساعدة", "Je demande de l’aide"], ["أحاول حلّها", "J’essaie de le résoudre"], ["أبحث عن حل", "Je cherche une solution"]) },
    { dim: "solve", prompt: L("هل تستمتع بحل الألغاز؟", "Aimes-tu résoudre des énigmes ?"), options: NO_LITTLE_YES_LOTS },
    { dim: "solve", prompt: L("إذا فشلت في شيء…", "Si j’échoue…"), options: scale4(["أتوقف", "J’arrête"], ["أشعر بالإحباط", "Je me décourage"], ["أعيد المحاولة", "Je réessaie"], ["أتعلّم من الخطأ", "J’apprends de l’erreur"]) },
    { dim: "solve", prompt: L("هل تؤمن أنك قادر على حل المشاكل؟", "Crois-tu pouvoir résoudre des problèmes ?"), options: scale4(["لا", "Non"], ["ربما", "Peut-être"], ["نعم", "Oui"], ["نعم دائماً", "Oui, toujours"]) },
    { dim: "create", prompt: L("هل تتخيّل أفكاراً جديدة؟", "Imagines-tu des idées nouvelles ?"), options: NO_LITTLE_SOMETIMES_LOTS },
    { dim: "create", prompt: L("هل تحب العمل اليدوي؟", "Aimes-tu le travail manuel ?"), options: NO_LITTLE_YES_LOTS },
    { dim: "create", prompt: L("إذا طُلب منك تقديم فكرة…", "Si on te demande une idée…"), options: scale4(["أمتنع", "Je refuse"], ["أقدّم فكرة بسيطة", "Je propose une idée simple"], ["أساهم مع الآخرين", "Je contribue"], ["أبدع", "J’innove"]) },
    { dim: "create", prompt: L("هل تحب الرسم أو التصميم؟", "Aimes-tu dessiner ou concevoir ?"), options: NO_LITTLE_YES_LOTS },
    { dim: "team", prompt: L("ماذا تفضّل؟", "Tu préfères…"), options: scale4(["أن أعمل وحدي", "Travailler seul"], ["مع شخص واحد", "Avec une personne"], ["مع الفريق", "En équipe"], ["أن أقود الفريق", "Diriger l’équipe"]) },
    { dim: "team", prompt: L("هل تتعاون مع الآخرين؟", "Coopères-tu avec les autres ?"), options: scale4(["لا", "Non"], ["قليلاً", "Un peu"], ["نعم", "Oui"], ["دائماً", "Toujours"]) },
    { dim: "team", prompt: L("إذا وقع خلاف…", "En cas de désaccord…"), options: scale4(["أنسحب", "Je me retire"], ["أغضب", "Je me fâche"], ["أناقش", "Je discute"], ["أحلّ المشكلة", "Je règle le problème"]) },
    { dim: "self", prompt: L("هل لك حلم؟", "As-tu un rêve ?"), options: scale4(["لا", "Non"], ["غير واضح", "Pas clair"], ["نعم", "Oui"], ["واضح جداً", "Très clair"]) },
    { dim: "self", prompt: L("هل تؤمن بنفسك؟", "Crois-tu en toi ?"), options: scale4(["لا", "Non"], ["ربما", "Peut-être"], ["نعم", "Oui"], ["نعم بقوة", "Oui, fortement"]) },
    { dim: "self", prompt: L("هل تحب أن تتعلّم؟", "Aimes-tu apprendre ?"), options: NO_LITTLE_YES_LOTS },
    { open: true, prompt: L("ماذا تحب أن تصير في المستقبل؟", "Que veux-tu devenir plus tard ?") },
    { open: true, prompt: L("ما أهم شيء تعلّمته مؤخراً؟", "Quelle est la chose la plus importante que tu as apprise récemment ?") }
  ]
};

const right = (labels: [string, string][], correct: number): Option[] =>
  labels.map(([ar, fr], i) => ({ label: L(ar, fr), points: i === correct ? 3 : 0 }));

const creative: AssessForm = {
  id: "creative",
  icon: "🎨",
  tone: "tone-orange",
  title: L("تقييم الإبداع", "Évaluation de la créativité"),
  text: L("الخيال، والحس الجمالي، وأدوات التصميم وصناعة المحتوى", "Imagination, sens visuel, outils de design et de création"),
  minutes: 6,
  dims: [
    { id: "think", label: L("التفكير الإبداعي", "Pensée créative"), tip: L("قبل أن تبدأ أي تصميم، اكتب ثلاث أفكار مختلفة ثم اختر أفضلها.", "Avant de créer, écris trois idées différentes puis choisis la meilleure.") },
    { id: "eye", label: L("الحس التصميمي", "Sens du design"), tip: L("لاحظ الملصقات من حولك: الألوان، والتباين، وتوازن العناصر.", "Observe les affiches autour de toi : couleurs, contraste, équilibre.") },
    { id: "tools", label: L("الأدوات الرقمية", "Outils numériques"), tip: L("ابدأ بأداة مجانية بسيطة مثل Canva، وصمّم ملصقاً واحداً كل أسبوع.", "Commence avec un outil gratuit comme Canva : une affiche par semaine.") }
  ],
  questions: [
    { dim: "think", prompt: L("عندما ترى صورة جميلة، ماذا تفعل؟", "Devant une belle image, que fais-tu ?"), options: o(["أتأمّلها فقط", "Je la regarde seulement", 0], ["أحاول فهم ألوانها", "J’essaie de comprendre ses couleurs", 2], ["أفكّر كيف صُمّمت", "Je me demande comment elle a été faite", 3], ["أحاول تقليدها", "J’essaie de l’imiter", 1]) },
    { dim: "think", prompt: L("طُلب منك تصميم شعار. ما أول خطوة؟", "On te demande un logo. Première étape ?"), options: o(["أبدأ الرسم مباشرة", "Je dessine tout de suite", 1], ["أبحث عن أفكار", "Je cherche des idées", 3], ["أكتب أفكاري", "J’écris mes idées", 3], ["لا أعرف", "Je ne sais pas", 0]) },
    { dim: "think", prompt: L("الإبداع بالنسبة لك هو…", "Pour toi, la créativité c’est…"), options: o(["الرسم فقط", "Seulement dessiner", 1], ["التفكير بطريقة مختلفة", "Penser autrement", 3], ["التقليد", "Imiter", 0], ["اللعب", "Jouer", 1]) },
    { dim: "think", prompt: L("هل تحب ابتكار أفكار جديدة؟", "Aimes-tu inventer des idées ?"), options: o(["نعم دائماً", "Oui, toujours", 3], ["أحياناً", "Parfois", 2], ["نادراً", "Rarement", 1], ["لا", "Non", 0]) },
    { dim: "think", prompt: L("عندما تواجه مشكلة، كيف تتعامل؟", "Face à un problème, tu…"), options: o(["أستسلم", "J’abandonne", 0], ["أطلب المساعدة", "Je demande de l’aide", 2], ["أجرّب حلولاً مختلفة", "J’essaie plusieurs solutions", 3], ["أتجاهلها", "Je l’ignore", 0]) },
    { dim: "eye", prompt: L("أي لون يعطي إحساساً بالهدوء؟", "Quelle couleur donne une impression de calme ?"), options: right([["الأحمر", "Rouge"], ["الأزرق", "Bleu"], ["الأصفر", "Jaune"], ["الأسود", "Noir"]], 1) },
    { dim: "eye", prompt: L("أي لون يعبّر عن الطاقة؟", "Quelle couleur exprime l’énergie ?"), options: right([["الأزرق", "Bleu"], ["الأحمر", "Rouge"], ["الأبيض", "Blanc"], ["الرمادي", "Gris"]], 1) },
    { dim: "eye", prompt: L("ماذا يعني التناسق في التصميم؟", "Que veut dire l’harmonie en design ?"), options: right([["ألوان عشوائية", "Des couleurs au hasard"], ["تنظيم جميل ومتوازن", "Une organisation belle et équilibrée"], ["كثرة العناصر", "Beaucoup d’éléments"], ["لا أعرف", "Je ne sais pas"]], 1) },
    { dim: "eye", prompt: L("إذا كان التصميم مليئاً بالألوان، يجب أن يكون…", "Si un design a beaucoup de couleurs, il doit être…"), options: right([["عشوائياً", "Aléatoire"], ["متوازناً", "Équilibré"], ["مظلماً", "Sombre"], ["بسيطاً جداً", "Très simple"]], 1) },
    { dim: "eye", prompt: L("أفضل خلفية للنص هي…", "Le meilleur fond pour un texte est…"), options: right([["نفس لون النص", "La même couleur"], ["لون متباين", "Une couleur contrastée"], ["لون غامق دائماً", "Toujours foncé"], ["لا يهم", "Peu importe"]], 1) },
    { dim: "tools", prompt: L("هل سبق أن استعملت تطبيق تصميم؟", "As-tu déjà utilisé une application de design ?"), options: o(["نعم", "Oui", 3], ["لا", "Non", 0]) },
    { dim: "tools", prompt: L("أيٌّ من هذه أدوات تصميم؟", "Lesquels sont des outils de design ?"), options: o(["Illustrator", "Illustrator", 1], ["Photoshop", "Photoshop", 1], ["Canva", "Canva", 1], ["جميع ما سبق", "Tous", 3]) },
    { dim: "tools", prompt: L("إذا أردت تعديل صورة، ماذا تستعمل؟", "Pour modifier une photo, tu utilises…"), options: o(["تطبيق تصميم", "Une app de design", 3], ["الهاتف فقط", "Juste le téléphone", 2], ["لا أعرف", "Je ne sais pas", 0], ["أطلب من شخص", "Je demande à quelqu’un", 1]) },
    { dim: "tools", prompt: L("تفضّل العمل على…", "Tu préfères travailler sur…"), options: o(["الهاتف", "Le téléphone", 2], ["الحاسوب", "L’ordinateur", 2], ["الاثنين", "Les deux", 3]) },
    { dim: "tools", prompt: L("هل تستطيع تعلّم أدوات جديدة بسهولة؟", "Apprends-tu facilement de nouveaux outils ?"), options: o(["نعم", "Oui", 3], ["أحياناً", "Parfois", 2], ["لا", "Non", 0]) },
    { taste: true, prompt: L("هل تحب إنشاء الفيديوهات؟", "Aimes-tu créer des vidéos ?"), options: o(["نعم", "Oui", 0], ["لا", "Non", 0]) },
    { taste: true, prompt: L("ماذا تفضّل أكثر؟", "Tu préfères…"), options: o(["الرسم", "Le dessin", 0], ["التصميم", "Le design", 0], ["الفيديو", "La vidéo", 0], ["الكتابة", "L’écriture", 0]) },
    { dim: "think", prompt: L("إذا أردت نشر محتوى، بماذا تهتم؟", "Pour publier un contenu, tu soignes…"), options: o(["الشكل", "La forme", 1], ["الفكرة", "L’idée", 2], ["الاثنين معاً", "Les deux", 3], ["لا أعرف", "Je ne sais pas", 0]) },
    { taste: true, prompt: L("هل تتابع مصمّمين أو صنّاع محتوى؟", "Suis-tu des designers ou des créateurs ?"), options: o(["نعم", "Oui", 0], ["لا", "Non", 0]) },
    { taste: true, prompt: L("كيف ترى نفسك أكثر؟", "Tu te vois plutôt…"), options: o(["مصمّماً", "Designer", 0], ["مبدعاً", "Créatif", 0], ["صانع محتوى", "Créateur de contenu", 0], ["لا أعرف بعد", "Je ne sais pas encore", 0]) }
  ]
};

const mcq = (labels: [string, string][]): Option[] => labels.map(([ar, fr]) => ({ label: L(ar, fr), points: 0 }));

const logic: AssessForm = {
  id: "logic",
  icon: "🧩",
  tone: "tone-violet",
  title: L("تقييم المنطق", "Évaluation de la logique"),
  text: L("عشرة تحدّيات صغيرة في التفكير الحسابي والخوارزمي", "Dix petits défis de pensée logique et algorithmique"),
  minutes: 10,
  dims: [],
  questions: [
    { prompt: L("طريق ذكي: تريد الوصول من 1 إلى 15، ومسموح لك فقط بـ (+1) أو (×2). ما أقل عدد من الخطوات؟", "Chemin malin : de 1 à 15 avec seulement (+1) ou (×2). Nombre minimum d’étapes ?"), options: mcq([["5", "5"], ["6", "6"], ["7", "7"], ["14", "14"]]), answer: 1, why: L("نفكّر بالعكس انطلاقاً من 15: 15←14←7←6←3←2←1، أي 6 خطوات.", "On part de la fin : 15←14←7←6←3←2←1, soit 6 étapes.") },
    { prompt: L("فلترة ذكية: من 1 إلى 30، احذف الأعداد التي تقبل القسمة على 2، ثم التي تقبل القسمة على 5. كم عدداً يبقى؟", "Filtre : de 1 à 30, retire les multiples de 2 puis de 5. Combien en reste-t-il ?"), options: mcq([["8", "8"], ["10", "10"], ["12", "12"], ["15", "15"]]), answer: 2, why: L("يبقى: 1، 3، 7، 9، 11، 13، 17، 19، 21، 23، 27، 29، أي 12 عدداً.", "Il reste 1, 3, 7, 9, 11, 13, 17, 19, 21, 23, 27, 29 : 12 nombres.") },
    { prompt: L("سلسلة مخفية: 2 – 6 – 7 – 21 – 22 – ؟", "Suite cachée : 2 – 6 – 7 – 21 – 22 – ?"), options: mcq([["23", "23"], ["44", "44"], ["63", "63"], ["66", "66"]]), answer: 3, why: L("القاعدة تتناوب: ×3 ثم +1. إذن 22 × 3 = 66.", "La règle alterne : ×3 puis +1. Donc 22 × 3 = 66.") },
    { prompt: L("آلة غامضة: إذا كان العدد زوجياً تقسمه على 2، وإذا كان فردياً تضربه في 3 وتضيف 1. نبدأ بـ 6. إلى أين نصل؟", "Machine mystère : pair → ÷2, impair → ×3+1. On part de 6. Où arrive-t-on ?"), options: mcq([["إلى 0", "À 0"], ["إلى 1 ثم ندور في 4، 2، 1", "À 1, puis la boucle 4, 2, 1"], ["يكبر العدد بلا نهاية", "Il grandit sans fin"], ["نبقى عند 6", "On reste à 6"]]), answer: 1, why: L("6←3←10←5←16←8←4←2←1، ثم تتكرر الحلقة 4، 2، 1.", "6→3→10→5→16→8→4→2→1, puis la boucle 4, 2, 1 se répète.") },
    { prompt: L("لديك 5 أعداد لا تراها كلها مرة واحدة، بل واحداً بعد الآخر. كيف تجد أكبرها؟", "Tu vois 5 nombres un par un, jamais tous ensemble. Comment trouver le plus grand ?"), options: mcq([["أخمّن", "Je devine"], ["أحتفظ بأكبر عدد رأيته وأقارن به كل عدد جديد", "Je garde le plus grand vu et je le compare à chaque nouveau"], ["آخذ العدد الأخير", "Je prends le dernier"], ["لا يمكن ذلك", "C’est impossible"]]), answer: 1, why: L("هذه فكرة «المتغيّر الأكبر» في البرمجة: تكفي مقارنة واحدة لكل عدد جديد.", "C’est l’idée du « maximum courant » en programmation : une comparaison par nouveau nombre.") },
    { prompt: L("في شبكة، تريد الذهاب من A إلى B، ومسموح لك فقط بالتحرك يميناً أو إلى الأسفل. كيف تختار أقصر طريق؟", "Dans une grille, de A à B en allant seulement à droite ou en bas. Comment choisir le plus court ?"), options: mcq([["أختار دائماً اليمين أولاً", "Toujours la droite d’abord"], ["كل الطرق بالطول نفسه", "Tous les chemins ont la même longueur"], ["أختار الطريق الذي فيه منعطفات أكثر", "Le chemin avec le plus de virages"], ["لا يوجد طريق", "Il n’y a pas de chemin"]]), answer: 1, why: L("عدد خطوات اليمين وعدد خطوات الأسفل ثابتان، لذلك كل الطرق المسموح بها متساوية الطول.", "Le nombre de pas à droite et en bas est fixe : tous les chemins autorisés ont la même longueur.") },
    { prompt: L("شرط داخل شرط: إذا كان العدد أكبر من 10: الزوجي ← A والفردي ← B. وإذا كان 10 أو أقل: الزوجي ← C والفردي ← D. ما نتيجة 8 ثم 11 ثم 14؟", "Si > 10 : pair → A, impair → B. Si ≤ 10 : pair → C, impair → D. Résultat pour 8, 11, 14 ?"), options: mcq([["C ، B ، A", "C, B, A"], ["A ، B ، C", "A, B, C"], ["D ، B ، A", "D, B, A"], ["C ، D ، A", "C, D, A"]]), answer: 0, why: L("8 ≤ 10 وزوجي ← C. و11 > 10 وفردي ← B. و14 > 10 وزوجي ← A.", "8 ≤ 10 et pair → C ; 11 > 10 et impair → B ; 14 > 10 et pair → A.") },
    { prompt: L("نبدأ بـ 1 ونضيف 3 كل مرة. كم مرة نضيف حتى نصل إلى 20 أو أكثر؟", "On part de 1 et on ajoute 3 à chaque fois. Combien d’ajouts pour atteindre 20 ou plus ?"), options: mcq([["6", "6"], ["7", "7"], ["8", "8"], ["19", "19"]]), answer: 1, why: L("1، 4، 7، 10، 13، 16، 19، 22: سبع إضافات.", "1, 4, 7, 10, 13, 16, 19, 22 : sept ajouts.") },
    { prompt: L("لائحة مرتّبة: 2 – 4 – 6 – 8 – 10 – 12 – 14. تريد إيجاد 10. ما أسرع طريقة؟", "Liste triée : 2 – 4 – 6 – 8 – 10 – 12 – 14. Comment trouver 10 le plus vite ?"), options: mcq([["أبحث واحداً بعد الآخر من البداية", "Un par un depuis le début"], ["أبدأ من الوسط وأحذف النصف في كل مرة", "Je commence au milieu et j’élimine la moitié à chaque fois"], ["أبدأ من النهاية دائماً", "Toujours depuis la fin"], ["أختار عشوائياً", "Au hasard"]]), answer: 1, why: L("البحث الثنائي: 8 ← 12 ← 10، ثلاث مقارنات فقط بدل خمس.", "Recherche dichotomique : 8 → 12 → 10, trois comparaisons au lieu de cinq.") },
    { prompt: L("تريد حساب مجموع الأعداد من 1 إلى 100. هل توجد حيلة ذكية؟", "Somme de 1 à 100 : y a-t-il une astuce ?"), options: mcq([["لا، يجب جمعها كلها", "Non, il faut tout additionner"], ["نعم: 50 زوجاً مجموع كل منها 101، فالجواب 5050", "Oui : 50 paires de 101, donc 5050"], ["الجواب 10000", "La réponse est 10 000"], ["الجواب 1000", "La réponse est 1 000"]]), answer: 1, why: L("1+100 = 2+99 = … = 101، ولدينا 50 زوجاً: 50 × 101 = 5050.", "1+100 = 2+99 = … = 101, et il y a 50 paires : 50 × 101 = 5050.") }
  ]
};

export const forms: AssessForm[] = [profile, creative, logic];

export type DimScore = { dim: Dimension; percent: number };

export function scoreDims(form: AssessForm, picks: (number | null)[]): DimScore[] {
  return form.dims.map((dim) => {
    let got = 0;
    let max = 0;
    form.questions.forEach((q, i) => {
      if (q.dim !== dim.id || !q.options) return;
      max += Math.max(...q.options.map((opt) => opt.points));
      const pick = picks[i];
      if (pick !== null && pick !== undefined) got += q.options[pick]?.points ?? 0;
    });
    return { dim, percent: max ? Math.round((got / max) * 100) : 0 };
  });
}

export function logicScore(form: AssessForm, picks: (number | null)[]): number {
  return form.questions.reduce((sum, q, i) => sum + (q.answer !== undefined && picks[i] === q.answer ? 1 : 0), 0);
}
