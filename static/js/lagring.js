// lagring.js — Synkroniserer brukerdata mellom localStorage og Supabase
// Innlogget: leser/skriver til Supabase (med localStorage som cache)
// Ikke innlogget: bruker kun localStorage

window.Lagring = (function() {
    const TABELL = 'bruker_innstillinger';
    const KOLONNER = ['synlige_kolonner', 'favoritter', 'lagrede_filter', 'er_premium', 'har_sett_onboarding'];

    // Mapping mellom localStorage-nøkler og Supabase-kolonner
    const NOKKEL_MAP = {
        'synligeKolonner': 'synlige_kolonner',
        'favoritter': 'favoritter',
        'lagredeFilter': 'lagrede_filter',
        'premiumAktiv': 'er_premium',
        'harSettOnboarding': 'har_sett_onboarding'
    };

    let _brukerData = null;  // Cache av Supabase-data
    let _userId = null;
    let _lastet = false;
    let _lasterPromise = null;

    function _sb() {
        return window.sbClient || null;
    }

    async function _hentBrukerId() {
        const sb = _sb();
        if (!sb) return null;
        const { data: { session } } = await sb.auth.getSession();
        return session?.user?.id || null;
    }

    // Hent innstillinger fra Supabase
    async function _hentFraSupabase(userId) {
        const sb = _sb();
        if (!sb || !userId) return null;

        const { data, error } = await sb
            .from(TABELL)
            .select('*')
            .eq('user_id', userId)
            .single();

        if (error && error.code === 'PGRST116') {
            // Ingen rad finnes — opprett med localStorage-data
            return await _opprettRad(userId);
        }
        if (error) {
            console.error('Feil ved henting av innstillinger:', error);
            return null;
        }
        return data;
    }

    // Opprett ny rad med eksisterende localStorage-data
    async function _opprettRad(userId) {
        const sb = _sb();
        if (!sb) return null;

        const nyRad = {
            user_id: userId,
            synlige_kolonner: JSON.parse(localStorage.getItem('synligeKolonner') || '[]'),
            favoritter: JSON.parse(localStorage.getItem('favoritter') || '[]'),
            lagrede_filter: JSON.parse(localStorage.getItem('lagredeFilter') || '[]'),
            er_premium: JSON.parse(localStorage.getItem('premiumAktiv') || 'false'),
            har_sett_onboarding: !!localStorage.getItem('harSettOnboarding')
        };

        const { data, error } = await sb
            .from(TABELL)
            .insert(nyRad)
            .select()
            .single();

        if (error) {
            console.error('Feil ved opprettelse av innstillinger:', error);
            return null;
        }
        return data;
    }

    // Oppdater én kolonne i Supabase
    async function _oppdaterSupabase(kolonne, verdi) {
        const sb = _sb();
        if (!sb || !_userId) return;

        const { error } = await sb
            .from(TABELL)
            .update({ [kolonne]: verdi, oppdatert_dato: new Date().toISOString() })
            .eq('user_id', _userId);

        if (error) {
            console.error('Feil ved lagring til Supabase:', error);
        }
    }

    // Last inn data ved oppstart / innlogging
    async function init() {
        if (_lasterPromise) return _lasterPromise;

        _lasterPromise = (async () => {
            _userId = await _hentBrukerId();
            if (_userId) {
                _brukerData = await _hentFraSupabase(_userId);
                if (_brukerData) {
                    // Oppdater localStorage med Supabase-data (Supabase er sannhetskilde)
                    _synkTilLocalStorage(_brukerData);
                    _lastet = true;
                }
            }
        })();

        return _lasterPromise;
    }

    // Synkroniser Supabase-data til localStorage
    function _synkTilLocalStorage(data) {
        if (data.synlige_kolonner && data.synlige_kolonner.length > 0) {
            localStorage.setItem('synligeKolonner', JSON.stringify(data.synlige_kolonner));
        }
        if (data.favoritter) {
            localStorage.setItem('favoritter', JSON.stringify(data.favoritter));
        }
        if (data.lagrede_filter) {
            localStorage.setItem('lagredeFilter', JSON.stringify(data.lagrede_filter));
        }
        localStorage.setItem('premiumAktiv', JSON.stringify(data.er_premium || false));
        if (data.har_sett_onboarding) {
            localStorage.setItem('harSettOnboarding', 'true');
        }
    }

    // Hent verdi (localStorage som fallback)
    function hent(localStorageKey, standardVerdi) {
        const raw = localStorage.getItem(localStorageKey);
        if (raw !== null) {
            try { return JSON.parse(raw); } catch (e) { return raw; }
        }
        return standardVerdi;
    }

    // Lagre verdi — skriver til localStorage + Supabase (hvis innlogget)
    function lagre(localStorageKey, verdi) {
        // Alltid lagre til localStorage
        const serialisert = typeof verdi === 'string' ? verdi : JSON.stringify(verdi);
        localStorage.setItem(localStorageKey, serialisert);

        // Også lagre til Supabase hvis innlogget
        const kolonne = NOKKEL_MAP[localStorageKey];
        if (kolonne && _userId) {
            _oppdaterSupabase(kolonne, verdi);
        }
    }

    // Lytt på auth-endringer — sync ved innlogging/utlogging
    function _lyttPaaAuth() {
        const sb = _sb();
        if (!sb) return;

        sb.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' && session?.user) {
                _userId = session.user.id;
                _brukerData = await _hentFraSupabase(_userId);
                if (_brukerData) {
                    _synkTilLocalStorage(_brukerData);
                    _lastet = true;
                    // Trigger UI-oppdatering
                    window.dispatchEvent(new CustomEvent('brukerdata-lastet'));
                }
            } else if (event === 'SIGNED_OUT') {
                _userId = null;
                _brukerData = null;
                _lastet = false;
                _lasterPromise = null;
            }
        });
    }

    // Start lytting
    _lyttPaaAuth();

    return {
        init: init,
        hent: hent,
        lagre: lagre,
        get erInnlogget() { return !!_userId; },
        get erLastet() { return _lastet; }
    };
})();
