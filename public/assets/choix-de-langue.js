(function () {
  const STORAGE_KEY = "labomah_lang";

  const translations = {
    fr: {
      title_login: "LABOMAH - Connexion",
      title_code_login: "LABOMAH - Consulter avec vos codes",
      login_title: "Vous avez deja cree votre Espace Patient LABOMAH",
      login_subtitle: "Indiquez vos identifiants de connexion",
      login_hint_1: "Par mesure de securite votre session expirera apres 15 minutes d'inactivite.",
      login_hint_2:
        "Afin de proteger votre espace patient, nous renforcons progressivement la securite des mots de passe. Si votre connexion echoue, merci de creer un nouveau mot de passe via le lien Mot de passe oublie.",
      login_hint_3:
        "Si vous avez recu un mail de la part de LABOMAH, la reinitialisation de votre mot de passe sera effective entre 24 et 48h.",
      placeholder_email: "E-mail",
      placeholder_password: "Mot de passe",
      label_temp_code: "Code temporaire recu par email",
      code_step_hint: "Un code vous sera envoye apres le premier clic sur Se connecter.",
      btn_login: "Se connecter",
      btn_create_account: "Creer un compte",
      help_connection: "Aide / Probleme de connexion",
      help_forgot_password: "Mot de passe oublie ?",
      no_account_title: "Vous n'avez pas de compte ou d'adresse email ?",
      btn_consult_codes: "Consulter avec vos codes",
      register_title: "Creation du compte patient",
      label_first_name: "Prenom",
      label_last_name: "Nom",
      label_email: "Email",
      label_birth_date: "Date de naissance",
      label_password: "Mot de passe",
      label_password_confirm: "Confirmation mot de passe",
      btn_validate_creation: "Valider la creation",
      btn_back_login: "Retour connexion",
      code_login_title: "Consulter vos resultats",
      code_login_subtitle:
        "Indiquez le numero de dossier et la date de naissance. Un code temporaire sera envoye sur votre email.",
      label_dossier_number: "Numero de dossier",
      placeholder_dossier: "Ex: 123C0101BC0001",
      btn_access_results: "Acceder a vos resultats",
      policy_text:
        "Votre laboratoire traite vos donnees personnelles pour vous permettre de consulter vos resultats. Pour en savoir plus sur la gestion de vos donnees et exercer vos droits, reportez-vous a la politique de protection des donnees.",
      back_to_login: "Retour connexion classique",
      legal_mentions: "Mentions legales",
      privacy_policy: "Politique de protection des donnees",
      cookie_settings: "Personnalisation des Cookies",
      msg_account_created: "Compte cree avec succes. Vous pouvez vous connecter.",
      msg_code_sent_login: "Code envoye par email. Saisissez-le puis cliquez encore sur Se connecter.",
      lang_fr: "Francais",
      lang_ar: "Arabe",
      lang_en: "English",
      title_guide: "LABOMAH - Guide utilisateur",
      nav_badge_guide: "Guide Utilisateur",
      back_btn_login: "Retour à la connexion",
      guide_main_title: "Consultez vos résultats en ligne sur LABOMAH",
      guide_lead: "LABOMAH est votre espace en ligne, personnel et sécurisé, où sont stockés vos comptes-rendus d'analyses. Avec vos identifiants, vous pouvez vous connecter 24h/24 depuis ordinateur, tablette ou smartphone.",
      guide_how_works: "Comment ça marche ?",
      guide_step_1_title: "Enregistrement du dossier",
      guide_step_1_desc: "Le laboratoire enregistre votre dossier patient et votre demande d'analyse.",
      guide_step_2_title: "Suivi en temps réel",
      guide_step_2_desc: "Quand vos échantillons sont reçus, le statut passe automatiquement à En attente.",
      guide_step_3_title: "Connexion sécurisée",
      guide_step_3_desc: "Connectez-vous avec votre email et votre mot de passe habituels.",
      guide_step_4_title: "Validation MFA",
      guide_step_4_desc: "Un code de connexion temporaire est envoyé à votre email pour valider l'accès.",
      guide_step_5_title: "Consultation & PDF",
      guide_step_5_desc: "Quand les résultats sont prêts, vous pouvez les consulter en ligne et les télécharger en PDF.",
      guide_step_6_title: "Historique & Archivage",
      guide_step_6_desc: "Vous retrouvez aussi l'historique complet de vos analyses précédentes dans votre espace patient.",
      btn_connect_portal: "Se connecter à LABOMAH",
      guide_did_you_know_badge: "💡 Le saviez-vous ?",
      guide_did_you_know_text: "Pour des raisons de sécurité, le code de connexion est temporaire et se renouvelle à chaque nouvelle connexion. Cela protège vos données médicales en cas de fuite de votre mot de passe.",
      guide_faq_title: "Questions fréquentes",
      guide_faq_subtitle: "Des difficultés à accéder à votre espace patient ?",
      faq_1_q: "C'est ma première connexion et cela ne fonctionne pas.",
      faq_1_a: "Vérifiez d'abord votre email et mot de passe. Si le problème persiste, cliquez sur \"Mot de passe oublié ?\" puis suivez la procédure.",
      faq_2_q: "Je n'arrive pas à me connecter, mon identifiant n'est pas reconnu.",
      faq_2_a: "Assurez-vous d'utiliser le même email que celui fourni lors de la création de votre dossier au laboratoire.",
      faq_3_q: "Pourquoi mon compte est-il temporairement bloqué ?",
      faq_3_a: "Après plusieurs tentatives incorrectes, un délai de sécurité est appliqué. Réessayez après la fin de ce délai.",
      faq_4_q: "Je n'ai pas reçu mon code de connexion par email.",
      faq_4_a: "Vérifiez vos spams / courriers indésirables. Si besoin, relancez la connexion pour recevoir un nouveau code.",
      faq_5_q: "Je vois mon analyse mais je ne peux pas télécharger le PDF.",
      faq_5_a: "Le téléchargement est possible uniquement pour les analyses au statut \"Prêt\". Si le statut est \"En attente\", le résultat n'est pas encore validé."
    },
    en: {
      title_login: "LABOMAH - Sign in",
      title_code_login: "LABOMAH - Access with codes",
      login_title: "You already created your LABOMAH Patient Space",
      login_subtitle: "Enter your login credentials",
      login_hint_1: "For security, your session will expire after 15 minutes of inactivity.",
      login_hint_2:
        "To protect your patient space, we are progressively strengthening password security. If your login fails, please create a new password using the Forgot password link.",
      login_hint_3:
        "If you received an email from LABOMAH, your password reset will become effective within 24 to 48 hours.",
      placeholder_email: "E-mail",
      placeholder_password: "Password",
      label_temp_code: "Temporary code received by email",
      code_step_hint: "A code will be sent after the first click on Sign in.",
      btn_login: "Sign in",
      btn_create_account: "Create account",
      help_connection: "Help / Login issue",
      help_forgot_password: "Forgot password?",
      no_account_title: "No account or no email address?",
      btn_consult_codes: "Access with your codes",
      register_title: "Patient account creation",
      label_first_name: "First name",
      label_last_name: "Last name",
      label_email: "Email",
      label_birth_date: "Date of birth",
      label_password: "Password",
      label_password_confirm: "Confirm password",
      btn_validate_creation: "Validate account",
      btn_back_login: "Back to login",
      code_login_title: "View your results",
      code_login_subtitle:
        "Enter your file number and date of birth. A temporary code will be sent to your email.",
      label_dossier_number: "File number",
      placeholder_dossier: "Example: 123C0101BC0001",
      btn_access_results: "Access your results",
      policy_text:
        "Your laboratory processes your personal data so you can view your results. For more details and to exercise your rights, refer to the data protection policy.",
      back_to_login: "Back to standard login",
      legal_mentions: "Legal notices",
      privacy_policy: "Data protection policy",
      cookie_settings: "Cookie preferences",
      msg_account_created: "Account created successfully. You can now sign in.",
      msg_code_sent_login: "Code sent by email. Enter it and click Sign in again.",
      lang_fr: "French",
      lang_ar: "Arabic",
      lang_en: "English",
      title_guide: "LABOMAH - User Guide",
      nav_badge_guide: "User Guide",
      back_btn_login: "Back to login",
      guide_main_title: "Consult your results online on LABOMAH",
      guide_lead: "LABOMAH is your secure personal online space where your lab test reports are stored. Log in 24/7 using your credentials from any computer, tablet, or smartphone.",
      guide_how_works: "How does it work?",
      guide_step_1_title: "Registration of the file",
      guide_step_1_desc: "The laboratory registers your patient file and your analysis request.",
      guide_step_2_title: "Real-time tracking",
      guide_step_2_desc: "When your samples are received, the status automatically changes to Pending.",
      guide_step_3_title: "Secure login",
      guide_step_3_desc: "Log in with your usual email and password.",
      guide_step_4_title: "MFA Validation",
      guide_step_4_desc: "A temporary login code is sent to your email to validate access.",
      guide_step_5_title: "Consultation & PDF",
      guide_step_5_desc: "When the results are ready, you can view them online and download them as a PDF.",
      guide_step_6_title: "History & Archiving",
      guide_step_6_desc: "You will also find the complete history of your previous analyses in your patient space.",
      btn_connect_portal: "Sign in to LABOMAH",
      guide_did_you_know_badge: "💡 Did you know?",
      guide_did_you_know_text: "For security reasons, the access code is temporary and renews with each new login. This protects your medical data in case your password is leaked.",
      guide_faq_title: "Frequently Asked Questions",
      guide_faq_subtitle: "Having trouble accessing your patient space?",
      faq_1_q: "It is my first login and it is not working.",
      faq_1_a: "First check your email and password. If the problem persists, click on \"Forgot password?\" and follow the procedure.",
      faq_2_q: "I cannot log in, my identifier is not recognized.",
      faq_2_a: "Make sure to use the same email as the one provided during the creation of your file at the laboratory.",
      faq_3_q: "Why is my account temporarily blocked?",
      faq_3_a: "After several incorrect attempts, a security delay is applied. Try again after this delay ends.",
      faq_4_q: "I did not receive my login code by email.",
      faq_4_a: "Check your spam / junk folder. If needed, restart the login process to receive a new code.",
      faq_5_q: "I see my analysis but I cannot download the PDF.",
      faq_5_a: "Downloading is only possible for analyses with a \"Ready\" status. If the status is \"Pending\", the result has not yet been validated."
    },
    ar: {
      title_login: "LABOMAH - تسجيل الدخول",
      title_code_login: "LABOMAH - الدخول بالرمز",
      login_title: "لقد قمت بالفعل بإنشاء مساحة المريض LABOMAH",
      login_subtitle: "ادخل بيانات تسجيل الدخول الخاصة بك",
      login_hint_1: "لحمايتك، تنتهي الجلسة بعد 15 دقيقة من عدم النشاط.",
      login_hint_2:
        "لحماية مساحة المريض، نعزز تدريجيا امان كلمات المرور. اذا فشل الدخول، يرجى انشاء كلمة مرور جديدة عبر رابط نسيت كلمة المرور.",
      login_hint_3:
        "اذا وصلك بريد من LABOMAH، فسيتم تفعيل اعادة تعيين كلمة المرور خلال 24 الى 48 ساعة.",
      placeholder_email: "البريد الالكتروني",
      placeholder_password: "كلمة المرور",
      label_temp_code: "رمز مؤقت تم استلامه عبر البريد",
      code_step_hint: "سيتم ارسال رمز بعد اول ضغط على زر تسجيل الدخول.",
      btn_login: "تسجيل الدخول",
      btn_create_account: "انشاء حساب",
      help_connection: "مساعدة / مشكلة في الدخول",
      help_forgot_password: "نسيت كلمة المرور؟",
      no_account_title: "ليس لديك حساب او بريد الكتروني؟",
      btn_consult_codes: "الاطلاع باستخدام الرموز",
      register_title: "انشاء حساب مريض",
      label_first_name: "الاسم",
      label_last_name: "اللقب",
      label_email: "البريد الالكتروني",
      label_birth_date: "تاريخ الميلاد",
      label_password: "كلمة المرور",
      label_password_confirm: "تأكيد كلمة المرور",
      btn_validate_creation: "تأكيد الانشاء",
      btn_back_login: "العودة للدخول",
      code_login_title: "الاطلاع على النتائج",
      code_login_subtitle:
        "ادخل رقم الملف وتاريخ الميلاد. سيتم ارسال رمز مؤقت الى بريدك الالكتروني.",
      label_dossier_number: "رقم الملف",
      placeholder_dossier: "مثال: 123C0101BC0001",
      btn_access_results: "الدخول الى النتائج",
      policy_text:
        "يقوم المخبر بمعالجة بياناتك الشخصية لتمكينك من الاطلاع على النتائج. للمزيد حول حماية البيانات وممارسة حقوقك، راجع سياسة حماية البيانات.",
      back_to_login: "العودة الى تسجيل الدخول",
      legal_mentions: "اشعارات قانونية",
      privacy_policy: "سياسة حماية البيانات",
      cookie_settings: "اعدادات ملفات الارتباط",
      msg_account_created: "تم انشاء الحساب بنجاح. يمكنك تسجيل الدخول الان.",
      msg_code_sent_login: "تم ارسال الرمز عبر البريد. ادخله ثم اضغط تسجيل الدخول مرة اخرى.",
      lang_fr: "الفرنسية",
      lang_ar: "العربية",
      lang_en: "الانجليزية",
      title_guide: "LABOMAH - دليل المستخدم",
      nav_badge_guide: "دليل المستخدم",
      back_btn_login: "العودة لتسجيل الدخول",
      guide_main_title: "الاطلاع على نتائجك عبر الإنترنت على LABOMAH",
      guide_lead: "LABOMAH هو مساحتك الشخصية والآمنة على الإنترنت حيث يتم تخزين تقارير تحاليلك. باستخدام بيانات الاعتماد الخاصة بك، يمكنك تسجيل الدخول على مدار الساعة طوال أيام الأسبوع من جهاز الكمبيوتر أو الجهاز اللوحي أو الهاتف الذكي.",
      guide_how_works: "كيف يعمل؟",
      guide_step_1_title: "تسجيل الملف",
      guide_step_1_desc: "يقوم المختبر بتسجيل ملف المريض وطلب التحليل الخاص بك.",
      guide_step_2_title: "المتابعة في الوقت الفعلي",
      guide_step_2_desc: "عند استلام عيناتك، تتغير الحالة تلقائيًا إلى قيد الانتظار.",
      guide_step_3_title: "تسجيل دخول آمن",
      guide_step_3_desc: "سجل الدخول باستخدام بريدك الإلكتروني وكلمة المرور المعتادين.",
      guide_step_4_title: "التحقق بخطوتين",
      guide_step_4_desc: "يتم إرسال رمز تسجيل دخول مؤقت إلى بريدك الإلكتروني للتحقق من الوصول.",
      guide_step_5_title: "الاطلاع وتحميل PDF",
      guide_step_5_desc: "عندما تكون النتائج جاهزة، يمكنك الاطلاع عليها عبر الإنترنت وتنزيلها كملف PDF.",
      guide_step_6_title: "الأرشيف والسجل",
      guide_step_6_desc: "ستجد أيضًا السجل الكامل لتحليلاتك السابقة في مساحة المريض الخاصة بك.",
      btn_connect_portal: "تسجيل الدخول إلى LABOMAH",
      guide_did_you_know_badge: "💡 هل تعلم؟",
      guide_did_you_know_text: "لأسباب أمنية، يكون رمز الدخول مؤقتًا ويتجدد مع كل تسجيل دخول جديد. يحمي هذا بياناتك الطبية في حالة تسرب كلمة المرور الخاصة بك.",
      guide_faq_title: "الأسئلة الشائعة",
      guide_faq_subtitle: "هل تواجه صعوبة في الوصول إلى مساحة المريض الخاصة بك؟",
      faq_1_q: "هذا أول تسجيل دخول لي ولا يعمل.",
      faq_1_a: "تحقق أولاً من بريدك الإلكتروني وكلمة المرور. إذا استمرت المشكلة، انقر فوق \"نسيت كلمة المرور؟\" واتبع الخطوات.",
      faq_2_q: "لا يمكنني تسجيل الدخول، لم يتم التعرف على المعرف الخاص بي.",
      faq_2_a: "تأكد من استخدام نفس البريد الإلكتروني الذي قدمته أثناء إنشاء ملفك في المختبر.",
      faq_3_q: "لماذا تم حظر حسابي مؤقتًا؟",
      faq_3_a: "بعد عدة محاولات خاطئة، يتم تطبيق مهلة أمان. حاول مرة أخرى بعد انتهاء هذه المهلة.",
      faq_4_q: "لم أستلم رمز تسجيل الدخول الخاص بي عبر البريد الإلكتروني.",
      faq_4_a: "تحقق من ملف الرسائل غير المرغوب فيها. إذا لزم الأمر، أعد تشغيل عملية تسجيل الدخول لتلقي رمز جديد.",
      faq_5_q: "أرى تحليلي ولكن لا يمكنني تنزيل ملف PDF.",
      faq_5_a: "التنزيل ممكن فقط للتحاليل التي تكون حالتها \"جاهز\". إذا كانت الحالة \"قيد الانتظار\"، لم يتم التحقق من النتيجة بعد."
    }
  };

  function normalizeLanguage(lang) {
    return translations[lang] ? lang : "fr";
  }

  function t(key) {
    const lang = normalizeLanguage(localStorage.getItem(STORAGE_KEY) || "fr");
    return (translations[lang] && translations[lang][key]) || (translations.fr && translations.fr[key]) || key;
  }

  function applyLanguage(lang) {
    const safeLang = normalizeLanguage(lang);
    localStorage.setItem(STORAGE_KEY, safeLang);
    document.documentElement.lang = safeLang;
    document.documentElement.dir = safeLang === "ar" ? "rtl" : "ltr";

    const dict = translations[safeLang] || translations.fr;
    const pathname = window.location.pathname || "";
    if (pathname.includes("guide-utilisateur")) {
      document.title = dict.title_guide || "LABOMAH - Guide utilisateur";
    } else if (pathname.includes("code-login")) {
      document.title = dict.title_code_login;
    } else {
      document.title = dict.title_login;
    }

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (dict[key]) {
        el.setAttribute("placeholder", dict[key]);
      }
    });

    const select = document.querySelector(".lang-select");
    if (select) {
      const labels = {
        fr: dict.lang_fr,
        ar: dict.lang_ar,
        en: dict.lang_en,
      };

      Array.from(select.options).forEach((option) => {
        const value = option.value;
        if (labels[value]) {
          option.textContent = labels[value];
        }
      });
      select.value = safeLang;
    }
  }

  function initLanguageSelector() {
    const select = document.querySelector(".lang-select");
    const initial = normalizeLanguage(localStorage.getItem(STORAGE_KEY) || "fr");

    applyLanguage(initial);

    if (select) {
      select.addEventListener("change", (event) => {
        applyLanguage(event.target.value);
      });
    }
  }

  window.MA_I18N = {
    t,
    applyLanguage,
    getLanguage: () => normalizeLanguage(localStorage.getItem(STORAGE_KEY) || "fr"),
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLanguageSelector);
  } else {
    initLanguageSelector();
  }
})();

