/*
 * Assistant EMSI — démo statique.
 *
 * Il ne s'agit PAS du vrai système RAG. Le vrai projet (rag_streamlit/) charge
 * Brochure-EMSI.pdf, le découpe en chunks, calcule des embeddings
 * (sentence-transformers/all-MiniLM-L6-v2), les indexe dans ChromaDB, puis au
 * moment de la question récupère les passages les plus proches et les envoie
 * à un LLM hébergé par Groq (via LangChain) pour générer la réponse.
 *
 * Cette page remplace tout ça par une petite base de questions/réponses
 * précalculées, choisies à la main, avec un matching par mots-clés très
 * simple. Si rien ne correspond, on l'affiche clairement.
 */

const FALLBACK_ANSWER =
  "Cette démo statique ne couvre pas cette question. Dans la version réelle, " +
  "Groq + LangChain + ChromaDB répondraient en interrogeant la brochure EMSI " +
  "complète (Brochure-EMSI.pdf) plutôt qu'une liste figée de réponses. " +
  "Essayez une des suggestions ci-dessus, ou reformulez votre question avec " +
  "des mots-clés comme « filières », « admission », « RAG » ou « Groq ».";

// Chaque entrée : un jeu de mots-clés/variantes (en minuscules, sans accents
// pour simplifier le matching) et une réponse. Les réponses sur l'école sont
// volontairement génériques et illustratives : cette démo n'a pas accès au
// contenu réel de Brochure-EMSI.pdf.
const QA_ENTRIES = [
  {
    keywords: ["filiere", "filieres", "specialite", "specialites", "formation", "formations", "cursus", "programme", "programmes"],
    answer:
      "À titre illustratif, une école d'ingénieurs comme l'EMSI propose typiquement des " +
      "filières autour de l'informatique et des réseaux, du génie civil, du génie " +
      "industriel, des télécommunications et de la finance/ingénierie financière. " +
      "⚠️ Ceci est une réponse générique de démonstration : la liste exacte et à jour " +
      "des filières se trouve dans Brochure-EMSI.pdf, interrogée par le vrai système RAG.",
  },
  {
    keywords: ["duree", "annees", "ans", "combien de temps", "cycle"],
    answer:
      "En général, un cycle d'ingénieur de ce type dure environ 5 ans après le " +
      "baccalauréat (ou 3 ans après un cycle préparatoire intégré de 2 ans). " +
      "⚠️ Valeur indicative pour la démo — la durée exacte par filière est définie " +
      "dans la brochure officielle, pas dans ce jeu de réponses précalculées.",
  },
  {
    keywords: ["admission", "concours", "inscription", "candidature", "integrer", "conditions d'acces", "comment postuler"],
    answer:
      "Typiquement, l'admission dans une école d'ingénieurs marocaine se fait via un " +
      "dossier de candidature, puis un concours écrit et/ou un entretien oral. " +
      "⚠️ Réponse générique de démonstration : la procédure d'admission réelle et ses " +
      "dates sont détaillées dans Brochure-EMSI.pdf.",
  },
  {
    keywords: ["partenariat", "partenariats", "international", "double diplome", "echange", "etranger"],
    answer:
      "De nombreuses écoles d'ingénieurs nouent des partenariats académiques " +
      "internationaux (doubles diplômes, échanges, accords avec des universités " +
      "étrangères). ⚠️ Réponse illustrative : les partenariats réels de l'EMSI sont " +
      "décrits dans la brochure officielle, que cette démo ne consulte pas.",
  },
  {
    keywords: ["c'est quoi l'emsi", "qu'est-ce que l'emsi", "presentation emsi", "ecole emsi", "a propos de l'emsi"],
    answer:
      "L'EMSI (École Marocaine des Sciences de l'Ingénieur) est une école d'ingénierie " +
      "privée marocaine. Cette démo statique ne dispose pas du contenu complet de la " +
      "brochure : pour des informations précises et à jour, il faudrait utiliser le " +
      "vrai assistant RAG (rag_streamlit/) qui interroge Brochure-EMSI.pdf.",
  },
  {
    keywords: ["rag", "fonctionne le systeme", "fonctionne ce projet", "architecture", "pipeline", "retrieval"],
    answer:
      "Le vrai projet fonctionne ainsi : (1) Brochure-EMSI.pdf est chargé avec " +
      "PyPDFLoader puis découpé en chunks (RecursiveCharacterTextSplitter) ; " +
      "(2) chaque chunk est transformé en embedding via le modèle " +
      "sentence-transformers/all-MiniLM-L6-v2 ; (3) les embeddings sont indexés et " +
      "recherchés avec ChromaDB ; (4) à chaque question, les passages les plus " +
      "pertinents (top-k) sont récupérés et envoyés avec la question à un LLM " +
      "hébergé par Groq, orchestré par LangChain (chaîne RetrievalQA) ; (5) la " +
      "réponse et ses sources (fichier + numéro de page) s'affichent dans une " +
      "interface de chat Streamlit. Cette page web, elle, ne fait rien de tout ça : " +
      "elle se contente de réponses précalculées.",
  },
  {
    keywords: ["llm", "modele de langage", "quel modele", "groq", "quel llm"],
    answer:
      "Le vrai chatbot utilise un modèle hébergé par Groq via la librairie " +
      "langchain_groq (ChatGroq). Le modèle par défaut configuré dans " +
      "rag_streamlit/config.py est « llama-3.1-8b-instant » (température 0.2), " +
      "mais il est configurable via la variable d'environnement GROQ_MODEL dans " +
      "le fichier .env. Cette démo statique, elle, n'appelle aucun LLM : toutes les " +
      "réponses sont écrites à l'avance.",
  },
  {
    keywords: ["chromadb", "chroma", "vector", "base vectorielle", "embedding", "embeddings"],
    answer:
      "ChromaDB est la base de données vectorielle utilisée par le vrai projet pour " +
      "stocker les embeddings des passages de la brochure (générés avec " +
      "sentence-transformers/all-MiniLM-L6-v2) et retrouver, pour chaque question, " +
      "les passages les plus proches sémantiquement (recherche de similarité, " +
      "top_k=4 par défaut). Cette démo n'a pas de base vectorielle : elle compare " +
      "simplement votre question à une petite liste de mots-clés.",
  },
  {
    keywords: ["langchain"],
    answer:
      "LangChain orchestre le pipeline RAG du vrai projet : il relie le chargement " +
      "du PDF, le découpage en chunks, le retriever ChromaDB et l'appel au LLM Groq " +
      "au sein d'une chaîne RetrievalQA (voir rag_streamlit/rag.py). Cette démo " +
      "statique ne l'utilise pas du tout.",
  },
  {
    keywords: ["installer", "lancer", "local", "demarrer", "run_local", "streamlit run", "comment lancer"],
    answer:
      "Pour lancer le vrai projet en local (voir rag_streamlit/README.md) : créez un " +
      "environnement virtuel, installez les dépendances (pip install -r " +
      "requirements.txt), copiez .env.example vers .env et renseignez GROQ_API_KEY, " +
      "placez Brochure-EMSI.pdf à la racine du dépôt, puis exécutez `python " +
      "ingest.py` pour construire l'index Chroma et enfin `streamlit run app.py` " +
      "pour démarrer l'interface.",
  },
  {
    keywords: ["pourquoi", "precalcul", "donnees reelles", "pas de vraies", "statique", "demo statique"],
    answer:
      "Cette page est hébergée sur GitHub Pages, qui ne sert que des fichiers " +
      "statiques (HTML/CSS/JS) : il n'y a ni serveur Python, ni clé API Groq, ni base " +
      "ChromaDB disponibles ici. C'est pourquoi cette démo se contente d'un petit " +
      "ensemble de questions/réponses écrites à l'avance, pour illustrer l'allure du " +
      "vrai chatbot sans en reproduire le fonctionnement.",
  },
  {
    keywords: ["code source", "ou est le code", "depot", "github", "repo"],
    answer:
      "Le code du vrai assistant RAG se trouve dans le dossier rag_streamlit/ du " +
      "dépôt (app.py, ingest.py, rag.py, config.py). L'application Android, elle, " +
      "vit dans le dossier app/ et n'a aucun lien avec ce chatbot. Cette page " +
      "statique se trouve dans docs/.",
  },
];

