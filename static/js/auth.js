// Supabase-klient (global, brukes av auth.js og lagring.js)
(function() {
    const SUPABASE_URL = 'https://iybjagebfehfeugbjsru.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_XtJlxxUjNYSNiOi7EacoVw_LmhQC9oP';

    try {
        window.sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } catch (e) {
        console.error('Supabase init feilet:', e);
        window.sbClient = null;
    }
})();

// Auth UI
(function() {
    const sb = window.sbClient;
    if (!sb) return;

    const loginLenke = document.getElementById('auth-login-lenke');
    const brukerMeny = document.getElementById('auth-bruker-meny');
    const brukerNavn = document.getElementById('auth-bruker-navn');
    const logoutBtn = document.getElementById('auth-logout-btn');

    if (!loginLenke || !brukerMeny) return;

    function oppdaterUI(bruker) {
        if (bruker) {
            loginLenke.classList.add('skjult');
            brukerMeny.classList.remove('skjult');
            brukerNavn.textContent = bruker.user_metadata?.brukernavn || bruker.email.split('@')[0];
        } else {
            loginLenke.classList.remove('skjult');
            brukerMeny.classList.add('skjult');
            brukerNavn.textContent = '';
        }
    }

    logoutBtn.addEventListener('click', async () => {
        await sb.auth.signOut();
    });

    sb.auth.onAuthStateChange((_event, session) => {
        oppdaterUI(session?.user || null);
    });

    sb.auth.getSession().then(({ data: { session } }) => {
        oppdaterUI(session?.user || null);
    });
})();
