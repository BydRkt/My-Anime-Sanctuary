// Gère l'état de l'application (données des animes, etc.)

export let animeData = {};
export let userAnimeData = {};
export let customGenres = {};
export let sortableInstances = {}; // Pour gérer les instances de Sortable.js

export function loadUserAnimeData() {
    const savedData = localStorage.getItem('userAnimeData');
    if (savedData) {
        userAnimeData = JSON.parse(savedData);
    }

    // Ensure watchlater is always an array
    if (!userAnimeData.watchlater || !Array.isArray(userAnimeData.watchlater)) {
        userAnimeData.watchlater = [];
    }

    // Fusionne les animes par défaut avec ceux de l'utilisateur
    for (const genre in animeData) {
        if (genre !== 'watchlater') {
            if (!userAnimeData[genre]) {
                userAnimeData[genre] = [];
            }
            // Ajoute les animes par défaut s'ils ne sont pas déjà présents
            animeData[genre].forEach(anime => {
                if (!userAnimeData[genre].some(item => item.name === anime)) {
                    userAnimeData[genre].push({ name: anime, rating: 0 });
                }
            });
        }
    }
    
    // Sécurise les genres invalides ou mal formatés
    for (const genre in userAnimeData) {
        const isArray = Array.isArray(userAnimeData[genre]);
        const isRecognized = animeData[genre] || (customGenres && customGenres[genre]) || genre === 'watchlater';

        if (!isArray || !isRecognized) {
            console.warn(`Suppression du genre invalide : "${genre}"`);
            delete userAnimeData[genre];
        }
    }
}

export function saveUserAnimeData() {
    localStorage.setItem('userAnimeData', JSON.stringify(userAnimeData));
    console.log('Données utilisateur sauvegardées.');
}

export function loadCustomGenres() {
    const savedGenres = localStorage.getItem('customGenres');
    if (savedGenres) {
        customGenres = JSON.parse(savedGenres);
    }
}

export function saveCustomGenres() {
    localStorage.setItem('customGenres', JSON.stringify(customGenres));
    console.log('Genres personnalisés sauvegardés.');
}