function normalize(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip accents
    .replace(/['’]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreEntry(entry, normalizedQuestion) {
  let score = 0;
  for (const kw of entry.keywords) {
    const nkw = normalize(kw);
    if (!nkw) continue;
    if (normalizedQuestion.includes(nkw)) {
      // longer keyword matches count for more (more specific match)
      score += nkw.split(" ").length;
    }
  }
  return score;
}

function findAnswer(question) {
  const normalizedQuestion = normalize(question);
  let best = null;
  let bestScore = 0;

  for (const entry of QA_ENTRIES) {
    const score = scoreEntry(entry, normalizedQuestion);
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (best && bestScore > 0) {
    return best.answer;
  }
  return FALLBACK_ANSWER;
}

// ---- UI wiring ----

const chatWindow = document.getElementById("chat-window");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const sendBtn = document.getElementById("send-btn");
const suggestions = document.getElementById("suggestions");

function scrollToBottom() {
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function appendMessage(role, html) {
  const wrapper = document.createElement("div");
  wrapper.className = `message message--${role}`;

  const avatar = document.createElement("div");
  avatar.className = "message__avatar";
  avatar.textContent = role === "user" ? "🧑" : "🤖";

  const bubble = document.createElement("div");
  bubble.className = "message__bubble";
  bubble.innerHTML = html;

  wrapper.appendChild(avatar);
  wrapper.appendChild(bubble);
  chatWindow.appendChild(wrapper);
  scrollToBottom();
  return wrapper;
}

function appendTypingIndicator() {
  const wrapper = document.createElement("div");
  wrapper.className = "message message--assistant typing-indicator";

  const avatar = document.createElement("div");
  avatar.className = "message__avatar";
  avatar.textContent = "🤖";

  const bubble = document.createElement("div");
  bubble.className = "message__bubble";
  bubble.innerHTML =
    '<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>';

  wrapper.appendChild(avatar);
  wrapper.appendChild(bubble);
  chatWindow.appendChild(wrapper);
  scrollToBottom();
  return wrapper;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function setInputDisabled(disabled) {
  chatInput.disabled = disabled;
  sendBtn.disabled = disabled;
  suggestions.querySelectorAll(".chip").forEach((chip) => {
    chip.disabled = disabled;
  });
}

function handleQuestion(question) {
  if (!question.trim()) return;

  appendMessage("user", escapeHtml(question));
  setInputDisabled(true);

  const typingEl = appendTypingIndicator();

  const delay = 600 + Math.random() * 700; // feel like the assistant is "thinking"
  setTimeout(() => {
    typingEl.remove();
    const answer = findAnswer(question);
    appendMessage("assistant", escapeHtml(answer).replace(/\n/g, "<br>"));
    setInputDisabled(false);
    chatInput.focus();
  }, delay);
}

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const question = chatInput.value;
  chatInput.value = "";
  handleQuestion(question);
});

suggestions.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  const question = chip.dataset.q;
  handleQuestion(question);
});
